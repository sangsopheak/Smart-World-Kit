import re
def r(x,y,w,h,c,p='',rx=6): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" class="{c}"'+(f' data-p="{p}"' if p else '')+'/>'
def t(x,y,s): return f'<text x="{x}" y="{y}" class="t" text-anchor="middle">{s}</text>'
mb='<svg id="mbSvg" viewBox="0 0 520 600" aria-label="micro:bit front and back, clickable">'+t(260,18,'FRONT')+r(80,30,360,260,'pcb',rx=26)+r(190,66,140,150,'dark','LED matrix')
mb+=''.join(r(204+x*24,80+y*26,9,17,'ledon' if y*5+x in [1,3,5,6,7,8,9,10,11,12,13,14,16,17,18,22] else 'ledoff',rx=2).replace('/>',' pointer-events="none"/>') for y in range(5) for x in range(5))
mb+=r(105,120,50,50,'metal','Button A')+r(365,120,50,50,'metal','Button B')+t(130,190,'A')+t(390,190,'B')+r(100,238,320,48,'gold','GPIO pins',4)+''.join(t(130+i*65,310,s) for i,s in enumerate(['0','1','2','3V','GND']))
mb+=t(260,342,'BACK')+r(80,354,360,230,'pcb',rx=26)+r(225,356,70,32,'metal','USB connector')+r(335,372,70,40,'white','Power connection')+t(370,430,'Battery')
mb+=r(140,440,80,70,'chip','Processor')+t(180,532,'Processor')+r(260,450,50,50,'chip','Accelerometer')+t(285,520,'Motion')+r(345,450,50,50,'chip','Compass')+t(370,520,'Compass')+'</svg>'
floats=[('ultrasonic','Ultrasonic Sensor','left:0;top:30px'),('servo','Servo Motor','right:0;top:12px'),('oled','OLED Display','left:0;bottom:70px'),('fan','Fan Module','right:0;bottom:90px'),('soil','Soil Moisture Sensor','left:28%;bottom:8px'),('led','LED Module','left:38%;top:0')]
fl=''.join(f'<button class="float" data-id="{i}" style="{s};animation-delay:-{n*.7}s">{l}</button>' for n,(i,l,s) in enumerate(floats))
html=f'''<title>SMART World Kit Lab</title>
<meta name="claude:search" content="Interactive robotics laboratory for the SMART World Kit with BBC micro:bit. Students explore components with English and Khmer names, watch simulations, build input to output projects, copy MicroPython code and play quizzes. Dark green and neon lime design.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700;800&family=Kantumruy+Pro:wght@400;600&display=swap">
<style>
__CSS__
</style>
<nav aria-label="Main"><div class="wrap"><strong>SMART WORLD KIT</strong><a href="#equipment">Equipment</a><a href="#lab">Lab</a><a href="#microbit">micro:bit</a><a href="#projects">Projects</a><a href="#challenge">Challenges</a><button id="motion">Pause motion</button></div></nav>
<header class="hero" id="top"><canvas id="dust" aria-hidden="true"></canvas><div class="wrap">
<div><h1><span>SMART</span><span>World <em>Kit</em></span><span class="x">× BBC micro:bit</span></h1><p class="motto">EXPLORE. LEARN. CODE. CREATE.</p><p>The interactive robotics laboratory.<br><span class="km" lang="km">មន្ទីរពិសោធន៍រ៉ូបូតអន្តរកម្ម</span></p><div class="row"><a class="btn" href="#equipment">Start Exploring</a><a class="btn ghost" href="#projects">See projects</a></div></div>
<div class="visual"><div id="board3d"><svg viewBox="80 20 160 150" aria-label="micro:bit">__MICRO__</svg></div>{fl}</div></div></header>
<main>
<section class="band wrap" id="equipment"><div class="head"><h2>Meet the <em>equipment</em></h2><p>Swipe, or use the arrows. Each part has its name, category and job.</p></div>
<div class="reelwrap" id="reelWrap"><div id="reel" tabindex="0" aria-label="Equipment reel"></div></div><div class="row"><button class="btn ghost" id="reelPrev">← Previous</button><button class="btn ghost" id="reelNext">Next →</button></div></section>
<section class="band wrap" id="lab"><div class="head"><h2>The robotics <em>lab</em></h2></div>
<div class="tabs" role="tablist"><button role="tab" data-m="explore" aria-selected="true"><b>EXPLORE</b><span>Identify each component</span></button><button role="tab" data-m="watch" aria-selected="false"><b>WATCH</b><span>See how it works</span></button><button role="tab" data-m="build" aria-selected="false"><b>BUILD</b><span>Design a virtual project</span></button></div>
<div class="mode paper" id="mode-explore"><div class="chips" id="filters"><button class="chipbtn" data-f="ALL" aria-pressed="true">All</button><button class="chipbtn" data-f="INPUT" aria-pressed="false">Input</button><button class="chipbtn" data-f="OUTPUT" aria-pressed="false">Output</button><button class="chipbtn" data-f="CONTROLLER" aria-pressed="false">Controller</button><button class="chipbtn" data-f="POWER" aria-pressed="false">Power</button></div><div id="gallery"></div></div>
<div class="mode panel" id="mode-watch" hidden><div class="split"><div id="watchList"></div><div style="min-width:0"><div id="watchName"></div><div id="watchStage"></div><div class="row"><button class="btn ghost sm" id="wPrev">← Previous</button><button class="btn sm" id="tour">Play all in order</button><button class="btn ghost sm" id="wNext">Next →</button></div></div></div></div>
<div class="mode panel" id="mode-build" hidden><div class="pick2"><label>1. Choose an input<select id="selIn"></select></label><label>2. Choose an output<select id="selOut"></select></label></div><p id="recipe"></p><div id="buildSim"></div></div></section>
<section class="band wrap" id="microbit"><div class="head"><h2>Inside the <em>micro:bit</em></h2><p>Tap a part of the board. This is a simplified drawing of a micro:bit V2, so positions are approximate.</p></div>
<div class="anatomy"><div>__MB__</div><div style="min-width:0"><div class="chips" id="mbBtns"></div><div class="panel" id="mbInfo" aria-live="polite"></div></div></div>
<h4>How kit components connect</h4><div class="connect"><span>Sensor module</span><b>→</b><span>Controller board G V S header</span><b>→</b><span>micro:bit pin</span><b>→</b><span>Driver (motors, fan, pump)</span><b>→</b><span>Output device</span></div></section>
<section class="band wrap" id="projects"><div class="head"><h2>Eight real <em>projects</em></h2><p>Check your wiring with a teacher before powering a real circuit.</p></div><div class="chips" id="projTabs"></div><div class="panel" id="projBody"></div></section>
<section class="band wrap" id="challenge"><div class="head"><h2>Test your <em>skills</em></h2></div><div class="games">
<div class="panel"><h3>Identify it</h3><div id="quizId"></div></div><div class="panel"><h3>What does the job?</h3><div id="quizFn"></div></div>
<div class="panel wide"><h3>Matching game</h3><div id="matchGame"></div></div>
<div class="panel wide"><h3>Practical challenges</h3><p>Solve each one by choosing the right input and output in Build mode.</p><ul id="challenges"></ul><button class="btn" id="toBuild">Open Build mode</button></div></div></section>
</main>
<footer class="wrap">All demonstrations are simulations and control no real hardware. Drawings and readings are illustrative. Check names, pins and voltages against your own kit’s parts and manual.</footer>
<dialog id="detail" aria-label="Component demonstration"><div class="dbody"><div class="dbar"><button class="btn ghost sm" id="dPrev">← Previous</button><button class="btn ghost sm" id="dNext">Next →</button><button class="btn sm" id="dClose">Close</button></div><div id="dTitle"></div><div id="dDemo"></div><div class="dtext" id="dText"></div></div></dialog>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script>
__JS__
</script>
'''
data=open('data.js').read(); proj=open('projects.js').read(); app=open('app.js').read()
micro="${MICRO}"
html=html.replace('__CSS__',open('style.css').read()).replace('__MB__',mb).replace('__JS__',data+proj+"document.querySelector('#board3d svg').innerHTML=MICRO_ICON;\n"+app).replace('__MICRO__','')
open('index.html','w').write(html)
for m in re.findall(r'code:`(.*?)`',proj,re.S): compile(m,'p','exec')
print(len(html))
