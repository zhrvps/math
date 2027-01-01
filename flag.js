/* "Flag this question": after an answer he can mark a question whose answer looks wrong. Saved in math_progress, chapter 901,
   kind "learner", key f-101-<hash>: one row for each learner and question. The parent dashboard lists the flags.
   FLAG(el, q, R): el = where to draw, q = question, R = result of ASK. Needs login.js. */
(function(){
  const API="https://yezqrwjtwwhnuawmjeod.supabase.co/rest/v1/math_progress",FCH=901,H={"Content-Type":"application/json"};
  const REASONS=["The answer looks wrong","My answer should be right too","I don’t understand the question or the steps","The picture is not clear"];
  const who=(window.FAMILY||{}).name||"",OUT="math-flags-out",SEEN="math-flags-"+who;
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const hash=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
  let mine=get(SEEN,{}),sending=false;
  /* flags wait in OUT until the server has them; flags made under another account wait for that account */
  async function flush(){if(sending||!who)return;sending=true;
    try{for(;;){const row=get(OUT,[]).find(x=>x.learner===who);if(!row)break;
      const r=await FAMILY.fetch(API+"?on_conflict=learner,chapter,kind,key",{method:"POST",headers:{...H,Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(row)});if(!r.ok)throw 0;
      put(OUT,get(OUT,[]).filter(x=>!(x.learner===row.learner&&x.key===row.key&&x.updated_at===row.updated_at)))}}catch(e){}
    sending=false;return !get(OUT,[]).some(x=>x.learner===who)}
  function save(key,data){mine[key]=data;put(SEEN,mine);put(OUT,get(OUT,[]).filter(x=>!(x.learner===who&&x.key===key)).concat({learner:who,chapter:FCH,kind:"learner",key,data,updated_at:new Date().toISOString()}));return flush()}
  async function pull(){if(!who)return;try{const r=await FAMILY.fetch(`${API}?learner=eq.${encodeURIComponent(who)}&chapter=eq.${FCH}&kind=eq.learner&select=key,data`,{headers:H});if(!r.ok)return;const m={};(await r.json()).forEach(x=>{if(x&&x.data)m[x.key]=x.data});get(OUT,[]).forEach(x=>{if(x.learner===who)m[x.key]=x.data});mine=m;put(SEEN,mine)}catch(e){}}
  window.FLAG=function(box,q,R){if(!who)return;const key="f-101-"+hash(q.key),last=new Map(),ans=(R.tries.forEach(x=>{const t=x.dk?"(I don’t know)":x.t;if(t)last.set(x.p||"",t)}),last.size>1||q.parts?[[...last].map(([p,t])=>`(${p}) ${t}`).join("  ")]:[...last.values()]),info={ch:101,k:q.key,tp:q.topic,src:q.src||"",n:q.no||"",m:q.m,picked:ans[ans.length-1]||""};
    box.addEventListener("keydown",e=>e.stopPropagation());const open=()=>mine[key]&&mine[key].status==="open";
    function closed(msg){const d=mine[key],done=d&&["keep","fix","done"].includes(d.status);
      box.innerHTML=(done?`<p class="sub">You flagged this before. ${{keep:"It was checked: the answer on the website is right.",fix:"It was checked: you are right. The question will be fixed.",done:"It was checked and fixed."}[d.status]}${d.reply?` “${esc(d.reply)}”`:""}</p>`:"")+`<button type="button" class="flagbtn${open()?" on":""}">${open()?"🚩 Flagged · change":"🚩 Is something wrong with this question? Flag it"}</button>${msg?`<p class="sub" role="status">${msg}</p>`:""}`;box.querySelector("button").onclick=form}
    function form(){const d=open()?mine[key]:null;box.innerHTML=`<form class="flagform"><b>What is wrong with this question?</b>${REASONS.map((r,i)=>`<label><input type="radio" name="flagr" value="${i}"${(d?d.reason===r:!i)?" checked":""}> ${r}</label>`).join("")}<input type="text" maxlength="300" aria-label="What do you think is right?" placeholder="What do you think is right, and why? (optional)" value="${esc(d?d.note:"")}"><div class="row"><button class="btn s" type="submit">${d?"Save":"Send flag"}</button><button class="btn g s" type="button">${d?"Remove flag":"Cancel"}</button></div></form>`;
      const f=box.firstChild;f.onsubmit=async e=>{e.preventDefault();const p=save(key,{...info,reason:REASONS[+f.querySelector("input:checked").value],note:f.querySelector("[type=text]").value.trim(),at:d?d.at:Date.now(),status:"open"});closed("Saving…");const ok=await p;if(box.isConnected&&!box.querySelector("form"))closed(ok?"Saved for review. Carry on!":"Saved on this device. It will be sent when the connection works.")};
      f.querySelector("button[type=button]").onclick=()=>{if(d)save(key,{...d,status:"removed"});closed(d?"Flag removed.":"")};box.scrollIntoView({block:"nearest"})}
    closed("")};
  flush().then(pull);addEventListener("online",flush);
})();
