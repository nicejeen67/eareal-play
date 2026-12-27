const moves=[],names=['태호','린화','브루노','아야메'],styles=['태권도','쿵푸','주짓수','검도']
const shops=['맥도날드','옷가게','쉼터','병원','약국'].map((name,i)=>({name,x:(i===0?-2:i-1)*6,y:-6,cost:[600,1500,0,1000,500][i],desc:['체력 +40','청록 의상 구입·착용','체력 +20','체력 완전 회복','구급약 +1'][i]}))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function near(p,list,r){return list.filter(e=>distance(p,e)<r).sort((a,b)=>distance(a,p)-distance(b,p))[0]}
function direction(x,y){return (8+Math.round(Math.atan2(x,y)*4/Math.PI))%8}
function setup(){
 moves[1].push({...moves[1][0],name:'연속 주먹',bank:0,time:1.8})
}

const enemyTimes=[2.36,1.12,1.23]
const strikeBeats=[[.28,.82,1.38],[.42],[.52]]
shops.push({name:'GS25 편의점',x:-6,y:-6,cost:0})
shops.push({name:'GS25 편의점',x:1005.6,y:-28,cost:0,branch:5},{name:'누리분식',x:1016.8,y:-28,cost:0})
const goods=[
 {shop:5,name:'단백질 도시락',price:650,stat:'hp',healPct:35,desc:'최대 체력 +20 · 60초, 강화된 최대 체력의 35% 회복',verb:'먹기'},
 {shop:5,name:'에너지 음료',price:500,stat:'speed',healPct:15,desc:'최대 체력의 15% 회복 · 기본 스피드 +5 · 60초',verb:'마시기'},
 {shop:4,name:'집중력 영양제',price:800,stat:'skill',desc:'기술력 +10',verb:'먹기'},
 {shop:4,name:'방어 강화제',price:750,stat:'defense',desc:'방어력 +20',verb:'먹기'},
 {shop:1,name:'보호 재킷',price:900,stat:'defense',desc:'방어력 +30',verb:'착용'},
 {shop:1,name:'경량 운동화',price:650,stat:'speed',desc:'기본 스피드 +5 · 60초',verb:'착용'},
 {shop:4,name:'구급약',price:500,desc:'체력 55 회복',verb:'사용'},
 {shop:1,name:'청록 의상',price:1500,desc:'의상 구입·전환'},
 {shop:0,name:'치즈버거',price:600,healPct:40,desc:'최대 체력의 40% 회복',verb:'먹기'},
 {shop:0,name:'감자튀김',price:300,healPct:20,desc:'최대 체력의 20% 회복',verb:'먹기'}
]
// GS25 prices are in coins (1 coin = 1 won), rounded to tens.
for(const [name,heal,boost,icon,color] of [
 ['삼각김밥',18,0,'🍙','#11614f'],['컵라면',24,0,'🍜','#d94b24'],
 ['새우깡',10,0,'🦐','#e6402b'],['감자칩',12,0,'🥔','#e89120'],
 ['초코쿠키',14,0,'🍪','#814631'],['초코바',8,0,'🍫','#613069'],
 ['콜라',0,3,'🥤','#be2035'],['사이다',0,2,'🥤','#008259'],
 ['환타',0,2.5,'🍊','#fa7012'],['스포츠음료',0,4,'💧','#1664ce']
]){
 const healPct=heal||Math.round(boost*3)
 goods.push({shop:5,name,healPct,boost,icon,color,price:heal?15*heal:100*boost,
  desc:'최대 체력의 '+healPct+'% 회복'+(boost?' · 기본 스피드 +'+boost+' · 60초':''),verb:heal?'먹기':'마시기'})
}
// Append only: saved inventory uses product indices.
for(const [name,icon,price,healPct,stat,boost] of [
 ['불고기 덮밥','🍛',540,36],['달걀 샌드위치','🥪',390,26],
 ['닭가슴살 샐러드','🥗',620,20,'defense'],['참치 김밥','🍣',510,18,'skill'],
 ['치즈 라면','🍜',450,30],['매콤 떡볶이','🌶️',550,20,'skill'],
 ['견과 믹스','🥜',420,10,'defense'],['바나나','🍌',250,10,'speed',2],
 ['아이스 커피','☕',450,10,'skill'],['단백질 우유','🥛',580,15,'hp'],
 ['과일 요거트','🍓',390,26],['닭가슴살','🍗',600,18,'defense']
]){
 const effect={skill:'기술력 +10',defense:'방어력 +20',hp:'최대 체력 +20',speed:'스피드 +'+boost}
 goods.push({shop:5,name,icon,price,healPct,stat,boost,verb:['☕','🥛'].includes(icon)?'마시기':'먹기',
  desc:'최대 체력의 '+healPct+'% 회복'+(stat?' · '+effect[stat]+' · 60초':'')})
}
// Match GS25's 15 coins per percent of health plus a premium for a one-minute buff.
for(const [name,icon,healPct,stat,boost] of [
 ['떡볶이','🌶️',20,'skill'],['순대','🍽️',25,'defense'],['오뎅','🍢',14],
 ['라면','🍜',28],['우동','🍲',24,'speed',2],['떡라면','🍜',34,'hp'],
 ['모둠 튀김','🍤',18,'speed',3],['김밥','🍙',22]
]){
 const bonus={skill:'기술력 +10',defense:'방어력 +20',hp:'최대 체력 +20',speed:'스피드 +'+boost}
 const price=15*healPct+(boost?boost*75:stat?250:0)
 goods.push({shop:7,name,icon,price,healPct,stat,boost,verb:'먹기',
  desc:'최대 체력의 '+healPct+'% 회복'+(stat?' · '+bonus[stat]+' · 60초':'')})
}
shops.push({name:'스타벅스',x:-992,y:92,cost:0})
for(const [name,icon,healPct,stat,boost] of [
 ['아메리카노','☕',10,'speed',2],['카페 라떼','🥛',22],['콜드 브루','🧊',12,'speed',3],
 ['카페 모카','🍫',20,'skill'],['말차 라떼','🍵',18,'defense'],['자몽 허니 블랙 티','🍊',26]
]){
 const extra=boost?'스피드 +'+boost:stat==='skill'?'기술력 +10':stat?'방어력 +20':''
 goods.push({shop:8,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),
  verb:'마시기',desc:'체력 '+healPct+'% 회복'+(extra?' · '+extra+' · 60초':'')})
}
shops.push({name:'츄러스 전문점',x:-2008,y:44,cost:0},{name:'롯데리아',x:-1992,y:44,cost:0})
// Keep existing inventory indices. The six Lotteria photos are in row order.
for(const [shop,name,icon,healPct,stat,boost,photo] of [
 [9,'시나몬 츄러스','🥨',14],[9,'초코딥 츄러스','🍫',20],[9,'미니 츄러스 컵','🥨',10,'speed',2],
 [10,'불고기버거','🍔',36,null,0,0],[10,'새우버거','🍤',32,null,0,1],
 [10,'핫크리스피버거','🍔',30,'skill',0,2],[10,'감자튀김','🍟',14,null,0,3],
 [10,'치즈스틱 2개','🧀',18,null,0,4],[10,'콜라','🥤',8,'speed',2,5]
]){
 const price=15*healPct+(boost?boost*75:stat?250:0)
 const bonus=boost?' · 스피드 +'+boost+' (60초)':stat?' · 기술력 +10 (60초)':''
 goods.push({shop,name,icon,healPct,stat,boost,photo,price,verb:photo===5?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+bonus})
}
// Append only. Both burger chains share one set-meal effect.
function burgerSet(shop,name){
 return {shop,name,icon:'🍔🥤',price:700,healPct:30,verb:'먹기',featured:true,stat:'attackSpeed',duration:20000,
  desc:'체력 30% 회복 · 공격 속도 +30% (20초)'}
}
goods.push(burgerSet(0,'불고기버거 세트'),{...burgerSet(10,'불고기버거 세트'),photo:0},
 burgerSet(0,'빅맥 세트'),burgerSet(0,'맥스파이시 상하이 버거 세트'))
