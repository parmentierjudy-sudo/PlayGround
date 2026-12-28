(() => {
'use strict';
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const overlay = document.querySelector('#overlay');
const mainBtn = document.querySelector('#mainBtn');
const progressEl = document.querySelector('#progress');
const livesEl = document.querySelector('#lives');
const sectionEl = document.querySelector('#sectionName');
const titleEl = document.querySelector('#title');
const eyebrowEl = document.querySelector('#eyebrow');
const ledeEl = document.querySelector('#lede');
const footnoteEl = document.querySelector('#footnote');
const W = 960, H = 540, TAU = Math.PI * 2;
const phases = [
  {name:'THE ROYAL REVEAL', kind:'intro', duration:5},
  {name:'KING-SIZED TROUBLE', kind:'boss', duration:8},
  {name:'SIX-BONE STACK', kind:'stack', duration:4},
  {name:'SWORD-SWING SKELETONS', kind:'swords', duration:11},
  {name:'GOLDEN GUARD', kind:'gold1', duration:8},
  {name:'WIZARD WEATHER', kind:'wizard', duration:4},
  {name:'ONE LAST VOLLEY', kind:'gold2', duration:8},
  {name:'THE DIAMOND HEIST', kind:'bat', duration:8},
  {name:'CAVE RUN', kind:'cave', duration:2},
  {name:'SPIKE HOP', kind:'cube', duration:10},
  {name:'ESCAPE!', kind:'finale', duration:5}
];
const totalDuration = phases.reduce((a,p)=>a+p.duration,0);
let state='menu', phaseIndex=0, phaseTime=0, elapsed=0, lastTime=0, time=0;
let hold=false, soundOn=true, audio=null, score=0, lives=3, invulnerable=0;
let player={x:210,y:270,vy:0,mode:'ship',angle:0,blink:0};
let hazards=[], particles=[], stars=[], eventStep=0, cubeJumps=0, batCaught=false, diamond=true;
for(let i=0;i<100;i++) stars.push({x:Math.random()*W,y:Math.random()*H,r:.4+Math.random()*1.7,a:.2+Math.random()*.65,s:.15+Math.random()*.75});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function startGame(event){
  if(event) event.preventDefault();
  state='playing'; phaseIndex=0; phaseTime=0; elapsed=0; score=0; lives=3; invulnerable=0; hold=false;
  hazards=[]; particles=[]; cubeJumps=0; batCaught=false; diamond=true; eventStep=0;
  player={x:210,y:270,vy:0,mode:'ship',angle:0,blink:0};
  overlay.classList.add('hidden');
  progressEl.style.width='0%'; livesEl.textContent='♥ ♥ ♥'; sectionEl.textContent=phases[0].name;
  if(audio && audio.state==='suspended') audio.resume().catch(()=>{});
  playTone(480,.08);
}
function setOverlay(kind){ state=kind;overlay.classList.remove('hidden'); if(kind==='dead'){eyebrowEl.textContent='THE HAUNTED HALL CLAIMS ANOTHER';titleEl.innerHTML='NICE TRY<span>BACK TO THE BEGINNING</span>';ledeEl.textContent='The skeletons have unfinished business. Give it another go and reclaim that diamond.';mainBtn.textContent='TRY AGAIN  ↻';footnoteEl.textContent='TIP: SHORT FLAPS GIVE YOU MORE CONTROL.';} else if(kind==='win'){eyebrowEl.textContent='DIAMOND RECOVERED';titleEl.innerHTML='CAVE CLEARED<span>YOU BEAT THE BONE KING</span>';ledeEl.textContent='The bat is grounded, the diamond is yours, and the skeletons are definitely not invited home.';mainBtn.textContent='PLAY AGAIN  ↻';footnoteEl.textContent='LEVEL COMPLETE · A+ BONE DODGING'; } }
mainBtn.addEventListener('click',startGame);
mainBtn.addEventListener('pointerdown',e=>e.stopPropagation(),{passive:true});
document.querySelector('#soundBtn').addEventListener('click',()=>{soundOn=!soundOn;document.querySelector('#soundBtn').textContent=soundOn?'♫ SOUND ON':'♫ SOUND OFF';});
function playTone(freq=400,dur=.08,type='sine'){ if(!soundOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur);}catch(e){} }
function setHold(v){hold=v;if(state==='playing'&&player.mode==='cube'&&v&&!setHold.wasDown){jump();}setHold.wasDown=v;}
function jump(){if(state!=='playing'||player.mode!=='cube')return;if(player.y>H-122){player.vy=-420;cubeJumps++;playTone(620,.075,'square');for(let i=0;i<8;i++)particle(player.x+10,player.y+13,'#c7ff90',80+Math.random()*100);} }
canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture?.(e.pointerId);setHold(true);});
window.addEventListener('pointerup',()=>setHold(false));
window.addEventListener('pointercancel',()=>setHold(false));
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(!e.repeat)setHold(true);}});
window.addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code))setHold(false);});
window.addEventListener('blur',()=>setHold(false));
function particle(x,y,color,speed=100){particles.push({x,y,vx:(Math.random()-.5)*speed,vy:(Math.random()-.5)*speed,life:.45+Math.random()*.35,max:.8,color,r:2+Math.random()*3});}
function spawn(type,x=1000,y=270,extra={}){hazards.push({type,x,y,age:0,...extra});}
function phaseStart(){let k=phases[phaseIndex].kind;phaseTime=0;eventStep=0;
 if(k==='intro'){player.mode='ship';player.y=270;}
 if(k==='stack'){spawn('stack',790,290);}
 if(k==='swords'){eventStep=0;}
 if(k==='cave'){hazards=[];player.mode='cube';player.x=205;player.y=H-122;player.vy=0;cubeJumps=0;}
 if(k==='finale'){player.mode='ship';player.y=270;hazards=[];}
 if(k==='bat'){batCaught=false;diamond=true;spawn('bat',850,195);}
}
function advancePhase(){phaseIndex++;if(phaseIndex>=phases.length){score+=1000;setOverlay('win');return;}phaseStart();}
function update(dt){time+=dt;if(state!=='playing')return;elapsed+=dt;phaseTime+=dt;invulnerable=Math.max(0,invulnerable-dt);player.blink+=dt*12;
 const phase=phases[phaseIndex], k=phase.kind;
 if(k==='intro'||k==='boss'||k==='stack'||k==='swords'||k==='gold1'||k==='wizard'||k==='gold2'||k==='bat'||k==='finale') updateShip(dt,k);
 if(k==='cube') updateCube(dt);
 runPhaseEvents(k);updateHazards(dt);updateParticles(dt);checkCollisions();
 if(state!=='playing')return;
 if(phaseTime>=phase.duration)advancePhase();
 progressEl.style.width=`${Math.min(100,elapsed/totalDuration*100)}%`;
 sectionEl.textContent=k==='cube'?`CAVE · ${cubeJumps}/6 JUMPS`:phase.name;
 livesEl.textContent='♥ '.repeat(lives).trim()||'—';
}
function updateShip(dt,k){
 let gravity=k==='bat'?50:76, thrust=hold? -470:gravity;
 player.vy=clamp(player.vy+thrust*dt,-245,290);player.y+=player.vy*dt;
 player.y=clamp(player.y,90,H-86);player.angle=clamp(player.vy/410,-.45,.65);
 player.x= k==='bat'&&phaseTime>4.5? 210+Math.sin(phaseTime*1.3)*95:210;
}
function updateCube(dt){player.vy+=1040*dt;player.y+=player.vy*dt;const floor=H-119;if(player.y>floor){player.y=floor;player.vy=0;}player.angle=player.vy>0?Math.min(.4,player.vy/1000):Math.max(-.4,player.vy/1000);}
function runPhaseEvents(k){
 const firePhases=['boss','gold1','gold2'];
 if(firePhases.includes(k)){if(eventStep<11&&phaseTime>.65+eventStep*.48){let sequence=[170,360,245,420,145,320,455,215,390,165,300];spawn('fire',970,sequence[eventStep],{vx:-345,source:k});eventStep++;playTone(180+eventStep*8,.045,'triangle');}}
 if(k==='swords'){if(eventStep<16&&phaseTime>.55+eventStep*.62){let round=Math.floor(eventStep/4),lane=[150,375,235,440][(eventStep+round)%4];spawn('slash',965,lane,{vx:-410,round,delay:.1});eventStep++;if(eventStep%4===0)playTone(300,.09,'sawtooth');}}
 if(k==='wizard'&&eventStep<3&&phaseTime>.5+eventStep*.95){spawn('bolt',790,[160,350,245][eventStep],{warning:.4});eventStep++;playTone(680,.13,'square');}
 if(k==='cube'&&eventStep<6&&phaseTime>.75+eventStep*1.23){const count=eventStep<1?1:eventStep<3?2:3;spawn('spikes',980,H-112,{count,vx:-330});eventStep++;}
 if(k==='finale'&&eventStep===0&&phaseTime>.8){spawn('fire',900,160,{vx:-320,source:'finale',slow:true});eventStep++;}
}
function updateHazards(dt){for(const h of hazards){h.age+=dt;if(h.type==='bolt'){if(h.warning>0)h.warning-=dt;else h.active=(h.active||0)+dt;}else h.x+=(h.vx||-320)*dt;
 if(h.type==='bat'){h.x-=240*dt;h.y=180+Math.sin(h.age*5)*45;if(h.x<285&&!batCaught){batCaught=true;diamond=false;score+=250;playTone(900,.2,'triangle');for(let i=0;i<20;i++)particle(760,205,'#ffe475',220);spawn('diamond',h.x,h.y,{vx:-180});}}
 if(h.type==='stack')h.x-=35*dt;
 }
 hazards=hazards.filter(h=>h.x>-180&&h.age<12);}
