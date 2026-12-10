const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const h=(s)=>{const t=document.createElement('template');t.innerHTML=s.trim();return t.content.firstElementChild};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let motion=!reduce;
const svg=(k,labels)=>`<svg viewBox="0 0 320 205" role="img" aria-label="${k.en}, drawing">${k.svg}${labels?k.parts.map((p,i)=>`<g class="pin">${C(p[0],p[1],9,'pinbg')}${T(p[0],p[1]+4,i+1,'pinno')}</g>`).join(''):''}</svg>`;

/* ---------- one animation loop for every visible drawing ---------- */
const live=new Set(), seen=new WeakSet(), visible=new WeakSet();
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)),{rootMargin:'80px'});
function mount(el,k,get){const a={el,k,get,s:{},t:0};live.add(a);io.observe(el);visible.add(el);draw(a,1.1);return a}
function draw(a,t){const v=a.get?a.get(t):(Math.sin(t*.8)+1)/2;const m=a.k.anim(a.el,v,t,a.s);if(a.out)a.out(m,v)}
let clock=0,last=0;
function loop(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;clock+=dt;
 for(const a of live){if(!a.el.isConnected){live.delete(a);continue}
  if(!visible.has(a.el)||a.paused||(!motion&&!a.force))continue;a.t+=dt;draw(a,a.t+1.1)}
 flows.forEach(f=>f.tick(dt));requestAnimationFrame(loop)}

/* demo with auto-play and a student control */
function demo(host,k,labels=true){host.innerHTML=`<div class="stage">${svg(k,labels)}</div>
 <p class="status" aria-live="off"></p>
 <div class="row"><button class="btn sm" data-a>Pause</button><label class="slider">${k.ctl}<input type="range" min="0" max="100" value="60" aria-label="${k.ctl}"></label><span class="sim">SIMULATION</span></div>
 ${labels?`<ol class="legend">${k.parts.map(p=>`<li>${p[2]}</li>`).join('')}</ol>`:''}`;
 let manual=null;const st=$('.status',host),btn=$('[data-a]',host),rng=$('input',host);
 const a=mount($('.stage',host),k,t=>manual??(Math.sin(t*.8)+1)/2);a.force=true;
 a.out=(m,v)=>{if(st.textContent!==m)st.textContent=m;if(manual===null)rng.value=v*100};
 if(!motion){a.paused=true;btn.textContent='Play'}
 draw(a,1.1);
 rng.oninput=()=>{manual=rng.value/100;draw(a,a.t+1.1)};
 btn.onclick=()=>{a.paused=!a.paused;if(!a.paused)manual=null;btn.textContent=a.paused?'Play':'Pause'};
 return a}

