const shopUpdateNotice='웹 게임이 업데이트되었습니다. 페이지를 새로고침하세요.'
function shopReady(){return state.shopVersion===2&&me.meals?.length===goods.length-8}
let panel=-2,signature=''
function closePanel(){store.leave();panel=-2;$('goodsPanel').hidden=true}
function openPanel(i){
 if(i===panel)return closePanel()
 if(i>=0)action=''
 if(i===0||i>=5&&i!==vendorShop)return store.enter(i)
 $('goodsPanel').className='panel'
 $('closePanel').textContent=i===vendorShop?'계속 이동 · Esc':'닫기 · Esc'
 $('storageLink').hidden=i!==5&&!(i===-1&&near(me,shops,2.6)===shops[5])
 $('storageLink').textContent=i===5?'보관함 열기':'진열장으로'
 $('goodsPanel').scrollTop=0
 panel=i;signature='';goal=null;$('goodsPanel').hidden=false
 if(store.active){
  $('storageLink').hidden=false
  $('storageLink').textContent='매장으로'
  $('closePanel').textContent='거리로 나가기'
 }
}
function facility(){
 if(panel!==-2)return closePanel()
 const i=shops.indexOf(near(me,shops,2.6))
 if(i>=5||goods.some(item=>item.shop===i))openPanel(i)
 else action='f'
}
document.getElementById('storageLink').onclick=()=>openPanel(panel===5?-1:5)
document.getElementById('bagBtn').onclick=()=>openPanel(-1)
document.getElementById('closePanel').onclick=closePanel
function updateStats(){
 const legacy=!me.effects
 if(legacy){
  me.effects={}
  refreshStats(me)
 }
 $('hero-name').textContent=names[hero]
 $('restStatus').hidden=!me.recovering
 if($('level'))$('level').textContent='Lv. '+me.level
 for(const [key,max] of [['hp',me.maxHP],['speed',20],['skill',Math.max(100,me.skill)],['defense',100]]){
  $(key).max=max;$(key).value=me[key]
  const percent=Number((100*me[key]/max).toFixed(1))+'%'
  $(key+'-number').textContent=percent
  $(key).setAttribute('aria-valuetext',percent+' ('+Number(me[key].toFixed(2))+' / '+max+')')
 }
 const xp=me.xp||0
 $('xp-number').textContent=xp.toLocaleString('ko-KR',{maximumFractionDigits:2})
 $('coin-number').textContent=(me.collected||0).toLocaleString('ko-KR')
 $('money').textContent='보유 '+me.cash.toLocaleString()+' 코인　·　제압 '+me.kills+'명'
 $('online').textContent='접속 '+(state.online??state.players.length)+'명'
 $('items').textContent='R 약 '+me.med
 if(legacy){$('hint').textContent='웹 게임이 업데이트되었습니다. 페이지를 새로고침하세요.';return}
 const s=near(me,shops,2.6),i=shops.indexOf(s)
 if(me.stage===5)$('locationName').textContent='심야 특급 · '+carNumber(me.x)+'호차'
 const wave=me.nextWaveSeconds&&!store.active?'다음 적 등장까지 '+me.nextWaveSeconds+'초':''
 $('hint').textContent=state.msg||wave||(s?'F '+s.name+' · '+(i===vendorShop?'구매':i===0||i>=5?'입장':goods.some(item=>item.shop===i)?'상품 보기':s.desc+'　'+s.cost+' 코인'):(matchMedia('(pointer:coarse)').matches?'화면 터치로 이동·공격':'클릭 이동·공격　 더블클릭 달리기　 1–8 기술　 F 시설　 B 보관함'))
 const effects={attackSpeed:'공격 속도 +30%',hp:'체력',skill:'기술력',defense:'방어력',speed:'스피드'}
 $('buffs').textContent=Object.keys(effects).filter(k=>me.effects[k]>Date.now()).map(k=>effects[k]+' '+Math.ceil((me.effects[k]-Date.now())/1000)+'초').join(' · ')
 renderSlots()
 if(panel===-2)return
 if(panel===5&&store.active&&i===store.location)return store.sync()
 if(panel>=0&&panel!==i)return closePanel()
 $('panelName').textContent=panel===vendorShop?'열차 이동 매점 · '+carNumber(me.x)+'호차':panel<0?'내 보관함':shops[panel].name
 $('result').textContent='보유 '+me.cash.toLocaleString()+' 코인'+'　'+state.msg
 if(panel===0)$('hello').textContent=state.msg.includes('구매 완료')?'감사합니다! 보관함에 넣어 드렸어요.':state.msg==='잔액 부족'?'코인이 부족해요.':'어서 오세요! 무엇을 드릴까요?'
 if(panel===5)return store.sync()
 if(panel===-1)$('result').textContent='체력 '+Number(me.hp.toFixed(2))+' / '+me.maxHP+'　'+state.msg
 const sig=JSON.stringify([panel,me.bag,me.meals,me.med,me.coat])
 if(signature===sig)return
 signature=sig
 const list=$('goodsList');list.replaceChildren()

 goods.forEach((item,j)=>{
  const qty=quantity(j)
  if(panel<0?!qty:item.shop!==panel)return
  let row=document.createElement('article'),btn=document.createElement('button')
  row.innerHTML='<div>'+icons[j]+' '+(panel<0&&item.featured?shops[item.shop].name+' ':'')+item.name+(panel<0?' × '+qty:'')+'<p>'+item.desc+'</p></div>'
  btn.textContent=panel<0?item.verb:j===7&&me.coat?'전환':item.price+(item.featured?' 코인 주문':' 코인 구매')
  if(panel>=0&&!shopReady()){btn.disabled=true;$('result').textContent=shopUpdateNotice}
  btn.onclick=()=>action=panel<0?(j===6?'r':'use'+j):'buy'+j
  if(panel<0&&item.healPct){
   row.style.cursor='pointer'
   row.onclick=e=>{if(!btn.contains(e.target))btn.click()}
  }
  row.append(btn);list.append(row)
 })
 if(!list.children.length)list.textContent='가방이 비어 있습니다.'
}



const comboIcon='<span class="comboIcon" role="img" aria-label="햄버거와 콜라"><b>🍔</b><b>🥤</b></span>'
const icons=['🍱','🥤','💊','🛡️','🧥','👟','🩹','👕','🍔','🍟',...goods.slice(10).map(item=>item.featured?comboIcon:item.icon)]
const quantity=j=>(j>=8?me.meals?.[j-8]:j===6?me.med:me.bag?.[j])||0
let slotKey=''
function renderSlots(){
 const ids=[6,0,1,8,9,2,3,4,5,...goods.slice(10).map((_,n)=>n+10)].filter(j=>quantity(j))
 const key=JSON.stringify(ids.map(j=>[j,quantity(j)]))
 if(key===slotKey)return
 slotKey=key
 $('bagBtn').textContent=ids.length>8?'B 보관함 +'+(ids.length-8):'B 보관함'
 const slots=$('slots')
 slots.replaceChildren()
 for(let n=0;n<8;n++){
  const j=ids[n],b=document.createElement('button')
  if(j==null){b.disabled=true;b.textContent=n+1}
  else{
   b.title=goods[j].name+' · '+goods[j].desc+' · '+goods[j].verb
   if(goods[j].featured)b.classList.add('mealSet')
   b.innerHTML=icons[j]+'<sup>'+quantity(j)+'</sup>'
   b.onclick=()=>action=j===6?'r':'use'+j
  }
  slots.append(b)
 }
}

