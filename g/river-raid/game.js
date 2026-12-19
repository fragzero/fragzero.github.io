(() => {
// Global variables
let scroll = 0;              // Tracks river scroll position
const scrollSpeed = 2;         // Speed of river scrolling
let planeX;                  // Plane's x-position
let planeY;                  // Plane's y-position (fixed on screen)
const planeSpeed = 2.6;
let velocity, fireQueued, bursts;
const burstDuration = 42;
const missileSpeed = 22.5, missileLength = 28;
let missiles = [];           // Array to store missiles
let targets = [];            // Array to store targets
let fuel = 100;              // Fuel level (0 to 100)
let fuelDecreaseRate = 0.01; // Rate at which fuel decreases per frame
let score = 0;               // Player's score
let lastShot = 0;            // Frame of last shot for cooldown
const shotInterval = 36;     // 600 ms at 60 updates per second, shared by taps and held fire.

// Points assigned to each target type
const pointsForType = {
  tanker: 10,
  helicopter: 20,
  fuelDepot: 0,  // No points to encourage refueling
  bridge: 50
};


const width = 400, height = 600;
const keys = new Set();
const message = document.querySelector('aside');
let frameCount, ended, bridgeY, destroyed;
const halfSpan = 56, halfDeck = 16;
const approachLength = 56 + 128;

// At 60 updates/s the river moves 120 px/s. Align crossings to the bank grid.
function randomDistance(minSeconds, maxSeconds) {
  const seconds = minSeconds + Math.random() * (maxSeconds - minSeconds);
  return Math.round(seconds * 60 * scrollSpeed / 8) * 8;
}
function bridgeDistance(y) {
  return Math.abs(y - (scroll + bridgeY));
}

function reset() {
  scroll = frameCount = score = velocity = 0;
  lastShot = -shotInterval;
  fireQueued = false;
  bursts = [];
  planeX = width / 2;
  planeY = height - 50;
  missiles = [];
  fuel = 100;
  bridgeY = -24 - randomDistance(8, 12);
  destroyed = false;
  targets = [
    {type:'helicopter', x:126, screenY:95, speed:0.6},
    {type:'fuelDepot', x:285, screenY:220, speed:0},
    {type:'tanker', x:190, screenY:310, speed:-0.5}
  ];
  ended = false;
  message.hidden = true;
}

function gameOver() {
  ended = true;
  message.hidden = false;
}

function update() {
  frameCount++;
  bridgeY += scrollSpeed;
  // Keep the outgoing banks until the entire approach has left the screen.
  if (bridgeY > height + approachLength) {
    bridgeY -= randomDistance(16, 28);
    destroyed = false;
  }
  scroll -= scrollSpeed;
  // A short tap nudges the plane. Holding a direction builds speed over 0.4 s.
  const direction = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
  velocity = direction * Math.min(planeSpeed, Math.max(0.3, direction * velocity) + 0.1);
  planeX += velocity;
  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].y += scrollSpeed;
    if (++bursts[i].age >= burstDuration) bursts.splice(i, 1);
  }

  // **Check plane collision with riverbanks**
  let planeRiverY = scroll + planeY;
  let leftXPlane = calculateLeftX(planeRiverY);
  let rightXPlane = calculateRightX(planeRiverY);
  if (planeX < leftXPlane || planeX > rightXPlane) {
    gameOver();
    return;
  }

  // **Update and draw missiles**
  for (let i = missiles.length - 1; i >= 0; i--) {
    let m = missiles[i];
    // The shot stays on the nose axis. Sweep its tip so fast shots cannot skip targets.
    m.x = planeX;
    const previousTip = m.screenY + missileLength;
    m.screenY -= missileSpeed;
    if (!destroyed && bridgeY + halfDeck > 0 && Math.abs(m.x-width/2) <= halfSpan &&
        m.screenY <= bridgeY + halfDeck && previousTip >= bridgeY - halfDeck - scrollSpeed) {
      destroyed = true;
      for (const offset of [-36, 0, 36]) {
        bursts.push({x:width/2 + offset, y:bridgeY, age:0, type:"bridge"});
      }
      score += pointsForType.bridge;
      missiles.splice(i,1);
      continue;
    }
    let hit = -1;
    for (let j = 0; j < targets.length; j++) {
      const t = targets[j];
      if (Math.abs(m.x - t.x) < 10 && previousTip >= t.screenY - 10 &&
          m.screenY <= t.screenY + scrollSpeed + 10 && t.screenY >= 0 &&
          (hit < 0 || t.screenY > targets[hit].screenY)) hit = j;
    }
    if (hit >= 0) {
      const [t] = targets.splice(hit, 1);
      bursts.push({x:t.x, y:t.screenY + scrollSpeed, age:0, type:t.type});
      score += pointsForType[t.type];
    }
    if (hit >= 0 || m.screenY + missileLength < 0) missiles.splice(i, 1);
  }

  if (!destroyed && Math.abs(planeY-bridgeY) <= halfDeck+20) {
    gameOver();
    return;
  }

  // Keep the approaches clear of other targets.
  if (bridgeDistance(scroll-20-scrollSpeed) > approachLength && Math.random() < 0.01) {     // 1% chance per frame
    let type = ['tanker','helicopter','fuelDepot'][Math.floor(Math.random() * 3)];
    let screenY = -20;       // Start off-screen at the top
    // Approximate riverY for screenY=-20, using current scroll
    let riverY_approx = scroll + screenY - scrollSpeed;
    let leftX = calculateLeftX(riverY_approx);
    let rightX = calculateRightX(riverY_approx);
    let x = leftX + 10 + Math.random() * (rightX - leftX - 20); // Within river
    let speed = (type === 'tanker' || type === 'helicopter') ? Math.random() * 4 - 2 : 0;
    targets.push({ type, screenY, x, speed });
  }

  // **Update and draw targets**
  for (let i = targets.length - 1; i >= 0; i--) {
    let t = targets[i];
    t.screenY += scrollSpeed; // Move downwards with the scroll
    if (t.speed) {
      t.x += t.speed;
      // Keep within river at current screenY, approximate riverY
      let riverY_approx = scroll + t.screenY;
      let leftX = calculateLeftX(riverY_approx);
      let rightX = calculateRightX(riverY_approx);
      t.x = Math.max(leftX + 10, Math.min(t.x, rightX - 10));
    }
    if (t.screenY > height) {
      targets.splice(i, 1);  // Remove if off bottom
    } else {
      // Check for refueling with fuel depots
      if (t.type === 'fuelDepot' && Math.abs(t.screenY - planeY) < 10 && Math.abs(t.x - planeX) < 10) {
        fuel = Math.min(100, fuel + 50);
      }
    }
  }

  // **Handle shooting**
  if ((fireQueued || keys.has('Space')) && frameCount - lastShot >= shotInterval) {
    missiles.push({ x: planeX, screenY: planeY - 25 - missileLength });
    lastShot = frameCount;
  }

  fireQueued = false;

  // **Update and check fuel**
  fuel -= fuelDecreaseRate;
  if (fuel <= 0) {
    gameOver();
    return;
  }

}