/* ---------- input → micro:bit → output simulator ---------- */
const flows=new Set();
function Flow(host,inKey,outKey){
 const I=INPUTS[inKey],O=OUTPUTS[outKey],ik=byId[I.part],ok=byId[outKey];
 const stop=inKey==='soil'?'Soil is moist enough, so the program stops the output':'The condition ends, so the program stops the output';
 const steps=[`${I.label} watches. Waiting until ${I.rule}.`,`Detected: ${I.rule}.`,`The signal travels to the micro:bit.`,`The micro:bit checks: IF ${I.rule} THEN act.`,
  O.driver?`The micro:bit signals a compatible driver, which powers the device.`:`The micro:bit sends a control signal to the output.`,`Result: ${O.does}.`,`${stop}.`];
 host.innerHTML=`<div class="flow">
  <figure><div class="stage fi">${inKey==='light'?`<svg viewBox="0 0 320 205">${C(160,90,48,'sun','data-k="sun"')}${T(160,185,'','tb').replace('<text','<text data-k="r"')}</svg>`:svg(ik)}</div><figcaption><b class="tag INPUT">INPUT</b>${I.label}</figcaption></figure>
  <div class="wirebox"><i></i></div>
  <figure class="mb"><div class="stage fm">${svg(byId.microbit)}</div><figcaption><b class="tag CONTROLLER">CONTROLLER</b>BBC micro:bit</figcaption></figure>
  <div class="wirebox"><i></i>${O.driver?'<em>driver</em>':''}</div>
  <figure><div class="stage fo">${svg(ok)}</div><figcaption><b class="tag OUTPUT">OUTPUT</b>${ok.en}</figcaption></figure>
 </div>
 <p class="status" aria-live="polite"></p>
 <ol class="steps">${steps.map(s=>`<li>${s}</li>`).join('')}</ol>
 <div class="row"><button class="btn" data-f="start">Start</button><button class="btn ghost" data-f="pause">Pause</button><button class="btn ghost" data-f="step">Step-by-step</button><button class="btn ghost" data-f="reset">Reset</button><span class="sim">SIMULATION · no real hardware is controlled</span></div>`;
 const fi=$('.fi',host),fm=$('.fm',host),fo=$('.fo',host),wires=$$('.wirebox',host),lis=$$('.steps li',host),st=$('.status',host);
 let i=0,run=false,acc=0,t=0,val=I.idle,s={},on=false;
 const trig=(()=>{for(let n=0;n<=100;n++){const v=I.idle<.5?n/100:1-n/100;if(I.test(v))return Math.max(0,Math.min(1,v+(I.idle<.5?.15:-.12)*(inKey==='pir'?2:1)))}return 1})();
 function show(){lis.forEach((l,n)=>l.className=n===i?'now':n<i?'done':'');st.textContent=`Step ${i+1} of ${steps.length}: ${steps[i]}`;
  wires[0].classList.toggle('on',i===2||i===3);wires[1].classList.toggle('on',i===4||i===5);on=i===5;host.dataset.step=i}
 function paint(){const watering=inKey==='soil'&&outKey==='pump'&&i>=5;const goal=watering?I.idle:(i>=1&&i<=5)?trig:I.idle;val+=(goal-val)*(watering?(motion?.025:1):(motion?.12:1));
  if(inKey==='light'){$('[data-k="sun"]',fi).style.opacity=.12+val*.88;$('[data-k="r"]',fi).textContent=val<.35?'DARK':'BRIGHT'}else ik.anim(fi,val,t,{});
  byId.microbit.anim(fm,i>=3&&i<=5?1:0,0.5);ok.anim(fo,on?O.on:O.off,t,s)}
 const api={tick(dt){if(!host.isConnected){flows.delete(api);return}if(!run)return;t+=dt;acc+=dt;paint();
   if(acc>2){acc=0;if(i<steps.length-1){i++;show()}else{run=false;st.textContent='Finished. Press Start to run it again.'}}},
  start(){if(i===steps.length-1){i=0}run=true;show();paint()},
  pause(){run=false;st.textContent=`Paused at step ${i+1}.`},
  step(){run=false;i=(i+1)%steps.length;t+=.4;val=(inKey==='soil'&&outKey==='pump'&&i===5)?.55:(inKey==='soil'&&outKey==='pump'&&i===6)?I.idle:(i>=1&&i<=5)?trig:I.idle;show();paint()},
  reset(){run=false;i=0;t=0;acc=0;val=I.idle;s={};show();paint()}};
 $$('[data-f]',host).forEach(b=>b.onclick=()=>api[b.dataset.f]());
 flows.add(api);api.reset();return api}

/* ---------- reel ---------- */
const reel=$('#reel');
KIT.forEach((k,n)=>{const c=h(`<article class="slide"><div class="stage">${svg(k)}</div><div class="glass"><b class="tag ${k.cat}">${k.cat}</b><h3>${k.en}</h3><p class="km" lang="km">${k.km}</p><p>${k.fn}</p><button class="btn sm">Open demonstration</button></div><span class="count">${n+1} / ${KIT.length}</span></article>`);
 $('button',c).onclick=()=>openPart(k.id);reel.append(c);mount($('.stage',c),k)});
const slideBy=d=>reel.scrollBy({left:d*$('.slide',reel).offsetWidth,behavior:motion?'smooth':'auto'});
$('#reelPrev').onclick=()=>slideBy(-1);$('#reelNext').onclick=()=>slideBy(1);
reel.onkeydown=e=>{if(e.key==='ArrowRight'){e.preventDefault();slideBy(1)}if(e.key==='ArrowLeft'){e.preventDefault();slideBy(-1)}};

