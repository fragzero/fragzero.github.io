// Copa Pixel • jogadores articulados, com uma malha por parte móvel.
window.buildSquad = function buildSquad(scene, players, uniforms) {
  'use strict';
  const T=THREE, PI=Math.PI, clamp=T.MathUtils.clamp;
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const kits=[
    {shirt:0xffdc10,trim:0x06794b,short:0x1646ca,sock:0xfffceb,ink:0x03553c,stripe:0xffe13a},
    {shirt:0xe81e36,trim:0x046247,short:0x075943,sock:0xe22132,ink:0xfff0c0,stripe:0xffcf46},
    {shirt:0x00d9d2,trim:0x113675,short:0x102f58,sock:0x0bcac7,ink:0x0a2752,stripe:0x93fffb},
    {shirt:0xad6bfe,trim:0x342154,short:0x36235f,sock:0x8b52d9,ink:0xfaffee,stripe:0xebbaff}
  ];
  for(let side=0; side<2; side++){
    if(uniforms?.[side])kits[side]={...kits[side],...uniforms[side]};
  }
  const complexions=[0xd78b51,0x985536,0xf0ad72,0x77402b,0xbb7042,0xf1b780,0xba7149,0xe09a5b,0xd28e5c,0xe9ab75];
  const hairstyles=[0x261919,0x1e1618,0x532f22,0x221919,0x1c1518,0x573626,0x2c1d1a,0xc18139,0x251a1a,0x38221d];
  const boots=[0x141c35,0x15203a,0xf54f22,0x14203d,0x131b31,0x202133,0x172035,0x22223b,0x1c2753,0x131829];
  const numbers=[1,3,7,9,10,1,4,8,11,7];
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  const white=0xfffbed, black=0x161529;
  const colors=new Map();
  function group(parent,name,x=0,y=0,z=0){
    const node=new T.Group(); node.name=name;node.position.set(x,y,z);parent.add(node);return node;
  }
  // Build the face colours directly into the geometry, so details need no extra draw calls.
  function part(parent,name,build){
    const vertices=[],tints=[];
    function triangle(a,b,c,col) {
      if(!colors.has(col))colors.set(col,new T.Color(col));
      const {r,g,b:blue}=colors.get(col);
      vertices.push(...a,...b,...c);tints.push(r,g,blue,r,g,blue,r,g,blue);
    }
    function quad(a,b,c,d,col){triangle(a,b,c,col);triangle(a,c,d,col);}
    function block(x,y,z,w,h,d,col,chamfer=.14,taper=1,bevel=0){
      const ring=(height,k)=>{
        const X=w*.5*k, Z=d*.5*k, c=Math.min(X,Z)*chamfer;
        return [[-X+c,Z],[X-c,Z],[X,Z-c],[X,-Z+c],[X-c,-Z],[-X+c,-Z],[-X,-Z+c],[-X,Z-c]]
          .map(([a,b])=>[x+a,y+height,z+b]);
      };
      const bottom=ring(-h*.5,bevel?.86:1),top=ring(h*.5,taper*(bevel?.86:1));
      const rings=bevel?[bottom,ring(-h*.5+bevel,1),ring(h*.5-bevel,taper),top]:[bottom,top];
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        if(chamfer===0 && i%2)continue;
        triangle([x,y+h/2,z],top[i],top[j],col);
        triangle([x,y-h/2,z],bottom[j],bottom[i],col);
        for(let k=1;k<rings.length;k++){
          const a=rings[k-1],b=rings[k];
          quad(a[i],a[j],b[j],b[i],col);
        }
      }
    }
    function number(n,y,z,unit,ink){
      const str=String(n);
      for(let i=0;i<str.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++){
        if(!(Number(digits[+str[i]][j])&(4>>k)))continue;
        const x=(i*4+k-(str.length*4-2)/2)*unit*Math.sign(z);
        const yy=y+(2-j)*unit, half=unit*.51, dx=half*Math.sign(z);
        quad([x-dx,yy-half,z],[x+dx,yy-half,z],[x+dx,yy+half,z],[x-dx,yy+half,z],ink);
      }
    }
    build(block,number,quad);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.computeVertexNormals();
    const obj=new T.Mesh(geo,material);obj.name=name;obj.castShadow=true;parent.add(obj);return obj;
  }
  const squad=players.map(p=>{
    const {id,keeper,team}=p, kit=kits[team+(keeper?2:0)], skin=complexions[id],hair=hairstyles[id],num=p.tripo?10:numbers[id];
    p.number=num;
    const root=group(scene,(team?'Visitante ':'Mandante ')+num,p.x,0,p.z);
    root.rotation.y=Math.atan2(p.dx,p.dz);
    const hips=group(root,'quadril',0,.91,0);
    const body=group(hips,'tronco');
    part(body,'camisa '+num,(box,number)=>{
      box(0,.04,0,.66,.22,.43,kit.short,.26,1.02,.03);
      box(0,.434,0,.60,.68,.425,kit.shirt,.28,1.20,.055);
      box(0,.145,0,.632,.066,.442,kit.trim,.28);
      box(0,.77,0,.36,.09,.335,kit.trim,.45);
      box(0,.802,0,.245,.155,.235,skin,.42);
      for(const side of [-1,1]){
        box(side*.246,.734,0,.162,.06,.37,kit.trim,.25);
        box(side*.24,.757,0,.124,.035,.358,kit.stripe,.3);
      }
      box(.175,.584,.247,.107,.116,.036,kit.trim,.32,1.12);
      box(.175,.595,.267,.057,.052,.01,kit.stripe,.15);
      box(-.165,.60,.246,.096,.029,.025,kit.ink,.12);
      number(num,.372,.256,.043,kit.ink);
      number(num,.454,-.258,.070,kit.ink);
    });
    const head=group(body,'cabeça',0,.817,.014);
    part(head,'rosto e cabelo',box=>{
      box(0,.334,0,.71,.675,.649,skin,.41,1.03,.09);
      box(0,.375,-.225,.699,.523,.33,hair,.53,1.06,.055);
      for(const s of [-1,1]){
        box(s*.35,.297,0,.109,.175,.14,skin,.45,1,.034);
        box(s*.328,.459,.068,.07,.193,.236,hair,.26);
        box(s*.144,.335,.327,.122,.112,.028,white,.14);
        box(s*.136,.336,.347,.066,.103,.028,black,.18);
        box(s*.146,.424,.333,.148,.044,.047,hair,.2);
      }
      box(0,.249,.35,.096,.081,.079,skin,.31,1,.017);
      box(0,.157,.32,.142,.026,.029,0x682f27,.14);
      const style=id%5;
      box(0,.608,-.019,.764,.238,.718,hair,.4,1,.061);
      if(style===1 || style===4) {
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          box(i*.236,.684+((i+j+id)%2)*.048,j*.22,.291,.194,.287,hair,.53,.91,.048);
        }
      } else if(style===2){
        box(-.084,.723,.064,.52,.169,.526,hair,.28,.85,.038);
        box(-.189,.519,.292,.226,.127,.091,hair,.26);
      } else if(style===3) {
        box(0,.691,-.033,.24,.155,.643,hair,.46,.85,.045);
        box(0,.493,-.013,.765,.07,.707,kit.trim,.39);
      } else {
        box(.084,.676,.077,.613,.147,.556,hair,.4,.93,.04);
        box(0,.119,.217,.459,.105,.201,hair,.41,.98,.024);
      }
    });
    const cheer=part(head,'grito de gol',box=>{
      box(0,0,0,.218,.119,.034,0x561b28,.48,.92,.012);
      box(0,.033,.019,.175,.033,.008,white,.25);
      box(0,-.035,.019,.114,.026,.008,0xf06162,.32);
    });
    cheer.position.set(0,.14,.345);
    cheer.visible=false;
    const legs=[],arms=[];
    for(const s of [-1,1]){
      const thigh=group(hips,'coxa',s*.183,0,0);
      part(thigh,'calção',box=>{
        box(0,-.248,0,.226,.302,.235,skin,.4,1.13,.025);
        box(0,-.095,0,.332,.302,.377,kit.short,.32,.96,.033);
        box(0,-.222,0,.334,.048,.378,kit.stripe,.3);
        box(s*.159,-.109,0,.026,.197,.087,kit.stripe,.1);
      });
      const shin=group(thigh,'joelho',0,-.37,0);
      part(shin,'meião e chuteira',box=>{
        box(0,-.044,0,.222,.155,.221,skin,.39);
        box(0,-.246,0,.212,.346,.224,kit.sock,.37,1.14,.018);
        box(0,-.123,0,.245,.054,.254,kit.trim,.39);
        box(0,-.189,0,.237,.028,.242,kit.stripe,.38);
        box(0,-.435,.079,.28,.165,.456,boots[id],.4,1,.037);
        box(0,-.512,.079,.286,.056,.46,0x111529,.35);
        box(0,-.39,.204,.218,.057,.078,kit.stripe,.25);
      });
      legs.push({s,thigh,shin});
      const upper=group(body,'ombro',s*.394,.638,0);
      part(upper,'manga',box=>{
        box(0,-.195,0,.179,.35,.19,keeper?kit.shirt:skin,.44,1.16,.024);
        box(0,-.05,0,.264,.298,.315,kit.shirt,.39,1.08,.046);
        box(0,-.181,0,.27,.067,.31,kit.trim,.37);
        if(id===4||id===9)if(s===-1)box(0,-.255,0,.224,.069,.248,0xffad12,.38);
      });
      const fore=group(upper,'cotovelo',0,-.327,0);
      part(fore,keeper?'luva':'mão',box=>{
        box(0,-.12,0,.168,.27,.185,keeper?kit.shirt:skin,.38,1.09,.026);
        box(0,-.244,0,.188,.063,.214,keeper?kit.trim:white,.39);
        box(0,-.334,.01,keeper?.26:.197,keeper?.24:.196,keeper?.267:.215,keeper?white:skin,.49,1,.035);
        if(keeper)box(0,-.332,.14,.175,.09,.036,kit.trim,.26);
      });
      arms.push({s,upper,fore});
    }
    const pads=[];
    hips.traverse(o=>{
      if(o.isMesh&&o!==cheer){
        o.geometry.computeBoundingBox();
        pads.push(o);
      }
    });
    return {root,hips,body,head,cheer,legs,arms,pads,phase:id*1.707,pace:0,kick:0};
  });
  players.forEach((p,i)=>{if(p.tripo)window.installTeo?.(squad[i])});
  // Lowest corner of each articulated limb in the current pose, including the gloves.
  function groundPose(r,air){
    r.hips.position.y=0;
    r.root.updateMatrixWorld(true);
    let lowest=Infinity;
    for(const m of r.pads){
      const {min,max}=m.geometry.boundingBox,e=m.matrixWorld.elements;
      const y=e[13]+e[1]*(e[1]<0?max.x:min.x)+e[5]*(e[5]<0?max.y:min.y)+e[9]*(e[9]<0?max.z:min.z);
      lowest=Math.min(lowest,y);
    }
    r.hips.position.y=.003-lowest+air;
  }
  let time=0,previousOwner=-1;
  const update=(dt,game)=>{
    if(game.phase==='paused')return;
    dt=clamp(dt,0,.08);
    time+=dt;
    const ball=game.ball;
    if(previousOwner>=0 && ball.owner===-1 && Math.hypot(ball.vx,ball.vz)>9 && squad[previousOwner]){
      squad[previousOwner].kick=.32;
    }
    previousOwner=ball.owner;
    for(let i=0;i<squad.length;i++){
      const p=players[i],r=squad[i],{root,hips,body,head,legs,arms}=r;
      const hero=game.phase==='goal'&&game.scorer===i;
      const gt=hero?game.goalTime:0;
      const running=hero&&gt>=2.8&&gt<6.2;
      const speed=game.phase==='play'||running?Math.hypot(p.vx,p.vz):0;
      const moving=clamp(speed/(running?2.7:6.2),0,1), keeper=p.keeper;
      const sliding=!hero&&p.slide>0, falling=!hero&&p.fall>0;
      const diving=!hero&&keeper&&!!p.diving;
      const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
      const slide=sliding?smooth(.52-p.slide,0,.115)*smooth(p.slide,0,.16):0;
      const fall=falling?smooth(1.05-p.fall,0,.26)*smooth(p.fall,0,.4):0;
      const dive=diving?clamp(p.divePose??1,0,1):0;
      const lift=T.MathUtils.smoothstep(gt,6.10,6.54);
      const pump=Math.sin((gt-6.45)*10.5);
      r.cheer.visible=hero&&gt>3.18;
      if(r.cheer.visible)r.cheer.scale.y=.58+lift*(.46+.16*pump);
      const celebrating=game.phase==='goal'&&game.lastGoal===p.team;
      const ready=keeper && !celebrating && Math.abs(p.x-ball.x)<15;
      const idle=Math.sin(time*3.7+i*1.41);
      r.pace+=(moving-r.pace)*(1-Math.exp(-dt*18));
      const pace=r.pace;
      r.phase+=dt*((running?9:7)+Math.min(speed,10)*1.34);
      const wave=Math.sin(r.phase),step=wave*pace;
      const faceBall=keeper || (speed<.2 && ball.owner!==i);
      let yaw=faceBall?Math.atan2(ball.x-p.x,ball.z-p.z):Math.atan2(p.dx,p.dz);
      if(hero||sliding||falling)yaw=Math.atan2(p.dx,p.dz);
      else if(celebrating)yaw=.24;
      const delta=yaw-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*16));
      if(diving)root.rotation.y=p.team===0?PI/2:-PI/2;
      hips.rotation.z=diving?(p.diveRoll||0):0;
      root.position.set(p.x,0,p.z);
      const cycle=1-r.kick/.32;
      const strike=r.kick>0?Math.sin(PI*Math.pow(cycle,.66)):0;
      r.kick=Math.max(0,r.kick-dt);
      const jump=hero?.39*lift*Math.max(0,Math.sin((gt-6.24)*8.1)):celebrating?.36*Math.abs(Math.sin(time*7+i)):0;
      body.rotation.x=.045+.13*pace-.23*strike+(ready?.13:0)+idle*.018;
      body.rotation.y=-.18*step+.26*strike;
      body.rotation.z=.055*step+.078*strike;
      head.rotation.x=-body.rotation.x*.85-.08+.025*idle;
      head.rotation.y=-body.rotation.y+.075*Math.sin(time*2.1+i);
      if(hero){
        body.rotation.x+=.09*pace-lift*(.17+.09*pump);
        body.rotation.z+=.085*step+lift*.14*Math.sin(gt*6);
        body.rotation.y-=.105*step;
        head.rotation.y=-body.rotation.y;
        head.rotation.x=-body.rotation.x-.052-lift*.042*pump;
      }
      head.position.y=.817+.012*idle;
      let ground=0;
      for(const {s,thigh,shin} of legs){
        const swinging=Math.max(0,s*Math.cos(r.phase));
        const kicking=s===-1?strike:0;
        const a=(-s*step*(running?.94:.70)-.10-.24*swinging*pace)*(1-kicking)-1.21*kicking-(ready?.18:0);
        const b=(.15+pace*(.19+.89*swinging))*(1-kicking)+.09*kicking+(ready?.35:0);
        thigh.rotation.x=a; thigh.rotation.z=s*(.055+(ready?.16:0));
        shin.rotation.x=b;
        const footZ=Math.sin(a+b)>0?.309:-.151;
        const sole=.37*Math.cos(a)+.54*Math.cos(a+b)+footZ*Math.sin(a+b);
        ground=Math.max(ground,sole*Math.cos(thigh.rotation.z)+.115*Math.abs(Math.sin(thigh.rotation.z)));
      }
      hips.position.y=ground+jump+(running?.115:.036)*pace*Math.pow(wave,2);
      for(const {s,upper,fore} of arms){
        upper.scale.y=1+.37*dive;
        upper.position.y=.638+.105*dive;
        upper.rotation.x=s*step*.79+.09-.14*strike;
        upper.rotation.z=s*((celebrating?2.53:ready?.81:.21)+.06*idle+.15*pace+.55*strike);
        fore.rotation.x=-.32-.69*pace-.29*strike-(ready?.36:0)+.055*idle;
        if(hero){
          upper.rotation.x=s*step*1.27-.14+.23*lift*pump;
          upper.rotation.z=s*(.26+.24*pace+lift*(2.22+.28*Math.sin((gt-6.35)*10+s*.52)));
          fore.rotation.x=-.33-1.03*pace-lift*(.37+.47*pump);
        }
      }
      if(sliding||falling||diving){
        const k=diving?dive:falling?fall:slide;
        const stumble=falling?Math.sin(PI*smooth(1.05-p.fall,0,.32)):0;
        const rise=falling?Math.sin(PI*smooth(p.fall,0,.4)):0;
        body.rotation.x=mix(body.rotation.x,diving?.025:falling?1.51:-1.03,k)+.26*rise;
        body.rotation.z=mix(body.rotation.z,falling?.22:sliding?-.19:0,k);
        body.rotation.y=mix(body.rotation.y,falling?-.17:0,k);
        head.rotation.x=mix(head.rotation.x,diving?-.12:falling?-.23:.66,k);
        head.rotation.y=mix(head.rotation.y,falling?.58:0,k);
        for(const {s,thigh,shin} of legs){
          const lead=s===-1;
          const thighAngle=diving?-.08:falling?(lead?1.49:1.31):(lead?-1.62:-2.08);
          const knee=diving?.18:falling?(lead?.21:.52):(lead?.075:1.12);
          thigh.rotation.x=mix(thigh.rotation.x,thighAngle,k)-rise*(lead?.87:.33);
          thigh.rotation.z=mix(thigh.rotation.z,s*(diving?.008:falling?.16:.21),k);
          shin.rotation.x=mix(shin.rotation.x,knee,k)+rise*.9;
        }
        for(const {s,upper,fore} of arms){
          upper.rotation.x=mix(upper.rotation.x,diving?.32:falling?-2.43:.53,k)-.69*stumble;
          upper.rotation.z=mix(upper.rotation.z,s*(diving?3.03:falling?.62:s<0?.98:1.36),k);
          fore.rotation.x=mix(fore.rotation.x,diving?-.08:falling?-.95:-.48,k);
        }
        groundPose(r,diving?Math.max(0,p.diveHeight||0):0);
      }
      r.tripo?.();
    }
  };
  update(0,{ball:{owner:-1,x:0,z:0},phase:'ready'});
  previousOwner=window.match?.ball?.owner??-1;
  return update;
};