function checkCollisions(){if(invulnerable>0||state!=='playing')return;let px=player.x,py=player.y;
 for(const h of hazards){let hit=false;
 if(h.type==='fire')hit=Math.hypot((h.x-px),(h.y-py))<31;
 if(h.type==='slash')hit=Math.abs(h.x-px)<36&&Math.abs(h.y-py)<31;
 if(h.type==='bolt'&&h.warning<=0)hit=Math.abs(px-h.x)<27&&Math.abs(py-h.y)<135;
 if(h.type==='spikes'&&player.mode==='cube'){let left=h.x-25,right=h.x+h.count*40;hit=px+20>left&&px-20<right&&py+20>H-137;}
 if(hit){lives--;invulnerable=1.35;player.vy=-230;playTone(110,.2,'sawtooth');for(let i=0;i<18;i++)particle(px,py,'#ff6a9c',200);if(lives<=0)setOverlay('dead');break;}
 }
}
function updateParticles(dt){for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.vx*=.98;p.vy*=.98;}particles=particles.filter(p=>p.life>0);}
// DRAWING
function draw(){ctx.clearRect(0,0,W,H);drawBackground();drawScenery();if(state==='playing'&&(phaseIndex===8||phaseIndex===9))drawCave();drawHazards();drawPlayer();drawParticles();drawForeground();if(state==='menu')drawTitleScene();if(state==='playing'&&phaseIndex===1)drawBoss();if(state==='playing'&&(phaseIndex===4||phaseIndex===6))drawGoldenBoss();if(state==='playing'&&phaseIndex===2)drawStackScene();if(state==='playing'&&phaseIndex===7)drawWindow();}
function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function drawBackground(){let cave=state==='playing'&&(phaseIndex===8||phaseIndex===9);let g=ctx.createLinearGradient(0,0,0,H);if(cave){g.addColorStop(0,'#13152c');g.addColorStop(.64,'#26213d');g.addColorStop(1,'#11101f');}else{g.addColorStop(0,'#11132c');g.addColorStop(.55,'#25234b');g.addColorStop(1,'#3b2853');}ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<stars.length;i++){let s=stars[i];let x=(s.x-time*18*s.s+W*3)%W;ctx.globalAlpha=s.a*(.72+.28*Math.sin(time*2+i));ctx.fillStyle=i%8===0?'#64eee2':'#d7d9ff';ctx.fillRect(x,s.y,s.r,s.r);}ctx.globalAlpha=1;
 if(!cave){ctx.fillStyle='#ffdc78';ctx.beginPath();ctx.arc(795,130,38,0,TAU);ctx.fill();ctx.fillStyle='#282347';ctx.beginPath();ctx.arc(810,118,36,0,TAU);ctx.fill();ctx.strokeStyle='#ffdf8a';ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(795,130,47,0,TAU);ctx.stroke();ctx.globalAlpha=1;}
 // distant hills
 ctx.fillStyle=cave?'#17162d':'#191a39';ctx.beginPath();ctx.moveTo(0,385);for(let x=0;x<=W;x+=40)ctx.lineTo(x,365+Math.sin(x*.012+time*.15)*28+Math.sin(x*.032)*13);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();}
