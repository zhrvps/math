/* Answers that are not one typed line: tick tables, several boxes, choose a word, drawing on a grid, shading squares, bar or line graphs.
   FORMS[type](el, form, pics) draws it and returns
     get()   {miss:"..."} or {r:"yes"|"unit"|"no", h:hint, text:what he did}
     lock()  no more changes; shows the right answer in green
   The page marks everything itself. Every correct drawing is right, not only the one in the answer. */
(function(){
const F=window.FORMS={},esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),$=(s,e)=>e.querySelector(s);
const BL="#1d4ed8",GR="#1E7F47",OR="#f59e0b";
const btn=(t,a)=>`<button type="button" class="btn g s" ${a}>${t}</button>`;
/* A tap with a finger, without the double-tap zoom of the iPad. fn gets {clientX, clientY, target}; the mouse uses click. */
const tap=(el,fn)=>{let p=null;el.addEventListener("touchstart",e=>{const t=e.touches[0];p=e.touches.length===1?[t.clientX,t.clientY,e.target]:null},{passive:true});
  el.addEventListener("touchend",e=>{const t=e.changedTouches[0];if(!p)return;const far=Math.hypot(t.clientX-p[0],t.clientY-p[1])>14,q=p[2];p=null;if(far)return;e.preventDefault();fn({clientX:t.clientX,clientY:t.clientY,target:q})},{passive:false});el.addEventListener("click",fn)};
/* ---- True / False / Not possible to tell ---- */
F.tick=(el,f)=>{const v=f.rows.map(()=>-1);let off=0;
  el.innerHTML=`<table class="tick"><thead><tr><th></th>${f.cols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${f.rows.map((r,i)=>`<tr><td>${PRETTY(r)}</td>${f.cols.map((c,j)=>`<td><button type="button" data-i="${i}" data-j="${j}" aria-pressed="false" aria-label="${esc(c)}"></button></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  el.onclick=e=>{const b=e.target.closest("button");if(!b||off)return;const i=+b.dataset.i,j=+b.dataset.j;v[i]=v[i]===j?-1:j;el.querySelectorAll(`[data-i="${i}"]`).forEach(x=>{const on=+x.dataset.j===v[i];x.setAttribute("aria-pressed",on);x.textContent=on?"✓":"";x.classList.remove("w")})};
  return {get(){if(v.includes(-1))return {miss:"Put one tick in every row."};const no=v.map((x,i)=>x===f.ok[i]?-1:i).filter(i=>i>=0);
      return {r:no.length?"no":"yes",h:no.length===1?"One row is not right yet. Check each sentence again. Can you prove it with the numbers?":`${no.length} rows are not right yet. Check each sentence again. Can you prove it with the numbers?`,text:v.map((x,i)=>`${i+1}. ${f.cols[x]}`).join("; ")}},
    lock(){off=1;el.querySelectorAll("button").forEach(b=>{b.disabled=true;const i=+b.dataset.i,j=+b.dataset.j;if(j===f.ok[i]){b.textContent="✓";b.classList.add("y")}else if(j===v[i])b.classList.add("w")});
      if(f.why)[...el.querySelectorAll("tbody tr")].forEach((r,i)=>r.firstChild.insertAdjacentHTML("beforeend",`<small>${PRETTY(f.why[i])}</small>`))}}};
/* ---- several answers ---- */
F.boxes=(el,f)=>{el.innerHTML=`<div class="boxes">${f.items.map((x,i)=>`<label><span>${PRETTY(x.label)}</span><input class="a" data-i="${i}" type="text" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`).join("")}</div>`;const I=[...el.querySelectorAll("input")];
  return {get(){const e=I.find(x=>!x.value.trim());if(e){e.focus();return {miss:"Fill in every box."}}
      if(f.product){const p=I.map(x=>MATHS.judge({v:f.product.v,u:f.product.u},x.value)),n=I.map(x=>parseFloat(MATHS.norm(x.value).replace(/[^\d.\/ ]/g,""))),un=I.map(x=>MATHS.unitOf(x.value.replace(/[\d.\s,\/]/g,"")||"?"));const ok=Math.abs(n.reduce((a,b)=>a*b,1)-f.product.v)<1e-6;if(ok&&f.product.not&&f.product.not.slice().sort().join()===n.slice().sort().join())return {r:"no",h:f.product.noth,text:I.map((x,i)=>`${f.items[i].label}: ${x.value}`).join("; ")};
        return {r:ok?un.every(u=>u===f.product.u)?"yes":"unit":"no",h:ok?"":f.product.h,text:I.map((x,i)=>`${f.items[i].label}: ${x.value}`).join("; ")}}
      const R=I.map((x,i)=>MATHS.judge(f.items[i].a,x.value)),bad=R.findIndex(r=>r.r==="unread");if(bad>=0){I[bad].focus();return {miss:"I cannot read this answer. Type a number, for example 12 or 1 1/2."}}
      I.forEach((x,i)=>x.classList.toggle("bad",R[i].r!=="yes"));const no=R.filter(r=>r.r==="no").length;return {r:no?"no":R.every(r=>r.r==="yes")?"yes":"unit",h:"The box with the red line is not right yet.",text:I.map((x,i)=>`${f.items[i].label}: ${x.value}`).join("; ")}},
    lock(){I.forEach((x,i)=>{x.disabled=true;x.classList.remove("bad");if(f.items[i].show)x.parentNode.insertAdjacentHTML("beforeend",`<b class="rt">${PRETTY(f.items[i].show)}</b>`)})}}};
/* ---- choose a word ---- */
F.choose=(el,f)=>{const v=f.items.map(()=>-1);let off=0;el.innerHTML=f.items.map((x,i)=>`<div class="cho"><span>${PRETTY(x.t)}</span> ${x.o.map((o,j)=>`<button type="button" class="btn g s" data-i="${i}" data-j="${j}" aria-pressed="false">${esc(o)}</button>`).join("")}${x.t2?` <span>${PRETTY(x.t2)}</span>`:""}</div>`).join("");
  el.onclick=e=>{const b=e.target.closest("button");if(!b||off)return;v[+b.dataset.i]=+b.dataset.j;el.querySelectorAll(`[data-i="${b.dataset.i}"]`).forEach(x=>x.setAttribute("aria-pressed",x===b))};
  return {get(){if(v.includes(-1))return {miss:"Choose one word for every blank."};const no=v.filter((x,i)=>x!==f.items[i].ok).length;return {r:no?"no":"yes",h:`${no} of ${v.length} ${no>1?"are":"is"} not right yet.`,text:v.map((x,i)=>f.items[i].o[x]).join("; ")}},
    lock(){off=1;el.querySelectorAll("button").forEach(b=>{b.disabled=true;if(+b.dataset.j===f.items[+b.dataset.i].ok)b.classList.add("y")})}}};
/* ---- drawing with a ruler on a grid ----
   f: pic (picture + points n) or nx,ny (the page draws the grid); at:{A:[x,y]} printed points; lines:["AB"] printed lines that the page must draw; need:["C","D"] new corners;
   edges:["BC","CD","DA"] lines that he must draw; conds:[[kind,...,hint]]; ans:{C:[x,y]} one right answer
   kinds: ["perp","ABC"] ["par","AB","CD"] ["eq","AB","CD",k] |AB|=k|CD| ["len","AB",n] ["perim","PQRS",n] ["area","DEFG",n] ["apart","PQRS","ABC"] shapes do not overlap */
F.grid=(el,f,pics)=>{const G=f.pic?pics[f.pic]:null,U=60,M=34,W=G?G.w:f.nx*U+2*M,H=G?G.h:f.ny*U+2*M,N=G?G.n:Array.from({length:f.ny+1},(_,j)=>Array.from({length:f.nx+1},(_,i)=>[M+i*U,M+j*U]));
  const cell=Math.hypot(N[0][1][0]-N[0][0][0],N[0][1][1]-N[0][0][1]),K=cell/60,fs=Math.round(30*K);let D=[],tool="line",from=null,to=null,off=false,good=false,press=null;
  const pt=([i,j])=>N[j][i],eq=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1],near=(x,y)=>{let b=null,d=cell*.7;N.forEach((r,j)=>r.forEach((p,i)=>{const e=Math.hypot(p[0]-x,p[1]-y);if(e<d){d=e;b=[i,j]}}));return b};
  el.innerHTML=`<div class="draw"><p class="sub"><b>Line:</b> tap one end, then tap the other end. Or drag from one end to the other. <b>Label:</b> choose a letter, then tap the corner. You can slide your finger: the orange lines show the point.</p><div class="row">${btn("Line",'data-t="line" aria-pressed="true"')}${f.need.map(l=>btn(l,`data-t="${l}" aria-pressed="false"`)).join("")}</div><div data-s class="pen1"></div><div class="row">${btn("Undo","data-u")}${btn("Clear","data-c")}</div></div>`;
  const box=$("[data-s]",el),L=(a,b,c,w)=>`<path d="M${pt(a)}L${pt(b)}" stroke="${c}" stroke-width="${w*K}" stroke-linecap="round"/>`,T=(p,t,c,dx,dy)=>`<text x="${pt(p)[0]+dx*K}" y="${pt(p)[1]+dy*K}" font-size="${fs}" font-family="Arial" fill="${c}">${t}</text>`,g=(k)=>f.at[k]||(f.ans||{})[k];
  const base=()=>{let s="";if(G)s+=`<image href="${G.src}" width="${W}" height="${H}"/>`;
    else{for(let i=0;i<=f.nx;i++)s+=f.dots?"":`<path d="M${pt([i,0])}L${pt([i,f.ny])}" stroke="#9aa3b5" stroke-width="1.5"/>`;for(let j=0;j<=f.ny;j++)s+=f.dots?"":`<path d="M${pt([0,j])}L${pt([f.nx,j])}" stroke="#9aa3b5" stroke-width="1.5"/>`;if(f.dots)N.forEach(r=>r.forEach(p=>s+=`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#444"/>`))}
    (f.lines||[]).forEach(e=>s+=L(f.at[e[0]],f.at[e[1]],"#111",3.5));(f.names||(G?[]:Object.keys(f.at))).forEach(k=>s+=T(f.at[k],k,"#111",...((f.off||{})[k]||[8,-10])));return s};
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grid for your drawing"><g>${base()}</g><g></g></svg>`;const top=box.firstChild.lastChild;
  const draw=()=>{let s="";if(press){const q=pt(to||press);s+=`<path d="M${q[0]},0V${H}M0,${q[1]}H${W}" stroke="${OR}" stroke-width="${2.5*K}" stroke-opacity=".75"/>`}
    if(good)f.edges.forEach(e=>s+=L(g(e[0]),g(e[1]),"#7fd3a0",9)),f.need.forEach(k=>s+=T(f.ans[k],k,GR,8,-10));
    for(const d of D)s+=d.l?T(d.at,d.l,BL,-26,good?26:28):L(d.a,d.b,BL,3.5);
    if(from){const c=(p)=>`<circle cx="${pt(p)[0]}" cy="${pt(p)[1]}" r="${11*K}" fill="${OR}"/>`;s+=c(from);if(to&&!eq(from,to))s+=L(from,to,OR,3.5)+c(to)}if(press&&tool!=="line")s+=T(press,tool,OR,-26,28);top.innerHTML=s};
  const at=e=>{const r=box.firstChild.getBoundingClientRect();return near((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H)},add=(a,b)=>{if(!D.some(d=>d.a&&((eq(d.a,a)&&eq(d.b,b))||(eq(d.a,b)&&eq(d.b,a)))))D.push({a,b})};
  /* press = the point under the finger. First tap: one end (from). Second tap: the other end, fixed when the finger leaves. Tap the first end again to take it away. */
  let second=false;box.addEventListener("touchstart",e=>{if(!off)e.preventDefault()},{passive:false});
  box.onpointerdown=e=>{if(off||e.isPrimary===false)return;const p=at(e);if(!p)return;try{box.setPointerCapture(e.pointerId)}catch(_){}press=p;if(tool==="line"){second=!!from;if(second)to=p;else{from=p;to=null}}draw()};
  box.onpointermove=e=>{if(off||!press||e.isPrimary===false)return;const p=at(e);if(!p)return;press=p;if(tool==="line")to=p;draw()};
  box.onpointerup=e=>{if(off||!press||e.isPrimary===false)return;const p=press;press=null;if(tool!=="line"){D=D.filter(d=>!d.l||(d.l!==tool&&!eq(d.at,p)));D.push({l:tool,at:p})}else if(to&&!eq(to,from)){add(from,to);from=to=null}else{if(second)from=null;to=null}draw()};
  box.onpointercancel=()=>{press=to=null;if(!second)from=null;draw()};
  el.onclick=e=>{const b=e.target.closest("button");if(!b||off)return;if(b.dataset.t){tool=b.dataset.t;from=to=null;el.querySelectorAll("[data-t]").forEach(x=>x.setAttribute("aria-pressed",x===b))}else{if("u" in b.dataset){if(from)from=to=null;else D.pop()}else{D=[];from=to=null}}draw()};draw();
  const API={load(d){D=d;draw()},lock(){off=true;good=!!f.ans;draw();el.querySelectorAll("button").forEach(b=>b.disabled=true)},get(){const S=D.filter(d=>d.a);if(!S.length)return {miss:"Draw the lines first."};
      const text="Lines: "+S.map(d=>`(${d.a})–(${d.b})`).join(", ")+"; labels: "+(D.filter(d=>d.l).map(d=>`${d.l} (${d.at})`).join(", ")||"none"),lab={};D.forEach(d=>{if(d.l)lab[d.l]=d.at});
      const ends=[];S.forEach(d=>[d.a,d.b].forEach(p=>{if(!ends.some(q=>eq(p,q))&&!Object.values(f.at).some(q=>eq(p,q)))ends.push(p)}));
      const on=(p,a,b)=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))<1e-9&&p[0]>=Math.min(a[0],b[0])-1e-9&&p[0]<=Math.max(a[0],b[0])+1e-9&&p[1]>=Math.min(a[1],b[1])-1e-9&&p[1]<=Math.max(a[1],b[1])+1e-9;
      const test=P=>{const p=k=>P[k],vec=(a,b)=>[p(b)[0]-p(a)[0],p(b)[1]-p(a)[1]],len=s=>Math.hypot(...vec(s[0],s[1])),poly=s=>[...s].map(p),ar=q=>q.reduce((a,[x,y],i)=>{const [u,v]=q[(i+1)%q.length];return a+x*v-u*y},0)/2;
        const pre=(f.lines||[]).concat(f.printed||[]).map(e=>[p(e[0]),p(e[1])]),cov=(a,b)=>{const n=24;for(let i=0;i<=n;i++){const q=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];if(!S.some(d=>on(q,d.a,d.b))&&!pre.some(d=>on(q,d[0],d[1])))return false}return true};
        for(const e of f.edges)if(!cov(p(e[0]),p(e[1])))return [0,`The shape is not complete yet. Is there a line for every side?`];
        if(S.some(d=>!f.edges.some(e=>on(d.a,p(e[0]),p(e[1]))&&on(d.b,p(e[0]),p(e[1])))&&!pre.some(q=>on(d.a,q[0],q[1])&&on(d.b,q[0],q[1]))))return [1,"There is an extra line. Take it away and check your shape again."];
        let sc=2;for(const c of f.conds){const h=c[c.length-1],k=c[0];let ok=true;
          if(k==="perp"){const u=vec(c[1][1],c[1][0]),v=vec(c[1][1],c[1][2]);ok=u[0]*v[0]+u[1]*v[1]===0&&(u[0]||u[1])&&(v[0]||v[1])}
          if(k==="par"){const u=vec(...c[1]),v=vec(...c[2]);ok=u[0]*v[1]-u[1]*v[0]===0}
          if(k==="same"){const u=vec(...c[1]),v=vec(...c[2]);ok=u[0]===v[0]&&u[1]===v[1]}
          if(k==="eq")ok=Math.abs(len(c[1])-c[3]*len(c[2]))<1e-6;if(k==="len")ok=Math.abs(len(c[1])-c[2])<1e-6;
          if(k==="perim"){const q=c[1];ok=Math.abs([...q].reduce((a,x,i)=>a+len(x+q[(i+1)%q.length]),0)-c[2])<1e-6}
          if(k==="area")ok=Math.abs(Math.abs(ar(poly(c[1])))-c[2])<1e-9;
          if(k==="notpar"){const u=vec(...c[1]),v=vec(...c[2]);ok=u[0]*v[1]-u[1]*v[0]!==0}
          if(k==="apart"){const A=poly(c[1]),B=poly(c[2]),sep=(X,Y)=>X.some((a,i)=>{const b=X[(i+1)%X.length],n=[b[1]-a[1],a[0]-b[0]],s=q=>n[0]*(q[0]-a[0])+n[1]*(q[1]-a[1]),x=X.map(s),y=Y.map(s);return Math.max(...x)<=Math.min(...y)+1e-9||Math.max(...y)<=Math.min(...x)+1e-9});ok=sep(A,B)||sep(B,A)}
          if(!ok)return [sc,h];sc++}return [99]};
      const perm=(ks,ps)=>!ks.length?[{}]:ps.flatMap((q,i)=>perm(ks.slice(1),ps.filter((_,j)=>j!==i)).map(r=>({...r,[ks[0]]:q})));
      const full=f.need.every(k=>lab[k]);if(full){const r=test({...f.at,...lab});if(r[0]===99)return {r:"yes",text};const any=perm(f.need,ends.slice(0,6)).some(P=>test({...f.at,...P})[0]===99);return any?{r:"unit",h:"The shape is right. Look at your letters again: are they at the correct corners?",text}:{r:"no",h:r[1],text}}
      if(ends.length<f.need.length)return {r:"no",h:"The shape is not complete yet. Is there a line for every side?",text};
      let best=[-1];for(const P of perm(f.need,ends.slice(0,6))){const r=test({...f.at,...P});if(r[0]>best[0])best=r}
      return best[0]===99?{r:"unit",h:"The shape is right. Read the question again: did you do everything it asks for?",text}:{r:"no",h:best[1],text}}};return API};
