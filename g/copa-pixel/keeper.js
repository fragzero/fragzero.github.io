// The keeper's ground position comes from the match AI. A dive extends the
// glove collision envelope without teleporting the player towards the ball.
(function(){
  'use strict';
  const active = new WeakMap();
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  const ease=x=>{x=limit(x,0,1);return x*x*(3-2*x)};
  function neutral(p){
    p.diving=false;
    p.divePose=p.diveRoll=p.diveHeight=p.diveReach=p.diveSide=0;
  }
  function reset(game){
    for(const p of game.players)if(p.keeper){neutral(p);active.delete(p)}
  }
  function keeperMotion(game,dt){
    if(game.phase==='paused')return;
    if(game.phase!=='play'){reset(game);return}
    const b=game.ball;
    for(const p of game.players){
      if(!p.keeper)continue;
      const facing=p.team===0?1:-1;
      let dive=active.get(p);
      if(!dive){
        neutral(p);
        // Project the shot to the keeper's plane including gravity. Ignore
        // backpasses moving away, sideline rebounds and impossible shots.
        if(b.owner!==-1||p.stun>0||b.vx*facing>-7.5)continue;
        const eta=(p.x-b.x)/b.vx;
        if(eta<0||eta>.35)continue;
        const z=b.z+b.vz*eta,gap=z-p.z;
        const y=Math.max(0,b.y+b.vy*eta-8.5*eta*eta);
        if(Math.abs(z)>6.3||y>4.1)continue;
        const angle=limit((Math.abs(gap)-.18)/1.8,0,1);
        dive={age:0,side:Math.sign(gap),peak:limit(eta-.028,.105,.35),
          roll:facing*Math.sign(gap)*angle*(y>1.7?.84:1.24),
          height:limit(.19+.17*angle+.42*y,.2,1.14),reach:.57*angle,travel:limit(Math.abs(gap)-1.4,0,.36),shift:0};
        active.set(p,dive);
      }
      dive.age+=dt;
      const time=dive.age,peak=dive.peak;
      // Spring into the shot, descend, push off the grass, recover.
      const phase=time<=peak?time/peak:1+(time-peak)/.29;
      const lift=Math.max(0,phase*(2-phase));
      if(b.owner===-1&&time<=peak+dt){
        const shift=dive.travel*ease(time/peak);
        p.z=limit(p.z+dive.side*(shift-dive.shift),-4.7,4.7);
        dive.shift=shift;
      }
      const pose=ease(time/peak)*(1-ease((time-peak-.21)/.22));
      p.diving=time<peak+.43;
      p.diveSide=p.diving?dive.side:0;
      p.diveHeight=dive.height*lift;
      p.diveRoll=dive.roll*pose||0;
      p.divePose=pose;
      p.diveReach=dive.reach*lift;
      if(time>=peak+.60){neutral(p);active.delete(p)}
    }
  }
  keeperMotion.reset=reset;
  window.keeperMotion=keeperMotion;
})();
