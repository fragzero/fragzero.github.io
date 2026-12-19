// Subdivide the two goal nets once. Only update their vertices while the net moves.
window.buildNetEffect = function buildNetEffect(scene) {
  const T=THREE;
  let net;
  scene.traverse(obj=>{
    if(net || !obj.isLineSegments)return;
    const a=obj.geometry.getAttribute('position');
    if(!a||a.count<20)return;
    let left=false,right=false;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i);
      if(Math.abs(x)<29.99 || Math.abs(x)>32.31 || Math.abs(a.getZ(i))>5.01 || a.getY(i)>3.51)return;
      if(x<0)left=true;else right=true;
    }
    if(left&&right)net=obj;
  });
  if(!net)return ()=>{};
  const source=net.geometry, a=source.getAttribute('position'), coords=[], index=[];
  const v=new T.Vector3(), w=new T.Vector3();
  for(let k=0;k<a.count;k+=2){
    v.fromBufferAttribute(a,k);w.fromBufferAttribute(a,k+1);
    const count=Math.ceil(v.distanceTo(w)/.125);
    for(let i=0;i<=count;i++){
      const t=i/count,n=coords.length/3;
      coords.push(v.x+(w.x-v.x)*t,v.y+(w.y-v.y)*t,v.z+(w.z-v.z)*t);
      if(i)index.push(n-1,n);
    }
  }
  const geo=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setIndex(index);geo.computeBoundingSphere();
  geo.boundingSphere.radius+=1.2;
  net.geometry=geo;
  source.dispose();
  const base=pos.array.slice();
  let active=false,last=-1,side=0;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  return game=>{
    if(game.phase==='paused')return;
    const time=game.goalTime-.16;
    if(game.phase!=='goal'||!game.impact||!(time>0)||time>2.7){
      if(active){pos.array.set(base);pos.needsUpdate=true;active=false;last=-1;}
      return;
    }
    const dir=game.lastGoal===0?1:-1;
    if(active&&time===last&&dir===side)return;
    if(side!==dir)pos.array.set(base);
    active=true;last=time;side=dir;
    const y0=Math.max(.12,Math.min(3.38,game.impact.y)),z0=Math.max(-4.9,Math.min(4.9,game.impact.z));
    const x0=32.3-1.06*y0/3.5;
    for(let i=0;i<base.length;i+=3){
      const x=base[i]*dir;
      if(x<0)continue;
      const y=base[i+1],z=base[i+2],dy=y-y0,dz=z-z0;
      const r=Math.hypot(x-x0,dy,dz);
      const edge=Math.min(y,3.5-y,5-Math.abs(z));
      // Zero displacement at the rigid bars and net anchors.
      const free=smooth(edge/.24)*smooth((x-30)/.36);
      const peak=time-.13;
      const bulge=peak<0?smooth(time/.13):Math.exp(-6.7*peak)*Math.cos(16*peak);
      const arrival=time-r/8.2;
      const wave=arrival>0?.21*Math.sin(21*arrival)*Math.exp(-4.6*arrival-.45*r)*smooth(r/.85):0;
      const shift=free*(.85*Math.exp(-r*r*.53)*bulge+wave)*smooth((2.7-time)/.28);
      pos.array[i]=base[i]+dir*shift;
      pos.array[i+1]=y-dy*shift*.105;
      pos.array[i+2]=z-dz*shift*.105;
    }
    pos.needsUpdate=true;
  };
};