/* ---- shade squares: symmetry, views of a solid ---- f.grids:[{label,nx,ny,on:[[x,y]] printed,line:[x1,y1,x2,y2] line of symmetry,ok:[[x,y]],any:1 = anywhere on the grid}] */
F.cells=(el,f)=>{const S=f.grids.map(()=>new Set());let off=false,good=false;const U=56,k=(x,y)=>x+","+y;
  el.innerHTML=`<div class="draw"><p class="sub">Tap a square to shade it. Tap it again to clear it.</p><div class="cg">${f.grids.map((g,i)=>`<figure><div data-g="${i}"></div>${g.label?`<figcaption>${esc(g.label)}</figcaption>`:""}</figure>`).join("")}</div></div>`;
  const draw=()=>f.grids.forEach((g,i)=>{let s=`<svg style="cursor:pointer;max-width:${g.nx*U+8}px" viewBox="-4 -4 ${g.nx*U+8} ${g.ny*U+8}" role="img" aria-label="${esc(g.label||"Square grid")}">`;for(let y=0;y<g.ny;y++)for(let x=0;x<g.nx;x++){const pr=(g.on||[]).some(c=>c[0]===x&&c[1]===y),me=S[i].has(k(x,y)),rt=good&&g.ok.some(c=>c[0]===x&&c[1]===y);s+=`<rect data-x="${x}" data-y="${y}" x="${x*U}" y="${y*U}" width="${U}" height="${U}" fill="${pr?"#8a94a6":me?"#9db7ff":"#fff"}" stroke="${"#444"}" stroke-width="1.5"/>`;if(rt)s+=`<circle cx="${x*U+U/2}" cy="${y*U+U/2}" r="9" fill="${GR}" pointer-events="none"/>`}
    if(g.line)s+=`<path d="M${g.line[0]*U},${g.line[1]*U}L${g.line[2]*U},${g.line[3]*U}" stroke="#c81e2c" stroke-width="4" stroke-dasharray="10 6" pointer-events="none"/>`;$(`[data-g="${i}"]`,el).innerHTML=s+"</svg>"});draw();
  tap(el,e=>{const r=e.target.closest("rect");if(!r||off)return;const i=+r.closest("[data-g]").dataset.g,x=+r.dataset.x,y=+r.dataset.y;if((f.grids[i].on||[]).some(c=>c[0]===x&&c[1]===y))return;const q=k(x,y);const on=!S[i].has(q);on?S[i].add(q):S[i].delete(q);r.setAttribute("fill",on?"#9db7ff":"#fff")});
  const nz=a=>{if(!a.length)return "";const mx=Math.min(...a.map(c=>c[0])),my=Math.min(...a.map(c=>c[1]));return a.map(c=>k(c[0]-mx,c[1]-my)).sort().join(" ")};
  return {get(){const V=S.map(s=>[...s].map(q=>q.split(",").map(Number)));if(V.some(v=>!v.length))return {miss:f.grids.length>1?"Shade squares in every grid first.":"Shade the squares first."};
      const ok=f.grids.map((g,i)=>g.any?nz(V[i])===nz(g.ok):V[i].map(c=>k(...c)).sort().join(" ")===g.ok.map(c=>k(...c)).sort().join(" ")),b=ok.indexOf(false);
      return {r:b<0?"yes":"no",h:b<0?"":(f.grids[b].h||f.h||"")+(f.grids.length>1&&ok.includes(true)?" The other grid is right.":""),text:V.map((v,i)=>(f.grids[i].label||"Shaded")+": "+v.map(c=>`(${c})`).join(" ")).join("; ")}},
    lock(){off=good=true;draw()}}};