/* ---------- explore gallery ---------- */
const gal=$('#gallery');
KIT.forEach(k=>{const c=h(`<button class="card" data-cat="${k.cat}" data-id="${k.id}"><div class="stage">${svg(k)}</div><b class="tag ${k.cat}">${k.cat}</b><strong>${k.en}</strong><span class="km" lang="km">${k.km}</span><span>${k.fn}</span><span class="state">Animation playing · tap to explore</span></button>`);
 c.onclick=()=>openPart(k.id);gal.append(c);mount($('.stage',c),k)});
$$('#filters button').forEach(b=>b.onclick=()=>{$$('#filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.card',gal).forEach(c=>c.hidden=b.dataset.f!=='ALL'&&c.dataset.cat!==b.dataset.f)});

/* ---------- detail window ---------- */
const dlg=$('#detail');let cur=0;
function openPart(id){cur=KIT.findIndex(k=>k.id===id);const k=KIT[cur];
 $('#dTitle').innerHTML=`<b class="tag ${k.cat}">${k.cat}</b><h3>${k.en}</h3><p class="km" lang="km">${k.km}</p>`;
 demo($('#dDemo'),k);
 $('#dText').innerHTML=[['What is this component?',k.what],['What does it do?',k.does],['How does it work?',k.how],['How does it connect to micro:bit?',k.connect],['Real-world applications',k.apps],['Example robotics project',k.project],['Safety and connection',k.safe]].map(([a,b],i)=>`<section class="${i===6?'warn':''}"><h4>${a}</h4><p>${b}</p></section>`).join('');
 if(!dlg.open)dlg.showModal();$('.dbody',dlg).scrollTop=0}
$('#dClose').onclick=()=>dlg.close();
$('#dPrev').onclick=()=>openPart(KIT[(cur+KIT.length-1)%KIT.length].id);
$('#dNext').onclick=()=>openPart(KIT[(cur+1)%KIT.length].id);
dlg.addEventListener('close',()=>$('#dDemo').innerHTML='');
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};

/* ---------- modes ---------- */
function setMode(m){$$('[role=tab]').forEach(t=>t.setAttribute('aria-selected',t.dataset.m===m));$$('.mode').forEach(p=>p.hidden=p.id!=='mode-'+m);
 if(m!=='watch')stopTour();else if(!$('#watchStage').childElementCount)watch(0);
 if(m==='build'&&!$('#buildSim').childElementCount)build();window.ScrollTrigger&&ScrollTrigger.refresh()}
$$('[role=tab]').forEach(t=>t.onclick=()=>setMode(t.dataset.m));

/* watch */
let wi=0,tour=null;
const wl=$('#watchList');
KIT.forEach((k,i)=>{const b=h(`<button>${k.en}</button>`);b.onclick=()=>{stopTour();watch(i)};wl.append(b)});
function watch(i){wi=(i+KIT.length)%KIT.length;const k=KIT[wi];$('#watchName').innerHTML=`<b class="tag ${k.cat}">${k.cat}</b><h3>${k.en}</h3><p class="km" lang="km">${k.km}</p><p>${k.how}</p>`;
 demo($('#watchStage'),k);$$('button',wl).forEach((b,n)=>b.setAttribute('aria-current',n===wi))}
function stopTour(){clearInterval(tour);tour=null;$('#tour').textContent='Play all in order'}
$('#tour').onclick=()=>{if(tour)return stopTour();tour=setInterval(()=>watch(wi+1),7000);$('#tour').textContent='Stop tour'};
$('#wPrev').onclick=()=>{stopTour();watch(wi-1)};$('#wNext').onclick=()=>{stopTour();watch(wi+1)};

/* build */
const selI=$('#selIn'),selO=$('#selOut');
Object.entries(INPUTS).forEach(([k,v])=>selI.add(new Option(v.label,k)));
Object.keys(OUTPUTS).forEach(k=>selO.add(new Option(byId[k].en,k)));
selO.value='pump';
function build(){const I=INPUTS[selI.value],O=OUTPUTS[selO.value];
 $('#recipe').innerHTML=`<b>Your project:</b> IF ${I.rule}, THEN ${O.does}.<br><small>Suggested pins — input: ${I.pin}; output: ${O.pin}${O.driver?' (through a driver with its own suitable power)':''}.</small>`;
 Flow($('#buildSim'),selI.value,selO.value);checkChallenges()}