// Interpolate random knots, then snap both rendering and collisions to the same grid.
const knots = Array.from({length:2048}, () => Math.random());
function noise(y) {
  const n = Math.floor(y);
  const t = y - n;
  return knots[n & 2047] + (knots[(n+1) & 2047] - knots[n & 2047]) * t*t*(3-2*t);
}
function bank(y, side) {
  y = Math.floor(y / 8) * 8;
  const distance = bridgeDistance(y);
  if (distance <= 56) return 200 + side*halfSpan;
  const approach = Math.min(1,(distance-56)/128);
  if (y >= 0) return 200 + side * 192;
  const blend = Math.min(1, -y/180);
  const center = 200 + blend * (noise(y/190)-0.5)*160;
  const radius = 192 + blend * (50 + noise(y/150+1000)*100 - 192);
  const edge = 200 + side*halfSpan;
  const x = edge + (center + side*radius - edge)*approach;
  return Math.max(0, Math.min(width, Math.round(x/8)*8));
}
const calculateLeftX = y => bank(y,-1);
const calculateRightX = y => bank(y,1);

const renderer = new THREE.WebGLRenderer({canvas:document.querySelector('canvas')});
renderer.setSize(width,height,false);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x5d49e7);
const camera = new THREE.OrthographicCamera(0,width,height,0,0.1,10);
camera.position.z = 1;
// Batch the banks and sprite pixels in a single draw call, in painter's order.
const tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
  depthTest:false
}),4096);
tiles.frustumCulled = false;
scene.add(tiles);
const matrix = new THREE.Matrix4(), tint = new THREE.Color();
function rect(x,y,w,h,color) {
  matrix.makeScale(w,h,1).setPosition(Math.round(x)+w/2,height-Math.round(y)-h/2,0);
  tiles.setMatrixAt(tiles.count,matrix);
  tiles.setColorAt(tiles.count++,tint.setHex(color));
}
const palette = {Y:0xfff528,K:0x101020,B:0x141880,G:0x163e20,R:0xbf2917,L:0x8bef83,
  P:0xf443e7,W:0xfffaff,V:0x5542bf,S:0x888490};