/* ---- complete a bar graph or a line graph ---- f:{style:"bar"|"line",cats,max,step,big,given:[number|null],ok:[...],ylabel,xlabel} */
F.graph=(el,f)=>{const v=f.given.slice();let off=false,good=false;const W=600,H=380,L=78,R=14,T=16,B=62,n=f.cats.length,cw=(W-L-R)/n,X=i=>L+cw*(i+.5),Y=y=>H-B-y/f.max*(H-T-B);
  el.innerHTML=`<div class="draw"><p class="sub">${f.style==="line"?"Tap above each name to put the missing point.":"Tap the height of each missing bar."} Tap again to change it.</p><div data-s></div></div>`;const box=$("[data-s]",el);
  const draw=()=>{let s=`<svg style="cursor:pointer" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph to complete">`;for(let y=0;y<=f.max;y+=f.step){const b=y%f.big===0;s+=`<path d="M${L},${Y(y)}H${W-R}" stroke="${b?"#7b8497":"#d5dae4"}" stroke-width="${b?1.5:1}"/>`;if(b)s+=`<text x="${L-8}" y="${Y(y)+6}" font-size="17" text-anchor="end" fill="#111">${y}</text>`}
    const V=good?f.ok:v;f.cats.forEach((c,i)=>{s+=`<text x="${X(i)}" y="${H-B+22}" font-size="16" text-anchor="middle" fill="#111">${esc(c)}</text>`;const g=f.given[i]!==null;if(f.style==="bar"){if(v[i]!==null)s+=`<rect x="${X(i)-cw*.3}" y="${Y(v[i])}" width="${cw*.6}" height="${Y(0)-Y(v[i])}" fill="${g?"#6b7488":"#6f95ff"}"/>`;if(good&&!g)s+=`<rect x="${X(i)-cw*.3}" y="${Y(f.ok[i])}" width="${cw*.6}" height="${Y(0)-Y(f.ok[i])}" fill="none" stroke="${GR}" stroke-width="4"/>`}});
    if(f.style==="line"){const P=(a,c,w)=>{for(let i=1;i<n;i++)if(a[i]!==null&&a[i-1]!==null)s+=`<path d="M${X(i-1)},${Y(a[i-1])}L${X(i)},${Y(a[i])}" stroke="${c}" stroke-width="${w}"/>`;a.forEach((y,i)=>{if(y!==null)s+=`<circle cx="${X(i)}" cy="${Y(y)}" r="6" fill="${c}"/>`})};if(good)P(f.ok,"#7fd3a0",8);P(v,BL,3)}
    s+=`<path d="M${L},${T}V${Y(0)}H${W-R}" fill="none" stroke="#111" stroke-width="2"/><text transform="translate(18 ${(H-B+T)/2}) rotate(-90)" font-size="16" text-anchor="middle" fill="#111">${esc(f.ylabel)}</text><text x="${(W+L)/2}" y="${H-12}" font-size="16" text-anchor="middle" fill="#111">${esc(f.xlabel||"")}</text>`;box.innerHTML=s+"</svg>"};draw();
  tap(box,e=>{if(off)return;const r=box.firstChild.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H,i=Math.floor((x-L)/cw);if(i<0||i>=n||f.given[i]!==null)return;v[i]=Math.max(0,Math.min(f.max,Math.round((H-B-y)/(H-T-B)*f.max/f.step)*f.step));draw()});
  return {get(){if(v.includes(null))return {miss:"The graph is not complete yet."};const no=v.map((x,i)=>x===f.ok[i]?-1:i).filter(i=>i>=0);return {r:no.length?"no":"yes",h:f.h||`Check ${no.map(i=>f.cats[i]).join(" and ")} again.`,text:v.map((x,i)=>f.given[i]===null?`${f.cats[i]} ${x}`:"").filter(Boolean).join("; ")}},lock(){off=good=true;draw()}}};
})();