selI.onchange=selO.onchange=build;

/* practical challenges */
const CH=[['Keep a plant alive','soil','pump'],['Warn when someone enters','pir','buzzer'],['Cool a hot room','climate','fan'],['Light up a dark path','light','led'],['Open a gate with a card','rfid','servo']];
const done=new Set();
function checkChallenges(){CH.forEach((c,i)=>{if(selI.value===c[1]&&selO.value===c[2])done.add(i)});
 $('#challenges').innerHTML=CH.map((c,i)=>`<li class="${done.has(i)?'done':''}">${c[0]}${done.has(i)?' — solved':''}</li>`).join('')}
checkChallenges();$('#toBuild').onclick=()=>{setMode('build');$('#lab').scrollIntoView()};

/* ---------- micro:bit anatomy ---------- */
const MB={
 'LED matrix':'25 red LEDs in a 5×5 grid. They show pictures and scrolling text, and can also sense light.',
 'Button A':'An input you can program. pressed = button_a.is_pressed().',
 'Button B':'The second programmable button. Pressing A and B together can be a third action.',
 'Processor':'On the back. It runs your program.',
 'Accelerometer':'On the back. It senses tilt, shake and movement.',
 'Compass':'On the back. It senses magnetic direction. Calibrate it before use.',
 'GPIO pins':'The gold edge connector. Large rings 0, 1 and 2 connect easily with clips; 3V and GND give power.',
 'USB connector':'On the top edge. It powers the board and loads programs.',
 'Power connection':'The battery socket on the back, for a battery pack of about 3 V.'};