const sprites = {
  plane:['....Y....','....Y....','...YYY...','..YYYYY..','.YYYYYYY.','YYYYYYYYY','YY..Y..YY','....Y....','...YYY...','..YY.YY..'],
  tanker:['......KK........','....KKKK........','..KKKKKKKK......','RRRRRRRRRRRRRRRR','RRRRRRRRRRRRRR..','..LLLLLLLLLL....'],
  helicopter:['...YYYYYY..','......Y....','.....GGGG..','K...GGGGGG.','BBBBBBBBBBB','K....GGGG..','......G....','....GGGGG..'],
  fuelDepot:['.PPPPP.','PPVVVPP','PPVPPPP','PPVVPPP','PPVPPPP','WWVWVWW','WWVWVWW','WWVVVWW','WWWWWWW','PPVVVPP','PPVPPPP','PPVVPPP','PPVVVPP','WWVWWWW','WWVWWWW','WWVVVWW','WWWWWWW']
};
function sprite(type,x,y) {
  const rows = sprites[type];
  const aircraft = type === 'plane';
  const pixelWidth = aircraft ? (velocity ? 1.5 : 2) : 3;
  const pixelHeight = aircraft ? 5 : 3;
  rows.forEach((row,j) => {
    const lean = aircraft ? Math.sign(velocity) * Math.floor(j/3) : 0;
    for(let i=0;i<row.length;) {
      let end=i+1;
      while(row[end]===row[i]) end++;
      if(row[i]!=='.') rect(x-lean+(i-row.length/2)*pixelWidth,y+(j-rows.length/2)*pixelHeight,
        (end-i)*pixelWidth,pixelHeight,palette[row[i]]);
      i=end;
    }
  });
}
const output = document.querySelector('output'), needle = document.querySelector('i');
function drawBridge() {
  if (bridgeY < -24) return;
  const left = width/2-halfSpan, right = width/2+halfSpan;
  for (const x of [0,right]) {
    rect(x,bridgeY-22,left,44,0x484847);
    rect(x,bridgeY-16,left,32,0xa09e9b);
    rect(x,bridgeY-2,left,4,0xffdc79);
  }
  if (destroyed) return;
  for (const x of [left+12,right-26]) rect(x,bridgeY-19,14,38,0x765114);
  for (let y=-halfDeck;y<halfDeck;y+=8) {
    rect(left,bridgeY+y,2*halfSpan,8,0x825817);
    rect(left,bridgeY+y+2,2*halfSpan,5,0xba9036);
  }
  rect(left,bridgeY-2,2*halfSpan,4,0xe2bf65);
}
// Compact lime flashes alternate with a wider scatter of hull or rotor fragments.
const sparks = [[-1,-4],[2,-3],[-4,-2],[0,-1],[4,0],[-2,1],[1,2],[-3,3],[3,3],[0,5]];
const debris = {
  tanker: [0xffed54,0x260f28,0xff533a,0xffb26a],
  helicopter: [0xffeb64,0x182348,0xff6949,0x93fd91],
  fuelDepot: [0xffedf3,0xff48cd,0xfab063,0x542f90],
  bridge: [0xffed54,0x71320c,0xff9a34,0xff6231]
};
function drawBurst({x,y,age,type}) {
  const wide = type === 'tanker' || type === 'bridge';
  const scatter = age >= 12 && age < 30;
  const scale = scatter ? 3 : 2;
  const w = wide ? 6 : 3;
  sparks.forEach(([dx,dy],i) => {
    const color = scatter ? debris[type][i%4] : 0xd1ff74;
    const offset = scatter && i%2 ? 3 : 0;
    rect(x + dx*scale*(wide ? 1.6 : 1) - w/2, y + dy*scale + offset, w,3,color);
  });
}

function render() {
  tiles.count=0;
  for(let y=-(scroll & 7);y<height;y+=8) {
    const right=calculateRightX(y+scroll);
    rect(0,y,calculateLeftX(y+scroll),8,0x63920c);
    rect(right,y,width-right,8,0x63920c);
  }
  drawBridge();
  for(const t of targets) sprite(t.type,t.x,t.screenY);
  for (const burst of bursts) drawBurst(burst);
  for (const m of missiles) {
    rect(m.x-1.5,m.screenY,3,missileLength,0xfffa70);
  }
  sprite('plane',planeX,planeY);
  tiles.instanceMatrix.needsUpdate = tiles.instanceColor.needsUpdate = true;
  renderer.render(scene,camera);
  output.value=score;
  needle.style.left=Math.max(0,fuel*.96)+'%';
}

function press(code) {
  if(ended && code==='Space') reset();
  if (code === 'Space') fireQueued = true;
  keys.add(code);
}
addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Space'].includes(e.code)) return;
  e.preventDefault();
  if(!e.repeat) press(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear(); fireQueued=false;});
for(const button of document.querySelectorAll('button')) {
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId);
    press(button.dataset.key);
  };
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
}
reset();
let previous=performance.now(), elapsed=0;
function loop(now) {
  elapsed+=Math.min(100,now-previous);
  previous=now;
  while(elapsed>=1000/60) {
    if(!ended) update();
    elapsed-=1000/60;
  }
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
