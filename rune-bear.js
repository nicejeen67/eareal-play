// Stage, coat, lit fur, muzzle, rune, armor, crest.
const clans=[
 ['포자숲','#543328','#ac6b3d','#ffe1a1','#bdff72','#548044','cap'],
 ['해일','#13345a','#427999','#c1f4ed','#56fffa','#266897','fin'],
 ['태양석','#71351e','#d98832','#ffe7bc','#ffe15a','#c7761c','sun'],
 ['비취운','#143d37','#428275','#def3cf','#84ffad','#2e9664','leaf'],
 ['빙하','#637997','#c4d9e8','#fff9e8','#96ffff','#5476b3','ice'],
 ['용광로','#271e29','#694040','#d19064','#ff712e','#993c23','lava'],
 ['광자','#243257','#6064a0','#eee0ff','#ff8af7','#6856b3','star'],
 ['잿빛 성당','#241e30','#51455a','#bcadb5','#a4f3df','#515673','horn'],
 ['성운','#272253','#765eb1','#f4d6fc','#76c9ff','#493192','moon'],
 ['균열왕','#231727','#65304a','#eca979','#ff436d','#92254e','crown']
];
export const bearName=stage=>clans[stage-1][0]+' 룬곰';
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
const paths=new Map();
export function drawBear(ctx,foe,stage,height,now,part,heading,walking,stopped){
 const [,dark,fur,cream,gem,metal,crest]=clans[stage-1];
 const ink='#150f22',gold='#ffcd78',night='#291c2a';
 const pose=foe.motion,side=pose?.paw??1;
 const rise=pose?smooth(part/.32)*(1-smooth((part-.73)/.27)):0;
 const hit=pose?smooth((part-.35)/.21)*(1-smooth((part-.56)/.24)):0;
 const stride=walking&&!pose&&!stopped?1:0;
 const cycle=now*.015+(foe.home?.x??0)*.01;
 const bob=Math.sin(now*.004)*1.1+Math.cos(cycle*2)*stride*2;
 const hipX=-26+rise*14,hipY=-36-rise*3+bob;
 const sx=19-26*rise+hit*10,sy=-49-39*rise+bob;
 const faceX=sx+25-11*rise,faceY=sy-1-21*rise;
 function fill(c,outline=0){
  ctx.fillStyle=c;ctx.fill();
  if(outline){ctx.strokeStyle=ink;ctx.lineWidth=outline;ctx.stroke();}
 }
 function oval(x,y,w,h,c,b=0,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);fill(c,b);
 }
 function shape(d,c,b=0){
  let p=paths.get(d);
  if(!p){p=new Path2D(d);paths.set(d,p);}
  ctx.fillStyle=c;ctx.fill(p);
  if(b){ctx.strokeStyle=ink;ctx.lineWidth=b;ctx.stroke(p);}
 }
 function grad(y,z,a,b){
  const p=ctx.createLinearGradient(0,y,0,z);p.addColorStop(0,a);p.addColorStop(1,b);return p;
 }
 function jewel(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  shape('M0 -12L9 0 0 12 -9 0Z',gold,1.6);
  shape('M0 -9L6 0 0 9 -6 0Z',gem);
  shape('M0 -8L0 4 -5 0Z','#fff9');ctx.restore();
 }
 function crestPiece(i){
  ctx.save();ctx.translate(-12+i*11,-18-Math.abs(i%2)*3);ctx.rotate((i-2)*.25);
  if(crest==='cap'){
   oval(0,-3,3,9,cream,1);shape('M-10 -6Q-7 -24 4 -18Q10 -15 10 -6Q0 -2 -10 -6',metal,1.5);
   oval(-3,-13,3,2,gem);oval(5,-10,1.7,1.7,cream);
  }else if(crest==='horn'||crest==='moon'){
   shape('M-5 2Q-16 -16 3 -25Q-6 -10 6 0Z',cream,1.6);
   shape('M-3 -1Q-10 -11 0 -21L-1 -8Z',gem);
  }else if(crest==='leaf'||crest==='fin'){
   shape('M0 3Q-16 -4 -9 -24Q12 -18 0 3Z',metal,1.6);
   shape('M-8 -21L3 -3 -1 0Z',gem);
  }else{
   const c=crest==='sun'||crest==='crown'?gold:gem;
   shape('M-7 1L-6 -10 -2 -25 6 -7 5 3Z',c,1.6);
   shape('M-2 -24L0 -5 6 -7Z','#fff9');
   shape('M-6 -10L0 -5 5 3 -7 1Z',metal);
  }
  ctx.restore();
 }
 // The wrists and heels follow separate lift and support phases.
 function leg(front,near){
  const sign=near?1:-1,active=front&&side===sign;
  const phase=cycle+(near?0:Math.PI)+(front?1.55:0);
  const x=(front?sx:hipX)+sign*(front?-6:5),y=(front?sy:hipY)+5;
  let px=x+(front?4:-4)+12*Math.cos(phase)*stride;
  let py=(near?-6:-10)-Math.max(0,Math.sin(phase))*stride*8;
  if(front){
   const drawBack=active?smooth(part/.33)*(1-smooth((part-.36)/.20)):0;
   px+=rise*((near?18:34)-drawBack*26)+(active?hit*48:0);
   py+=rise*((near?-50:-65)-drawBack*47)+(active?hit*9:0);
  }else px+=sign*rise*9;
  const bend=(front?-8:7)*(1-rise*.7);
  const mx=(px+x)*.5+bend,my=(py+y)*.5+(front?rise*7:0);
  const coat=near?fur:dark;
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx*2-(px+x)/2,my*2-(py+y)/2,px,py);
  ctx.lineWidth=front?23:22;ctx.strokeStyle=ink;ctx.stroke();
  ctx.lineWidth=front?19:18;ctx.strokeStyle=coat;ctx.stroke();
  oval(x,y+3,front?13:16,16,coat);
  ctx.save();ctx.translate(px,py);ctx.rotate(front?-rise*1.02:0);
  oval(0,-8,11,5,metal,1.5);oval(0,-10,10,1.6,gold);
  oval(2,0,12,7,near?dark:night,1.6);
  for(let j=0;j<3;j++){
   ctx.save();ctx.translate(2+j*4,2-j*.7);
   shape('M0 -2Q4 -1 4 5L0 2Z',cream,.6);ctx.restore();
  }
  ctx.restore();
  if(active&&hit>.38){
   ctx.save();ctx.translate(px,py);ctx.globalAlpha*=hit;
   for(let k=0;k<3;k++){
    ctx.translate(-3,5);
    shape('M-8 -35Q30 -13 6 20Q22 -12 -8 -35',k===1?'#fff8ce':gem);
   }
   ctx.restore();
  }
 }
 ctx.save();
 ctx.translate(foe.x,foe.y);ctx.scale(heading*height/100,height/100);
 ctx.lineJoin='round';ctx.lineCap='round';
 if(stopped)ctx.filter='saturate(.4) brightness(1.25)';
 oval(0,-2,55-18*rise,9,'#100d1c62');
 leg(false,false);leg(true,false);
 oval(hipX-22,hipY-3,9,8,fur,2);
 ctx.save();ctx.translate(hipX,hipY);ctx.rotate(Math.atan2(sy-hipY,sx-hipX));
 const length=Math.hypot(sy-hipY,sx-hipX);
 ctx.scale(length/48,1);
 shape('M-24 4Q-30 -19 -8 -26Q8 -29 22 -26Q49 -43 66 -20Q80 3 60 23Q37 32 16 23Q-19 31 -24 4Z',grad(-30,22,fur,dark),2.6);
 shape('M-17 -18Q-5 -27 21 -23L11 -18 15 -15 2 -18 -5 -15Z','#ffffff30');
 shape('M3 17L23 12 17 18 41 16 30 25 9 22Z',dark);
 ctx.restore();
 leg(false,true);
 ctx.save();ctx.translate(sx,sy);ctx.rotate(-.55*rise);
 for(let i=0;i<3;i++)crestPiece(i);
 shape('M-28 -11Q-7 -39 20 -16L24 2 8 19 8 13 -4 24 -6 17 -21 21 -17 11 -30 8 -23 3Z',grad(-24,18,fur,dark),2);
 ctx.restore();
 leg(true,true);
 ctx.save();ctx.translate(sx-5,sy);ctx.rotate(.22-.55*rise);
 shape('M-24 -10Q-8 -28 15 -14L20 0 1 22 -18 12Z',metal,2.3);
 shape('M-20 -9L-12 8 1 16 16 -1 1 9Z',gold);
 shape('M-17 -10Q-5 -22 12 -12L7 -8 -4 -13Z','#fff6');
 jewel(0,-2,.93);
 ctx.restore();
 // Rounded ears, a short dish-shaped muzzle and a heavy brow keep the silhouette ursine.
 ctx.save();ctx.translate(faceX,faceY);ctx.rotate(-.12*rise+.13*hit+.04*stride*Math.sin(cycle));
 for(const x of [-15,12]){oval(x,-15,8,9,fur,2.5);oval(x,-15,4,5,dark);}
 shape('M-21 -3Q-20 -21 -1 -21Q16 -21 20 -4L24 6 19 6 18 15 11 12Q2 22 -11 14L-20 18 -18 10 -26 9Z',grad(-22,14,fur,dark),2.2);
 shape('M-17 -8L-4 -3 -7 2 -17 -1ZM9 -4L18 -8 17 -1 11 1Z',ink);
 oval(-9,-2,4,2,gem,0,.32);oval(14,-2,3,2,gem,0,-.32);
 oval(6,12+rise*3,11,6+rise*3,night,1.4);
 if(rise>.35){oval(7,18,6,3,'#ce5544');shape('M-3 10L1 19 3 10ZM12 10L14 18 17 9Z',cream);}
 oval(7,7,13,8,cream,1.2);
 shape('M0 3Q7 -1 16 3Q15 9 8 10Q1 8 0 3Z',ink);
 oval(6,3,3,1,'#ffffff80');
 jewel(1,-13,.54);
 if(crest==='crown'||crest==='star'||crest==='sun'){
  shape('M-11 -18L-13 -30 -5 -25 0 -34 5 -25 14 -30 10 -18Z',gold,1.5);
  jewel(0,-23,.48);
 }
 ctx.restore();ctx.restore();
 return -height*(rise*.43);
}