function drawScenery(){const cave=state==='playing'&&(phaseIndex===8||phaseIndex===9);let scroll=time*48%240;
 if(!cave){for(let i=-1;i<6;i++){let x=i*240-scroll;ctx.fillStyle='#151730';ctx.fillRect(x+14,245,92,190);ctx.fillRect(x+6,231,108,18);ctx.fillRect(x+21,212,80,20);ctx.fillStyle='#292746';ctx.fillRect(x+36,278,47,156);ctx.fillStyle='#5e4664';ctx.fillRect(x+42,292,35,142);ctx.fillStyle='#17182f';ctx.fillRect(x+50,302,19,90);ctx.fillStyle='#edbc71';ctx.globalAlpha=.42;ctx.fillRect(x+52,362+Math.sin(time*3+i)*3,14,24);ctx.globalAlpha=1;}}
 else {for(let i=-1;i<8;i++){let x=i*150-(time*70%150);ctx.fillStyle='#19182d';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+65,0);ctx.lineTo(x+30,80+Math.sin(i*2)*22);ctx.lineTo(x+15,118);ctx.lineTo(x,65);ctx.fill();ctx.beginPath();ctx.moveTo(x+70,H);ctx.lineTo(x+132,H);ctx.lineTo(x+112,H-90-Math.sin(i*3)*20);ctx.lineTo(x+95,H-48);ctx.fill();}}
 // ground and geometric lane
 ctx.fillStyle=cave?'#26203a':'#17162e';ctx.fillRect(0,H-74,W,74);ctx.fillStyle=cave?'#6e5177':'#6d4868';ctx.fillRect(0,H-77,W,4);ctx.globalAlpha=.3;ctx.strokeStyle=cave?'#e787b9':'#9584c9';ctx.lineWidth=1;for(let x=-100;x<W+100;x+=48){ctx.beginPath();ctx.moveTo(x-(time*90%48),H-72);ctx.lineTo(x+40-(time*90%48),H);ctx.stroke();}ctx.globalAlpha=1;
}
function drawTitleScene(){ctx.save();ctx.globalAlpha=.8;drawKing(740,302,.75,false);drawBat(615,212,1);drawDiamond(613,209,10);ctx.restore();}
function drawKing(x,y,s,giant=true){ctx.save();ctx.translate(x,y);ctx.scale(s,s);if(giant){ctx.fillStyle='#414267';ctx.globalAlpha=.65;ctx.beginPath();ctx.ellipse(0,0,110,115,0,0,TAU);ctx.fill();ctx.globalAlpha=1;}
 // crown
 ctx.fillStyle='#ffcf5c';ctx.strokeStyle='#fff0a7';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-38,-94);ctx.lineTo(-45,-133);ctx.lineTo(-20,-113);ctx.lineTo(0,-148);ctx.lineTo(19,-113);ctx.lineTo(45,-134);ctx.lineTo(38,-92);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#f0eadc';ctx.strokeStyle='#9da0c3';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-54,44,43,0,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#24253d';ctx.beginPath();ctx.ellipse(-16,-57,7,10,0,0,TAU);ctx.ellipse(16,-57,7,10,0,0,TAU);ctx.fill();ctx.fillStyle='#ffcf5c';ctx.beginPath();ctx.arc(-16,-57,3,0,TAU);ctx.arc(16,-57,3,0,TAU);ctx.fill();ctx.strokeStyle='#555775';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-12,-34);ctx.lineTo(12,-34);ctx.stroke();ctx.fillStyle='#c9c8d8';for(let i=-1;i<=1;i++)ctx.fillRect(i*10-3,-32,6,9);
 ctx.strokeStyle='#e7e2d6';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-27,-13);ctx.lineTo(-36,46);ctx.lineTo(-22,81);ctx.moveTo(27,-13);ctx.lineTo(36,46);ctx.lineTo(22,81);ctx.moveTo(-36,46);ctx.lineTo(0,35);ctx.lineTo(36,46);ctx.stroke();ctx.beginPath();ctx.moveTo(-22,81);ctx.lineTo(-42,104);ctx.moveTo(22,81);ctx.lineTo(42,104);ctx.stroke();ctx.restore();}
