window.buildStadium = function buildStadium(scene) {
  const T = THREE;
  let seed = 192847;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const choose = arr => arr[Math.floor(random()*arr.length)];
  function canvas(w,h) {
    const c = document.createElement("canvas");
    c.width=w; c.height=h;
    return c.getContext("2d");
  }
  function texture(ctx) {
    const t=new T.CanvasTexture(ctx.canvas);
    t.colorSpace=T.SRGBColorSpace;
    t.magFilter=T.NearestFilter;
    t.minFilter=T.LinearMipMapLinearFilter;
    return t;
  }
  const field=canvas(1440,960);
  const W=field.canvas.width, H=field.canvas.height;
  const turf=field.createImageData(W,H);
  for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i+=4) {
    const u=(x-W/2)/16, v=(y-H/2)/16;
    const track=Math.abs(v)>20.6 || Math.abs(u)>33.7;
    const stripe=(Math.floor((u+30)/5)&1)?6:-5;
    const noise=(random()-.5)*16+(random()-.5)*6;
    const shade=(Math.abs(u)>30 || Math.abs(v)>18)?-7:0;
    turf.data[i]=(track?28:41+stripe+shade)+noise;
    turf.data[i+1]=(track?61:145+stripe*1.25+shade)+noise;
    turf.data[i+2]=(track?66:68+stripe*.6+shade)+noise;
    turf.data[i+3]=255;
  }
  field.putImageData(turf,0,0);
  field.translate(W/2,H/2); field.scale(16,16);
  field.strokeStyle="#e4f4d4"; field.fillStyle="#e4f4d4";
  field.lineWidth=.145;
  const PI=Math.PI;
  function arc(x,z,r,a=0,b=PI*2,fill=false) {
    field.beginPath(); field.arc(x,z,r,a,b); fill?field.fill():field.stroke();
  }
  function line(a,b,c,d) {
    field.beginPath(); field.moveTo(a,b); field.lineTo(c,d); field.stroke();
  }
  field.strokeRect(-30,-18,60,36);
  line(0,-18,0,18);
  arc(0,0,5); arc(0,0,.22,0,2*PI,true);
  for(const sign of [-1,1]){
    field.save(); field.scale(sign,1);
    field.strokeRect(21,-10,9,20);
    field.strokeRect(26.7,-6.65,3.3,13.3);
    arc(23.6,0,.19,0,2*PI,true);
    const angle=Math.acos(2.6/4.6);
    arc(23.6,0,4.6,PI-angle,PI+angle);
    arc(30,18,.95,PI,1.5*PI); arc(30,-18,.95,PI*.5,PI);
    field.restore();
  }
  field.strokeStyle="rgba(9,45,42,.48)";
  field.fillStyle="rgba(8,35,34,.17)";
  for(const sign of [-1,1]){
    const x=30*sign, back=x+2.3*sign;
    field.beginPath(); field.moveTo(x,-5); field.lineTo(back,-5);
    field.lineTo(back,5); field.lineTo(x,5); field.fill();
    field.lineWidth=.14;
    for(const z of [-5,5]){
      line(x,z,x+1.24,z+.94); line(x+1.24,z+.94,back,z);
    }
    line(x+1.24,-4.06,x+1.24,5.94);
    for(const z of [-18,18]) line(x,z,x+.58,z+.45);
  }
  const ground = new T.Mesh(new T.PlaneGeometry(90,60),new T.MeshBasicMaterial({map:texture(field)}));
  ground.rotation.x=-PI/2; scene.add(ground);
  scene.background=new T.Color(0x112d39);
  // Batch all opaque rails, flags and posts into one geometry.
  const xyz=[],rgb=[],net=[];
  function quad(a,b,c,d,color){
    let col=new T.Color(color);
    for (const p of [a,b,c,a,c,d]) { xyz.push(...p); rgb.push(col.r,col.g,col.b); }
  }
  function beam(a,b,r,color){
    const A=new T.Vector3(...a), B=new T.Vector3(...b);
    const dir=B.clone().sub(A).normalize();
    const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)<.94?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize().multiplyScalar(r);
    const v=new T.Vector3().crossVectors(dir,u);
    const ring=p=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>p.clone().addScaledVector(u,i).addScaledVector(v,j).toArray());
    const m=ring(A),n=ring(B);
    for(let j=0;j<4;j++) quad(m[j],m[(j+1)%4],n[(j+1)%4],n[j],color);
    quad(...m,color);quad(...n,color);
  }
  for(const s of [-1,1]){
    const x=s*30, b=s*32.3, top=s*31.24;
    for(const z of [-5,5]) {
      beam([x,0,z],[x,3.54,z],.085,0xfffef8);
      beam([x,3.5,z],[top,3.5,z],.05,0xe6f4f9);
      beam([top,3.5,z],[b,0,z],.045,0xc8dded);
      beam([x,.045,z],[b,.045,z],.045,0xc8dded);
      for(let k=1;k<8;k++){
        const y=k*3.5/8,edge=b+(top-b)*k/8;
        net.push(x,y,z,edge,y,z);
      }
      for(let k=1;k<6;k++) net.push(x+(b-x)*k/6,0,z,x+(top-x)*k/6,3.5,z);
    }
    beam([x,3.5,-5],[x,3.5,5],.09,0xffffff);
    beam([b,.05,-5],[b,.05,5],.045,0xb1c5d6);
    beam([top,3.5,-5],[top,3.5,5],.045,0xe6f4f9);
    for(let k=1;k<25;k++){
      const z=-5+10*k/25;
      net.push(b,0,z,top,3.5,z,top,3.5,z,x,3.5,z);
    }
    for(let k=1;k<8;k++){
      const y=k*3.5/8,edge=b+(top-b)*k/8;
      net.push(edge,y,-5,edge,y,5);
    }
    for(let k=1;k<4;k++) net.push(x+(top-x)*k/4,3.5,-5,x+(top-x)*k/4,3.5,5);
    for(const z of [-18,18]){
      beam([x,0,z],[x,1.7,z],.035,0xfff9e0);
      quad([x,1.7,z],[x+.76,1.59,z-.12],[x+.76,1.16,z-.12],[x,1.28,z],0xffcd23);
      quad([x,1.7,z+.01],[x+.4,1.65,z-.05],[x+.4,1.39,z-.05],[x,1.42,z+.01],0xff4e2e);
    }
  }
  const meshNet=new T.BufferGeometry();
  meshNet.setAttribute("position",new T.Float32BufferAttribute(net,3));
  scene.add(new T.LineSegments(meshNet,new T.LineBasicMaterial({color:0xf2fbff,transparent:true,opacity:.47,depthWrite:false})));
  const rect=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const stands=[], swatches=[0xffdc10,0xe81e36];
  const unit=new T.BoxGeometry(),cloth=new T.MeshLambertMaterial();
  function terrace(i,p){
    const tiers=[],batches=[[],[],[],[]],side=i%2?22:35;
    const skins=[0xd89362,0x965b3c,0xf0b381,0x81462d,0xffcb9e];
    const hair=[0x231d29,0x493227,0x352324,0x966135,0x242637];
    for(let row=0;row<11;row++){
      const h=.73+row*.68,d=row*1.16;
      quad(p(-1,d,h-.69),p(1,d,h-.69),p(1,d,h),p(-1,d,h),0x243449);
      quad(p(-1,d,h),p(1,d,h),p(1,d+1.16,h),p(-1,d+1.16,h),0x45596d);
      const length=side+d+.56, count=Math.floor(length*2/.86);
      for(let j=0;j<count;j++){
        const u=2*(j+.5)/count-1;
        if(Math.abs(u*side%10)<.74||Math.abs(u)>.987||random()<.045)continue;
        const team=i===1?1:i===3?0:Number(i===0?u>0:u<0);
        const [x,,z]=p(u,d+.56,h),size=.84+random()*.23;
        const batch=batches[Math.floor(random()*4)],skin=choose(skins);
        const color=random()<.74?team:choose([0xefede1,0x214780,0x374662,0xefe5ce,0x6c859a]);
        function add(y,w,k,l,col,offset=0,angle=0,front=0){
          batch.push([x+(i%2?(i===1?-front:front):offset),h+y*size,z+(i%2?offset:(i===0?front:-front)),i%2?l:w,k*size,i%2?w:l,col,angle]);
        }
        add(.38,.60,.74,.43,color);
        add(.935,.397,.414,.394,skin);
        for(const eye of [-.085,.085])add(.965,.052,.069,.024,0x18162a,eye,0,.20);
        add(.841,.132,.035,.024,0x592733,0,0,.20);
        add(.86,.092,.023,.026,0xfff2d9,0,0,.20);
        add(1.13,.435,.16,.43,random()<.18?team:choose(hair));
        if(random()<.17){
          for(const sign of [-1,1])add(.91,.125,.68,.15,skin,.327*sign,-sign*.16);
          if(random()<.52)add(1.32,.87,.155,.14,team);
        }
      }
    }
    const group=new T.Group();scene.add(group);
    for(const batch of batches){
      const m=new T.InstancedMesh(unit,cloth,batch.length),o=new T.Object3D();
      batch.forEach(([x,y,z,w,h,l,col,a],n)=>{
        o.position.set(x,y,z);o.scale.set(w,h,l);o.rotation.set(i%2?-a:0,0,i%2?0:a);o.updateMatrix();
        m.setMatrixAt(n,o.matrix);m.setColorAt(n,new T.Color(col<2?swatches[col]:col));
        if(col<2)tiers.push([m,n,col]);
      });
      group.add(m);
    }
    stands.push({group,tiers});
  }
  scene.userData.fans=(a,b)=>{
    const colors=[new T.Color(a),new T.Color(b)];
    for(const {tiers,group} of stands){
      for(const [m,n,k] of tiers)m.setColorAt(n,colors[k]);
      for(const m of group.children)m.instanceColor.needsUpdate=true;
    }
  };
  scene.userData.cheer=(t,goal,cam)=>{
    const {x,z,y}=cam.position;
    stands.forEach(({group},i)=>{
      const behind=[-z-22,x-35,z-22,-x-35][i];
      group.visible=behind<0||y>behind*.75+5;
      group.children.forEach((m,j)=>{
        const wave=Math.sin(t*(goal?9:3.1)+i*1.7+j*2.43);
        m.position.y=goal?.22*(1+wave):.035*wave;
      });
    });
  };
  const boards=canvas(1152,24);
  const slogans=[['COPA PIXEL','#172b54','#fff3b0'],['GOLAÇO!','#fad62d','#163456'],['JOGA BOLA','#f7eee0','#084ba6'],['NA TORCIDA','#0c548d','#fffebb'],['CRAQUE','#e74532','#ffffff'],['FUTEBOL','#f7eee0','#118c58'],['OLÉ OLÉ','#ffcf32','#072e50'],['ARENA 90','#22294e','#72f5d8']];
  const letters=canvas(576,12);
  letters.textAlign='center';letters.textBaseline='middle';letters.font='bold 10px monospace';
  slogans.forEach(([s,bg,fg],i)=>{
    const x=i*72;
    rect(letters,x,0,72,12,bg);letters.fillStyle=fg;
    letters.fillText(s,x+36,6.5,68);rect(letters,x,0,1,12,'#172539');
  });
  boards.imageSmoothingEnabled=false;boards.drawImage(letters.canvas,0,0,1152,24);
  const adMap=texture(boards);
  function bank(map,corners) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    geo.setIndex([0,1,2,0,2,3]);
    scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide})));
  }
  for (let i=0;i<4;i++) {
    const p=(t,d,y)=>[[t*(35+d),y,-22-d],[35+d,y,t*(22+d)],[-t*(35+d),y,22+d],[-35-d,y,-t*(22+d)]][i];
    terrace(i,p);
    quad(p(-1,0,0),p(1,0,0),p(1,0,.68),p(-1,0,.68),0x273852);
    beam(p(-1,0,.72),p(1,0,.72),.075,0xa6bbc1);
    // Keep the foreground boards low so they never hide play.
    const y=i===2?.72:1.21;
    bank(adMap,[p(-1,-1.05,.04),p(1,-1.05,.04),p(1,-.86,y),p(-1,-.86,y)]);
    beam(p(-1,-.86,y),p(1,-.86,y),.045,0xf3e8cb);
    beam(p(-1,-1.05,.04),p(1,-1.05,.04),.045,0x152636);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
};
