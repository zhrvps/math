/* Progress, time and written answers of the Maths site. Table math_progress (only signed-in family accounts).
   Rows: chapter 101 kind learner key main = what he has done, his tricky list and the review dates (one record for all topics);
         chapter 101 kind learner key w-<hash> = the answers he typed or drew for one question (last 10 times);
         chapter 110 kind usage key <date>_<device> = time and number of questions, also for each topic (tp).
   Everything is kept on the device first (keys math-…) and sent when there is a connection. Needs login.js.
   STORE(all questions, {onRemote(), onState(text, cls), topic(), slow()}) */
window.STORE=function(ALL,O){
  const API="https://yezqrwjtwwhnuawmjeod.supabase.co/rest/v1/math_progress",WHO=(window.FAMILY||{}).name||"",N="-"+WHO.toLowerCase();
  const LK="math-learner"+N,UK="math-usage"+N,WK="math-written"+N,MAIN=101,USE=110,H={"Content-Type":"application/json"};
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const post=async(chapter,kind,key,data)=>{const r=await FAMILY.fetch(API+"?on_conflict=learner,chapter,kind,key",{method:"POST",headers:{...H,Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({learner:WHO,chapter,kind,key,data,updated_at:new Date().toISOString()})});if(!r.ok)throw new Error("error "+r.status)};
  const read=async(chapter,kind,key)=>{const r=await FAMILY.fetch(`${API}?learner=eq.${encodeURIComponent(WHO)}&chapter=eq.${chapter}&kind=eq.${kind}${key?`&key=eq.${encodeURIComponent(key)}`:""}&select=data`,{headers:H});if(!r.ok)throw new Error("error "+r.status);return (await r.json()).map(x=>x.data)};

  /* ---- what he knows. n times answered, ok times right (first try, no hint), streak, last; r = review stage, d = due day ----
     wrong → tricky list. Right twice in a row → off the list, comes back after 3 days, then after 7 more days. */
  const DAYS=[3,7],GRAD=2;let L={seen:{},tricky:[],updatedAt:0},dirtyL=false,T=new Set();
  const loadL=()=>{const s=get(LK,null);if(s&&s.seen){L=s;T=new Set(s.tricky||[])}};loadL();
  const saveL=()=>{L.tricky=[...T];L.updatedAt=Date.now();dirtyL=true;put(LK,L);soon()};
  const day0=(t,add)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+(add||0));return d.getTime()};
  const seen=k=>L.seen[k],tricky=k=>T.has(k),due=k=>{const s=L.seen[k];return !!(s&&s.r&&s.d<=Date.now()&&!T.has(k))};
  /* returns what to tell him */
  function record(k,ok){loadL();const s=L.seen[k]||(L.seen[k]={n:0,ok:0,streak:0,last:0}),d=due(k),was=T.has(k);let msg="";s.n++;s.last=Date.now();
    if(ok){s.ok++;s.streak++;
      if(was&&s.streak>=GRAD){T.delete(k);s.r=1;s.d=day0(s.last,DAYS[0]);msg=`Right twice in a row, so this question is off your tricky list. It will come back in ${DAYS[0]} days to check that you still remember it.`}
      else if(was)msg="Get this one right once more to take it off your tricky list.";
      else if(d&&s.r===1){s.r=2;s.d=day0(s.last,DAYS[1]);msg=`You remembered it! It will come back one last time in ${DAYS[1]} days.`}
      else if(d){delete s.r;delete s.d;msg="You still remember it. This one is fully learned!"}}
    else{s.streak=0;delete s.r;delete s.d;T.add(k)}
    saveL();return msg}

  /* ---- time and counts ---- */
  let U=get(UK,{days:{}}),dirtyU=false,DEV="";try{DEV=localStorage.getItem("vocab-device")||"";if(!DEV){DEV=Math.random().toString(36).slice(2,10);localStorage.setItem("vocab-device",DEV)}}catch(e){DEV=Math.random().toString(36).slice(2,10)}
  const today=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const day=(k=today())=>{U=get(UK,U);return U.days[k]||(U.days[k]={questions:0,correct:0,quizzes:0,seconds:0,missed:[]})},r1=x=>Math.round(x*10)/10;
  const tp=(d,t)=>{const a=d.tp||(d.tp={});return a[t]||(a[t]={s:0,q:0,c:0})};
  function count(ok,q){const d=day();d.questions++;const a=tp(d,q.topic);a.q++;if(ok){d.correct++;a.c++}else if(!d.missed.includes(q.key)){d.missed.push(q.key);if(d.missed.length>60)d.missed.shift()}put(UK,U);dirtyU=true;soon()}
  function round(){day().quizzes++;put(UK,U);dirtyU=true;flush()}
  /* active time: on screen and touched lately. A long sum on paper needs time without a touch, so the limit is 2 minutes there. */
  const IDLE=()=>O.slow&&O.slow()?120000:45000,GAP=600000,STEP=120000,TAB=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  let act=Date.now(),lastT=Date.now(),on=document.visibilityState==="visible",S=null,sn=0;
  function accrue(){const now=Date.now(),from=lastT;lastT=now;if(!WHO||!on||now<=from||now-from>STEP)return;
    const a=Math.max(0,Math.min(now,act+IDLE())-from)/1000,v=(now-from)/1000;if(!S||from-S.b>GAP)S={id:TAB+"-"+(++sn),a:from,b:now};else S.b=now;
    const d=day();d.seconds=r1((d.seconds||0)+a);d.vis=r1((d.vis||0)+v);const t=O.topic&&O.topic();if(t){const x=tp(d,t);x.s=r1(x.s+a)}
    const ss=d.sess||(d.sess=[]);let e=ss.find(x=>x.id===S.id);if(!e){e={id:S.id,a:S.a,b:now,act:0,vis:0};ss.push(e);if(ss.length>40)ss.shift()}e.b=now;e.act=r1(e.act+a);e.vis=r1(e.vis+v);put(UK,U);dirtyU=true}
  ["pointerdown","keydown","scroll"].forEach(x=>addEventListener(x,()=>{accrue();act=Date.now()},{passive:true,capture:true}));setInterval(accrue,5000);

  /* ---- answers he typed or drew ---- */
  const hash=k=>{let h=5381;for(const c of k)h=(h*33^c.charCodeAt(0))>>>0;return "w-"+h.toString(36)};
  /* a row may hold 200 kB: old drawings go first, the text always stays */
  const fit=h=>{h=h.slice(-10);for(let i=0;i<h.length&&JSON.stringify(h).length>120000;i++){h[i]={...h[i],pads:undefined,tries:h[i].tries.map(({s,...x})=>x)}}return h};
  let wq=Promise.resolve();
  function written(q,a){const all=get(WK,{}),k=hash(q.key),r=all[k]||{h:[]};r.k=q.key;r.src=q.src||"";r.n=q.no||"";r.tp=q.topic;r.m=q.m;r.h=fit(r.h.filter(x=>x.at!==a.at).concat(a));r.un=1;all[k]=r;put(WK,all);sendW()}
  function sendW(){if(!WHO)return;wq=wq.then(async()=>{const all=get(WK,{});for(const k in all)if(all[k].un){const r=all[k],was=JSON.stringify(r.h);
    try{let h=r.h;const s=(await read(MAIN,"learner",k))[0];   // another device may have added answers
      if(s&&Array.isArray(s.h)){const m=new Map(s.h.map(x=>[x.at,x]));h.forEach(x=>m.set(x.at,x));h=fit([...m.values()].sort((a,b)=>a.at-b.at))}
      const {un,...rest}=r;await post(MAIN,"learner",k,{...rest,h,updatedAt:Date.now()});
      const now=get(WK,{});if(now[k]&&JSON.stringify(now[k].h)===was){delete now[k];put(WK,now)}}catch(e){}}})}   // sent: the server has it, so the device does not keep it

  /* ---- sending ---- */
  let ready=false,writing=false,again=false,timer=null;const state=(t,c)=>O.onState&&O.onState(t,c);
  function soon(){if(!ready)return;clearTimeout(timer);timer=setTimeout(flush,1200)}
  const useRow=(k,d)=>post(USE,"usage",k+"_"+DEV,{date:k,device:DEV,questions:d.questions,correct:d.correct,quizzes:d.quizzes,seconds:d.seconds,vis:d.vis||0,sess:(d.sess||[]).map(({a,b,act,vis})=>({a,b,act,vis})),tp:d.tp||{},missed:(d.missed||[]).slice(-60)});
  const unsent=()=>{U=get(UK,U);const t=today(),lim=today(new Date(Date.now()-7*864e5));return Object.keys(U.days).filter(k=>k<t&&k>=lim&&!(U.synced&&U.synced[k]))};
  async function flush(){if(!ready)return;if(writing){again=true;return}if(!dirtyL&&!dirtyU)return;writing=true;again=false;state(`Saving progress for ${WHO}…`,"");let bad="";
    if(dirtyU){dirtyU=false;const k=today();try{await useRow(k,day(k))}catch(e){dirtyU=true;bad=e.message}}
    for(const k of unsent())try{await useRow(k,day(k));U=get(UK,U);(U.synced||(U.synced={}))[k]=1;put(UK,U)}catch(e){}
    if(dirtyL){dirtyL=false;try{const o=(await read(MAIN,"learner","main"))[0];o?merge(o):loadL();   // another device may have saved more
      dirtyL=false;await post(MAIN,"learner","main",{items:Object.entries(L.seen).map(([k,v])=>({k,n:v.n,o:v.ok,s:v.streak,t:v.last,...(v.r?{r:v.r,d:v.d}:{})})),tricky:[...T],rv:1,updatedAt:L.updatedAt||Date.now()})}catch(e){dirtyL=true;bad=e.message}}
    if(bad){state(`Couldn’t save online (${bad}). Progress is kept on this device; it will try again.`,"bad");setTimeout(flush,15000)}
    else state(`Progress saved online for ${WHO} at ${new Date().toLocaleTimeString("en-SG",{hour:"numeric",minute:"2-digit"})}.`,"good");
    writing=false;if(again)flush()}
  document.addEventListener("visibilitychange",()=>{accrue();on=document.visibilityState==="visible";lastT=Date.now();if(on)act=Date.now();else flush()});
  addEventListener("pagehide",()=>{accrue();flush()});addEventListener("online",()=>{sendW();flush()});
  /* two devices: the newer record of each question wins, so nothing is lost */
  function merge(r){let ch=false;const rt=new Set(r.tricky||[]);loadL();
    for(const i of r.items||[]){const m=L.seen[i.k];if(!m||(i.t||0)>(m.last||0)){L.seen[i.k]={n:i.n,ok:i.o,streak:i.s,last:i.t,...(i.r?{r:i.r,d:i.d}:{})};rt.has(i.k)?T.add(i.k):T.delete(i.k);ch=true}}
    const R=new Map((r.items||[]).map(i=>[i.k,i.t||0]));if(Object.keys(L.seen).some(k=>L.seen[k].last>(R.get(k)??-1)))dirtyL=true;
    if(ch){L.tricky=[...T];put(LK,L)}return ch}
  async function start(){if(!WHO)return;ready=true;state(`Practising as ${WHO}: progress is saved online.`,"");sendW();
    try{const r=(await read(MAIN,"learner","main"))[0];if(r){if(merge(r)&&O.onRemote)O.onRemote()}else if(Object.keys(L.seen).length)dirtyL=true}catch(e){if(Object.keys(L.seen).length)dirtyL=true}
    if(unsent().length)dirtyU=true;flush()}
  async function days(){let rows=[];try{rows=await read(USE,"usage")}catch(e){rows=null}const by={},add=(k,d)=>{const r=by[k]||(by[k]={date:k,questions:0,correct:0,seconds:0});r.questions+=d.questions||0;r.correct+=d.correct||0;r.seconds+=d.seconds||0};
    (rows||[]).forEach(d=>{if(d.device!==DEV)add(d.date,d)});U=get(UK,U);const mine=new Set(Object.keys(U.days));(rows||[]).forEach(d=>{if(d.device===DEV&&!mine.has(d.date))add(d.date,d)});Object.entries(U.days).forEach(([k,d])=>add(k,d));
    return {ok:!!rows,list:Object.values(by).sort((a,b)=>a.date<b.date?1:-1)}}
  return {seen,tricky,due,record,count,round,written,start,flush,days,today,last:k=>(L.seen[k]||{}).last||0,dueDay:k=>(L.seen[k]||{}).d||0,know:k=>{const s=L.seen[k];return !!s&&s.streak>0&&!T.has(k)}}};