for(const [name,icon,healPct,verb] of [
 ['맥너겟 4조각','🍗',24,'먹기'],['코카콜라','🥤',10,'마시기'],['초코 선데이','🍨',16,'먹기']
])goods.push({shop:0,name,icon,healPct,price:15*healPct,verb,desc:'최대 체력의 '+healPct+'% 회복'})
const trainVendor={name:'열차 판매원',x:-2990,y:-1.5,cost:0,dir:-1,vendor:true}
const vendorShop=shops.push(trainVendor)-1
for(const [name,icon,healPct,stat,boost] of [
 ['영양갱','🫘',20],['에너지바','🍫',28],['환타','🍊',12,'speed',2],
 ['콜라','🥤',10,'speed',3],['사이다','🫧',14,'speed',2],['영양제','💊',18,'defense']
]){
 const bonus=boost?' · 이동 속도 +'+boost+' (60초)':stat?' · 방어력 +20 (60초)':''
 goods.push({shop:vendorShop,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),
  verb:boost?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+bonus})
}
const riverGS=shops.push({name:'GS25 한강점',x:-4008,y:-4,branch:5,cost:0})-1
const twosomeShop=shops.push({name:'투썸플레이스',x:-3992,y:-4,cost:0})-1
for(const [name,icon,healPct,stat,boost] of [
 ['아메리카노','☕',10,'speed',2],['바닐라 라떼','🥛',22],['콜드브루','🧊',12,'speed',3],['복숭아 아이스티','🍑',16],
 ['스트로베리 초콜릿 생크림','🍓',34],['마스카포네 티라미수','🍰',26,'skill'],['뉴욕 치즈케이크','🧀',30],['초콜릿 무스','🍫',20,'defense']
]){
 const extra=boost?'이동 속도 +'+boost:stat==='skill'?'기술력 +10':stat?'방어력 +20':''
 goods.push({shop:twosomeShop,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),
  verb:['☕','🥛','🧊','🍑'].includes(icon)?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+(extra?' · '+extra+' · 60초':'')})
}
function refreshStats(p,now=Date.now()){
 for(const stat in p.effects)if(p.effects[stat]<=now)delete p.effects[stat]
 const active=stat=>p.effects[stat]>now
 p.level=1+Math.floor((p.xp||0)/3)
 if(!active('hp')&&p.bonus){p.hp=Math.max(1,p.hp-p.bonus);p.bonus=0}
 p.maxHP=active('hp')?120:100
 p.hp=Math.min(p.hp,p.maxHP)
 p.speed=((p.hero===2?5:7.5)+(p.speedGrowth??0)+(active('speed')?(p.speedBoost||5):0))*((p.maxHP+p.hp)/(2*p.maxHP))
 p.skill=30+(p.level-1)*10+(active('skill')?10:0)
 p.defense=30+(active('defense')?p.armor:0)
}


function jumpAttack(hero,index){
 const move=moves[hero][index]
 return Boolean(move.jump||move.name.includes('점프')||(hero===0&&[4,6,7].includes(index)))
}
function attackDamage(hero,index,skill){
 const normal=Math.round((22+3*index)*(1+.15*(skill-30)/10)*100)
 return normal*(jumpAttack(hero,index)?2:1)
}



// Screen coordinates in units of viewport height, shared by rendering and AI.
function foeUnit(hero){return .093*2.1*(hero===0?330:298)/(352*1.94)}
function onScreen(p,e,aspect=p.aspect||16/9){
 const u=foeUnit(p.hero),feet=.51+(e.y-p.y)*.028
 return feet>=0&&feet<=1+3*u&&Math.abs(e.x-p.x)*aspect/27<=aspect/2+2*u
}
