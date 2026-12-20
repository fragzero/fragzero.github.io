(()=>{
'use strict';
const $=id=>document.getElementById(id),g=window.match,T=THREE,canvas=$('view'),scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.1,300);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(err){if(window.software3D)renderer=software3D(canvas);else{$('title').textContent='WebGL indisponível';$('start').textContent='Tentar de novo';$('start').onclick=()=>location.reload();return}}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
buildStadium(scene);buildDistrict(scene);
const netFX=buildNetEffect(scene),showFX=buildGoalShow(scene,cam);
let stopGoal=()=>{};
scene.background=new T.Color(0x9bd2ed);
const sun=new T.DirectionalLight(0xfff3db,2.24);sun.position.set(-18,28,12);
scene.add(sun,new T.HemisphereLight(0xf6faff,0xb7c4b0,1.95));
const camera=buildCamera(cam,canvas,g);
$('camera').onclick=()=>camera.cycle();
const squad=new T.Group();scene.add(squad);
let animateSquad,teams=[],menu;
const rosters={
 BRA:'Bento Caetano Luan Davi Téo',POR:'Duarte Tomás Nuno Afonso Martim',ITA:'Enzo Riva Gallo Luca Vito',FRA:'Jules Malo Rémi Noé Luc',ESP:'Izan Teo Iker Leo Nico',GER:'Finn Jan Erik Leon Kai',ARG:'Nico Ríos Lauti Tomi Santi',PAR:'Ángel Rojas Beto Darío Tino',ENG:'Jack Dean Blake Jude Theo',NED:'Thijs Bas Daan Joost Bram',JPN:'Ren Haru Riku Kaito Sora',URU:'Facu Lalo Nacho Maxi Bauti',MEX:'Paco Memo Toño Luis Chava'
};
function choose(a,b){
 teams=[a,b];const kits=teams.map(t=>({...t,stripe:t.trim}));
 const ca=new T.Color(a.shirt),cb=new T.Color(b.shirt);
 if(Math.abs(ca.r-cb.r)+Math.abs(ca.g-cb.g)+Math.abs(ca.b-cb.b)<.34){
  kits[1].shirt=ca.getHSL({}).l>.55?0x17274e:0xfffcf3;kits[1].ink=kits[1].shirt===0x17274e?0xffffff:0x17274e;kits[1].trim=b.shirt;
 }
 for(const [i,id] of ['home','away'].entries()){
  $(id).textContent=teams[i].code;$(id).style.setProperty('--kit','#'+kits[i].shirt.toString(16).padStart(6,'0'));
 }
 scene.userData.fans?.(kits[0].shirt,kits[1].shirt);
 const materials=new Set();squad.traverse(o=>{if(o.isMesh){o.skeleton?.dispose();o.geometry.dispose();materials.add(o.material)}});materials.forEach(m=>m.dispose());squad.clear();
 for(const p of g.players){
  p.brazilTen=teams[p.team].code==='BRA'&&p.id%5===4;
  p.displayName=rosters[teams[p.team].code].split(' ')[p.id%5];
 }
 animateSquad=buildSquad(squad,g.players,kits);
}
function mesh(geo,mat){const o=new T.Mesh(geo,mat);scene.add(o);return o}
const dark=new T.MeshBasicMaterial({color:0x081e22,transparent:true,opacity:.36,depthWrite:false});
const disk=new T.CircleGeometry(1,18);
const shadows=[...g.players,g.ball].map(()=>{const m=mesh(disk,dark);m.rotation.x=-Math.PI/2;return m});
const lime=new T.MeshBasicMaterial({color:0xe8ff48,side:T.DoubleSide});
const ring=mesh(new T.RingGeometry(.88,.995,40),lime);ring.rotation.x=-Math.PI/2;
const pointer=mesh(new T.ConeGeometry(.34,.5,5),lime);pointer.rotation.z=Math.PI;
const bg=new T.IcosahedronGeometry(.405,5),points=new T.IcosahedronGeometry(1,0).attributes.position;
const pts=Array.from({length:points.count},(_,i)=>new T.Vector3().fromBufferAttribute(points,i));
const tint=[],v=new T.Vector3(),w=new T.Vector3();
for(let i=0;i<bg.attributes.position.count;i+=3){
 v.set(0,0,0);for(let j=0;j<3;j++)v.add(w.fromBufferAttribute(bg.attributes.position,i+j));v.normalize();
 const col=new T.Color(pts.some(q=>q.dot(v)>.947)?0x122039:0xffffff);for(let j=0;j<3;j++)tint.push(col.r,col.g,col.b);
}
bg.setAttribute('color',new T.Float32BufferAttribute(tint,3));
const ball=mesh(bg,new T.MeshLambertMaterial({vertexColors:true}));
const keys=new Set(),act={},joy={x:0,z:0};let sound=true,ac,ambience,preview=false,old='',last=performance.now(),t=0;
function enable(){if(sound&&window.AudioContext){ac??=new AudioContext();if(ac.state==='suspended')ac.resume();ambience??=window.crowdAmbience?.(ac)}}
function beep(freq,sec=.085,end=freq){if(!sound||!ac)return;let o=ac.createOscillator(),vol=ac.createGain(),now=ac.currentTime;o.type='square';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,now+sec);vol.gain.setValueAtTime(.045,now);vol.gain.exponentialRampToValueAtTime(.0001,now+sec);o.connect(vol);vol.connect(ac.destination);o.start();o.stop(now+sec)}
function start(){menu?.hide();enable();if(g.phase==='end')g.reset();if(g.phase==='paused')g.togglePause();if(g.phase==='ready')g.phase='play';beep(840,.2,1190)}
function pause(){cancelShot();if(preview){preview=false;g.reset();menu.show();hud();return}if(g.phase==="ready")return;if(g.phase==='end')return;g.togglePause();keys.clear();joy.x=joy.z=0}
$('start').onclick=start;$('pause').onclick=pause;$('sound').onclick=()=>{sound=!sound;if(!sound){stopGoal();ambience?.stop();ambience=null;}$('sound').textContent=sound?'♫':'×';enable();beep(550)};
let shotKey=null,shotStart=0,shooter=-1;
const meter=document.createElement('div');
meter.style.cssText='position:fixed;bottom:23%;left:50%;transform:translateX(-50%);background:#071824ed;color:white;padding:9px 14px;border-radius:9px;font:bold 14px monospace;z-index:20;pointer-events:none;text-align:center';
meter.hidden=true;document.body.appendChild(meter);
function power(now=performance.now()){return Math.min(1,Math.max(0,(now-shotStart-130)/1100))}
let shotDirection;
const aimDots=Array.from({length:7},(_,i)=>{
 const dot=new T.Mesh(new T.SphereGeometry(.1+i*.009,8,5),new T.MeshBasicMaterial({color:0xe4ff63}));
 dot.visible=false;scene.add(dot);return dot;
});
let aimSide=0,aimSince=0,forwardRun=false;
function sampleAim(now=performance.now()){
 const x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')+joy.x;
 const z=held('ArrowDown','KeyS')-held('ArrowUp','KeyW')+joy.z;
 const d=Math.hypot(x,z);
 if(d<=.08){aimSide=0;return}
 const v=camera.axes(x/d,z/d);
 if(v.x>.1)forwardRun=true;
 if(v.x<-.1)forwardRun=false;
 // Digital diagonals steer gradually. Analog input retains its full range.
 if(!joy.x&&!joy.z&&forwardRun&&Math.abs(v.z)>.1){
  const side=Math.sign(v.z);
  if(side!==aimSide){aimSide=side;aimSince=now}
  const offset=1.2+Math.min(6.8,Math.max(0,now-aimSince)*.005);
  const forward=Math.max(2,30-g.ball.x),length=Math.hypot(forward,offset);
  shotDirection={x:forward/length,z:side*offset/length};
 }else{aimSide=0;shotDirection=v}
}
function cancelShot(){shotKey=null;meter.hidden=true}
function beginShot(key,stamp){
 if(shotKey!==null||g.phase!=='play'||g.outTime>0)return;
 if(g.ball.owner!==g.selected){act.shoot=true;act.charge=0;delete act.aim;return}
 shotKey=key;shotStart=stamp;shooter=g.selected;
 const p=g.players[shooter];forwardRun=p.vx>.1;shotDirection={x:p.dx,z:p.dz};aimSide=0;sampleAim(stamp);
}
function releaseShot(key,stamp){
 if(shotKey!==key)return;
 if(g.phase==='play'&&g.ball.owner===shooter&&g.selected===shooter){
  sampleAim(stamp);act.aim=shotDirection;act.charge=power(stamp);act.shoot=true;
 }
 cancelShot();
}
const skip=document.createElement('button');
skip.id='skipGoal';skip.hidden=true;skip.textContent='Pular comemoração  »';
skip.style.cssText='position:fixed;right:4%;bottom:15%;z-index:200;pointer-events:auto;background:#102122e8;color:white;border:1px solid #cefa82;padding:12px 16px;border-radius:12px;font:bold 14px sans-serif;cursor:pointer';
document.body.appendChild(skip);
function skipGoal(){
 if(g.phase!=='goal')return;
 cancelShot();keys.clear();joy.x=joy.z=0;
 act.shoot=act.pass=act.slide=act.switch=false;
 g.skipGoal();
 if(preview){preview=false;g.reset();menu.show()}
 hud();
}
skip.onclick=skipGoal;
const binds={KeyF:'slide',Space:'shoot',KeyX:'pass',KeyC:'switch',KeyZ:'shoot'};
addEventListener('keydown',e=>{let k=e.code;
 if(g.phase==='goal'&&['Space','Enter','KeyZ'].includes(k)){e.preventDefault();if(!e.repeat)skipGoal();return}
 if(k==='KeyV'||/^Digit[1-4]$/.test(k)){e.preventDefault();if(!e.repeat)k==='KeyV'?camera.cycle():camera.select(Number(k.slice(-1))-1);return}
 if(g.phase==='ready' && document.body.classList.contains('in-menu'))return;
 if(g.phase==='ready'&&k==='Enter'){start();return}
 if(!/^(Arrow(Up|Down|Left|Right)|Key[WASDXCZPF]|Space|Escape|Enter)$/.test(k))return;e.preventDefault();if(e.repeat)return;enable();keys.add(k);if(shotKey!==null)sampleAim(e.timeStamp);if(k==='KeyP'||k==='Escape')pause();else if(k==='Enter'||(g.phase==='end'&&k==='Space'))start();else if(binds[k]==="shoot")beginShot(k,e.timeStamp);else if(binds[k])act[binds[k]]=true});
