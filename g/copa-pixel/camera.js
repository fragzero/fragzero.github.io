window.buildCamera=function(camera,canvas,game){
  const T=THREE,rad=Math.PI/180,clamp=T.MathUtils.clamp;
  const presets=[
    {name:'Lateral',yaw:0,pitch:33,distance:32},
    {name:'Ataque',yaw:-90,pitch:23,distance:21},
    {name:'Aérea',yaw:0,pitch:80,distance:53},
    {name:'Diagonal',yaw:-40,pitch:35,distance:29}
  ];
  const target=new T.Vector3(),focus=new T.Vector3(),position=new T.Vector3();
  let mode=0,yaw=0,pitch=0,distance=0,scale=1,free=false,initialized=false;
  const pointers=new Map();
  const label=document.getElementById('cameraName');
  function announce(){
    if(label)label.textContent=free?'Livre':presets[mode].name;
  }
  function select(index){
    mode=(index%4+4)%4;
    const p=presets[mode];yaw=p.yaw*rad;pitch=p.pitch*rad;distance=p.distance;
    free=false;initialized=false;announce();update(0);
  }
  function axes(x,z){
    const s=Math.sin(yaw),c=Math.cos(yaw);
    return {x:c*x+s*z,z:-s*x+c*z};
  }
  function resize(){
    camera.aspect=innerWidth/Math.max(1,innerHeight);
    camera.fov=camera.aspect<1?55:44;
    scale=clamp(Math.pow(1.32/camera.aspect,.54),1,1.8);
    camera.updateProjectionMatrix();initialized=false;
  }
  function update(dt){
    const b=game.ball,p=game.players[game.selected];
    const wide=mode===2&&!free;
    const dx=p.x-b.x,dz=p.z-b.z,separation=Math.hypot(dx,dz);
    const blend=Math.min(.23,3.6/(separation+.001));
    const ahead=mode===1&&!free?2.1:0;
    target.set(b.x+dx*blend+ahead,.62+Math.min(b.y*.36,1.15),b.z+dz*blend);
    if(game.crowd)target.set(b.x,b.y+.35,b.z);
    else if(wide){target.x*=.44;target.z*=.43;}
    if(!initialized||focus.distanceTo(target)>14)focus.copy(target);
    else focus.lerp(target,1-Math.exp(-Math.max(0,dt)*10));
    initialized=true;
    const radius=distance*scale,plane=Math.cos(pitch)*radius;
    // Keep the ball within the camera even during fast passes and tight zooms.
    const side=Math.sin(yaw),front=Math.cos(yaw),mx=b.x-focus.x,mz=b.z-focus.z;
    const h=radius*Math.tan(camera.fov*rad*.5),w=h*camera.aspect;
    const sx=mx*front-mz*side,sz=mx*side+mz*front;
    const ex=sx-clamp(sx,-w*.53,w*.53),ez=sz-clamp(sz,-h*.53,h*.53);
    focus.x+=ex*front+ez*side;focus.z+=ez*front-ex*side;
    position.set(side*plane,Math.sin(pitch)*radius,front*plane);
    camera.position.copy(focus).add(position);camera.lookAt(focus);camera.updateMatrixWorld();
  }
  function zoom(factor){distance=clamp(distance*factor,8,67);free=true;announce();update(0)}
  function rotate(dx,dy){yaw-=dx*.006;pitch=clamp(pitch+dy*.005,16*rad,86*rad);free=true;announce();update(0)}
  function span(){const [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  function bind(name,fn,options){if(canvas.addEventListener)canvas.addEventListener(name,fn,options)}
  bind('pointerdown',e=>{
    if(e.button>0)return;
    canvas.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  bind('pointermove',e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    const old=pointers.size===2?span():0,dx=e.clientX-prev.x,dy=e.clientY-prev.y;
    prev.x=e.clientX;prev.y=e.clientY;
    if(pointers.size===2)zoom(old/span());else rotate(dx,dy);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])bind(ev,e=>pointers.delete(e.pointerId));
  bind('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-130,130)*.0015))},{passive:false});
  bind('dblclick',()=>select(mode));
  resize();select(0);
  return {update,axes,select,resize,cycle:()=>select(mode+1),rotate,zoom,get mode(){return mode},get free(){return free},get focus(){return focus}};
};
