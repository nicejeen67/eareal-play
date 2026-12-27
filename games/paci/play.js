setup()
placeCityShops(shops)
document.getElementById("hint").onclick=()=>{if(me)facility()}
const $=id=>document.getElementById(id),g=$('scene').getContext('2d'),cache=new Map()
let pendingStage
const travelDialog=$('travelDialog')
$('travel').onclick=()=>{
 if(!me||paused||store.active||panel!==-2)return
 keys.clear()
 goal=lastFloor=null
 action=''
 showStages(hero)
}
function showStages(i){
 const current=me?.stage
 $('stageStep').textContent=me?'PASI':'02　/　02'
 $('chosen').textContent=names[i]+'　·　'+styles[i]
 $('stageBack').textContent=me?'닫기':'← 캐릭터 다시 선택'
 $('stageList').replaceChildren()
 for(const stage of stages){
  const button=document.createElement('button')
  button.value=stage.id
  button.disabled=stage.id===current
  button.innerHTML='<div class="cover"><b>'+String(stage.id).padStart(2,'0')+'　'+stage.subtitle+'</b></div><strong>'+stage.name+'</strong><p>'+stage.intro+'</p><footer>'+stage.tip+'<em>'+(button.disabled?'현재 위치':'입장 →')+'</em></footer>'
  button.querySelector('.cover').style.backgroundImage='url('+stage.image+')'
  button.onclick=async()=>{
   if(stage.id>=5){
    try{
     const build=await (await window.paciRequest('/port-layout',{cache:'no-store'})).text()
     if(build!=='PASI-12'){
      $('chosen').textContent='새 스테이지 이용 전 기존 서버 창과 게임 탭을 닫고 파시 실행.exe를 다시 실행하세요.'
      return
     }
    }catch{$('chosen').textContent='게임 서버 연결을 확인하세요.';return}
   }
   pendingStage=stage.id
   travelDialog.close()
   if(!me)enterBattle(i)
  }
  $('stageList').append(button)
 }
 travelDialog.showModal()
 travelDialog.scrollTop=0
}
$('stageBack').onclick=()=>travelDialog.close()
let state,me,hero,id,action='',last=0
function img(n){
 if(!cache.has(n)){let i=new Image();i.src=n==='enemy'?'enemy.png':n+'.webp';cache.set(n,i)}
 return cache.get(n)
}
names.forEach((n,i)=>{
 let b=document.createElement('button')
 b.innerHTML='<small>0'+(i+1)+'</small><canvas width="190" height="352"></canvas>'+n+'<span>'+styles[i]+'　↗</span>'
 $('cards').append(b)
 let im=img(i+'walk0')
 im.onload=()=>b.querySelector('canvas').getContext('2d').drawImage(im,81,0,190,352,0,0,190,352)
 b.onclick=()=>{if(ticket&&hero==null)showStages(i)}
})
function enterBattle(i){
  if(hero!=null)return
  enableEffects();hero=i
  $('error').textContent='전투장 입장 중…'
  const face=new Image()
  face.onload=()=>{
   const portrait=$('portrait')
   portrait.setAttribute('aria-label',names[i]+' 얼굴')
   portrait.getContext('2d').drawImage(face,(face.width-294)/2,0,294,294,0,5,144,144)
  }
  face.src='face'+i+'.png'
  moves[i].forEach((a,j)=>{
   let btn=document.createElement('button');btn.innerHTML='<b>'+(j+1)+'</b><span>'+a.name+'</span>';btn.title=a.name;if(jumpAttack(i,j)){btn.querySelector('b').append(' ×2');btn.title+=' · 점프 공격 피해 2배'}
   btn.onclick=()=>queueAttack(String(j+1));$('bar').append(btn)
  })
  sync()
}
let pickup=false
let paused=false,pausedTime=0
function queueAttack(key){
 if(paused||!me||panel!==-2)return
 if(me.time<=0&&!action)playEffect(strikeSound(me.hero,+key-1)+'-swing',.94,.96+Math.random()*.08)
 goal=lastFloor=null
 action=key
}
function togglePause(){
 if(!me)return
 paused=!paused
 keys.clear()
 lastFloor=null
 action=''
 if(paused)pausedTime=performance.now()
 else if(goal?.end)goal.end+=performance.now()-pausedTime
 document.body.classList.toggle('paused',paused)
 $('pauseShade').hidden=!paused
 $('pauseBtn').textContent=paused?'▶　계속하기':'Ⅱ　일시 정지'
 $('pauseBtn').setAttribute('aria-pressed',String(paused))
 if(paused)$('resumeBtn').focus()
 else $('pauseBtn').blur()
}
$('pauseBtn').onclick=$('resumeBtn').onclick=togglePause
const bigChart=document.createElement('dialog')
bigChart.style.cssText='background:#081622;color:#dbeef8;border:1px solid #537991;border-radius:14px;padding:12px;text-align:center'
bigChart.innerHTML='<canvas width="1050" height="620" style="display:block;width:min(88vw,124vh);height:auto;margin-bottom:8px"></canvas><span></span>　<button>닫기 · M</button>'
document.body.append(bigChart)
const chartCanvas=bigChart.querySelector('canvas')
function toggleChart(){
 if(bigChart.open){bigChart.close();return}
 if(!me||paused||panel!==-2)return
 keys.clear()
 bigChart.querySelector('span').textContent=me.stage===8?'적철 공단 · 동쪽 발전소':me.stage===7?'미드나이트 몰 · 중앙 아트리움':me.stage===6?'한강공원 · 중앙 GS25와 투썸플레이스':me.stage===5?'심야 특급 · 민트색은 내 위치 · 노란색은 이동 매점':inPark(me.x)?'잊힌 유원지 · 입구 츄러스·롯데리아 · 북쪽 관람차':inHall(me.x)?'제3 기계창고 · 03 출입구 · 스타벅스':inPort(me.x)?'달빛 항구　·　하늘색 골목　·　노란 점선 순환로':'도시'
 drawMap(chartCanvas,true);bigChart.showModal()
}
bigChart.querySelector('button').onclick=toggleChart
mini.style.pointerEvents='auto';mini.style.cursor='zoom-in';mini.title='큰 지도 · M';mini.onclick=toggleChart
function gameKey(e){
 const pad=/^Numpad([1-8])$/.exec(e.code)
 if(pad&&me){e.preventDefault();return pad[1]}
 return e.key.toLowerCase()
}
onkeydown=e=>{
 if(!me||travelDialog.open)return
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const k=gameKey(e)
 if(e.code==='KeyM'&&!e.repeat)return toggleChart()
 if(bigChart.open)return
 if(k==='p'||(paused&&k==='escape')){
  e.preventDefault()
  if(!e.repeat)togglePause()
  return
 }
 if(paused)return
 if(store.active&&store.key(e,k))return
 keys.add(k)
 if(k==='escape'){goal=null;closePanel()}
 if(me&&!e.repeat&&k==='b')openPanel(-1)
 if(me&&!e.repeat&&k==='f')facility()
 if(!$('goodsPanel').hidden)return
 if(!e.repeat&&/^[1-8]$/.test(k))queueAttack(k)
 if(!e.repeat&&(e.code==='KeyZ'||k==='z'))pickup=true
 if(!e.repeat&&k==='r')action=k
}
onkeyup=e=>keys.delete(gameKey(e))
onblur=()=>{keys.clear();lastFloor=null}
const down=(a,b)=>+(keys.has(a)||keys.has(b))
async function sync(){
 try{
  let input=[down('d','arrowright')-down('a','arrowleft'),down('s','arrowdown')-down('w','arrowup'),+keys.has('shift')]
  if(!paused&&$('goodsPanel').hidden)mouseControl(input);else input.fill(0)
  const destination=goal?.ground&&panel===-2?goal:null
  const stage=pendingStage
  let body=JSON.stringify({stage,aspect:innerWidth/innerHeight,paused,inStore:store.active||panel>=0,id,hero,input,key:action,destination,selectHero,pickup});pickup=false;action=''
  let r=await window.paciRequest('/play',{method:'POST',headers:{'Content-Type':'application/json',Authorization:ticket},body})
  if(r.status===403)return exitGame((await r.json()).error)
  const result=await r.json()
  if(stage===pendingStage)pendingStage=undefined
  if(result.selectHero){
   selectHero=false
   closePanel()
   keys.clear()
   goal=lastFloor=null
   state=me=hero=id=undefined
   action=''
   $('bar').replaceChildren()
   $('gameui').hidden=$('switchHero').hidden=true
   $('error').textContent=''
   $('start').style.display='grid'
   g.clearRect(0,0,g.canvas.width,g.canvas.height)
   return
  }
  if(result.vendor)Object.assign(trainVendor,result.vendor)
  const self=result.indoorSelf||result.players.find(p=>p.id===result.id)
  if(paused||self?.pausedAt)return setTimeout(sync,150)
  const prev=state,previousStage=me?.stage;state=result;id=state.id;me=self
  if(!prev||me.stage!==previousStage){
   goal=lastFloor=null
   last=-Infinity
   $('locationName').textContent=stages.find(s=>s.id===me.stage)?.name||''
  }else if(!me.inStore&&!store.active&&panel<0)checkEffects(prev,state)
  $('switchHero').hidden=!canSwitch
  $('start').style.display='none';$('gameui').hidden=false
  updateStats()
  if(inPort(me.x)&&state.portLayout!==4)$('hint').textContent='이전 항구 서버입니다. 게임 탭과 서버 창을 닫고 파시 실행.exe를 다시 실행하세요.'
  Array.from($('bar').children).forEach((b,i)=>b.classList.toggle('on',me.time>0&&me.a===i))
 }catch(e){$('error').textContent=$('hint').textContent='서버 연결 재시도 중…'}
 setTimeout(sync,18)
}
function sprite(p,u,t){
 let i=p.hero,d=p.d,n=i+(p.mode||'walk')+d,f=p.mode?Math.floor(p.gait!=null?p.gait*12:t/(p.mode==='run'?58:90))%12:0,w=352,h=352,cols=4,lift=0,mirror=false
 const ready=!p.mode&&!(p.time>0)
 if(ready){
  // The first authored guard pose has both feet planted, unlike a walking frame.
  n=i+'a0_'+d
  if(!i)w=h=448
  else{cols=2;w=i===3?384:440;h=i===3?300:350}
 }
 if(p.time>0){
  let a=moves[i][p.a],sec=a.time-p.time
  if(i===1&&p.a===7)sec=sec*2%a.time
  if(a.yaw)for(let [at,r] of a.yaw)if(sec>=at)d=(p.d+r+8)%8
  if(!i&&p.a>=4&&d>4){mirror=true;d=8-d}
  n=i+'a'+(a.bank??p.a)+'_'+d
  f=0
  if(!i){w=h=448;f=Math.floor(sec/a.time*(p.a===6&&d===2?26:a.count))}
  else{
   cols=2;w=i===3?384:440;h=i===3?300:350
   if(a.phases){f=a.phases.filter(at=>at<=sec).length-1;if(a.returnToGuard&&f===a.phases.length-1)f=0}
   else for(let [at,r] of a.poses||a.frames)if(at<=sec)f=r
   if(a.jump){let j=a.jump,q=(sec-(j.start??j.takeoff))/((j.end??j.landing)-(j.start??j.takeoff));lift=Math.max(0,4*q*(1-q)*j.height)}
  }
 }
 let im=img(n)
 if(!im.naturalWidth){const fallback=img(i+"walk0");if(fallback.naturalWidth)g.drawImage(fallback,0,0,352,352,-u*1.05,-u*1.96,u*2.1,u*2.1);return}
 if(mirror)g.scale(-1,1)
 if(p.tint)g.filter='hue-rotate(135deg)'
 const ref=img(i+'walk'+p.d)
 const base=ref.naturalWidth?poseSize(ref,352,352):{height:i?298:330,foot:329}
 const pose=p.time>0||ready?poseSize(im,w,h):base
 const scale=u*2.1/352*base.height/pose.height*(attackScale[n]??1)
 const drawFrame=offset=>g.drawImage(im,f%cols*w,Math.floor(f/cols)*h,w,h,-w*scale/2,-(pose.foot+offset)*scale,w*scale,h*scale)
 g.save()
 g.globalAlpha=inPort(p.x)?.24:.28
 g.filter='brightness(0)'
 g.transform(1,0,mirror?.48:-.48,-.21,0,0)
 drawFrame(0)
 g.restore()
 drawFrame(lift)
}
function label(text,y,color='#fff'){
 g.font='bold 13px Malgun Gothic';g.textAlign='center'
 let w=g.measureText(text).width+20;g.fillStyle='#091520e8';g.fillRect(-w/2,y-17,w,24);g.fillStyle=color;g.fillText(text,0,y)
}
let followedHero,lastCameraFrame=0
function followPortAxis(camera,player,margin,limit,blend){
 const gap=player-camera
 const excess=Math.max(0,Math.abs(gap)-margin)
 return camera+Math.sign(gap)*Math.max(excess*blend,Math.abs(gap)-limit,0)
}
function draw(t){
 requestAnimationFrame(draw)
 if(paused)return
 let W=innerWidth,H=innerHeight
 if(g.canvas.width!==W||g.canvas.height!==H){g.canvas.width=W;g.canvas.height=H}
 cam.yaw=-Math.PI/2
 if(me?.inStore||store.active){
  g.clearRect(0,0,W,H)
  targets=[]
  return
 }
 if(me){
  const reset=followedHero!==me.id||inPort(cam.x)!==inPort(me.x)||Math.abs(cam.z-me.y)>12||Math.abs(cam.x-me.x)>15
  if(me.stage===5){
   const aim=reset?me.x:followPortAxis(cam.x,me.x,3.5,5.5,1-Math.exp(-Math.min(80,t-lastCameraFrame)/105))
   cam.x=Math.max(rail.start+13.5,Math.min(rail.end-13.5,aim))
   cam.z=0
  }else if(me.stage===6){
   cam.z=0
   const margin=Math.min(3,Math.abs(me.x+4000)*.2)
   cam.x=Math.max(-4083.5,Math.min(-3916.5,reset?me.x:followPortAxis(cam.x,me.x,margin,5,1-Math.exp(-Math.min(80,t-lastCameraFrame)/110))))
  }else if(reset){
   cam.x=me.x+(me.stage===3?3.4:0);cam.z=me.y
  }else if(inPort(me.x)||usesGrid(me.x)){
   // Let the player cross the pavement before easing the view along the street.
   const blend=1-Math.exp(-Math.min(80,t-lastCameraFrame)/105)
   cam.x=followPortAxis(cam.x,me.x,3.5,5.5,blend)
   cam.z=followPortAxis(cam.z,me.y,1.8,3.6,blend)
  }else{
   cam.x=me.x
   cam.z=Math.max(me.y-3,Math.min(me.y+3,cam.z))
  }
  const district=districtAt(me.x)
  if(district){
   const span=district.rx-11
   cam.x=Math.max(district.center-span,Math.min(district.center+span,cam.x))
  }
  lastCameraFrame=t
  followedHero=me.id
 }
 paintDistrict(W,H)
 if(!me)return
 g.clearRect(0,0,W,H)
 if(me.stage===5)trainLights(g,t,W,H)
 drawGoal(W,H)
 if(t-last>150){
  drawMap(mini)
  if(bigChart.open)drawMap(chartCanvas,true)
  last=t
 }
 let list=[...(state.coins||[]),...state.mobs,...state.players.filter(p=>!p.inStore)]
 if(me.stage===5)list.push(trainVendor)
 // Match the visible height of the selected hero (330 or 298 of 352 pixels).
 const foeSize=H*foeUnit(me.hero)
 const actors=list.filter(p=>!p.coin)
 for(let p of [...list,...structures].sort((a,b)=>a.y-b.y||Number(!!b.paint)-Number(!!a.paint))){

  if(p.paint){paintBuilding(p,actors);continue}
  const perspective=Math.max(.74,Math.min(1.25,1+(p.y-cam.z)*.022))
  const u=(p.home!=null?foeSize:H*.093)*perspective
  if(p.vendor){drawVendor(p,u);continue}
  if(py(p.y)<0||py(p.y)>H+3*u||Math.abs(p.x-cam.x)*unit>W/2+2*u)continue
  if(inPort(me.x)&&py(p.y)<H*.18)continue
  g.save();g.translate(px(p.x),py(p.y))
  if(p.coin){
   const bob=Math.sin(t*.005+p.coin)*3
   targets.push({p,X:px(p.x),Y:py(p.y),width:31,height:57})
   g.fillStyle='#38200866';g.beginPath();g.ellipse(0,0,16,5,0,0,7);g.fill()
   g.translate(0,bob-19)
   const gold=g.createLinearGradient(-10,-12,10,12)
   gold.addColorStop(0,'#fff7a0');gold.addColorStop(.5,'#ffc331');gold.addColorStop(1,'#dc7906')
   g.fillStyle=gold;g.strokeStyle='#8c470a';g.lineWidth=2
   g.beginPath();g.arc(0,0,14+p.rank,0,7);g.fill();g.stroke()
   g.strokeStyle='#fff3ac';g.beginPath();g.arc(0,0,11+p.rank,0,7);g.stroke()
   g.font='900 16px Arial';g.fillStyle='#7a3908';g.textAlign='center';g.fillText('₩',0,6)
   label(p.value.toLocaleString()+"원",-24,'#ffda72')
   g.restore();continue
  }
  markTarget(p,u)
  const contact=g.createRadialGradient(0,0,0,0,0,u*.58)
  contact.addColorStop(0,'#080f1cac');contact.addColorStop(1,'#080f1c00')
  g.save();g.scale(1,.23);g.fillStyle=contact;g.fillRect(-u,-u,2*u,2*u);g.restore()
  if(p.hero!=null){
   label(names[p.hero],-2.08*u,p.id===id?'#76ffcc':'#fff');if(p.hurt>0){g.filter="brightness(1.55)"}sprite(p,u,t*(state.gameSpeed||1));if(p.hurt>0){g.filter="none";g.setTransform(1,0,0,1,px(p.x),py(p.y));g.font="900 25px Arial";g.textAlign="center";g.lineWidth=4;g.strokeStyle="#42151b";g.fillStyle="#ffb092";const y=-u*(1.5+(.48-p.hurt)*1.6);g.strokeText("−"+Number(p.damage.toFixed(2)),25,y);g.fillText("−"+Number(p.damage.toFixed(2)),25,y)}
  }else{
   drawFoe(p,u,t*(state.gameSpeed||1))
   if(p.hp<p.maxHP||p.rank||state.mobs.length<40){
    const bw=Math.min(50,u*.62);g.fillStyle='#261619';g.fillRect(-bw/2,-2.12*u,bw,4);g.fillStyle='#ff5757';g.fillRect(-bw/2,-2.12*u,bw*p.hp/(p.maxHP||75),4)
   }
   if(p.flash>0)label('−'+(p.damage??0),-u,'#ffcd62')
  }
  g.restore()
 }
}
requestAnimationFrame(draw)
let ticket='',route='/login'
let canSwitch=false,selectHero=false
$('switchHero').onclick=()=>{if(canSwitch&&me)selectHero=true}
const form=$('memberForm')
let checkedLogin=''
function resetAvailability(){
 checkedLogin=''
 $('loginStatus').textContent=''
}
form.elements.login.oninput=resetAvailability
$('checkLogin').onclick=async()=>{
 const login=form.elements.login.value.trim()
 const status=$('loginStatus')
 resetAvailability()
 $('checkLogin').disabled=true
 try{
  const r=await window.paciRequest('/availability',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({login})})
  const result=await r.json()
  if(route!=='/signup'||login!==form.elements.login.value.trim())return
  if(result.available)checkedLogin=login
  status.style.color=result.available?'#80f5d0':'#ffb79d'
  status.textContent=result.error||(result.available?'사용할 수 있는 아이디입니다.':'이미 사용 중인 아이디입니다.')
 }catch{status.textContent='서버 연결을 확인하고 다시 시도하세요.'}
 finally{$('checkLogin').disabled=false}
}
function accountMode(path){
 route=path
 const join=path==='/signup',change=path==='/change',request=path==='/temporary',login=path==='/login'
 form.reset()
 resetAvailability()
 $('checkLogin').hidden=!join
 $('details').hidden=!(join||request)
 for(const field of $('details').querySelectorAll('input'))field.disabled=!(join||request)
 $('passwordRow').style.display=request?'none':'block'
 form.elements.password.disabled=request
 $('confirmRow').style.display=join?'block':'none'
 form.elements.confirmPassword.disabled=!join
 $('passwordTitle').textContent=change?'현재 또는 임시 비밀번호':'비밀번호'
 $('nextRow').style.display=change?'block':'none'
 form.elements.next.disabled=!change
 $('helpButtons').hidden=!login
 form.elements.password.autocomplete=join?'new-password':'current-password'
 $('heading').textContent=join?'회원가입':change?'비밀번호 변경':request?'임시 비밀번호 요청':'로그인'
 $('enter').textContent=join?'가입하고 캐릭터 선택':$('heading').textContent
 $('switchMode').textContent=login?'회원가입':'로그인으로 돌아가기'
 $('feedback').textContent=''
}
accountMode('/login')
$('feedback').textContent=sessionStorage.getItem('accountNotice')||''
sessionStorage.removeItem('accountNotice')
$('switchMode').onclick=()=>accountMode(route==='/login'?'/signup':'/login')
$('changePass').onclick=()=>accountMode('/change')
$('requestPass').onclick=()=>accountMode('/temporary')
form.onsubmit=async e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 if(route==='/signup'&&(!checkedLogin||checkedLogin!==data.login.trim())){
  $('loginStatus').style.color='#ffb79d'
  $('loginStatus').textContent='아이디 중복 확인을 해주세요.'
  $('checkLogin').focus()
  return
 }
 if(route==='/signup'&&data.password!==data.confirmPassword){
  $('feedback').textContent='비밀번호가 일치하지 않습니다. 다시 입력하세요.'
  form.elements.confirmPassword.select()
  return
 }
 $('enter').disabled=$('switchMode').disabled=true
 try{
  const r=await window.paciRequest(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await r.json()
  if(result.error){$('feedback').textContent=result.error;return}
  if(result.message){accountMode(route==='/temporary'?'/change':'/login');$('feedback').textContent=result.message;return}
  ticket=result.token
  canSwitch=result.canSwitch
  document.title='PASI | 파시 4'
  form.reset()
  $('account').hidden=true
  $('logout').hidden=false
  $('start').style.display='grid'
 }catch{$('feedback').textContent='파시 서버가 응답하지 않습니다. 연결 상태를 확인하세요.'}
 finally{$('enter').disabled=$('switchMode').disabled=false}
}
function exitGame(message){
 sessionStorage.setItem('accountNotice',message)
 location.reload()
}
$('logout').onclick=async()=>{
 try{await window.paciRequest('/logout',{method:'POST',headers:{'Content-Type':'application/json',Authorization:ticket},body:'{}'})}
 catch{ $('cloudStatus').textContent='저장 실패 · 다시 로그아웃하세요';return } exitGame('')
}

















if(document.documentElement.hasAttribute('data-cloud'))document.getElementById('requestPass').hidden=true