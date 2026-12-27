const store=(()=>{
 let location=5
 const aisles=[
  ['도시락 · 김밥',139,214,167,315,[10,0,20,21,22,23]],
  ['과자 · 간식',330,149,272,369,[12,13,14,15,26,27]],
  ['라면 · 간편식',329,285,399,373,[11,24,25]],
  ['음료 · 커피',542,165,538,261,[16,17,18,19,1,28]],
  ['냉장 식품',647,211,636,278,[29,30,31]]
 ]
 let active=false,x,y,dir,route=[],target=-1,aisle=-1,product=-1,lastTime=0,steps=0,waiting=null
 const root=document.createElement('div')
 root.id='market'
 root.innerHTML=`
 <div class="storeBar"><b>GS<span>25</span>　편의점</b><strong id="wallet"></strong><button id="locker">보관함 B</button><button id="out">거리로 나가기</button></div>
 <div id="floor"><canvas id="walker" width="1400" height="788"></canvas></div>
 <div id="guide"></div>
 <div id="veil" hidden><div id="catalog" role="dialog" aria-label="진열대"></div></div>`
 document.getElementById('goodsPanel').append(root)
 const css=document.createElement('style')
 css.textContent=`
 #market{display:none}
 #goodsPanel.walkin{inset:0;transform:none;width:100%;height:100%;max-height:none;overflow:hidden;border:0;border-radius:0;padding:0;background:#081927;z-index:20}
 #goodsPanel.walkin>*{display:none}
 #goodsPanel.walkin #market{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:6px}
 .storeBar{display:flex;align-items:center;gap:10px;width:min(98%,150vh);font-size:clamp(11px,1.5vw,17px)}
 .storeBar b{margin-right:auto}.storeBar span,#locker,#guide{color:#73f5d7}
 #wallet{color:#ffdf89}
 #floor{position:relative;width:min(100vw,calc((100dvh - 100px)*1.777));aspect-ratio:700/394;background:url(gs-interior.png) center/100% 100%;touch-action:none;cursor:crosshair}
 #walker{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 #market .pin{position:absolute;transform:translate(-50%,-50%);background:#06243cf5;border:1px solid #7ce9dc;border-radius:18px;padding:6px 10px;font-size:clamp(10px,1.3vw,16px);white-space:nowrap;box-shadow:0 3px 9px #0006}
 #market .pin:hover,#market .pin.focus,#market .primary{background:#76f4cf;color:#062638;font-weight:bold}
 #guide{text-align:center;font-size:clamp(11px,1.4vw,16px);padding:4px}
 #veil:not([hidden]){display:grid;position:absolute;inset:0;background:#03132880;place-items:center}
 #catalog{width:min(560px,94vw);padding:20px;border:1px solid #6c94a8;background:#0c2235;border-radius:18px;box-shadow:0 16px 56px #0007;max-height:88dvh;overflow:auto}
 #catalog h2{margin:0 0 12px}#catalog p{color:#b9e3ee;line-height:1.6;font-size:14px}
 #market .stock{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:12px 0}
 #market .stock button{background:#173950;text-align:left;font-size:14px}
 #market .mealPhoto{display:block;float:left;width:clamp(44px,7vw,78px);aspect-ratio:1;margin:0 10px 5px 0;border-radius:10px;background:url(lotteria-menu.png) no-repeat;background-size:300% 200%}
 #market .dessert{background:#26191e;border-color:#a67664}
 #market .dessert .stock button{background:#442a32;border:1px solid #905962}
 #market .dessert .stock span{color:#ffe4b8}
 #market .dessert .stock button:hover{background:#743743}
 #market .stock button:hover{border-color:#71e9c6}
 #market .stock span{display:block;color:#a1edda;font-size:12px;margin-top:6px}
 #market .stock i{font-style:normal;font-size:24px;margin-right:5px}
 #market .primary{margin-left:10px;min-width:100px}
 #market button:disabled{opacity:.5}
 @media(max-width:600px){#market .pin{padding:4px}.storeBar{gap:3px}#market button{padding:6px}#catalog{padding:12px}#market .stock button{font-size:12px}#market .stock i{display:block}}
 `
 document.head.append(css)
 const floor=root.querySelector('#floor'),ctx=root.querySelector('canvas').getContext('2d')
 ctx.scale(2,2)
 aisles.push(['누리봇에게 주문',517,237,432,306,goods.flatMap((item,j)=>item.shop===7?[j]:[])])
 aisles.push(['로봇 바리스타에게 주문',519,228,450,295,goods.flatMap((item,j)=>item.shop===8?[j]:[])])
 for(const [id,u,v,tx,ty] of [[9,490,203,375,289],[10,370,216,327,263]]){
  aisles.push(['로봇에게 주문',u,v,tx,ty,goods.flatMap((item,j)=>item.shop===id?[j]:[])])
 }
 const mcdCounter=aisles.length
 aisles.push(['카운터 주문',426,241,322,285,goods.flatMap((item,j)=>item.shop===0?[j]:[])])
 const cakeCounter=aisles.length
 aisles.push(['로봇 바리스타에게 주문',546,248,477,319,goods.flatMap((item,j)=>item.shop===twosomeShop?[j]:[])])
 const pins=aisles.map(([name,u,v],i)=>{
  const b=document.createElement('button')
  b.className='pin';b.textContent=name;b.style.left=u/7+'%';b.style.top=v/3.94+'%'
  b.onclick=e=>{
   e.stopPropagation()
   if(paused||panel!==5||aisle>=0||b.hidden)return
   if(location>=7&&location!==riverGS)return browse(i)
   go(aisles[i][3],aisles[i][4],i)
  }
  floor.append(b);return b
 })
 // Floor coordinates follow the shelf bases in the photograph.
 const limit=(v,a,b)=>Math.max(a,Math.min(v,b))
 function floorX(u){
  if(location===0)return limit(u,172,528)
  if(location===9)return limit(u,168,477)
  if(location===10)return limit(u,199,550)
  return limit(u,location===7?159:24,676)
 }
 function minY(u){
  if(location===twosomeShop)return u<120?367:310
  if(location===0)return 276
  if(location===9)return u<220?341-(u-168)*1.3:Math.max(254,282+(u-390))
  if(location===10)return u<239?330-(u-199)*1.65:250
  if(location===8)return u<140?304:u<200?260:278
  if(location===7){
   // Foot boundaries of the window seats, back table and angled serving counter.
   if(u<159)return 384
   if(u<285)return 293
   if(u<330)return 273
   return 288+(u-330)*.092
  }
  if(u<64)return 305
  if(u<110)return 324
  if(u<217)return 326-(u-110)*.33
  if(u<441)return 351+(u-217)*.09
  if(u<496)return 371-(u-441)*2
  return 253+(u-496)*.06
 }
 function go(u,v,i=-1){
  if(paused||panel!==5||aisle>=0)return
  u=floorX(u);v=limit(v,minY(u),383)
  target=i
  let via=Math.max(v,y)
  for(let a=Math.min(x,u);a<=Math.max(x,u);a++)via=Math.max(via,minY(a)+1)
  route=via>Math.max(y,v)+.1||Math.abs(u-x)>25?[[x,via],[u,via],[u,v]]:[[u,v]]
 }
 floor.onclick=e=>{
  const box=floor.getBoundingClientRect()
  const u=(e.clientX-box.left)*700/box.width,v=(e.clientY-box.top)*394/box.height
  if(location===twosomeShop)return u>180&&v<310?pins[cakeCounter].click():go(u,v)
  if(location===0)return u>176&&u<524&&v<274?pins[mcdCounter].click():go(u,v)
  if(location===9)return u>390&&v<260?pins[7].click():go(u,v)
  if(location===10)return u>170&&u<558&&v<247?pins[8].click():go(u,v)
  if(location===8)return u>310&&v<270?pins[6].click():go(u,v)
  if(location===7){
   if(u>=340&&v<minY(u)-8)return pins[5].click()
   return go(u,v)
  }
  if(v<minY(u)-14){
   const rack=u<233?0:u<480?(v<203?1:2):u<604?3:4
   return pins[rack].click()
  }
  go(u,v)
 }
 function nearest(){
  return aisles.findIndex((a,i)=>(!pins[i].hidden)&&Math.hypot(x-a[3],y-a[4])<48)
 }
 function browse(i){
  if(i<0)return
  route=[];target=-1;aisle=i;product=-1
  $('veil').hidden=false
  const cat=$('catalog')
  cat.classList.toggle('dessert',location===twosomeShop)
  cat.innerHTML='<h2>'+aisles[i][0]+'</h2><div class="stock"></div><button id="backFloor">매장 둘러보기</button>'
  if(!shopReady()){
   cat.querySelector('h2').textContent=shopUpdateNotice
   $('backFloor').onclick=resume
   return
  }
  if(location===0||location>=9&&location!==riverGS)cat.querySelector('h2').textContent=shops[location].name+' · 무엇을 주문하시겠어요?'
  if(location===8)cat.querySelector("h2").textContent="로봇 바리스타 · 어떤 음료를 준비할까요?"
  if(location===7)cat.querySelector('h2').textContent='누리봇　·　어서 오세요! 무엇을 드릴까요?'
  for(const j of aisles[i][5]){
   const item=goods[j],b=document.createElement('button')
   b.innerHTML='<i>'+icons[j]+'</i>'+item.name+'<span>'+item.price+' 코인 · 보유 '+quantity(j)+'개</span><span>'+item.desc+'</span>'
   if(item.featured){
    if(location!==0)b.style.gridColumn='1 / -1'
    b.style.order='-1'
    b.style.background='#742432'
   }
   if(item.photo!=null&&!item.featured){
    const photo=b.querySelector('i')
    photo.className='mealPhoto';photo.textContent=''
    photo.style.backgroundPosition=(item.photo%3)*50+'% '+Math.floor(item.photo/3)*100+'%'
   }
   b.onclick=()=>confirmItem(j)
   cat.querySelector('.stock').append(b)
  }
  $('backFloor').onclick=resume
 }
 function confirmItem(j){
  product=j
  const item=goods[j],balance=me.cash-item.price
  $('catalog').innerHTML=`<h2>${icons[j]} ${item.name} 1개를 구매할까요?</h2>
   <p>${item.desc}</p><p>가격 ${item.price} 코인　·　보관함 ${quantity(j)}개<br>
   ${balance<0?(-balance)+' 코인 부족':'구매 후 잔액 '+balance.toLocaleString()+' 코인'}<br>선택하면 보관함에 들어갑니다.</p>
   <button id="cancelItem">취소</button><button class="primary" id="confirmItem">선택</button>`
  if(location===0||location>=9&&location!==riverGS){
   $('catalog').querySelector('h2').textContent=item.name+' 주문하시겠어요?'
   $('confirmItem').textContent='주문하기'
  }
  if(location===8){
   $('catalog').querySelector('h2').textContent='바리스타 · '+item.name+' 한 잔 준비할까요?'
   $('confirmItem').textContent='주문하기'
  }
  if(location===7){
   $('catalog').querySelector('h2').textContent='누리봇　·　'+item.name+' 한 접시 준비할까요?'
   $('confirmItem').textContent='주문하기'
  }
  $('cancelItem').onclick=()=>browse(aisle)
  $('confirmItem').disabled=balance<0
  $('confirmItem').onclick=()=>{
   if(waiting||paused)return
   if(!shopReady())return browse(aisle)
   waiting={j,count:quantity(j),time:performance.now()}
   $('confirmItem').disabled=true;$('confirmItem').textContent='구매 중…'
   action='buy'+j
  }
 }
 function resume(){aisle=product=-1;$('veil').hidden=true}
 function sync(){
  $('wallet').textContent=(location===0||location>=8?'체력 '+Math.ceil(me.hp)+' / '+me.maxHP+'　':'')+me.cash.toLocaleString()+' 코인'
  if(!waiting)return
  const {j,count,time}=waiting
  if(quantity(j)>count){
   waiting=null
   browse(aisle)
   $('catalog').querySelector('h2').textContent=(location===7?'누리봇　·　맛있게 드세요! ':'')+goods[j].name+' 구매 완료 · 보관함 '+quantity(j)+'개'
  }else if(performance.now()-time>4000){
   waiting=null;browse(aisle)
   $('catalog').querySelector('h2').textContent='보관함에서 구매 결과를 확인하세요'
  }
 }
 // Reuse the service robot sprite from the original counter artwork.
 const robotOutline=new Path2D('M787 257 L787 241 Q790 221 808 211 L810 201 Q800 198 800 190 Q786 191 787 176 Q787 162 798 161 Q800 151 813 149 L816 135 Q838 118 860 135 L864 150 Q875 151 879 162 Q893 163 890 180 Q889 191 878 191 Q876 201 867 205 L867 212 Q887 220 889 242 L889 257 Z')
 function drawRobot(){
  if(!nuriFront.naturalWidth)return
  ctx.save()
  if(location===9)ctx.translate(490,169)
  else if(location===10)ctx.translate(370,190)
  else ctx.translate(507,193)
  ctx.scale(.63,.63)
  ctx.translate(-838,-257)
  ctx.clip(robotOutline)
  ctx.drawImage(nuriFront,0,0,1672,941)
  ctx.restore()
 }
 let frameId
 function frame(t){
  if(!active)return
  frameId=requestAnimationFrame(frame)
  const dt=Math.min(.05,(t-lastTime)/1000);lastTime=t
  if(paused||panel!==5||!me)return
  let dx=0,dy=0
  if(aisle<0){
   dx=down('d','arrowright')-down('a','arrowleft')
   dy=down('s','arrowdown')-down('w','arrowup')
   const speed=dt*(location===0||location>=7?(keys.has('shift')?600:400):(keys.has('shift')?330:215))
   if(dx||dy){
    route=[];target=-1
    const length=Math.hypot(dx,dy)
    dx*=speed/length;dy*=speed*.65/length
   }else if(route.length){
    const [u,v]=route[0],gap=Math.hypot(u-x,v-y)
    const amount=Math.min(1,speed/(gap||1))
    dx=(u-x)*amount;dy=(v-y)*amount
    if(gap<=speed)route.shift()
   }
   const nx=floorX(x+dx)
   if(minY(nx)<=y+Math.max(1,dy)||minY(nx)-y<=Math.abs(dx)*.36)x=nx
   y=limit(y+dy,minY(x),383)
   if(!route.length&&target>=0){
    if(nearest()===target)browse(target)
    else target=-1
   }
  }
  const moving=!!(dx||dy)
  if(moving){dir=direction(dx,dy);steps+=Math.hypot(dx,dy)/14}
  const h=location===7?118+(y-290)*.48:101+(y-250)*.49
  ctx.clearRect(0,0,700,394)
  if(location===7||location===9||location===10)drawRobot()
  ctx.fillStyle='#07182750';ctx.beginPath();ctx.ellipse(x,y,h*.22,h*.047,0,0,Math.PI*2);ctx.fill()
  const im=img(me.hero+'walk'+dir)
  if(im.naturalWidth){
   const pose=poseSize(im,352,352),scale=h/pose.height,f=moving?Math.floor(steps)%12:0
   ctx.save()
   if(me.tint)ctx.filter='hue-rotate(135deg)'
   ctx.drawImage(im,f%4*352,Math.floor(f/4)*352,352,352,x-176*scale,y-pose.foot*scale,352*scale,352*scale)
   ctx.restore()
  }
  const nearId=nearest()
  pins.forEach((b,i)=>b.classList.toggle('focus',i===(target>=0?target:nearId)))
  const help=location===twosomeShop?(nearId===cakeCounter?'F · 음료와 케이크 주문':'로봇을 눌러 주문하세요')+'　·　휴식 중 매초 체력 8% 회복':location===0?(target>=0?'카운터로 이동 중…':nearId>=0?'F · 주문하기':'카운터를 누르거나 방향키로 걸어가서 F키로 주문하세요'):location>=9&&location!==riverGS?(target>=0?'카운터로 이동 중…':nearId>=0?'F · 로봇에게 주문하기':'카운터 로봇을 누르거나 가까이에서 F키로 주문하세요'):location===8?(target===6?'카운터로 이동 중…':nearId===6?'F · 음료 주문하기':'로봇을 눌러 주문하세요')+'　·　휴식 중 매초 체력 8% 회복':location===7?(target===5?'카운터로 이동 중…':nearId===5?'F · 누리봇에게 주문하기':'로봇을 누르거나 방향키로 카운터까지 걸어가세요　·　F 대화'):target>=0?aisles[target][0]+' 진열대로 이동 중…':nearId>=0?'F · '+aisles[nearId][0]+' 살펴보기　 |　다른 진열대를 눌러 이동':'진열대를 누르면 걸어갑니다　 ·　 WASD / 방향키 이동　 ·　 F 상품 보기'
  if($('guide').textContent!==help)$('guide').textContent=help
 }
 function enter(i=location){
  if(!active){
   location=i
   const nuri=i===7
   floor.style.backgroundImage=i===twosomeShop?'url(twosome.png)':i===0?'url(mcd-interior.png)':i===9?'url(churros-inside.png)':i===10?'url(lotteria-inside.png)':i===8?'url(coffee.png)':nuri?'url(nuri-interior.png)':''
   root.querySelector('.storeBar b').innerHTML=i===0?'맥도날드':i>=9?shops[i].name:i===8?'STARBUCKS':nuri?'누리분식':'GS<span>25</span>　편의점'
   $('out').textContent=i===riverGS||i===twosomeShop?'공원으로 나가기':i>=9?'유원지로 나가기':i===8?'창고로 나가기':i>=6?'항구로 나가기':'거리로 나가기'
   $('catalog').setAttribute('aria-label',i===0||i>=9?shops[i].name+' 주문':i===8?'카페 주문':nuri?'누리봇 주문':'진열대')
   pins.forEach((b,j)=>b.hidden=i===twosomeShop?j!==cakeCounter:i===riverGS?j>=5:i===0?j!==mcdCounter:i>=7?j!==i-2:j>=5)
   active=true;x=i===riverGS?487:i===0?350:i>=9?320:i===8?268:nuri?190:487;y=378;dir=4;steps=0;route=[];target=-1;waiting=null;resume()
   frameId=requestAnimationFrame(frame)
  }
  keys.clear();goal=null;action='';panel=5;signature=''
  $('goodsPanel').className='panel walkin';$('goodsPanel').hidden=false
  sync()
 }
 function leave(){
  if(!active)return
  cancelAnimationFrame(frameId);keys.clear();active=false;waiting=null
 }
 function bag(){
  if(waiting)return
  keys.clear()
  if(panel===-1)enter()
  else{resume();route=[];target=-1;openPanel(-1)}
 }
 function key(e,k){
  if(['escape','b','f'].includes(k)){
   e.preventDefault()
   if(e.repeat||waiting)return true
   if(k==='b'||panel===-1)bag()
   else if(k==='escape'){
    if(product>=0)browse(aisle)
    else if(aisle>=0)resume()
    else closePanel()
   }else if(aisle<0)browse(nearest())
   return true
  }
  if(k.startsWith('arrow'))e.preventDefault()
  return panel!==5||aisle>=0
 }
 root.querySelector('#locker').onclick=bag
 root.querySelector('#out').onclick=()=>closePanel()
 return {get location(){return location},get active(){return active},enter,leave,sync,key}
})()