function drawSkeleton(x,y,s=1,pose=0,golden=false){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle=golden?'#ffd76c':'#e9e6db';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.ellipse(0,-29,15,16,0,0,TAU);ctx.stroke();ctx.fillStyle=golden?'#6c4a14':'#1b1b31';ctx.beginPath();ctx.arc(-5,-31,2.7,0,TAU);ctx.arc(5,-31,2.7,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(-6,-21);ctx.lineTo(6,-21);ctx.stroke();ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(0,18);ctx.moveTo(-14,-4);ctx.lineTo(0,2);ctx.lineTo(14,-4);ctx.moveTo(0,18);ctx.lineTo(-10,36);ctx.moveTo(0,18);ctx.lineTo(11,36);ctx.stroke();ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,-8);ctx.moveTo(-8,-2);ctx.lineTo(8,-2);ctx.stroke();if(pose){ctx.strokeStyle='#d5daff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(12,-4);ctx.lineTo(25,-25+Math.sin(time*8)*3);ctx.stroke();ctx.fillStyle='#d8e6ff';ctx.fillRect(22,-34+Math.sin(time*8)*3,5,21);}if(golden){ctx.fillStyle='#ffce55';ctx.strokeStyle='#fff0a3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,-43);ctx.lineTo(-14,-57);ctx.lineTo(-5,-50);ctx.lineTo(0,-62);ctx.lineTo(6,-50);ctx.lineTo(14,-57);ctx.lineTo(12,-43);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
function drawStackScene(){let x=hazards.find(h=>h.type==='stack')?.x||800;for(let i=0;i<6;i++)drawSkeleton(x+(i%2)*30-15,405-i*39,.8,i%2);for(let i=0;i<4;i++){drawSkeleton(x+100+i*45,395,.82,1);ctx.save();ctx.translate(x+116+i*45,365);ctx.rotate(Math.sin(time*7+i)*.5);ctx.strokeStyle='#b9daff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(20,0);ctx.stroke();ctx.restore();}}
function drawBoss(){let scale=phaseTime<1? .8+phaseTime*.28:1.08;drawKing(807,303,scale,true);ctx.fillStyle='#dcd9d0';ctx.font='700 11px Space Mono';ctx.textAlign='center';ctx.fillText('BONE KING',808,445);}
function drawGoldenBoss(){drawSkeleton(816,389,1.35,0,true);if(diamond)drawDiamond(816,360,7);ctx.fillStyle='#ffdc7b';ctx.font='700 10px Space Mono';ctx.textAlign='center';ctx.fillText('GOLDEN GUARD',816,445);}
function drawWizard(){ctx.save();ctx.translate(814,355+Math.sin(time*2)*4);ctx.fillStyle='#6251a8';ctx.strokeStyle='#c2b5ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-34,55);ctx.quadraticCurveTo(-31,5,-18,-4);ctx.lineTo(-30,-31);ctx.lineTo(0,-79);ctx.lineTo(30,-31);ctx.lineTo(19,-4);ctx.quadraticCurveTo(34,8,39,55);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#eee8db';ctx.beginPath();ctx.ellipse(0,-20,17,19,0,0,TAU);ctx.fill();ctx.fillStyle='#f0cfff';ctx.shadowColor='#dd7cff';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(-6,-21,3,0,TAU);ctx.arc(7,-21,3,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d5c9ff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(29,48);ctx.lineTo(53,-42);ctx.stroke();ctx.fillStyle='#9afaff';ctx.shadowColor='#85edff';ctx.shadowBlur=16;ctx.beginPath();ctx.arc(55,-50,8+Math.sin(time*8)*2,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.font='700 10px Space Mono';ctx.textAlign='center';ctx.fillText('BONE WIZARD',0,76);ctx.restore();}
function drawWindow(){ctx.fillStyle='#20203c';ctx.fillRect(710,160,170,290);ctx.strokeStyle='#9aa2cb';ctx.lineWidth=7;ctx.strokeRect(710,160,170,290);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(795,162);ctx.lineTo(795,447);ctx.moveTo(713,300);ctx.lineTo(877,300);ctx.stroke();ctx.fillStyle='#403353';ctx.beginPath();ctx.moveTo(698,158);ctx.lineTo(795,89);ctx.lineTo(892,158);ctx.closePath();ctx.fill();if(diamond){drawKing(800,380,.45,false);drawDiamond(800,365,7);}ctx.fillStyle='#ffdc7b';ctx.font='700 10px Space Mono';ctx.textAlign='center';ctx.fillText(batCaught?'THE BAT GOT AWAY!':'FOLLOW THE BAT!',795,475);}
function drawCave(){ctx.fillStyle='#261e38';ctx.beginPath();ctx.moveTo(0,H-74);ctx.lineTo(0,H-195);ctx.quadraticCurveTo(170,H-225,360,H-190);ctx.quadraticCurveTo(610,H-150,960,H-210);ctx.lineTo(960,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();ctx.fillStyle='#51385d';ctx.fillRect(0,H-80,W,6);}
function drawBat(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);let flap=Math.sin(time*13)*10;ctx.fillStyle='#24223f';ctx.strokeStyle='#9a8ec2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-15,-12,-30,-24-flap);ctx.lineTo(-26,0);ctx.lineTo(-43,7);ctx.lineTo(-17,11);ctx.lineTo(0,4);ctx.quadraticCurveTo(15,-13,31,-24+flap);ctx.lineTo(26,0);ctx.lineTo(43,7);ctx.lineTo(17,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ff637f';ctx.beginPath();ctx.arc(0,0,8,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-4,-2,2,2);ctx.fillRect(3,-2,2,2);ctx.restore();}
function drawDiamond(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2)*.12);ctx.fillStyle='#71fff0';ctx.strokeStyle='#e3fffd';ctx.lineWidth=2;ctx.shadowColor='#69fff2';ctx.shadowBlur=15;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.75,0);ctx.lineTo(0,r);ctx.lineTo(-r*.75,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function drawHazards(){for(const h of hazards){if(h.type==='fire'){ctx.save();ctx.translate(h.x,h.y);ctx.shadowColor=h.source?.startsWith('gold')?'#ffd55a':'#ff623f';ctx.shadowBlur=22;ctx.fillStyle=h.source?.startsWith('gold')?'#ffcd55':'#ff6947';ctx.beginPath();ctx.arc(0,0,15+Math.sin(h.age*18)*2,0,TAU);ctx.fill();ctx.fillStyle='#fff3b1';ctx.beginPath();ctx.arc(-3,-3,6,0,TAU);ctx.fill();ctx.fillStyle='#ff9b4c';ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-27,-9+Math.sin(h.age*15)*4);ctx.lineTo(-24,0);ctx.lineTo(-28,9);ctx.closePath();ctx.fill();ctx.restore();}
 if(h.type==='slash'){ctx.save();ctx.translate(h.x,h.y);ctx.globalAlpha=Math.min(1,h.age*3)*Math.max(.15,1-h.age*.8);ctx.strokeStyle='#b9eaff';ctx.lineWidth=5;ctx.shadowColor='#9ceeff';ctx.shadowBlur=16;ctx.beginPath();ctx.arc(0,0,39,-1.15,.85);ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(0,0,48,-1.05,.7);ctx.stroke();ctx.restore();drawSkeleton(h.x+38,h.y+35,.72,1);}
 if(h.type==='bolt'){if(h.warning>0){ctx.strokeStyle='#a1a8ff';ctx.globalAlpha=.35+Math.sin(time*22)*.35;ctx.setLineDash([6,7]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(h.x,83);ctx.lineTo(h.x,H-80);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;}else {ctx.strokeStyle='#d5ecff';ctx.lineWidth=8;ctx.shadowColor='#86d7ff';ctx.shadowBlur=22;ctx.beginPath();ctx.moveTo(h.x,75);ctx.lineTo(h.x-11,132);ctx.lineTo(h.x+10,163);ctx.lineTo(h.x-12,210);ctx.lineTo(h.x+3,250);ctx.lineTo(h.x-5,H-78);ctx.stroke();ctx.shadowBlur=0;}}
 if(h.type==='spikes'){for(let i=0;i<h.count;i++){let x=h.x+i*40;ctx.fillStyle='#fc76a8';ctx.strokeStyle='#ffd2e4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-20,H-77);ctx.lineTo(x,H-125);ctx.lineTo(x+20,H-77);ctx.closePath();ctx.fill();ctx.stroke();}}
 if(h.type==='bat'){drawBat(h.x,h.y,1.1);if(batCaught)drawDiamond(h.x-2,h.y+7,7);}if(h.type==='diamond')drawDiamond(h.x,h.y,12);
 }}
function drawPlayer(){if(state==='menu'||state==='dead'||state==='win')return;if(invulnerable>0&&Math.floor(player.blink)%2)return;ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);
 if(player.mode==='ship'){ctx.shadowColor='#56f5e8';ctx.shadowBlur=17;ctx.fillStyle='#6bf5e8';ctx.strokeStyle='#f1ffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(27,0);ctx.lineTo(-18,-16);ctx.lineTo(-10,0);ctx.lineTo(-18,16);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#ffffbb';ctx.beginPath();ctx.moveTo(-16,-5);ctx.lineTo(-35,0);ctx.lineTo(-16,5);ctx.closePath();ctx.fill();ctx.fillStyle='#24344c';ctx.beginPath();ctx.arc(2,0,5,0,TAU);ctx.fill();}
 else{ctx.shadowColor='#c1ff7f';ctx.shadowBlur=14;ctx.fillStyle='#baff7c';ctx.strokeStyle='#f1ffdb';ctx.lineWidth=2;ctx.fillRect(-16,-16,32,32);ctx.strokeRect(-16,-16,32,32);ctx.shadowBlur=0;ctx.fillStyle='#182a37';ctx.fillRect(-8,-5,5,5);ctx.fillRect(4,-5,5,5);ctx.fillStyle='#fff';ctx.fillRect(-6,6,12,3);}
 ctx.restore();}
function drawParticles(){for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();}ctx.globalAlpha=1;}
function drawForeground(){// occasional floor bones and decorative candle glows
 for(let i=0;i<5;i++){let x=((i*227-time*100)%1100+1100)%1100-80;ctx.globalAlpha=.42;ctx.strokeStyle='#d7cfdf';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,H-54);ctx.lineTo(x+24,H-51);ctx.stroke();ctx.fillStyle='#e2d9ce';ctx.beginPath();ctx.arc(x,H-55,4,0,TAU);ctx.arc(x+24,H-50,4,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 if(state==='playing'&&phaseIndex===0){ctx.fillStyle='#bfc2ed';ctx.font='700 11px Space Mono';ctx.textAlign='center';ctx.fillText('HOLD TO LIFT  ·  RELEASE TO SINK',480,480);}
 if(state==='playing'&&phaseIndex===9){ctx.fillStyle='#e4d9f4';ctx.font='700 10px Space Mono';ctx.textAlign='left';ctx.fillText('TAP / SPACE TO JUMP',32,478);}}
function frame(now){let dt=Math.min(.04,(now-lastTime)/1000||0);lastTime=now;update(dt);draw();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
})();
