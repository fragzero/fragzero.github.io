(function () {
  'use strict';
  const clamp = (n,a,b) => Math.max(a,Math.min(n,b));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const home = [[-28,0],[-17,1],[-10,-10],[-8,10],[-5,0]];
  const players = Array.from({length:10},(_,i)=>({id:i,team:i<5?0:1,keeper:i%5===0}));
  const ball = {x:0,y:0,z:0,vx:0,vy:0,vz:0,owner:4};
  const game = window.match = {players,ball,selected:4,score:[0,0],time:120,phase:'ready',update,reset,togglePause,lastGoal:null};
  let lock,held,freeze,kickoff,receiver,lastKicker,freeTime,previous,challenge,boost;
  const dir = p => p.team ? -1 : 1;
  const nearest = (team,point,skip=-1) => players.filter(p=>p.team===team && !p.keeper && p.id!==skip).sort((a,b)=>dist(a,point)-dist(b,point))[0];
  function take(p) {
    game.crowd=null;game.outTime=0;ball.owner=p.id;
    receiver=-1;
    held=0;
    lock=p.keeper?0.65:0.46;
    if(!p.team && !p.keeper) game.selected=p.id;
    carry(p);
  }
  function carry(p) {
    ball.x=clamp(p.x+p.dx*.91,-29.94,29.94);
    ball.z=clamp(p.z+p.dz*.91,-17.8,17.8);
    ball.y=p.keeper?.85:0;
    ball.vx=p.vx;ball.vz=p.vz;ball.vy=0;
  }
  function place(team) {
    window.keeperMotion?.reset(game);
    for(const p of players) {
      const [x,z]=home[p.id%5],s=dir(p);
      Object.assign(p,{x:x*s,z:z*s,vx:0,vz:0,dx:s,dz:0,stun:0,slide:0,fall:0,cool:0});
    }
    const p=players[team*5+4];
    p.x=-.91*dir(p);
    const rival=players[(1-team)*5+4];
    rival.x=7*dir(p);rival.z=-3.8*dir(p);
    game.selected=4;
    take(p);lock=1.04;
    freeTime=challenge=boost=0;
    lastKicker=-1;
  }
  function reset() {
    game.score[0]=game.score[1]=0;
    game.lastGoal=null;
    game.goalTime=0;game.impact=null;game.scorer=-1;game.run=null;game.time=120;game.phase='ready';freeze=0;
    place(0);
  }
  function togglePause() {
    if(game.phase==='paused') game.phase=previous;
    else if(game.phase!=='end') {previous=game.phase;game.phase='paused';}
  }
  function kick(p,pass,ix=0,iz=0,charge=0) {
    const s=dir(p);
    let x=30.5*s,z=0,speed=32,up;
    receiver=-1;
    if(pass) {
      let best=-Infinity;
      for(const q of players) {
        if(q.team!==p.team || q.keeper || q===p) continue;
        const d=dist(q,p)||.1;
        if(p.keeper){
          if(q.fall||q.slide||q.stun>0)continue;
          const dx=q.x-ball.x,dz=q.z-ball.z;
          let gap=Infinity;
          for(const a of players){
            if(a.team===p.team)continue;
            const t=clamp(((a.x-ball.x)*dx+(a.z-ball.z)*dz)/(dx*dx+dz*dz||1),0,1);
            const lead=Math.min(.4,t*d/26);
            gap=Math.min(gap,Math.hypot(a.x+a.vx*lead-ball.x-t*dx,a.z+a.vz*lead-ball.z-t*dz));
          }
          if(gap<2.4&&held<3.2)continue;
          const score=Math.min(5,gap)*4-d*.7+(gap>=2.4?20:0);
          if(score>best){best=score;receiver=q.id;}
          continue;
        }
        const angle=((q.x-p.x)*ix+(q.z-p.z)*iz)/d;
        const value=angle*21 + s*(q.x-p.x)*.37 - d*.23 + Math.min(6,dist(nearest(1-q.team,q),q));
        if(value>best){best=value;receiver=q.id;}
      }
      if(receiver<0)return;
      const q=players[receiver],t=p.keeper?0:Math.min(.55,dist(q,p)/22);
      x=clamp(q.x+q.vx*t,-28,28);z=clamp(q.z+q.vz*t,-16.5,16.5);
      speed=clamp(dist(p,q)*1.45,17,29);up=1.65;
      if(p.keeper){speed=30;up=held>=3.2?Math.min(8,dist(p,q)*.31):1.4;}
      if(!q.team)game.selected=q.id;
    } else {
      const keeper=players[5*(1-p.team)];
      z=Math.abs(iz)>.25?Math.sign(iz)*4.0:(keeper.z>0?-3.7:3.7);
      if(p.team)z+=(Math.random()-.5)*2.4;
      speed=p.team?25:33;
      up=Math.min(7.2,2.35+Math.abs(x-ball.x)*.24);
      if(!p.team){
        const power=clamp(charge,0,1);
        // Aim in world space, including shots parallel to the goal line.
        const moving=Math.hypot(ix,iz)>.08;
        x=ball.x+(moving?ix:p.dx);
        z=ball.z+(moving?iz:p.dz);
        speed=14+power*36;
        up=power*(6+power*20);
      }
    }
    const d=Math.hypot(x-ball.x,z-ball.z)||1;
    ball.vx=(x-ball.x)/d*speed;ball.vz=(z-ball.z)/d*speed;ball.vy=up;
    p.dx=ball.vx/speed;p.dz=ball.vz/speed;
    lastKicker=p.id;freeTime=0;ball.owner=-1;
    p.stun=.13;
  }
  function run(p,x,z,speed,dt) {
    const d=Math.hypot(x,z);
    if(d>.04&&p.stun<=0) {
      p.dx=x/d;p.dz=z/d;
      speed=Math.min(speed,d/dt);
      p.vx=p.dx*speed;p.vz=p.dz*speed;
    } else p.vx=p.vz=0;
    p.x=clamp(p.x+p.vx*dt,-29.55,29.55);
    p.z=clamp(p.z+p.vz*dt,-17.6,17.6);
  }
  function ai(p,owner,chaser,dt) {
    const s=dir(p),slot=p.id%5;
    let x,z,v=5.65;
    if(p.keeper) {
      x=-s*(28.35-clamp((18+s*ball.x)*-.12,0,1.8));
      z=clamp(ball.z*.72,-4.25,4.25);
      v=(!owner && freeTime<.125)?0:4.45;
      if(owner===p) {
        p.dx=s;p.dz=0;
        p.vx=p.vz=0;return;
      }
    } else if(owner?.keeper&&p.team===owner.team&&slot<=2){
      x=-s*19;z=slot===1?7:-7;
    } else if(owner===p) {
      if(s*p.x>15.5 && held>.26) {kick(p,false);return;}
      const marker=nearest(1-p.team,p);
      if(held>1.4 && dist(marker,p)<3.6 && s*p.x<11) {kick(p,true,s,0);return;}
      x=29*s;z=clamp(-p.z*.17,-2,2);
      if(dist(marker,p)<5 && (marker.x-p.x)*s>0)z+=p.z>marker.z?6:-6;
      v=6.25;
    } else if(p.id===receiver || (chaser===p && (!owner || owner.team!==p.team))) {
      x=ball.x+ball.vx*.09;z=ball.z+ball.vz*.09;
      v=p.team?5.8:6.95;
    } else {
      const attack=owner && owner.team===p.team;
      const relative=ball.x*s;
      x=s*clamp(home[slot][0]+relative*.67+(attack?[0,10,17,19,19][slot]:2),-25,25);
      z=home[slot][1]*.92+ball.z*.36;
      if(slot===4) z-=3.5;
    }
    run(p,x-p.x,z-p.z,v,dt);
  }
  function loose(dt) {
    freeTime+=dt;
    ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
    ball.vy-=17*dt;ball.y+=ball.vy*dt;
    if(ball.y<=0){ball.y=0;ball.vy=ball.vy< -1.5?-ball.vy*.36:0;}
    const drag=Math.exp(-(ball.y>.01?.18:1.02)*dt);
    ball.vx*=drag;ball.vz*=drag;
    if(Math.abs(ball.z)>17.85){ball.z=Math.sign(ball.z)*17.85;ball.vz*=-.66;}
    if(Math.abs(ball.x)>=30) {
      if(Math.abs(ball.z)<5 && ball.y<3.5) {
        const team=ball.x>0?0:1;
        window.keeperMotion?.reset(game);
        for(const p of players)p.slide=p.fall=0;
        game.scorer=lastKicker;
        const hero=players[lastKicker];
        if(hero){
          const a=hero.x>0?-1:1,b=hero.z>0?-1:1;
          game.run={x:hero.x,z:hero.z,dx:a*.6,dz:b*.8};
          hero.vx=hero.vz=0;
        }else game.run=null;
        game.score[team]++;game.lastGoal=team;
        game.phase='goal';freeze=8.2;game.goalTime=0;kickoff=1-team;
        game.impact={z:clamp(ball.z+ball.vz*.065,-4.65,4.65),y:clamp(ball.y+.41+ball.vy*.065,.41,3.14),startZ:ball.z,startY:ball.y};
        ball.x=Math.sign(ball.x)*30.05;ball.vx=ball.vy=ball.vz=0;
        return;
      }
      if(lastKicker>=0 && lastKicker<5 && ball.vx*ball.x>0){
        game.outTime=clamp(18/Math.abs(ball.vx),.95,1.6);
        return;
      }
      ball.x=Math.sign(ball.x)*29.95;ball.vx*=-.65;
    }
    let best=null,range=Infinity;
    for(const p of players) {
      if((p.id===lastKicker && freeTime<.32) || p.stun>0)continue;
      const d=dist(p,ball);
      if(d<range && d<(p.keeper?1.34+(p.diveReach||0):p.id===receiver?1.5:1.06) && ball.y<(p.keeper?1.95+(p.diveHeight||0):1.0)) {range=d;best=p;}
    }
    if(best)take(best);
  }
  // Each row rises 0.68 over 1.16 units, starting at x = ±35.
  function outside(dt){
    const s=Math.sign(ball.x),keeper=players[s>0?5:0];
    const finish=()=>{take(keeper);lastKicker=-1};
    if(!game.crowd){
      ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
      ball.vy-=17*dt;ball.y=Math.max(0,ball.y+ball.vy*dt);
      game.outTime-=dt;
      const depth=Math.abs(ball.x)-35;
      const row=Math.max(0,Math.floor(depth/1.16));
      // A low ball skips up off the advertising board.
      if(depth>=-1.2&&depth<0&&ball.y<1.55){
        ball.y=1.55;ball.vy=3;
      }
      if(depth>=0&&row<11&&Math.abs(ball.z)<22+depth&&ball.y<=1.9+row*.68){
        game.crowd={row,side:s,t:0,x:ball.x,y:ball.y,z:ball.z,dir:ball.z>0?-1:1};
        game.outTime=2.12;
      }else if(game.outTime<=0)finish();
      return;
    }
    const f=game.crowd;
    f.t+=dt;game.outTime=Math.max(0,2.12-f.t);
    const i=f.t<.54?0:f.t<1.12?1:2;
    const start=[0,.54,1.12][i],duration=[.54,.58,1][i];
    const u=clamp((f.t-start)/duration,0,1);
    const point=j=>{
      if(!j)return [f.x,f.y,f.z];
      if(j===3)return [keeper.x-s*.91,.85,keeper.z];
      const row=Math.min(10,f.row+(j===1?1:0));
      return [s*(35.56+row*1.16),1.93+row*.68,f.z+f.dir*(j===1?2.6:5)];
    };
    const a=point(i),b=point(i+1),lift=[1.45,1.75,3.6][i];
    ball.x=a[0]+(b[0]-a[0])*u;ball.z=a[2]+(b[2]-a[2])*u;
    ball.y=a[1]+(b[1]-a[1])*u+4*lift*u*(1-u);
    ball.vx=(b[0]-a[0])/duration;ball.vz=(b[2]-a[2])/duration;
    ball.vy=(b[1]-a[1]+4*lift*(1-2*u))/duration;
    if(!game.outTime){keeper.dx=-s;keeper.dz=0;finish()}
  }
  function step(dt,input) {
    game.time=Math.max(0,game.time-dt);
    if(game.time<1e-7){game.time=0;game.phase='end';return;}
    if(game.outTime>0){outside(dt);return}
    lock-=dt;held+=dt;boost-=dt;challenge-=dt;
    const ix=input.x||0,iz=input.z||0;
    let owner=players[ball.owner];
    if(input.switch && (!owner || owner.team || owner.keeper)) {
      game.selected=nearest(0,ball,game.selected).id;
    }
    const me=players[game.selected];
    window.keeperMotion?.(game,dt);
    const protectedKeeper=owner?.keeper;
    const inside=p=>p.team!==owner.team && -dir(owner)*p.x>=21 && Math.abs(p.z)<=10;
    if(protectedKeeper){boost=0;for(const p of players)if(p.team!==owner.team)p.slide=0;}
    if(!protectedKeeper&&input.slide&&me!==owner&&me.cool<=0&&me.stun<=0){
      let x=ix,z=iz;
      if(!x&&!z){x=ball.x-me.x;z=ball.z-me.z}
      const len=Math.hypot(x,z)||1;
      me.dx=x/len;me.dz=z/len;me.slide=.52;me.cool=1.15;me.hit=false;
    }
    if(me===owner && !me.slide && (input.shoot||input.pass)) {
      const aim=input.shoot&&input.aim;
      kick(me,!input.shoot,aim?.x??ix,aim?.z??iz,input.charge);
      owner=null;
    } else if(!protectedKeeper&&(input.shoot||input.pass)&&challenge<=0) {
      boost=.23;challenge=.73;
    }
    const chasers=[nearest(0,ball),nearest(1,ball)];
    for(const p of players) {
      p.stun-=dt;p.cool=Math.max(0,p.cool-dt);p.fall=Math.max(0,p.fall-dt);
      if(p.fall){p.vx=p.vz=0;continue}
      // Retreat through the front edge, even when the attacking key stays down.
      if(protectedKeeper&&p.team!==owner.team&&-dir(owner)*p.x>=20.8&&Math.abs(p.z)<=10.2){
        run(p,dir(owner),0,8,dt);continue;
      }
      if(p.slide>0){
        const speed=2+13*p.slide/.52;
        p.vx=p.dx*speed;p.vz=p.dz*speed;p.x+=dt*p.vx;p.z+=dt*p.vz;
        p.slide=Math.max(0,p.slide-dt);continue;
      }
      if(p===me) {
        const dash=boost>0;
        let x=ix,z=iz;
        if(dash&&!x&&!z){x=ball.x-p.x;z=ball.z-p.z;}
        run(p,x,z,dash?14:owner===me?8.55:9.4,dt);
      } else ai(p,owner,chasers[p.team],dt);
    }
    for(const p of players)if(p.slide>.06&&!p.hit){
      for(const q of players){
        if(q===owner&&protectedKeeper||q.team===p.team||q.fall||q.diveHeight>.4||dist(p,q)>1.55)continue;
        if((q.x-p.x)*p.dx+(q.z-p.z)*p.dz<-.32)continue;
        q.stun=q.fall=1.05;q.vx=q.vz=0;p.hit=true;
        if(ball.owner===q.id||ball.owner<0&&ball.y<.8&&dist(p,ball)<2.1){take(p);lock=.68}
        break;
      }
    }
    for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
      const a=players[i],b=players[j],d=dist(a,b);
      if(protectedKeeper&&(a===owner||b===owner))continue;
      if(d>=1.08||a.fall||b.fall)continue;
      const dx=d?(a.x-b.x)/d:1,dz=d?(a.z-b.z)/d:0,k=(1.08-d)*.5;
      a.x+=dx*k;a.z+=dz*k;b.x-=dx*k;b.z-=dz*k;
    }
    for(const p of players){p.x=clamp(p.x,-29.55,29.55);p.z=clamp(p.z,-17.6,17.6);}
    owner=players[ball.owner];
    if(!owner)loose(dt);
    else {
      carry(owner);
      if(owner.keeper&&held>=1.5&&!players.some(inside)){
        kick(owner,true,dir(owner),0);
        return;
      }
      if(lock<=0 && !owner.keeper) {
        for(const p of players) {
          if(p.team===owner.team || p.stun>0)continue;
          if(dist(p,ball)<(p.keeper?1.5:p===me&&boost>0?2.2:p===me?1.29:.97)) {
            owner.stun=.44;take(p);break;
          }
        }
      }
    }
  }
  function update(dt,input={}) {
    if(game.phase==='paused'||game.phase==='end')return;
    if(game.phase==='ready') {
      if(!(input.x||input.z||input.shoot||input.pass||input.switch))return;
      game.phase='play';
    }
    if(game.phase==='goal') {
      freeze-=dt;
      const t=game.goalTime=8.2-freeze, hit=game.impact,side=game.lastGoal?-1:1;
      const reach=32.3-hit.y*1.06/3.5-.34;
      const u=Math.min(1,t/.16),fall=Math.max(0,t-.29);
      const depth=t<.16?30.05+(reach-30.05)*u:t<.29?reach+.85*Math.sin((t-.16)/.13*Math.PI/2):reach+.85-1.53*(1-Math.exp(-4*fall));
      ball.x=side*depth;ball.z=hit.startZ+(hit.z-hit.startZ)*u;
      const lift=hit.y-.41;
      ball.y=Math.max(0,hit.startY*(1-u)+lift*u-8.5*fall*fall);
      const bounce=fall-Math.sqrt(lift/8.5);
      if(bounce>0)ball.y=Math.max(0,Math.sqrt(34*lift)*.33*bounce-8.5*bounce*bounce);
      if(game.run){
        const r=game.run,h=players[game.scorer],u=clamp((t-2.8)/3.4,0,1);
        const distance=12*(1.5*u-.5*u*u*u),speed=t<2.8?0:18*(1-u*u)/3.4;
        h.x=r.x+r.dx*distance;h.z=r.z+r.dz*distance;
        h.dx=r.dx;h.dz=r.dz;h.vx=r.dx*speed;h.vz=r.dz*speed;
      }
      if(freeze<=0)game.skipGoal();
      return;
    }
    dt=Math.min(.25,Math.max(0,dt));
    const n=Math.ceil(dt*90);
    for(let i=0;i<n&&game.phase==='play';i++)step(dt/n,i?{x:input.x,z:input.z}:input);
  }
  game.skipGoal=()=>{
    if(game.phase!=='goal')return;
    freeze=0;place(kickoff);game.phase='play';game.run=null;game.impact=null;game.goalTime=0;
  };
  game.previewGoal=()=>{
    reset();game.phase='play';lastKicker=4;
    Object.assign(players[4],{x:16,z:1});
    Object.assign(ball,{owner:-1,x:29.98,z:2.3,y:.8,vx:27,vy:0,vz:2});
    loose(.005);
  };
  reset();
})();
