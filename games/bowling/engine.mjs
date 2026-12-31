export const pins = [
  [0,17.0],[-.26,17.45],[.26,17.45],[-.52,17.9],[0,17.9],[.52,17.9],
  [-.78,18.35],[-.26,18.35],[.26,18.35],[.78,18.35]
];
export const allPins = (1 << pins.length) - 1;
export const countPins = mask => pins.reduce((sum,_,i)=>sum+((mask>>i)&1),0);
export const newScore = (frameCount = 3) => ({
  frameCount, frames:[[]], standing:allPins, finished:false
});

export function applyRoll(score, knockedMask) {
  if(score.finished) return;
  knockedMask &= score.standing;
  const frame=score.frames.at(-1);
  frame.push(countPins(knockedMask));
  score.standing &= ~knockedMask;
  const last=score.frames.length===score.frameCount;
  if(!last){
    if(frame[0]===10 || frame.length===2){
      score.frames.push([]);
      score.standing=allPins;
    }
    return;
  }
  if(frame.length===1){
    if(frame[0]===10) score.standing=allPins;
  }else if(frame.length===2){
    if(frame[0]!==10 && frame[0]+frame[1]!==10) score.finished=true;
    else if(!score.standing) score.standing=allPins;
  }else score.finished=true;
}

export function cumulative(score) {
  let total=0;
  return Array.from({length:score.frameCount},(_,i)=>{
    const frame=score.frames[i];
    if(!frame?.length) return null;
    if(i===score.frameCount-1){
      if(!score.finished) return null;
      total+=frame.reduce((a,b)=>a+b,0);
    }else{
      const next=score.frames.slice(i+1).flat();
      if(frame[0]===10){
        if(next.length<2) return null;
        total+=10+next[0]+next[1];
      }else if(frame.length<2) return null;
      else if(frame[0]+frame[1]===10){
        if(!next.length) return null;
        total+=10+next[0];
      }else total+=frame[0]+frame[1];
    }
    return total;
  });
}
export const totalScore = score => cumulative(score).filter(x=>x!==null).at(-1) ?? 0;

export function marks(frame = [], last = false) {
  return frame.map((n,i)=>{
    if(n===10 && (i===0 || frame[i-1]===10 || (last && i===2 && frame[0]!==10))) return 'X';
    if(i===1 && frame[0]!==10 && frame[0]+n===10) return '/';
    if(last && i===2 && frame[0]===10 && frame[1]!==10 && frame[1]+n===10) return '/';
    return n===0?'–':String(n);
  });
}

export const ranks = [
  [0,'루키 IV'],[850,'루키 III'],[925,'루키 II'],[975,'루키 I'],
  [1025,'브론즈 III'],[1100,'브론즈 II'],[1175,'브론즈 I'],
  [1250,'실버 III'],[1325,'실버 II'],[1400,'실버 I'],
  [1475,'골드 III'],[1550,'골드 II'],[1625,'골드 I'],
  [1700,'플래티넘 II'],[1800,'플래티넘 I'],[1900,'다이아 II'],
  [2025,'다이아 I'],[2200,'레전드']
];
export const rankName = rating => ranks.findLast(([minimum])=>rating>=minimum)?.[1] ?? ranks[0][1];

export function trajectory({aim,curve,power}, distance){
  const z=distance/17;
  return aim*z + curve*z*z*z*(1.35-power*.003);
}
export function simulate(mask, shot) {
  // Fixed simulation steps give the server and preview the same pinfall.
  const balls=pins.map(([x,y],i)=>({x,y,vx:0,vy:0,active:!!(mask&(1<<i)),hit:false}));
  let gutter=false, knocked=0;
  const speed=.16+.0023*shot.power;
  for(let step=0;step<170;step++){
    const y=step*speed;
    const x=trajectory(shot,y);
    if(Math.abs(x)>1.03 && y<17.1) gutter=true;
    for(const pin of balls){
      if(!pin.active) continue;
      if(!gutter && y<19.2){
        const dx=pin.x-x,dy=pin.y-y,d=Math.hypot(dx,dy);
        if(d<.30 && dy>-.11){
          const impulse=.175+.002*shot.power;
          pin.vx+=(dx/Math.max(d,.09))*.23;
          pin.vy+=impulse;
          pin.hit=true;
        }
      }
    }
    for(let i=0;i<balls.length;i++){
      const a=balls[i];
      if(!a.active) continue;
      for(let j=i+1;j<balls.length;j++){
        const b=balls[j];
        if(!b.active) continue;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
        if(d>=.255 || d<.0001) continue;
        const ux=dx/d,uy=dy/d;
        const velocity=(a.vx-b.vx)*ux+(a.vy-b.vy)*uy;
        if(velocity<=.009) continue;
        const impulse=velocity*.79;
        a.vx-=ux*impulse;a.vy-=uy*impulse;
        b.vx+=ux*impulse;b.vy+=uy*impulse;
        if(velocity>.028 && (a.hit || b.hit)) a.hit=b.hit=true;
      }
    }
    for(const pin of balls){
      if(!pin.active) continue;
      pin.x+=pin.vx;pin.y+=pin.vy;pin.vx*=.89;pin.vy*=.89;
    }
    if(y>24 && balls.every(p=>Math.hypot(p.vx,p.vy)<.002)) break;
  }
  balls.forEach((pin,i)=>{if(pin.active&&pin.hit) knocked|=1<<i;});
  return {knocked,gutter};
}
