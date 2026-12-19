(()=>{
const T=THREE,D=window.teoData;
let geo,texture;
function geometry(){
 const decode=(i,A)=>new A(Uint8Array.from(atob(D[i]),c=>c.charCodeAt(0)).buffer);
 const g=new T.BufferGeometry();
 for(const [i,name,n] of [[0,'position',3],[1,'uv',2],[2,'normal',3],[4,'skinIndex',4],[5,'skinWeight',4]])g.setAttribute(name,new T.BufferAttribute(decode(i,i===4?Uint8Array:Float32Array),n));
 g.setIndex(new T.BufferAttribute(decode(3,Uint16Array),1));
 return g;
}
window.installTeo=function(r){
 const root=r.root;
 if(!D||typeof atob!=='function')return;
 geo??=geometry();
 if(!texture){texture=new T.TextureLoader().load('data:image/jpeg;base64,'+D[6]);texture.flipY=false;texture.colorSpace=T.SRGBColorSpace}
 const mesh=new T.SkinnedMesh(geo,new T.MeshLambertMaterial({map:texture,side:T.DoubleSide}));
 mesh.name='Téo 10 · Tripo';mesh.frustumCulled=false;
 const bones=[];
 function bone(parent,x,y,z,angle=0){
  const b=new T.Bone();parent.add(b);bones.push(b);b.position.set(x,y,z);b.rotation.z=angle;return b
 }
 const hip=bone(mesh,0,1.02,-.035),body=bone(hip,0,0,0),head=bone(body,0,.80,.04);
 for(const s of [-1,1]){
  const thigh=bone(hip,s*.167,0,0,s*.30);bone(thigh,0,-.39,-.018,s*-.035);
  const upper=bone(body,s*.39,.648,-.015,s*1.63);bone(upper,0,-.365,0,s*.36)
 }
 mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));root.add(mesh);
 const normal=r.hips;
 r.tripo=()=>{
  mesh.visible=window.teoEnabled!==false;normal.visible=!mesh.visible;
  if(!mesh.visible)return;
  hip.position.y=normal.position.y+.115;hip.rotation.copy(normal.rotation);
  body.rotation.copy(r.body.rotation);head.rotation.copy(r.head.rotation);
  for(let i=0;i<2;i++){
   const k=3+4*i,s=i?1:-1;
   bones[k].rotation.copy(r.legs[i].thigh.rotation);bones[k].rotation.z+=s*.085;
   bones[k+1].rotation.copy(r.legs[i].shin.rotation);
   bones[k+2].rotation.copy(r.arms[i].upper.rotation);bones[k+2].rotation.z+=s*.094;
   bones[k+3].rotation.copy(r.arms[i].fore.rotation)
  }
 };
 r.tripo();
};
})();
