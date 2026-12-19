// A celebração usa unidades relativas à altura da imagem na perspectiva da câmera.
window.buildGoalShow=function buildGoalShow(scene,cam){
  'use strict';
  const T=THREE,TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
  const group=new T.Group();group.name='Show de gol';group.visible=false;scene.add(group);
  // One draw call per layer, interpolated falloff from the center of each light.
  function layer(order,additive){
    const cap=480,steps=9,pos=new T.BufferAttribute(new Float32Array(cap*steps*3*3),3);
    const col=new T.BufferAttribute(new Float32Array(cap*steps*3*4),4);
    pos.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage);
    const geo=new T.BufferGeometry();geo.setAttribute('position',pos);geo.setAttribute('color',col);
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,toneMapped:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending});
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=order;group.add(mesh);
    const arc=Array.from({length:steps+1},(_,i)=>[Math.cos(i/steps*TAU),Math.sin(i/steps*TAU)]);
    let n=0;
    function point(x,y,c,a){pos.setXYZ(n,x,y,0);col.setXYZW(n++,c.r,c.g,c.b,a)}
    function dot(x,y,r,c,a,edge=0){
      for(let k=0;k<steps;k++){
        point(x,y,c,a);point(x+arc[k][0]*r,y+arc[k][1]*r,c,a*edge);
        point(x+arc[k+1][0]*r,y+arc[k+1][1]*r,c,a*edge);
      }
    }
    function trail(x,y,tx,ty,r,c,a){
      const len=Math.hypot(tx,ty)||1,dx=-ty*r/len,dy=tx*r/len;
      point(x+dx,y+dy,c,a);point(x-dx,y-dy,c,a);point(x-tx,y-ty,c,0);
    }
    function flush(){geo.setDrawRange(0,n);pos.needsUpdate=col.needsUpdate=true;n=0}
    return {dot,trail,flush};
  }
  const dark=layer(801,false),glow=layer(802,true),cores=layer(803,false);
  const glyphs=[
    ['01110','10001','10000','10111','10001','10001','01110'],
    ['01110','10001','10001','10001','10001','10001','01110'],
    ['10000','10000','10000','10000','10000','10000','11111']
  ];
  const pods=[];
  glyphs.forEach((letter,i)=>letter.forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(bit==='1')pods.push({x:i*7+x-9,y:3-y,phase:pods.length*2.39996});
  })));
  const white=new T.Color(0xfffee9),ink=new T.Color(0x071834),teamColor=new T.Color(),accent=new T.Color();
  const colors=[0x53edff,0xffdf42,0xff5286,0x65ff95,0xbc85ff].map(c=>new T.Color(c));
  const bursts=Array.from({length:10},(_,i)=>({
    time:.2+i*.357,side:i%2?1:-1,x:.31+.09*((i*7)%5)/4,y:.05+.28*((i*3)%7)/6,
    phase:i*1.41,c:colors[i%colors.length]
  }));
  return function update(game,team){
    group.visible=game.phase==='goal';if(!group.visible)return;
    const t=game.goalTime||0,aspect=cam.aspect,distance=5;
    const height=2*distance*Math.tan(cam.getEffectiveFOV()*Math.PI/360);
    cam.getWorldQuaternion(group.quaternion);cam.getWorldPosition(group.position);group.translateZ(-distance);
    group.scale.setScalar(height);
    const step=Math.min(.022,aspect*.033),fade=clamp((4.2-t)/.38);
    teamColor.setHex(team?.shirt??0xffdd20);accent.copy(teamColor).lerp(white,.31);
    for(const p of pods){
      const phase=p.phase,f=clamp((t-.1*(1+Math.sin(phase)))/.94),ease=1-Math.pow(1-f,3);
      const x=(1-ease)*(p.x<0?-1:1)*aspect*(.29+.18*Math.cos(phase))+ease*p.x*step;
      const y=.177+p.y*step*ease+(1-ease)*(.13*Math.sin(phase)+.055)+Math.sin(t*3+phase)*step*.033;
      const a=fade*(.91+.09*Math.sin(phase+6*t)),r=step*.395;
      dark.dot(x,y,step*1.05,ink,.91*a,.1);glow.dot(x,y,r*2.2,accent,.6*a);
      cores.dot(x,y,r,accent,a,.94);cores.dot(x,y,r*.65,white,a,.97);
    }
    for(const b of bursts){
      const age=t-b.time;if(age<-.36||age>1.08)continue;
      const x=b.x*aspect*b.side,y=b.y,col=b.phase%3<1?teamColor:b.c;
      if(age<0){
        const rise=-age/.36,cy=y-.42*rise*rise;glow.trail(x,cy,0,.12,.003,col,fade);
        cores.dot(x,cy,.004,white,fade,.8);continue;
      }
      const radius=Math.min(.161,aspect*.163)*(1-Math.exp(-age*3.65)),fall=.135*age*age;
      const intensity=fade*clamp((1.08-age)*1.5);
      if(age<.22)glow.dot(x,y,.09,col,1-age/.22);
      for(let j=0;j<32;j++){
        const angle=b.phase+j*TAU/32,len=radius*(j%3===0?.64:1)*(.94+.06*Math.sin(7*j+b.phase));
        const dx=len*Math.cos(angle),dy=len*Math.sin(angle),u=x+dx,v=y+dy-fall;
        const brightness=intensity*(.74+.26*Math.cos(j*5+age*17));
        glow.trail(u,v,dx*.33,(dy-fall*1.8)*.33,.0024,col,brightness);
        glow.dot(u,v,.011,col,brightness*.62);
        cores.dot(u,v,.0032,j%4===0?white:col,brightness,.78);
      }
    }
    dark.flush();glow.flush();cores.flush();
  };
};
