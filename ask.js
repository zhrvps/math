/* One question on the page: draws it, marks it, gives a hint, then the full solution. Used by the topic pages and by the review page.
   ASK(el, q, {imgs, done(result), late(result), ai({lines,t})->Promise {hint,cause}, unit(word)->Promise true/false})
   result: {ok, first, unit, sum, err:[causes], tries:[{t:answer,w:working,r,why,h:AI hint,s:drawing}]}. late: a cause came after the end.
   The program alone decides if the number is right. The AI gives a hint, and reads a unit that the program cannot read. */
(function(){
const $=(s,e)=>e.querySelector(s),esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pretty=t=>esc(MATHS.norm(t)).replace(/([∠△])\s+/g,"$1").replace(/(\d+|\([^()]*\))\s*\/\s*(\d+)(?![\d.])/g,(m,a,b)=>`<span class="fr"><i>${a.replace(/^\(|\)$/g,"")}</i><i>${b}</i></span>`).replace(/\b(mm|cm|km|m)([23])\b/g,(m,u,n)=>u+(n==="2"?"²":"³")).replace(/(\d\s*)l\b/g,"$1ℓ").replace(/-&gt;|=&gt;/g,"→").replace(/ ?÷ ?/g," ÷ ").replace(/\bdeg(?:rees?)?\b/g,"°").replace(/(\d) °/g,"$1°").replace(/ ?- ?/g," − ").replace(/\s*×\s*/g," × ");
const P=t=>String(t).replace(/\[([^\[\]]+)\]/g,(m,a)=>pretty(a));window.PRETTY=P;window.PRETTY1=pretty;
const COL={g:"#BFE8CC",y:"#FFE08A",b:"#BFD2FF","":"#fff"};
const bars=o=>`<div class="bars">${o.bars.map(([l,p])=>`<div><b>${esc(l)}</b><span>${p.map(([n,t,c])=>`<i style="width:${n/o.total*100}%;background:${COL[c]||"#fff"}">${P(esc(t))}</i>`).join("")}</span></div>`).join("")}</div>`;
/* how to type each kind of working; the numbers are never from the question, and units are not mentioned */
const HOW={sum:["× and ÷","6 * 5 / 3 = 10"],br:["Brackets","(20 - 8) / 4 = 3"],frac:["Fraction","1/2 + 1/4 = 3/4"],mix:["Mixed number","1 1/2 * 2 = 3"],u:["Units","3u = 12"],time:["Clock time","09 15 + 1 h 30 min = 10 45"],dur:["Length of time","5 min 10 s - 20 s = 4 min 50 s"],ang:["Angle","angle ABC = 90 - 25 = 65"],name:["Name a step","Shop A: 15 - 9 = 6"],root:["Square root","sqrt 49 = 7"],rem:["Remainder","17 / 5 = 3 R 2"],ratio:["Ratio","4 : 6 = 2 : 3"],pct:["Percentage","5/20 * 100 = 25"],to:["Goes with","4 bags -> 20 sweets"]};
const how=ks=>{const L=k=>`<div><span>${HOW[k][0]}</span><b>${esc(HOW[k][1])}</b>${/\*|\/|angle|sqrt/.test(HOW[k][1])?`<span>shows as ${pretty(HOW[k][1])}</span>`:""}</div>`;return `<div class="how">${ks.map(L).join("")}<details><summary>More ways to type</summary>${Object.keys(HOW).filter(k=>!ks.includes(k)).map(L).join("")}<p>You can also write words. Any correct method is fine. If you want to draw a model, draw it on paper and type the sums here.</p></details></div>`};
/* Small text is hard to touch on a tablet. So the big numbers under the box can be tapped: a tap selects the same number in the box, and the pencil selects the whole step.
   row = the shown line, box = input or textarea, from = where this line starts in the box, raw = the typed line */
const NUMS=/\d+(?:[.,]\d+)*/g;
function touch(row,box,from,raw){const R=[];raw.replace(/([a-zA-Z]*)(\d+(?:[.,]\d+)*)/g,(m,a,n,i)=>{if(!(/^(mm|cm|km|m)$/.test(a)&&/^[23]$/.test(n)))R.push([from+i+a.length,from+i+m.length,n])});
  const W=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),N=[];while(W.nextNode())N.push(W.currentNode);const S=N.map(t=>t.data.match(NUMS)||[]).reduce((a,b)=>a.concat(b),[]);
  const pick=(a,b)=>{if(box.disabled)return;box.focus();box.setSelectionRange(a,b)};
  if(S.length===R.length&&S.every((x,i)=>x===R[i][2])){let k=0;N.forEach(t=>{const h=document.createElement("span");h.innerHTML=esc(t.data).replace(/&(?:amp|lt|gt|quot);|\d+(?:[.,]\d+)*/g,x=>/^&/.test(x)?x:`<b class="num" data-n="${k++}">${x}</b>`);if(h.querySelector(".num"))t.replaceWith(...h.childNodes)})}
  row.onclick=e=>{const b=e.target.closest(".num");if(b)pick(R[+b.dataset.n][0],R[+b.dataset.n][1]);else if(e.target.closest(".pen"))pick(from,from+raw.length)}}
const PEN='<button type="button" class="pen" aria-label="Change this whole step">✎</button>';
/* a protractor on top of the picture: drag it, turn it with the round handle */
function protractor(host,im){const W=im.w,H=im.h,R=Math.min(W,H)*.42;let x=W*.5,y=H*.72,a=0,m=null,off=false;const s=document.createElement("div");s.className="prot";
  const draw=()=>{let g="";for(let d=0;d<=180;d++){const t=-d*Math.PI/180,l=d%10?d%5?.045:.07:.1,c=Math.cos(t),n=Math.sin(t);g+=`<path d="M${R*c},${R*n}L${R*(1-l)*c},${R*(1-l)*n}" stroke="#1d4ed8" stroke-width="${d%10?R/260:R/150}"/>`;if(d%10===0){const f=(r,v,o)=>`<text x="${R*r*c}" y="${R*r*n}" font-size="${R*.062}" text-anchor="middle" dominant-baseline="middle" fill="${o}" transform="rotate(${90-d} ${R*r*c} ${R*r*n})">${v}</text>`;g+=f(.86,d,"#111")+f(.75,180-d,"#b93333")}}
    s.innerHTML=`<svg viewBox="0 0 ${W} ${H}"><g transform="translate(${x} ${y}) rotate(${a})"><path data-m="move" d="M${-R},0A${R},${R} 0 0 1 ${R},0L${R},${R*.07}H${-R}Z" fill="#9db7ff" fill-opacity=".28" stroke="#1d4ed8" stroke-width="${R/130}" style="cursor:move"/><g pointer-events="none">${g}<path d="M${-R},0H${R}M0,${-R*.12}V${R*.05}" stroke="#1d4ed8" stroke-width="${R/200}"/></g><circle data-m="turn" cx="${R*1.12}" cy="0" r="${R*.09}" fill="#f59e0b" stroke="#fff" stroke-width="${R/80}" style="cursor:grab"/></g></svg>`};draw();host.append(s);
  const at=e=>{const r=s.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
  s.onpointerdown=e=>{const k=e.target.dataset&&e.target.dataset.m;if(!k)return;e.preventDefault();const p=at(e);m={k,dx:x-p[0],dy:y-p[1]};try{s.setPointerCapture(e.pointerId)}catch(_){}};
  s.onpointermove=e=>{if(!m)return;const p=at(e);if(m.k==="move"){x=Math.max(0,Math.min(W,p[0]+m.dx));y=Math.max(0,Math.min(H,p[1]+m.dy))}else a=Math.round(Math.atan2(p[1]-y,p[0]-x)*1800/Math.PI)/10;draw()};s.onpointerup=s.onpointercancel=()=>{m=null}}
/* a question with parts: q.q = what all parts share, q.parts = [{p:"a", m, q, a|opts|form, ...}]. All parts stand together, as in the exam.
   Each part has its own Check and one hint. The steps of every part come only when all parts are done, so (b) never shows the answer of (a).
   done() once: ok/first = all parts; tries carry p. ai() and unit() get the part as the last value. */
window.ASK=(el,q,o)=>{if(!q.parts)return one(el,q,o);
  const I=o.imgs||{},pic=k=>{const m=I[k];return `<span class="pic"><img src="${m.src}" width="${m.w}" height="${m.h}" alt="${esc(m.alt)}" style="width:${m.dw||Math.round(m.w/2)}px"></span>`},N=q.parts.length,res=[],K=[];
  el.innerHTML=`<div class="q">${P(q.q.replace(/\[\[(.+?)\]\]/g,"@@$1@@")).replace(/@@(.+?)@@/g,(m,k)=>pic(k))}</div>${q.parts.map(x=>`<section class="part" aria-label="Part ${x.p}"><div class="ph"><b>(${x.p})</b><span class="sub">${x.m} mark${x.m===1?"":"s"}</span></div><div class="pa"></div></section>`).join("")}<div class="f"></div><div class="row"><slot></slot></div>`;
  const all=()=>{const R={tries:[],err:[],parts:{}};res.forEach((r,i)=>{r.tries.forEach(t=>{t.p=q.parts[i].p;R.tries.push(t)});r.err.forEach(c=>R.err.includes(c)||R.err.push(c));if(r.unit)R.unit=1;if(r.sum)R.sum=1;R.parts[q.parts[i].p]=r.first?2:r.ok?1:0});R.ok=res.every(r=>r.ok);R.first=res.every(r=>r.first);return R};
  q.parts.forEach((x,i)=>{K[i]=one(el.querySelectorAll(".pa")[i],x,{imgs:I,part:x.p,ai:o.ai&&(b=>o.ai({...b,p:x.p})),unit:o.unit&&(u=>o.unit(u,x.p)),late:()=>{if(res.filter(Boolean).length===N&&o.late)o.late(all())},
    done:r=>{res[i]=r;if(res.filter(Boolean).length<N)return;K.forEach(k=>k.steps());o.done&&o.done(all())}})});
  return {reveal(){K.forEach(k=>k.reveal())}}};
function one(el,q,o){const I=o.imgs||{},pic=k=>{const m=I[k];return `<span class="pic"><img src="${m.src}" width="${m.w}" height="${m.h}" alt="${esc(m.alt)}" style="width:${m.dw||Math.round(m.w/2)}px"></span>`},qh=P(q.q.replace(/\[\[(.+?)\]\]/g,"@@$1@@")).replace(/@@(.+?)@@/g,(m,k)=>pic(k)),first=(q.q.match(/\[\[(.+?)\]\]/)||[])[1];
  const R={tries:[],err:[]},isF=!!q.form;let tr=0,fin=false,busy=false,F=null,A=null,T=null,seeT=()=>{};
  el.innerHTML=`<div class="q">${qh}</div><div class="w"></div><div class="f" aria-live="polite"></div><div class="row"><button type="button" class="btn" data-go>Check</button><button type="button" class="btn g" data-dk>I don't know</button><slot></slot></div>`;
  if(q.tool==="protractor"&&first){const h=$(".pic",el);protractor(h,I[first]);h.insertAdjacentHTML("afterend",'<p class="sub">Drag the protractor to move it. Drag the orange handle to turn it.</p>')}
  const w=$(".w",el),f=$(".f",el),go=$("[data-go]",el),dk=$("[data-dk]",el);
  if(q.opts){w.innerHTML=`<div class="opts">${q.opts.map((x,i)=>`<button type="button" class="opt" data-o="${i}"><b>(${i+1})</b> <span>${P(x)}</span></button>`).join("")}</div>`;go.hidden=true}
  else if(isF){w.innerHTML="<div></div>";F=FORMS[q.form.type](w.firstChild,q.form,I)}
  else{w.innerHTML=`${q.work?`<div><label class="lab">Working <span class="sub">one step on each line</span></label>${how((q.how||["sum"]).slice(0,3))}<textarea rows="4" aria-label="Working" maxlength="1500" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></div><div class="see" data-st></div>`:""}<div><label class="lab">Answer</label><input class="a" type="text" aria-label="Answer" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div class="see" data-sa></div>`;
    A=$("input.a",w);T=$("textarea",w);A.oninput=()=>{const v=A.value.trim();const s=$("[data-sa]",w);s.innerHTML=v?`<div><span>${pretty(v)}</span></div>`:"";if(v)touch(s.firstChild,A,A.value.indexOf(v),v)};
    seeT=m=>{if(!T)return;const s=$("[data-st]",w);let at=0;s.innerHTML=T.value.trim()?'<p class="sub">Tap a number here to change it. Tap ✎ to change the whole step.</p>':"";
      T.value.split("\n").forEach(x=>{const from=at;at+=x.length+1;if(!x.trim())return;const r=m?MATHS.line(x):{r:"note"},d=document.createElement("div");d.className=m?r.r:"";d.innerHTML=`<span class="k">${m?{ok:"✓",bad:"✗",note:""}[r.r]:""}</span><span>${pretty(x)}</span>${PEN}`;s.append(d);touch(d,T,from,x)})};
    if(T){T.oninput=()=>seeT();}
    A.onkeydown=e=>{if(e.key==="Enter")go.click()}}
  const box=(k,h,t)=>{f.innerHTML=`<div class="fb ${k}"><h3>${h}</h3>${t.filter(Boolean).map(x=>`<p>${P(x)}</p>`).join("")}</div>`;f.scrollIntoView({block:"nearest"})};
  const err=c=>{if(c&&!R.err.includes(c))R.err.push(c)};
  const end=(ok,h,t)=>{fin=true;R.ok=ok;R.first=ok&&tr<=1;if(!ok&&!R.err.length&&R.tries.length&&R.tries.every(x=>x.dk))err("start");if(!ok&&F&&["grid","cells","graph"].includes(q.form.type))err("draw");box(ok?"y":"n",h,o.part&&!ok?[...t.filter(x=>!/^(Read the steps|You will see)/.test(x)),"You will see the steps when all the parts are done."]:t);if(!o.part)steps();
    [A,T].forEach(x=>x&&(x.disabled=true));w.classList.add("fin");w.querySelectorAll(".opt").forEach((b,i)=>{b.disabled=true;if(i===q.ok&&!o.part)b.classList.add("r")});F&&F.lock();go.hidden=dk.hidden=true;o.done&&o.done(R)};
  const steps=()=>{if(o.part)f.querySelectorAll(".fb p").forEach(x=>/^You will see the steps/.test(x.textContent)&&x.remove());
    f.insertAdjacentHTML("beforeend",`<div class="sol"><h2>How to do it</h2><ol>${q.sol.map((x,i)=>typeof x==="object"?"":`<li>${P(x)}${typeof q.sol[i+1]==="object"?bars(q.sol[i+1]):""}</li>`).join("")}</ol>${q.show?`<p><b>Answer: ${pretty(q.show)}</b></p>`:q.opts?`<p><b>Answer: (${q.ok+1}) ${P(q.opts[q.ok])}</b></p>`:""}${q.wk&&q.work?`<p><b>Your working can look like this:</b></p><div class="wk">${q.wk.map(x=>`<div>${pretty(x)}</div>`).join("")}</div>`:""}${q.opts?`<details class="whys"><summary>Why are the other choices wrong?</summary>${q.why.map((x,i)=>x?`<p><b>(${i+1})</b> ${P(x)}</p>`:"").join("")}</details>`:""}${q.his?`<div class="then"><p><b>In your paper:</b> ${P(q.his)}</p>${q.then?`<p>${P(q.then)}</p>`:""}</div>`:""}</div>`);
    };
  if(q.opts)w.onclick=e=>{const b=e.target.closest(".opt");if(!b||fin)return;tr++;const i=+b.dataset.o,ok=i===q.ok;if(!ok)b.classList.add("w");R.tries.push({t:`(${i+1})`});end(ok,ok?tr>1?"Correct now!":"Correct!":"Not this one",[ok?"":q.why[i],ok&&tr>1?"You used a hint, so you will see this question again later.":""])};
  dk.onclick=()=>{if(fin||busy)return;if(!tr){tr=1;R.tries.push({t:"",dk:1});box("u","Try this first",[q.hint]);dk.textContent=o.part?"Skip this part":"Show me how to do it";return}tr=2;end(false,o.part?"Not done":"Read the steps",["You will see this question again later."])};
  const ask=t=>box("u","Before we check",[t]);
  const FORM={money:"Look at how you wrote the money. How many digits do we write after the point?",clock:"The time is right. Which kind of clock does the question ask for?",simplest:"The value is right. Read what the question says about the form of the answer.",fraction:"The value is right. Read what the question says about the form of the answer.",asked:"Read which unit the question asks for."};
  go.onclick=async()=>{if(fin||busy||q.opts)return;let r,spell="",bad=[],lines=[],t="";
    if(F){r=F.get();if(r.miss)return ask(r.miss);t=r.text}
    else{t=A.value.trim();lines=T?T.value.split("\n").map(x=>x.trim()).filter(Boolean):[];if(T&&!lines.length)return ask("Show your working first. Type at least one step.");if(!t)return ask("Type your answer in the answer box.");
      r=MATHS.judge(q.a,t);if(r.r==="unread")return ask("I cannot read this answer. Type it again, for example 12 or 1 1/2.");
      if(r.r==="unit"&&r.word&&q.a.u&&!q.a.per&&o.unit){busy=true;go.disabled=true;go.textContent="Checking…";let y=false;try{y=await o.unit(r.word)}catch(_){}busy=false;go.disabled=false;go.textContent="Check";if(!el.isConnected)return;if(y){r={r:"yes"};spell=`Your unit is right. We write it like this: ${esc(q.a.u)}.`}}
      bad=lines.map(x=>MATHS.line(x)).filter(x=>x.r==="bad");seeT(1)}
    tr++;const me={t,w:lines.join("\n"),r:r.r,why:r.why};if(F&&["grid","cells","graph"].includes(q.form.type))me.s=[...w.querySelectorAll(".draw svg")].map(v=>new XMLSerializer().serializeToString(v).replace(/<image[^>]*(\/>|><\/image>)/g,""));R.tries.push(me);if(r.r==="unit"&&!F){R.unit=1;err("unit")}if(r.r==="form")err("form");if(bad.length){R.sum=1;if(r.r==="no")err("calc")}
    const wl=bad.length?`Look at the line with ✗. The two sides of “=” are not equal: ${esc(bad[0].a)} and ${esc(bad[0].b)}.`:"";
    if(r.r==="yes")return end(true,tr===1?"Correct!":"Correct now!",[spell,bad.length?wl+" Your answer is right, but fix this line.":"",tr>1?"You will see this question again later.":""]);
    const trap=!F&&(q.trap||[]).find(z=>["yes","unit"].includes(MATHS.judge(z[0],t).r));
    if(tr===1){if(r.r==="unit")return box("u",F&&q.form.type==="grid"?"Almost!":"Your number is right!",[F&&q.form.type==="grid"?r.h:"But the answer is not complete or not correct yet. Read your whole answer again."]);
      if(r.r==="form")return box("u","Almost!",[FORM[r.why]]);
      box("n","Not yet",[wl||(F?r.h:trap?trap[1]:r.why==="more"?"These numbers are right, but there are more.":q.hint),"Change your work and check again."]);
      if(o.ai&&!wl&&!F&&lines.length){const p=$(".fb p",f),say=!trap&&p,own=p.innerHTML;if(say)p.textContent="Reading your working…";
        o.ai({lines,t}).catch(()=>null).then(h=>{if(h&&h.cause){err(h.cause);if(fin&&o.late)o.late(R)}if(say){if(h&&h.hint)me.h=h.hint;p.innerHTML=h&&h.hint?esc(h.hint):own}})}return}
    if(r.r==="unit"&&!F)return end(false,"The number is right, but not the unit",[({missing:"You did not write the unit.",wrong:"This unit is wrong.",extra:"This answer is a number of things. It does not need this unit.",ampm:"You did not write a.m. or p.m."}[r.why])+" In a test, you lose half a mark."]);
    end(false,F&&r.r==="unit"&&q.form.type==="grid"?"The shape is right, but not the labels":"Not correct yet",["Read the steps below. You will see this question again later."])};
  return {steps,reveal(){if(!fin){tr=2;end(false,"Answer",[])}}};
};
})();