const mbs=$('#mbSvg');
function mbSel(n){$$('[data-p]',mbs).forEach(e=>e.classList.toggle('sel',e.dataset.p===n));$$('#mbBtns button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===n));$('#mbInfo').innerHTML=`<h3>${n}</h3><p>${MB[n]}</p>`}
Object.keys(MB).forEach(n=>{const b=h(`<button class="chipbtn">${n}</button>`);b.onclick=()=>mbSel(n);$('#mbBtns').append(b)});
$$('[data-p]',mbs).forEach(e=>e.onclick=()=>mbSel(e.dataset.p));mbSel('LED matrix');

/* ---------- projects ---------- */
function project(n){const p=PROJECTS[n],I=INPUTS[p.i],O=OUTPUTS[p.o];
 $$('#projTabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 let ip=I.pin, op=O.pin, built=(p.i==='climate'); if(built)ip='none (code uses built-in sensor)'; if(p.o==='oled')op='P19 SCL, P20 SDA';
 const box=(x,l,s)=>R(x,20,150,70,'node',10)+T(x+75,50,l,'tb')+T(x+75,72,s,'t');
 $('#projBody').innerHTML=`<h3>${p.name}</h3>
 <p><b>Components:</b> BBC micro:bit, controller board, ${I.label}, ${byId[p.o].en}${O.driver?', driver and suitable power':''}, USB cable.</p>
 <div id="projSim"></div>
 <h4>Wiring diagram</h4>
 <div class="scroll"><svg class="wiring" viewBox="0 0 640 120">${box(5,'INPUT',byId[I.part].id==='microbit'?'built-in light':I.label.split(' ')[0]+' sensor')}${box(245,'micro:bit','on controller board')}${box(485,O.driver?'DRIVER → LOAD':'OUTPUT',byId[p.o].en)}${P('M155 55 H245','wire1')}${P('M395 55 H485','wire3')}${T(200,45,p.i==='light'?'built in':'signal')}${T(440,45,'signal')}${P('M80 90 V108 H560 V90','wire2')}${T(320,104,'shared GND')}</svg></div>
 <ul class="wires"><li><b>Input pins:</b> ${ip}</li><li><b>Output pins:</b> ${op}</li><li><b>Power:</b> match each module’s printed voltage; join all GND connections.</li></ul>
 <h4>Programming example (MicroPython)</h4>
 <pre><code></code></pre><button class="btn sm" id="copy">Copy code</button>
 <p class="note">${p.note}</p>
 <h4>Expected result</h4><p>${p.result}</p>`;
 $('#projBody code').textContent=p.code;
 $('#copy').onclick=e=>{const b=e.currentTarget,sel=()=>{getSelection().selectAllChildren($('#projBody code'));b.textContent='Code selected: press copy'};
  navigator.clipboard?navigator.clipboard.writeText(p.code).then(()=>b.textContent='Copied',sel):sel()};
 Flow($('#projSim'),p.i,p.o)}
PROJECTS.forEach((p,i)=>{const b=h(`<button class="chipbtn">${p.name}</button>`);b.onclick=()=>project(i);$('#projTabs').append(b)});
project(1);

/* ---------- quizzes and matching ---------- */
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function quiz(host,kind){let order=shuffle(KIT),n=0,score=0;const total=6;
 function ask(){if(n===total){host.innerHTML=`<p class="big">${score} / ${total}</p><button class="btn">Play again</button>`;$('button',host).onclick=()=>quiz(host,kind);return}
  const k=order[n],opts=shuffle([k,...shuffle(KIT.filter(x=>x!==k)).slice(0,3)]);
  host.innerHTML=`<p class="q">Question ${n+1} of ${total}: ${kind==='id'?'Which component is this?':'Which component '+k.fn[0].toLowerCase()+k.fn.slice(1,-1)+'?'}</p>${kind==='id'?`<div class="stage">${svg(k)}</div>`:''}<div class="opts">${opts.map(o=>`<button data-id="${o.id}">${o.en}</button>`).join('')}</div><p class="status" aria-live="polite"></p>`;
  if(kind==='id')mount($('.stage',host),k);
  $$('.opts button',host).forEach(b=>b.onclick=()=>{const ok=b.dataset.id===k.id;if(ok)score++;$$('.opts button',host).forEach(x=>{x.disabled=true;if(x.dataset.id===k.id)x.classList.add('right')});if(!ok)b.classList.add('wrong');
   $('.status',host).textContent=ok?'Correct!':`Not this one. It is the ${k.en}.`;const nx=h(`<button class="btn sm">${n===total-1?'See score':'Next'}</button>`);nx.onclick=()=>{n++;ask()};host.append(nx)})}
 ask()}
function match(host){const set=shuffle(KIT).slice(0,5);let pick=null,left=5;
 host.innerHTML=`<p class="q">Tap a name, then tap its job.</p><div class="match"><div>${shuffle(set).map(k=>`<button data-n="${k.id}">${k.en}</button>`).join('')}</div><div>${shuffle(set).map(k=>`<button data-f="${k.id}">${k.fn}</button>`).join('')}</div></div><p class="status" aria-live="polite"></p><button class="btn sm" data-r>New set</button>`;
 const st=$('.status',host);
 $$('[data-n]',host).forEach(b=>b.onclick=()=>{$$('[data-n]',host).forEach(x=>x.classList.remove('pick'));b.classList.add('pick');pick=b});
 $$('[data-f]',host).forEach(b=>b.onclick=()=>{if(!pick){st.textContent='Tap a name first.';return}
  if(pick.dataset.n===b.dataset.f){[pick,b].forEach(x=>{x.disabled=true;x.className='right'});pick=null;st.textContent=--left?'Matched!':'All matched. Well done!'}else st.textContent='Those do not match. Try another job.'});
 $('[data-r]',host).onclick=()=>match(host)}
quiz($('#quizId'),'id');quiz($('#quizFn'),'fn');match($('#matchGame'));

/* ---------- motion switch ---------- */
const mt=$('#motion');
function setMotion(m){motion=m;mt.textContent=m?'Pause motion':'Play motion';document.body.classList.toggle('still',!m)}
mt.onclick=()=>setMotion(!motion);setMotion(motion);
requestAnimationFrame(loop);

/* ---------- hero: particles, 3D board, GSAP ---------- */
(()=>{const c=$('#dust'),x=c.getContext('2d');const ps=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.8+.4,s:Math.random()*.03+.008}));
 let p=0;(function f(ts=0){const dt=Math.min(.05,(ts-p)/1000||0);p=ts;if(c.width!==c.clientWidth){c.width=c.clientWidth;c.height=c.clientHeight}
  x.clearRect(0,0,c.width,c.height);x.fillStyle='#b5ff00';for(const d of ps){if(motion)d.y=(d.y-d.s*dt+1)%1;x.globalAlpha=.25+d.r*.2;x.beginPath();x.arc(d.x*c.width,d.y*c.height,d.r,0,7);x.fill()}requestAnimationFrame(f)})()})();

