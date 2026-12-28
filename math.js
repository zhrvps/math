/* Reads what the child types. MATHS.line(text) checks one line of working; MATHS.judge(spec,text) marks a final answer.
   No AI here. When a line cannot be read for sure it is a "note": it is kept, and it is never called wrong. */
(function(root){
const U={mm:["len",.1],cm:["len",1],m:["len",100],km:["len",1e5],mg:["mass",.001],g:["mass",1],kg:["mass",1000],ml:["vol",1],"ℓ":["vol",1000],
  s:["time",1],min:["time",60],h:["time",3600],day:["day",1],"mm²":["area",.01],"cm²":["area",1],"m²":["area",1e4],"km²":["area",1e10],"mm³":["vol",.001],"cm³":["vol",1],"m³":["vol",1e6],"°":["ang",1],"%":["pct",.01],"$":["money",1],"¢":["money",.01]};
const NAME={mms:"mm",millimetre:"mm",cms:"cm",centimetre:"cm",centimeter:"cm",ms:null,metre:"m",meter:"m",kms:"km",kilometre:"km",kilometer:"km",gram:"g",gm:"g",gms:"g",kgs:"kg",kilogram:"kg",mls:"ml",millilitre:"ml",milliliter:"ml",l:"ℓ","ℓ":"ℓ",litre:"ℓ",liter:"ℓ",
  sec:"s",second:"s",secs:"s",mins:"min",minute:"min",hr:"h",hrs:"h",hour:"h",deg:"°",degree:"°",percent:"%",cent:"¢",dollar:"$",day:"day",sqcm:"cm²",sqm:"m²",sqkm:"km²",cusm:"m³",cucm:"cm³"};
const unitOf=w=>{let k=w.toLowerCase().replace(/\^/g,"").replace(/[.\s]/g,"");k=k.replace(/^(mm|cm|m|km)2$/,"$1²").replace(/^(mm|cm|m|km)3$/,"$1³");if(U[k])return k;if(k in NAME)return NAME[k];if(k.length>3&&k.endsWith("s")&&k.slice(0,-1) in NAME)return NAME[k.slice(0,-1)];return null};
const norm=t=>String(t).replace(/[\u00a0\u2009\u202f]/g," ").replace(/[−–—]/g,"-").replace(/[✕✖*·]/g,"×").replace(/[’‘]/g,"'").replace(/½/g," 1/2").replace(/¼/g," 1/4").replace(/¾/g," 3/4").replace(/⁄/g,"/").replace(/(^|[^a-z])pi\b/gi,"$1π").replace(/\^\s*2\b/g,"²").replace(/\^\s*3\b/g,"³").replace(/\bsq(?:uare)?\.?\s*(cm|km|m)\b/gi,(_,u)=>u.toLowerCase()+"²").replace(/\bcu(?:bic)?\.?\s*(cm|m)\b/gi,(_,u)=>u.toLowerCase()+"³")
  .replace(/([\d)²³%°¢π]|[a-zA-Z²³]\s)\s*[xX]\s*(?=[\d(√$π.])/g,"$1×").replace(/\b(?:sqrt|square root of|root of|root)\b/gi,"√").replace(/\bangle\s+(?=[A-Za-z]{1,3}\b)/gi,"∠").replace(/[º˚]/g,"°").replace(/(\d)\s?o\b/g,"$1°").replace(/\s+\/\s+/g," ÷ ").replace(/([)a-z%°²³])\s+\/\s*(?=[\d(])/gi,"$1 ÷ ");
const NUM=String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?: \d{3})+(?![\d/]|\s*\/)(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+`;
const toN=s=>parseFloat(s.replace(/[ ,]/g,""));
function lex(s){const T=[];const re=new RegExp(`(${NUM})|([a-zA-Z¢ℓ°%]+[²³]?(?:'[a-z]+)?|[∠△]\\s*[A-Za-z]+)|([-+×÷/()√π$²³:])|(\\s+)|(.)`,"gy");let m;
  while((m=re.exec(s))){if(m[1])T.push({t:"n",v:toN(m[1]),raw:m[1],at:m.index});else if(m[2]){let w=m[2];
      if(/^(mm|cm|km|m)$/i.test(w)&&/[23]/.test(s[re.lastIndex]||"")&&!/[\d./]/.test(s[re.lastIndex+1]||"")){w+=s[re.lastIndex];re.lastIndex++}
      const u=/^[∠△]/.test(w)?null:unitOf(w);T.push(u?{t:"u",u,raw:w}:w.toLowerCase()==="of"?{t:"×"}:{t:"w",raw:w})}
    else if(m[3])T.push({t:m[3]});else if(m[5])T.push({t:"?"})}
  return T}
/* value of one side of an equation, or null. mode.u: use the size of the units; mode.pi: value of π */
function evalSide(s,mode){const T=lex(s);let i=0;const info={units:0,one:0,words:0,plain:0};const F={};
  const fail=()=>{throw F};const pk=()=>T[i]&&T[i].t;
  const atom=()=>{const k=T[i];if(!k)fail();if(k.t==="n"){i++;return {v:k.v,int:/^\d+$/.test(k.raw)}}if(k.t==="π"){i++;return {v:mode.pi}}
    if(k.t==="("){i++;const v=sum();if(pk()!==")")fail();i++;return {v}}if(k.t==="√"){i++;const a=atom();return {v:Math.sqrt(a.v)}}if(k.t==="$"){i++;info.units++;const a=tight();return {v:a.v,money:1}}fail()};
  const tight=()=>{let a=atom();while(pk()==="²"||pk()==="³"){a={v:a.v**(pk()==="²"?2:3)};i++}
    while(pk()==="/"){i++;const b=atom();a={v:a.v/b.v,fr:a.int&&b.int&&a.v<b.v}}return a};
  const quant=()=>{let a=tight();if(a.int&&pk()==="n"){const j=i,b=tight();if(b.fr)a={v:a.v+b.v};else{i=j;fail()}}
    if(pk()==="u"){const k=T[i++],[d,f]=U[k.u];info.units++;if(/^[a-zA-Z]$/.test(k.raw))info.one++;return {v:mode.u?a.v*f:a.v,d,f}}
    if(pk()==="w"){while(pk()==="w")i++;info.words++;return {v:a.v}}if(!a.money)info.plain++;return a};
  const comp=()=>{let a=quant();while(a.d&&pk()==="n"){const j=i,b=quant();if(b.d===a.d&&b.f<a.f)a={v:a.v+b.v,d:a.d,f:b.f};else{i=j;fail()}}return a};
  const prod=()=>{let v=comp().v;for(;;){const k=pk();if(k==="×"){i++;v*=comp().v}else if(k==="÷"){i++;v/=comp().v}else if(k==="("){v*=comp().v}else if(k==="π"||k==="√"){v*=comp().v}else return v}};
  const sum=()=>{let g=1;if(pk()==="-"){i++;g=-1}let v=g*prod();for(;;){const k=pk();if(k==="+"){i++;v+=prod()}else if(k==="-"){i++;v-=prod()}else return v}};
  try{const v=sum();if(i<T.length||!isFinite(v))return null;return {v,...info}}catch(e){if(e===F)return null;throw e}}
const PIS=[3.14,22/7,Math.PI];
function side(s){s=s.trim().replace(/^[?∴]+|[.;,]+$/g,"").trim();if(!s||/\d\/\d+\/\d/.test(s))return null;
  if(/\d[.:]?\d*\s*[ap]\.?\s?m\b/i.test(s)||/\d:\d\d\b.*\b(h|min|hr|s)\b/i.test(s))return null;                              /* clock times */
  if(/\b(min|mins|h|hr|hrs|hour|hours|minutes?)\b/i.test(s)&&/(^|[-+(])\s*\d{4}(?!\s*[a-zA-Z\d])|\b\d\d \d\d\b/.test(s))return null;
  let m=s.match(/^(?:\d+(?:st|nd|rd|th)\b|[^:\d]*[a-zA-Z])[^:]*:\s*(.+)$/);if(m)s=m[1];
  m=s.match(new RegExp(`^(.*?\\+)?\\s*(?:\\.\\.+|…)\\s*\\+\\s*(.+)$`));                                                              /* 1 + 2 + 3 + ... + 30 */
  if(m){const a=(m[1]||"").split("+").map(x=>x.trim()).filter(Boolean).map(Number),z=m[2].split("+").map(x=>Number(x.trim())),d=a[1]-a[0],e=z[z.length-1];
    if(a.length<2||a.concat(z).some(isNaN)||!d||a.some((x,i)=>i&&x-a[i-1]!==d)||z.some((x,i)=>i&&x-z[i-1]!==d)||(e-a[0])%d)return null;const n=(e-a[0])/d+1;return {vals:[n*(a[0]+e)/2],units:0,one:0,words:0}}
  m=s.match(/^(\d+)\s*[Rr]\s*(\d+)$/);if(m)return {q:+m[1],r:+m[2]};
  if(s.includes(":")){const p=s.split(":").map(x=>evalSide(x,{u:1,pi:3.14}));return p.some(x=>!x)||p.some(x=>x.words)?null:{ratio:p.map(x=>x.v)}}
  if(!/\d|π/.test(s))return null;
  const all=[];let inf=null;for(const pi of /π/.test(norm(s))?PIS:[3.14])for(const u of [1,0]){const r=evalSide(s,{u,pi});if(!r)return null;all.push([u,r.v]);inf=r}
  const d=norm(s).match(/^\D*(\d[\d ,]*)(?:\.(\d+))?\D*$/);
  return {vals:all.map(x=>x[1]),modes:all,dp:d?(d[2]||"").length:null,single:!!d,units:inf.units,one:inf.one,words:inf.words,text:s}}
const close=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
function same(a,b,approx){
  if(a.q!==undefined||b.q!==undefined){if(b.q===undefined){const t=a;a=b;b=t}if(a.q!==undefined)return a.q===b.q&&a.r===b.r?"yes":"no";
    const m=norm(a.text||"").match(/^(.*)[÷/]\s*\(?(\d+(?:\.\d+)?)\)?\s*$/);if(!m)return "skip";const top=evalSide(m[1],{u:0,pi:3.14});return !top?"skip":close(top.v,b.q*+m[2]+b.r)&&b.r<+m[2]?"yes":close(top.v,b.q*+m[2]+b.r)?"yes":"no"}
  if(a.ratio||b.ratio){if(a.ratio&&b.ratio){if(a.ratio.length!==b.ratio.length)return "skip";return a.ratio.every((x,i)=>close(x*b.ratio[0],b.ratio[i]*a.ratio[0]))?"yes":"no"}
    const r=(a.ratio||b.ratio),o=a.ratio?b:a;return r.length===2&&o.vals.some(v=>close(v,r[0]/r[1]))?"yes":"skip"}
  for(const x of a.vals)for(const y of b.vals)if(close(x,y))return "yes";
  for(const [p,q] of [[a,b],[b,a]])if(q.single&&(q.dp>0||approx))for(const x of p.vals)for(const y of q.vals)if(Math.abs(x-y)<=.5*10**-q.dp+1e-9)return "yes";
  if(a.words||b.words)return "skip";
  if((a.one&&!b.units)||(b.one&&!a.units))return "skip";      /* 3m = 765: here m can be a letter for a number */
  return "no"}
/* 24-hour clock: "18 30 + 1 h 20 min = 19 50", or several steps in one line */
const CL=/^(\d{2})[ :.]?(\d{2})$/,DU=/^(?:(\d+)\s*(?:h|hr|hrs|hours?))?\s*(?:(\d+)\s*(?:m|min|mins|minutes?))?$/i;
function clock(t){const b=t.replace(/^[^=]*?[a-z][^=]*?:\s*(?=\d)/i,"").split("=").map(x=>x.trim());if(b.length<2)return null;const v=[];let dur=0;
  for(const x of b){const p=x.split(/\s*([+-])\s*/),c=p[0].match(CL);if(!c||+c[1]>24||+c[2]>59)return null;let m=c[1]*60+ +c[2];
    for(let i=1;i<p.length;i+=2){const d=p[i+1].match(DU);if(!d||!p[i+1]||(!d[1]&&!d[2]))return null;dur++;m+=(p[i]==="+"?1:-1)*((d[1]||0)*60+ +(d[2]||0))}v.push([((m%1440)+1440)%1440,x])}
  if(!dur)return null;for(let i=1;i<v.length;i++)if(v[i][0]!==v[i-1][0])return {r:"bad",a:v[i-1][1],b:v[i][1]};return {r:"ok"}}
/* one line: ok (every "=" is true), bad (one "=" is false), note (nothing to check) */
function line(text){let seen=0;
  for(const part of norm(text).split(/→|->|=>|⇒|;/)){const k=clock(part.trim());if(k){if(k.r==="bad")return k;seen++;continue}const bits=part.split(/(≈|=)/),S=[];for(let i=0;i<bits.length;i+=2)S.push({s:side(bits[i]),t:bits[i].trim(),ap:bits[i-1]==="≈"});
    let last=null;for(const x of S){if(!x.s)continue;if(last){const r=same(last.s,x.s,x.ap);if(r==="no")return {r:"bad",a:last.t,b:x.t};if(r==="yes")seen++}last=x}}
  return {r:seen?"ok":"note"}}
/* ---- final answers ---- */
function read(text){let t=norm(text).trim().replace(/\s*÷\s*/g,"/").replace(/^ans(wer)?\s*[:.]?\s*/i,"").replace(/[.;]+$/,m=>m===";"?"":m).trim();if(t.includes("="))t=t.slice(t.lastIndexOf("=")+1).trim();return t}
function qty(t){  /* a number with its unit(s): list of {v,u,word,dp,form} or null */
  const T=[];const re=new RegExp(`\\s*([-$])?\\s*(?:(\\d+)\\s+(\\d+)\\s*/\\s*(\\d+)|(\\d+)\\s*/\\s*(\\d+)|(${NUM}))\\s*(?:((?:mm|cm|km|m)[23](?![\\d.])|[a-zA-Z¢ℓ°%]+[²³]?(?:\\s+[a-zA-Z]+)*)\\.?)?`,"gy");let m,end=0;
  while((m=re.exec(t))&&m[0]){end=re.lastIndex;const q={};if(m[1]==="$")q.d=1;if(m[1]==="-")return null;if(m[2]){q.v=+m[2]+m[3]/m[4];q.f=[+m[3],+m[4],+m[2]]}else if(m[5]){q.v=m[5]/m[6];q.f=[+m[5],+m[6],0]}else{q.v=toN(m[7]);q.dp=(m[7].split(".")[1]||"").length}
    if(m[8]){const w=m[8].trim();q.u=unitOf(w)||(w.includes(" ")?unitOf(w.split(/\s+/)[0]):null);if(!q.u||!unitOf(w))q.w=w}if(q.d)q.u="$";T.push(q)}
  return T.length&&!t.slice(end).trim()?T:null}
const gcd=(a,b)=>b?gcd(b,a%b):a;
function judge(sp,text){const t=read(text);const no=(why,r="no")=>({r,why});if(!t)return no("empty","unread");
  if(sp.k==="t24"){const m=t.match(/^(\d\d?)\s*[:.]?\s*(\d\d)\s*(h|hrs?|hours?)?$/i);if(/[ap]\.?\s?m/i.test(t)){const p=t.match(/^(\d\d?)\s*[:.]?\s*(\d\d)?\s*([ap])/i);const h=p&&(+p[1]%12+(p[3].toLowerCase()==="p"?12:0)),ok=p&&String(h).padStart(2,"0")+(p[2]||"00")===sp.v;return ok?no("clock","form"):no("value")}if(!m)return no("read","unread");return m[1].padStart(2,"0")+m[2]===sp.v?{r:"yes"}:no("value")}
  if(sp.k==="t12"){const m=t.match(/^(\d\d?)(?:\s*[:.]\s*(\d\d))?\s*([ap])\.?\s?m\.?$/i),w=x=>{const q=x.match(/(\d+)[.:](\d+)\s*([ap])/i);return (+q[1]%12+(q[3].toLowerCase()==="p"?12:0))*60+ +q[2]};
    if(!m){const n=t.match(/^(\d\d?)\s*[:.]?\s*(\d\d)$/);if(!n)return no("read","unread");const v=n[1]*60+ +n[2];return v===w(sp.v)||v+720===w(sp.v)?no("ampm","unit"):no("value")}
    return (+m[1]%12+(m[3].toLowerCase()==="p"?12:0))*60+ +(m[2]||0)===w(sp.v)?{r:"yes"}:no("value")}
  if(sp.k==="words"){const c=x=>x.toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim(),x=c(t);if(sp.any)return sp.any.some(a=>c(a)===x)?{r:"yes"}:no("value");
    const got=x.split(/\band\b| /).map(y=>y.trim()).filter(Boolean),want=sp.all.map(a=>[].concat(a).map(c));return got.length===want.length&&want.every(a=>got.some(g=>a.includes(g)))?{r:"yes"}:no("value")}
  if(sp.k==="set"){const got=t.split(/,|\band\b|\s+|;/).map(x=>x.trim()).filter(Boolean).map(Number);if(got.some(isNaN))return no("read","unread");const S=[...new Set(got)].sort((a,b)=>a-b),W=[...sp.v].sort((a,b)=>a-b);if(S.join()===W.join())return {r:"yes"};return S.every(x=>W.includes(x))?no("more"):no("value")}
  if(sp.k==="expr"){const m=t.match(/^(.*?)\s*(mm|cm|km|m)([²³])?$/),e=evalSide(m?m[1]:t,{u:0,pi:Math.PI});if(!e)return no("read","unread");if(!close(e.v,sp.a+sp.b*Math.PI))return no("value");if(!sp.u)return m?no("extra","unit"):{r:"yes"};return !m?no("missing","unit"):m[2]+(m[3]||"")===sp.u?{r:"yes"}:no("wrong","unit")}
  if(sp.per){const m=t.match(/^(.*?)\s*(?:\/|\bper\b|\ban?\b)\s*([a-z]+)\.?$/i),u=m&&unitOf(m[2]);const b=judge({...sp,per:undefined},u?m[1]:t);if(b.r!=="yes")return b;return u===sp.per?b:no(u?"wrong":"missing","unit")}
  if(sp.k==="ratio"){const p=t.split(":").map(x=>qty(x));if(p.length!==sp.v.length||p.some(x=>!x||x.length>1))return no("read","unread");const v=p.map(x=>x[0].v);if(!v.every((x,i)=>close(x*sp.v[0],sp.v[i]*v[0])))return no("value");if(sp.simplest&&v.some((x,i)=>!close(x,sp.v[i])))return no("simplest","form");return {r:"yes"}}
  const Q=qty(sp.k==="dur"?t.replace(/^(\d+):(\d\d)$/,"$1 $2"):t);if(!Q)return no("read","unread");
  if(sp.k==="dur"){if(Q.some(q=>!q.u||U[q.u][0]!=="time")){const plain=Q.every(q=>!q.u)&&(t.replace(/\D+/g," ").trim()===sp.show.replace(/\D+/g," ").trim()||Q.length===1&&close(Q[0].v,sp.v));return plain?no("missing","unit"):no(Q.some(q=>!q.u)?"value":"value")}return close(Q.reduce((a,q)=>a+q.v*U[q.u][1],0),sp.v)?{r:"yes"}:no("value")}
  if(Q.length>1){const d=Q[0].u&&U[Q[0].u][0];if(!d||!sp.u||Q.some(q=>!q.u||U[q.u][0]!==d)||U[sp.u][0]!==d)return no("read","unread");return close(Q.reduce((a,q)=>a+q.v*U[q.u][1],0),sp.v*U[sp.u][1])?{r:"yes"}:no("value")}
  const q=Q[0],want=sp.u||"",near=(a,b)=>close(a,b)||(sp.tol&&Math.abs(a-b)<=sp.tol+1e-9),hit=(sp.also||[]).concat(sp.v).some(v=>near(q.v,v));
  if(want){if(q.u&&U[q.u][0]===U[want][0]&&(sp.also||[]).concat(sp.v).some(v=>near(q.v*U[q.u][1]/U[want][1],v))){if(sp.only&&q.u!==want)return no("asked","form")}
    else if(hit){if(q.u||q.w||!(sp.opt||[]).includes(want))return {r:"unit",why:q.u||q.w?"wrong":"missing",...(q.w?{word:q.w}:{})}}else return no("value");
    if(want==="$"&&q.u==="$"&&q.dp&&q.dp!==2)return no("money","form")}
  else{if(!hit)return no("value");if(q.u&&!(sp.opt||[]).includes(q.u))return no("extra","unit")}
  if(sp.simplest&&q.f&&(gcd(q.f[0],q.f[1])>1||(sp.mixed&&q.f[0]>=q.f[1])))return no("simplest","form");
  if(sp.frac&&!q.f)return no("fraction","form");
  return {r:"yes"}}
const api={line,judge,norm,unitOf};if(typeof module!=="undefined")module.exports=api;else root.MATHS=api;
})(typeof window!=="undefined"?window:globalThis);