addEventListener('keyup',e=>{if(shotKey!==null)sampleAim(e.timeStamp);releaseShot(e.code,e.timeStamp);keys.delete(e.code)});addEventListener('blur',()=>{keys.clear();joy.x=joy.z=0;if(g.phase==='play')pause()});
for(const el of document.querySelectorAll('[data-action]'))el.onpointerdown=e=>{e.preventDefault();enable();if(g.phase==='goal'){skipGoal();return}if(el.dataset.action!=='shoot'){act[el.dataset.action]=true;return}
 el.setPointerCapture(e.pointerId);beginShot(e.pointerId,e.timeStamp);
 el.onpointerup=ev=>releaseShot(ev.pointerId,ev.timeStamp);el.onpointercancel=el.onlostpointercapture=ev=>{if(shotKey===ev.pointerId)cancelShot()}
};
const stick=$('stick');function drag(e){if(!stick.hasPointerCapture(e.pointerId))return;let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2,d=Math.max(30,Math.hypot(x,z));joy.x=x/d;joy.z=z/d;stick.firstElementChild.style.transform='translate('+joy.x*31+'px,'+joy.z*31+'px)'}
stick.onpointerdown=e=>{enable();stick.setPointerCapture(e.pointerId);drag(e)};stick.onpointermove=drag;stick.onlostpointercapture=()=>{joy.x=joy.z=0;stick.firstElementChild.style.transform=''};
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.resize()}
resize();addEventListener('resize',resize);
function hud(){
 const tm=Math.ceil(g.time);$('clock').textContent=String(Math.floor(tm/60)).padStart(2,'0')+':'+String(tm%60).padStart(2,'0');$('score').textContent=g.score.join(' – ');
 skip.hidden=g.phase!=='goal';
 if(old===g.phase)return;old=g.phase;
 if(old!=='ready')menu?.hide();
 $('choose').hidden=old!=='paused'&&old!=='end';
 $('prompt').hidden=old==='play';$('start').hidden=old==='goal';$('pause').textContent=old==='paused'?'▶':'Ⅱ';
 $('title').textContent=({ready:'COPA PIXEL',paused:'PAUSA',goal:'GOL! '+(teams[g.lastGoal]?.code||''),end:g.score[0]===g.score[1]?'EMPATE':g.score[0]>g.score[1]?'VITÓRIA!':'FIM DE JOGO'})[old]||'';
 $('start').textContent=old==='end'?'Jogar de novo':old==='paused'?'Continuar':'Jogar com o Brasil';
 $('prompt').classList.toggle('scored',old==='goal');document.body.classList.toggle('celebrating',old==='goal');
 stopGoal();stopGoal=()=>{};
 if(old==='end'&&sound&&ac)stopGoal=goalSound(ac,true);
 if(old==='goal'&&sound&&ac&&g.goalTime<.1)stopGoal=goalSound(ac)||stopGoal;
}
function frame(now){
 let dt=Math.min(.05,(now-last)/1000);last=now;
 let x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')+joy.x,z=held('ArrowDown','KeyS')-held('ArrowUp','KeyW')+joy.z,d=Math.max(1,Math.hypot(x,z));
 if(shotKey!==null)sampleAim();
 if(act.shoot||act.pass)beep(178,.115,45);
 if(g.phase!=='ready'||!document.body.classList.contains('in-menu'))g.update(dt,{...(shotKey!==null&&aimSide?{x:1,z:0}:camera.axes(x/d,z/d)),...act});act.shoot=act.pass=act.switch=act.slide=false;
 if(preview&&g.phase==='play'){preview=false;g.reset();menu.show()}
 if(shotKey!==null&&(g.phase!=='play'||g.ball.owner!==shooter||g.selected!==shooter))cancelShot();
 if(shotKey!==null)sampleAim();
 aimDots.forEach((dot,i)=>{
  dot.visible=shotKey!==null;
  if(dot.visible)dot.position.set(g.ball.x+shotDirection.x*(i+1)*.68,.16,g.ball.z+shotDirection.z*(i+1)*.68);
 });
 meter.hidden=g.phase!=='play'||(!g.outTime&&shotKey===null);
 if(!meter.hidden){
  const n=Math.round(power()*12);
  meter.textContent=g.crowd?(g.crowd.t<1.12?'É DA TORCIDA!':'DEVOLVEU!'):g.outTime?'FORA!':(n===0?'TOQUE RASTEIRO':n>8?'FORTE E ALTO':'FORÇA E ALTURA')+'  '+'▰'.repeat(n)+'▱'.repeat(12-n);
  meter.style.color=n>8&&!g.outTime?'#ffab65':'#deff79';
 }
 ambience?.update(g);
 if(g.phase==='play')t+=dt;hud();
 const b=g.ball,me=g.players[g.selected],live=g.phase==='paused'||g.phase==='end'?0:dt;
 animateSquad(live,g);
 for(let i=0;i<shadows.length;i++){
   const p=g.players[i]||b,m=shadows[i];m.position.set(p.x+(p===b?.06:.16),.021,p.z-.04);
   if(p===b)m.scale.set(.41,.31,1);else m.scale.set(.74,.47,1);
 }
 ring.position.set(me.x,.042,me.z);pointer.position.set(me.x,3.15+Math.sin(t*5)*.1,me.z);pointer.rotation.y=t*2;
 ball.position.set(b.x,b.y+.413,b.z);
 if(g.phase==='play'){ball.rotateOnWorldAxis(axisZ,-b.vx*dt/.41);ball.rotateOnWorldAxis(axisX,b.vz*dt/.41)}
 camera.update(dt);
 const celebrating=g.phase==='goal'||(g.phase==='paused'&&g.impact&&g.goalTime<8.2);
 if(celebrating){
  const side=g.lastGoal?-1:1,progress=Math.min(1,Math.max(0,(g.goalTime-.35)/2.45)),pull=progress*progress*(3-2*progress);
  const dist=Math.max(1,.92/cam.aspect);
  cam.position.set(side*(31-(12+7*pull)*dist),4.9+pull*2,side*(4.4-8*pull));
  cam.lookAt(31*side,2.1+pull*1.2,g.impact.z*.5*(1-pull));cam.updateMatrixWorld();
 }
 const hero=g.players[g.scorer],close=!!(celebrating&&hero&&g.goalTime>=2.8);
 ring.visible=pointer.visible=!celebrating;
 $('broadcast').hidden=!close||g.phase==='paused';
 $('title').hidden=close&&g.phase==='goal';
 for(const [i,obj] of squad.children.entries()){
   const visible=!close||i===g.scorer||Math.hypot(g.players[i].x-hero.x,g.players[i].z-hero.z)>6;
   obj.visible=shadows[i].visible=visible;
 }
 if(close){
   const u=Math.min(1,(g.goalTime-2.8)/3.4),dist=(4.35+7.6*(1-u)**2)*Math.max(1,.67/cam.aspect);
   const angle=Math.atan2(hero.dx,hero.dz)+.12*Math.sin(u*Math.PI);
   cam.position.set(hero.x+Math.sin(angle)*dist,1.48+.68*(1-u),hero.z+Math.cos(angle)*dist);
   cam.lookAt(hero.x,1.22+.13*u,hero.z);cam.updateMatrixWorld();
   $('playerNo').textContent=hero.number;
   $('playerName').textContent=hero.displayName;
   $('goalTeam').textContent=teams[g.lastGoal].name+'  •  '+(hero.team===g.lastGoal?'GOL':'GOL CONTRA')+'  •  '+g.score.join(' × ');
   $('broadcast').style.setProperty('--team','#'+teams[g.lastGoal].shirt.toString(16).padStart(6,'0'));
 }
 netFX(g);showFX(close?{phase:'play'}:g,teams[g.lastGoal]||teams[0]);
 scene.userData.cheer?.(now*.001,g.phase==="goal",cam,g.crowd);renderer.render(scene,cam);requestAnimationFrame(frame)
}
const axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1);
menu=setupMenu(choose,start,()=>{enable();preview=true;g.previewGoal();hud()});
$('choose').onclick=()=>{preview=false;keys.clear();g.reset();menu.show();hud()};
requestAnimationFrame(frame)
})();