(()=>{const host=$('#board3d');if(!window.THREE)return;let r;try{r=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return}
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.1,100);cam.position.set(0,0,12.5);
 const g=new THREE.Group();sc.add(g);
 const box=(w,hh,d,col,x,y,z,em)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),new THREE.MeshStandardMaterial({color:col,roughness:.45,metalness:.35,emissive:em||0}));m.position.set(x,y,z);g.add(m);return m};
 const s=new THREE.Shape(),W=2.7,H=2.2,rr=.35;s.moveTo(-W+rr,-H);s.lineTo(W-rr,-H);s.quadraticCurveTo(W,-H,W,-H+rr);s.lineTo(W,H-rr);s.quadraticCurveTo(W,H,W-rr,H);s.lineTo(-W+rr,H);s.quadraticCurveTo(-W,H,-W,H-rr);s.lineTo(-W,-H+rr);s.quadraticCurveTo(-W,-H,-W+rr,-H);
 g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.22,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0x10261a,roughness:.6,metalness:.2})));
 const leds=[];for(let y=0;y<5;y++)for(let x=0;x<5;x++)leds.push(box(.14,.24,.08,0x331111,(x-2)*.46,(2-y)*.42+.1,.27));
 [-1.95,1.95].forEach(x=>{box(.7,.7,.14,0xc9d1cc,x,.1,.3);box(.34,.34,.18,0x050505,x,.1,.38)});
 for(let i=0;i<19;i++)box(.17,[0,4,9,14,18].includes(i)?.75:.45,.05,0xe0b23c,-2.43+i*.27,-1.82,.25);
 box(.95,.5,.3,0xc9d1cc,0,2.2,.02);box(1.1,.2,.05,0xb5ff00,0,1.7,.25,0x446600);
 sc.add(new THREE.AmbientLight(0xffffff,.65));const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(3,4,6);sc.add(d);const l=new THREE.PointLight(0xb5ff00,1.6,20);l.position.set(-5,-2,4);sc.add(l);
 host.innerHTML='';host.append(r.domElement);r.setPixelRatio(Math.min(2,devicePixelRatio));
 let mx=0,my=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
 let t=0,p=0,vis=true;new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(host);
 (function f(ts=0){requestAnimationFrame(f);const dt=Math.min(.05,(ts-p)/1000||0);p=ts;if(!vis)return;if(motion)t+=dt;
  const w=host.clientWidth,hh=host.clientHeight;if(r.domElement.width!==Math.round(w*r.getPixelRatio())){r.setSize(w,hh);cam.aspect=w/hh;cam.position.z=Math.max(11,11.5/cam.aspect);cam.updateProjectionMatrix()}
  g.rotation.y=Math.sin(t*.6)*.4+mx*.5;g.rotation.x=-.18+my*.3;g.position.y=Math.sin(t*1.1)*.15;
  const set=Math.floor(t/2)%2?SMILE:HEART;leds.forEach((m,i)=>{const on=set.includes(i);m.material.emissive.setHex(on?0xff2a1a:0);m.material.color.setHex(on?0xff4433:0x2a1212)});
  r.render(sc,cam)})()})();

if(window.gsap&&!reduce){if(window.ScrollTrigger)gsap.registerPlugin(ScrollTrigger);
 gsap.from('.hero h1 span',{yPercent:60,opacity:0,duration:.9,stagger:.12,ease:'power4.out'});
 gsap.from('.float',{scale:0,opacity:0,duration:.6,stagger:.08,delay:.5});
 if(window.ScrollTrigger){$$('.head').forEach(e=>gsap.from(e.children,{y:50,duration:.8,stagger:.1,ease:'power3.out',scrollTrigger:{trigger:e,start:'top 90%'}}));
  gsap.from('#reelWrap',{scale:.92,ease:'none',scrollTrigger:{trigger:'#reelWrap',start:'top 95%',end:'top 40%',scrub:true}});
  gsap.to('.float',{yPercent:-160,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}})}}
$$('.float').forEach(b=>b.onclick=()=>openPart(b.dataset.id));
