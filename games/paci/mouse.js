// Measure the standing pose only. Keep one scale throughout each technique.
const bounds=new Map()
function poseSize(im,w,h){
 if(!bounds.has(im)){
  const tmp=document.createElement('canvas')
  tmp.width=w;tmp.height=h
  const ctx=tmp.getContext('2d')
  ctx.drawImage(im,0,0,w,h,0,0,w,h)
  const data=ctx.getImageData(0,0,w,h).data
  let top=h,bottom=0
  for(let k=3;k<data.length;k+=4)if(data[k]>60){
   let y=Math.floor(k/(4*w))
   top=Math.min(top,y);bottom=y+1
  }
  bounds.set(im,{height:bottom-top||h,foot:bottom||h*.93})
 }
 return bounds.get(im)
}
let goal=null,targets=[],lastFloor=null,moveId=0
function mouseControl(input){
 if(!goal||!me)return
 if(input[0]||input[1]||(!goal.ground&&(action||performance.now()>goal.end))){goal=null;lastFloor=null;return}
 if(goal.vendor){
  if(me.stage!==5){goal=null;return}
  Object.assign(goal,{x:trainVendor.x,y:trainVendor.y})
  if(distance(me,trainVendor)<1.9){goal=null;openPanel(vendorShop);return}
 }
 if(goal.ground){
  if(me.finishedMove===goal.token){
   const i=goal.enter
   goal=null
   if(i!=null&&distance(me,shops[i])<2.6)openPanel(i)
  }
  return
 }
 const target=goal.enemy?state.mobs.find(m=>m.home===goal.home):goal
 if(goal.coin&&!state.coins?.some(c=>c.coin===goal.coin)){goal=null;return}
 if(!target){goal=null;return}
 if(goal.run)input[2]=1
 const gap=distance(me,target),tol=input[2]?.24:.16
 if(gap<=(goal.enemy?2:tol)){
  if(goal.enemy&&me.time>0)return
  if(goal.enemy)queueAttack('1')

  goal=null;return
 }
 const x=target.x-me.x,y=target.y-me.y
 input[0]=Math.abs(x)>tol*.7?Math.sign(x):0
 input[1]=Math.abs(y)>tol*.7?Math.sign(y):0
}
const sceneInput=document.getElementById('scene')
sceneInput.style.touchAction='none'
sceneInput.onpointerdown=e=>{
 if(!me||panel!==-2||e.button!==0||!e.isPrimary)return
 const X=e.clientX,Y=e.clientY
 if(me.stage===5&&targets.some(r=>r.p.vendor&&Math.abs(X-r.X)<r.width&&Y>=r.Y-r.height&&Y<r.Y+6)){
  if(distance(me,trainVendor)<2.1)openPanel(vendorShop)
  else goal={vendor:true,run:true,x:trainVendor.x,y:trainVendor.y,end:performance.now()+16000}
  return
 }
 // Harbor signs stay usable even when a gang crowds the entrance.
 if(inPort(me.x)||me.stage===3||me.stage===4||me.stage===6){
  const sign=storefronts.find(r=>r.enter>=6&&Math.abs(X-r.X)<r.width&&Y<=r.Y&&Y>=r.Y-r.height)
  if(sign){
   lastFloor=null
   goal={ground:true,run:true,x:sign.p.x,y:sign.p.y,enter:sign.enter,token:++moveId}
   return
  }
 }
 // Resolve enemies before doors and ground double-clicks, even while running.
 const enemy=targets.findLast(r=>r.p.home!=null&&Math.abs(r.X-X)<r.width&&Y>=r.Y-r.height&&Y<=r.Y+10)
 if(enemy){
  lastFloor=null
  goal={...enemy.p,enemy:true,end:performance.now()+10000}
  return
 }
 const door=storefronts.find(r=>r.enter!=null&&Math.abs(X-r.X)<r.width&&Y<=r.Y&&Y>=r.Y-r.height)
 if(door){
  lastFloor=null
  goal={ground:true,run:true,x:door.p.x,y:door.p.y,enter:door.enter,token:++moveId}
  return
 }
 const now=performance.now()
 const x=cam.x+(X-innerWidth/2)/unit,y=cam.z+(Y-baseline)/stepY
 const valid=allowed(x,y)&&(!inPort(me.x)||Y>=innerHeight*.18)
 const twice=lastFloor&&now-lastFloor.time<=520&&Math.hypot(X-lastFloor.X,Y-lastFloor.Y)<=20
 if(twice&&valid){
  goal={ground:true,run:true,x,y,token:++moveId}
  lastFloor=null
  return
 }
 lastFloor={X,Y,time:now}
 const hit=storefronts.find(r=>Math.abs(X-r.X)<r.width&&Y<=r.Y&&Y>=r.Y-r.height)
 const coin=targets.find(r=>r.p.coin&&Math.abs(r.X-X)<r.width&&Y>=r.Y-r.height&&Y<=r.Y+10)
 // A new point while running changes course without a walking frame.
 if(valid&&goal?.run&&goal.ground){
  goal={ground:true,run:true,x,y,token:++moveId}
  const pending=goal
  setTimeout(()=>{
   if(paused||goal!==pending)return
   const end=performance.now()+10000
   if(coin)goal={...coin.p,end}
   else if(hit?.p.cost!=null)goal={x:hit.p.x,y:hit.p.y,end}
   else goal={ground:true,run:false,x,y,token:++moveId}
  },530)
 }else if(coin)goal={...coin.p}
 else if(hit&&hit.p.cost!=null)goal={x:hit.p.x,y:hit.p.y}
 else{
  if(!valid)return
  goal={x,y,ground:true,run:false,token:++moveId}
 }
 goal.end=performance.now()+10000
}
function markTarget(p,u){
 if(p.hero!=null)return
 const {e:X,f:Y}=g.getTransform()
 targets.push({X,Y,width:u*.68,height:2.15*u,p})
}
function drawGoal(W,H){
 targets=[]
 if(!goal)return
 const p=goal.enemy?state.mobs.find(m=>m.home===goal.home):goal
 if(!p)return
 g.beginPath();g.ellipse(px(p.x),py(p.y),20,10,0,0,Math.PI*2)
 g.strokeStyle=goal.enemy?'#ff806c':goal.run?'#ffda72':'#70ffd9';g.lineWidth=3;g.stroke()
}



sceneInput.onpointermove=e=>{
 sceneInput.style.cursor=storefronts.some(r=>r.enter!=null&&Math.abs(e.clientX-r.X)<r.width&&e.clientY<=r.Y&&e.clientY>=r.Y-r.height)?'pointer':'default'
}
