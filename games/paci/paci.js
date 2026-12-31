(()=>{
 const config={"ref":"kkaujdvqcbuhcztryhuq","files":{"map.js":"const cityBounds={xmin:-129,xmax:129,zmin:-104,zmax:104}\nconst cityColumns=[-129,-64.5,0,64.5,129],cityRows=[-104,-52,0,52,104]\nconst lanesX=x=>x===0?2:0,lanesY=y=>y===0?2:0\nconst laneRadius=x=>x===0?6:3\nconst rowRadius=y=>y===0?9:4\n// The server and every client use the same seeded draw. No reroll on stage changes.\nlet blockSeed=7\nconst drawBlock=()=>((blockSeed=(Math.imul(blockSeed,1664525)+1013904223)>>>0)/4294967296)\nconst footprints=Array.from({length:16},(_,n)=>{\n const i=n%4,j=Math.floor(n/4),a=cityColumns[i],b=cityColumns[i+1],c=cityRows[j],d=cityRows[j+1]\n return {id:n+1,i,j,x0:a+laneRadius(a),x1:b-laneRadius(b),z0:c+rowRadius(c),z1:d-rowRadius(d),count:1+Math.floor(drawBlock()*3)}\n})\nfor(const b of footprints){\n const weights=Array.from({length:b.count},()=>.85+drawBlock()*.3)\n const total=weights.reduce((a,v)=>a+v,0)\n let x=b.x0\n b.lots=weights.map((weight,k)=>{\n  const x0=x\n  x=k===b.count-1?b.x1:x+weight*(b.x1-b.x0)/total\n  const wide=b.count===1||drawBlock()>.6\n  return {k,x0,x1:x,detail:Math.floor(drawBlock()*17),wide,index:(b.id+k*5)%(wide?4:12)}\n })\n}\nconst avenue=footprints.filter(b=>b.j===1).flatMap(b=>b.lots)\nconst west=avenue.filter(l=>l.x1<0).reverse(),east=avenue.filter(l=>l.x0>0)\nfunction placeCityShops(list){\n for(const [i,lot] of [west[1],west[2],east[0],east[1],east[2],west[0]].entries()){\n  lot.shop=i\n  list[i].x=(lot.x0+lot.x1)/2\n  list[i].y=-6\n }\n}\nfunction cityLane(x){\n return cityColumns.find(c=>Math.abs(x-c)<=laneRadius(c))??null\n}\nfunction cityRow(y){return cityRows.find(c=>Math.abs(y-c)<=rowRadius(c))??null}\nfunction closestStreet(v,list){return list.reduce((a,b)=>Math.abs(v-a)<=Math.abs(v-b)?a:b)}\nfunction cityTurn(a,b){\n const ax=cityLane(a.x),bx=cityLane(b.x),ay=cityRow(a.y),by=cityRow(b.y)\n if(ax!==null&&ax===bx||ay!==null&&ay===by)return b\n if(ay!==null&&bx!==null)return {x:b.x,y:a.y}\n if(ax!==null&&by!==null)return {x:a.x,y:b.y}\n if(ay!==null)return {x:closestStreet(a.x,cityColumns),y:a.y}\n return {x:a.x,y:closestStreet(a.y,cityRows)}\n}\n// The port occupies a separate coordinate range shared by client and server.\nconst portGrid={origin:1000,dx:11.2,dy:24,rx:2.1,ry:6,minCol:-20}\nconst portWest=portGrid.origin+portGrid.minCol*portGrid.dx-portGrid.rx\nfunction inPort(x){return x>=portWest}\nfunction portX(x){return 1000+Math.round((x-1000)/portGrid.dx)*portGrid.dx}\nfunction portY(y){return Math.round(y/portGrid.dy)*portGrid.dy}\nfunction portBlock(i,j){\n const {origin,dx,dy,rx,ry}=portGrid\n const kind=j===-2&&(i===0||i===1)?4+i:((i+2*j+Math.floor((i+2)/5))%4+4)%4\n return {x:origin+i*dx+rx,y:j*dy+ry,w:dx-2*rx,h:dy-2*ry,kind}\n}\nconst rail={start:-3000,length:27,count:8}\nrail.end=rail.start+rail.length*rail.count\nconst inTrain=x=>x>=rail.start&&x<=rail.end\nconst carNumber=x=>Math.min(rail.count,1+Math.floor((x-rail.start)/rail.length))\nconst inHall=x=>x>=-1129&&x<=-871\nconst inPark=x=>x>=-2051&&x<=-1949\nconst inRiver=x=>Math.abs(x+4000)<=96\nconst districts=[\n {id:7,center:-5000,rows:['33211333','32021023','31200213','33021233'],names:['에스컬레이터','안내대','실내 정원','빈 점포']},\n {id:8,center:-6000,rows:['102113022310','220301021102','010210203213','121301102003','302012301201','100322012302'],names:['저장소','공장','배관','발전소']}\n]\nfor(const d of districts){\n d.rx=d.rows[0].length*8+3\n d.ry=d.rows.length*12+6\n d.blocks=d.rows.flatMap((row,j)=>[...row].map((k,i)=>({kind:+k,x:d.center-d.rx+6+i*16,y:-d.ry+12+j*24})))\n}\nconst districtAt=x=>districts.find(d=>Math.abs(x-d.center)<=d.rx)\nconst usesGrid=x=>inHall(x)||inPark(x)||!!districtAt(x)\nconst parkBlocks=['231402','140104','402341','215643'].flatMap((row,j)=>\n [...row].map((kind,i)=>({x:-2045+i*16,y:-42+j*24,kind:Number(kind)})))\nfunction hallX(x){\n const center=Math.round(x/1000)*1000\n return center+16*Math.round((x-center)/16)\n}\nconst hallY=y=>24*Math.round(y/24)\nfunction hallTurn(a,b){\n const ax=hallX(a.x),ay=hallY(a.y),bx=hallX(b.x),by=hallY(b.y)\n const av=Math.abs(a.x-ax)<=3,ah=Math.abs(a.y-ay)<=6\n const bv=Math.abs(b.x-bx)<=3,bh=Math.abs(b.y-by)<=6\n if(av&&bv&&ax===bx||ah&&bh&&ay===by)return b\n if(ah&&bv)return {x:b.x,y:a.y}\n if(av&&bh)return {x:a.x,y:b.y}\n return ah?{x:ax,y:a.y}:{x:a.x,y:ay}\n}\nconst hallBlocks=[]\nfor(let i=-8;i<8;i++)for(let j=-4;j<4;j++){\n const kind=i===0&&j===3?4:i===-1&&j===3?0:Math.abs(i*17+j*7+i*j*3+79)%3\n hallBlocks.push({x:-997+i*16,y:j*24+6,kind,column:(i+j)%3===0&&kind!==4})\n}\nfunction allowed(x,z){\n if(inRiver(x))return Math.abs(z)<=6\n const district=districtAt(x)\n if(district)return Math.abs(z)<=district.ry&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)\n if(inTrain(x))return Math.abs(z)<=5\n if(inPark(x))return Math.abs(z)<=54&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)\n if(inHall(x))return z>=-102&&z<=102&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)||z>102&&z<=106&&Math.abs(x+1000)<=3\n if(inPort(x))return Math.abs(x-portX(x))<=portGrid.rx||Math.abs(z-portY(z))<=portGrid.ry\n if(x<cityBounds.xmin||x>cityBounds.xmax||z<cityBounds.zmin||z>cityBounds.zmax)return false;\n return cityLane(x)!==null||cityRow(z)!==null\n}\nfunction mapTransform(w,h){\n const scale=Math.min((w-22)/(cityBounds.xmax-cityBounds.xmin),(h-24)/215);\n const cx=w/2,cy=h/2;\n return {scale,dx:x=>cx+x*scale,dz:z=>cy+z*scale,from:(x,z)=>[(x-cx)/scale,(z-cy)/scale]};\n}\nfunction drawMap(surface,large=false){\n if(inRiver(me.x)||districtAt(me.x))return districtMap(surface,large)\n if(inTrain(me.x))return trainMap(surface,large)\n if(inPark(me.x))return parkMap(surface,large)\n if(inHall(me.x))return hallMap(surface,large)\n if(inPort(me.x))return portMap(surface,large)\n const g=surface.getContext('2d'),w=surface.width,h=surface.height,m=mapTransform(w,h);\n g.clearRect(0,0,w,h);\n g.fillStyle='#111e28';g.fillRect(0,0,w,h);\n function area(x0,z0,x1,z1,color){\n  x0=Math.max(cityBounds.xmin,x0);x1=Math.min(cityBounds.xmax,x1)\n  z0=Math.max(cityBounds.zmin,z0);z1=Math.min(cityBounds.zmax,z1)\n  g.fillStyle=color;g.fillRect(m.dx(x0),m.dz(z0),(x1-x0)*m.scale,(z1-z0)*m.scale);\n }\n area(cityBounds.xmin,-104,cityBounds.xmax,104,'#8598a5');\n for(const col of cityColumns)area(col-laneRadius(col),-104,col+laneRadius(col),104,'#b6cbd2')\n for(const row of cityRows)area(cityBounds.xmin,row-rowRadius(row),cityBounds.xmax,row+rowRadius(row),'#b6cbd2')\n for(const b of footprints){\n  area(b.x0,b.z0,b.x1,b.z1,'#314555')\n  for(const lot of b.lots){\n   area(lot.x0,b.z1-5,lot.x1,b.z1,lot.shop!=null?'#54d4bc':'#738fa0')\n   if(lot.k)area(lot.x0,b.z1-5,lot.x0+.65,b.z1,'#243646')\n  }\n }\n for(const x of cityColumns)if(lanesX(x)){\n  const r=lanesX(x)===2?3.65:1.66\n  area(x-r,-104,x+r,104,lanesX(x)===2?'#7592a5':'#bb9766')\n }\n for(const y of cityRows)if(lanesY(y)){\n  const r=lanesY(y)===2?4:2.2\n  area(cityBounds.xmin,y-r,cityBounds.xmax,y+r,lanesY(y)===2?'#7592a5':'#bb9766')\n }\n const x=m.dx(me.x),z=m.dz(me.y),radius=large?9:7;\n g.save();g.translate(x,z);g.rotate(cam.yaw);\n g.fillStyle='#ffe19f';g.strokeStyle='#20222c';g.lineWidth=2;\n g.beginPath();g.moveTo(radius*1.5,0);g.lineTo(-radius,radius*.72);g.lineTo(-radius,-radius*.72);g.closePath();g.fill();g.stroke();g.restore();\n if(large){\n  g.textAlign='center';g.textBaseline='middle';g.font='600 '+Math.max(12,Math.round(6*m.scale))+'px system-ui, sans-serif';\n  g.fillStyle='#edf3f6';\n  for(const b of footprints){\n   const X=m.dx((b.x0+b.x1)/2),Y=m.dz((b.z0+b.z1)/2)\n   g.fillStyle='#edf3f6';g.fillText(b.id+' 블록',X,Y-10)\n   g.fillStyle='#a8ccda';g.fillText('점포 '+b.count+'개',X,Y+10)\n  }\n  for(const lot of avenue)if(lot.shop!=null){\n   g.fillStyle='#062532';g.font='bold 10px system-ui'\n   g.fillText(shops[lot.shop].name.split(' ')[0],m.dx((lot.x0+lot.x1)/2),m.dz(-11.5),(lot.x1-lot.x0)*m.scale-2)\n  }\n  const sx=24,sy=h-48;\n  g.strokeStyle='#e9d0ab';g.lineWidth=2;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+25*m.scale,sy);g.stroke();\n  g.font='13px system-ui, sans-serif';g.textAlign='left';g.fillText('25m',sx+25*m.scale+8,sy);\n }\n}\nconst cam={x:0,z:0,yaw:0},keys=new Set(),mini=typeof document==='undefined'?null:document.querySelector('#minimap');\n","common.js":"const moves=[],names=['태호','린화','브루노','아야메'],styles=['태권도','쿵푸','주짓수','검도']\nconst shops=['맥도날드','옷가게','쉼터','병원','약국'].map((name,i)=>({name,x:(i===0?-2:i-1)*6,y:-6,cost:[600,1500,0,1000,500][i],desc:['체력 +40','청록 의상 구입·착용','체력 +20','체력 완전 회복','구급약 +1'][i]}))\nconst distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)\nfunction near(p,list,r){return list.filter(e=>distance(p,e)<r).sort((a,b)=>distance(a,p)-distance(b,p))[0]}\nfunction direction(x,y){return (8+Math.round(Math.atan2(x,y)*4/Math.PI))%8}\nfunction setup(){\n moves[1].push({...moves[1][0],name:'연속 주먹',bank:0,time:1.8})\n}\n\nconst enemyTimes=[2.36,1.12,1.23]\nconst strikeBeats=[[.28,.82,1.38],[.42],[.52]]\nshops.push({name:'GS25 편의점',x:-6,y:-6,cost:0})\nshops.push({name:'GS25 편의점',x:1005.6,y:-28,cost:0,branch:5},{name:'누리분식',x:1016.8,y:-28,cost:0})\nconst goods=[\n {shop:5,name:'단백질 도시락',price:650,stat:'hp',healPct:35,desc:'최대 체력 +20 · 60초, 강화된 최대 체력의 35% 회복',verb:'먹기'},\n {shop:5,name:'에너지 음료',price:500,stat:'speed',healPct:15,desc:'최대 체력의 15% 회복 · 기본 스피드 +5 · 60초',verb:'마시기'},\n {shop:4,name:'집중력 영양제',price:800,stat:'skill',desc:'기술력 +10',verb:'먹기'},\n {shop:4,name:'방어 강화제',price:750,stat:'defense',desc:'방어력 +20',verb:'먹기'},\n {shop:1,name:'보호 재킷',price:900,stat:'defense',desc:'방어력 +30',verb:'착용'},\n {shop:1,name:'경량 운동화',price:650,stat:'speed',desc:'기본 스피드 +5 · 60초',verb:'착용'},\n {shop:4,name:'구급약',price:500,desc:'체력 55 회복',verb:'사용'},\n {shop:1,name:'청록 의상',price:1500,desc:'의상 구입·전환'},\n {shop:0,name:'치즈버거',price:600,healPct:40,desc:'최대 체력의 40% 회복',verb:'먹기'},\n {shop:0,name:'감자튀김',price:300,healPct:20,desc:'최대 체력의 20% 회복',verb:'먹기'}\n]\n// GS25 prices are in coins (1 coin = 1 won), rounded to tens.\nfor(const [name,heal,boost,icon,color] of [\n ['삼각김밥',18,0,'🍙','#11614f'],['컵라면',24,0,'🍜','#d94b24'],\n ['새우깡',10,0,'🦐','#e6402b'],['감자칩',12,0,'🥔','#e89120'],\n ['초코쿠키',14,0,'🍪','#814631'],['초코바',8,0,'🍫','#613069'],\n ['콜라',0,3,'🥤','#be2035'],['사이다',0,2,'🥤','#008259'],\n ['환타',0,2.5,'🍊','#fa7012'],['스포츠음료',0,4,'💧','#1664ce']\n]){\n const healPct=heal||Math.round(boost*3)\n goods.push({shop:5,name,healPct,boost,icon,color,price:heal?15*heal:100*boost,\n  desc:'최대 체력의 '+healPct+'% 회복'+(boost?' · 기본 스피드 +'+boost+' · 60초':''),verb:heal?'먹기':'마시기'})\n}\n// Append only: saved inventory uses product indices.\nfor(const [name,icon,price,healPct,stat,boost] of [\n ['불고기 덮밥','🍛',540,36],['달걀 샌드위치','🥪',390,26],\n ['닭가슴살 샐러드','🥗',620,20,'defense'],['참치 김밥','🍣',510,18,'skill'],\n ['치즈 라면','🍜',450,30],['매콤 떡볶이','🌶️',550,20,'skill'],\n ['견과 믹스','🥜',420,10,'defense'],['바나나','🍌',250,10,'speed',2],\n ['아이스 커피','☕',450,10,'skill'],['단백질 우유','🥛',580,15,'hp'],\n ['과일 요거트','🍓',390,26],['닭가슴살','🍗',600,18,'defense']\n]){\n const effect={skill:'기술력 +10',defense:'방어력 +20',hp:'최대 체력 +20',speed:'스피드 +'+boost}\n goods.push({shop:5,name,icon,price,healPct,stat,boost,verb:['☕','🥛'].includes(icon)?'마시기':'먹기',\n  desc:'최대 체력의 '+healPct+'% 회복'+(stat?' · '+effect[stat]+' · 60초':'')})\n}\n// Match GS25's 15 coins per percent of health plus a premium for a one-minute buff.\nfor(const [name,icon,healPct,stat,boost] of [\n ['떡볶이','🌶️',20,'skill'],['순대','🍽️',25,'defense'],['오뎅','🍢',14],\n ['라면','🍜',28],['우동','🍲',24,'speed',2],['떡라면','🍜',34,'hp'],\n ['모둠 튀김','🍤',18,'speed',3],['김밥','🍙',22]\n]){\n const bonus={skill:'기술력 +10',defense:'방어력 +20',hp:'최대 체력 +20',speed:'스피드 +'+boost}\n const price=15*healPct+(boost?boost*75:stat?250:0)\n goods.push({shop:7,name,icon,price,healPct,stat,boost,verb:'먹기',\n  desc:'최대 체력의 '+healPct+'% 회복'+(stat?' · '+bonus[stat]+' · 60초':'')})\n}\nshops.push({name:'스타벅스',x:-992,y:92,cost:0})\nfor(const [name,icon,healPct,stat,boost] of [\n ['아메리카노','☕',10,'speed',2],['카페 라떼','🥛',22],['콜드 브루','🧊',12,'speed',3],\n ['카페 모카','🍫',20,'skill'],['말차 라떼','🍵',18,'defense'],['자몽 허니 블랙 티','🍊',26]\n]){\n const extra=boost?'스피드 +'+boost:stat==='skill'?'기술력 +10':stat?'방어력 +20':''\n goods.push({shop:8,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),\n  verb:'마시기',desc:'체력 '+healPct+'% 회복'+(extra?' · '+extra+' · 60초':'')})\n}\nshops.push({name:'츄러스 전문점',x:-2008,y:44,cost:0},{name:'롯데리아',x:-1992,y:44,cost:0})\n// Keep existing inventory indices. The six Lotteria photos are in row order.\nfor(const [shop,name,icon,healPct,stat,boost,photo] of [\n [9,'시나몬 츄러스','🥨',14],[9,'초코딥 츄러스','🍫',20],[9,'미니 츄러스 컵','🥨',10,'speed',2],\n [10,'불고기버거','🍔',36,null,0,0],[10,'새우버거','🍤',32,null,0,1],\n [10,'핫크리스피버거','🍔',30,'skill',0,2],[10,'감자튀김','🍟',14,null,0,3],\n [10,'치즈스틱 2개','🧀',18,null,0,4],[10,'콜라','🥤',8,'speed',2,5]\n]){\n const price=15*healPct+(boost?boost*75:stat?250:0)\n const bonus=boost?' · 스피드 +'+boost+' (60초)':stat?' · 기술력 +10 (60초)':''\n goods.push({shop,name,icon,healPct,stat,boost,photo,price,verb:photo===5?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+bonus})\n}\n// Append only. Both burger chains share one set-meal effect.\nfunction burgerSet(shop,name){\n return {shop,name,icon:'🍔🥤',price:700,healPct:30,verb:'먹기',featured:true,stat:'attackSpeed',duration:20000,\n  desc:'체력 30% 회복 · 공격 속도 +30% (20초)'}\n}\ngoods.push(burgerSet(0,'불고기버거 세트'),{...burgerSet(10,'불고기버거 세트'),photo:0},\n burgerSet(0,'빅맥 세트'),burgerSet(0,'맥스파이시 상하이 버거 세트'))\nfor(const [name,icon,healPct,verb] of [\n ['맥너겟 4조각','🍗',24,'먹기'],['코카콜라','🥤',10,'마시기'],['초코 선데이','🍨',16,'먹기']\n])goods.push({shop:0,name,icon,healPct,price:15*healPct,verb,desc:'최대 체력의 '+healPct+'% 회복'})\nconst trainVendor={name:'열차 판매원',x:-2990,y:-1.5,cost:0,dir:-1,vendor:true}\nconst vendorShop=shops.push(trainVendor)-1\nfor(const [name,icon,healPct,stat,boost] of [\n ['영양갱','🫘',20],['에너지바','🍫',28],['환타','🍊',12,'speed',2],\n ['콜라','🥤',10,'speed',3],['사이다','🫧',14,'speed',2],['영양제','💊',18,'defense']\n]){\n const bonus=boost?' · 이동 속도 +'+boost+' (60초)':stat?' · 방어력 +20 (60초)':''\n goods.push({shop:vendorShop,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),\n  verb:boost?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+bonus})\n}\nconst riverGS=shops.push({name:'GS25 한강점',x:-4008,y:-4,branch:5,cost:0})-1\nconst twosomeShop=shops.push({name:'투썸플레이스',x:-3992,y:-4,cost:0})-1\nfor(const [name,icon,healPct,stat,boost] of [\n ['아메리카노','☕',10,'speed',2],['바닐라 라떼','🥛',22],['콜드브루','🧊',12,'speed',3],['복숭아 아이스티','🍑',16],\n ['스트로베리 초콜릿 생크림','🍓',34],['마스카포네 티라미수','🍰',26,'skill'],['뉴욕 치즈케이크','🧀',30],['초콜릿 무스','🍫',20,'defense']\n]){\n const extra=boost?'이동 속도 +'+boost:stat==='skill'?'기술력 +10':stat?'방어력 +20':''\n goods.push({shop:twosomeShop,name,icon,healPct,stat,boost,price:15*healPct+(boost?75*boost:stat?250:0),\n  verb:['☕','🥛','🧊','🍑'].includes(icon)?'마시기':'먹기',desc:'체력 '+healPct+'% 회복'+(extra?' · '+extra+' · 60초':'')})\n}\nfunction refreshStats(p,now=Date.now()){\n for(const stat in p.effects)if(p.effects[stat]<=now)delete p.effects[stat]\n const active=stat=>p.effects[stat]>now\n p.level=1+Math.floor((p.xp||0)/3)\n if(!active('hp')&&p.bonus){p.hp=Math.max(1,p.hp-p.bonus);p.bonus=0}\n p.maxHP=active('hp')?120:100\n p.hp=Math.min(p.hp,p.maxHP)\n p.speed=((p.hero===2?5:7.5)+(p.speedGrowth??0)+(active('speed')?(p.speedBoost||5):0))*((p.maxHP+p.hp)/(2*p.maxHP))\n p.skill=30+(p.level-1)*10+(active('skill')?10:0)\n p.defense=30+(active('defense')?p.armor:0)\n}\n\n\nfunction jumpAttack(hero,index){\n const move=moves[hero][index]\n return Boolean(move.jump||move.name.includes('점프')||(hero===0&&[4,6,7].includes(index)))\n}\nfunction attackDamage(hero,index,skill){\n const normal=Math.round((22+3*index)*(1+.15*(skill-30)/10)*100)\n return normal*(jumpAttack(hero,index)?2:1)\n}\n\n\n\n// Screen coordinates in units of viewport height, shared by rendering and AI.\nfunction foeUnit(hero){return .093*2.1*(hero===0?330:298)/(352*1.94)}\nfunction onScreen(p,e,aspect=p.aspect||16/9){\n const u=foeUnit(p.hero),feet=.51+(e.y-p.y)*.028\n return feet>=0&&feet<=1+3*u&&Math.abs(e.x-p.x)*aspect/27<=aspect/2+2*u\n}\n","0.js":"moves.push([{\"name\": \"앞차기\", \"time\": 0.804, \"count\": 12}, {\"name\": \"돌려차기\", \"time\": 0.864, \"count\": 12}, {\"name\": \"옆차기\", \"time\": 0.888, \"count\": 12}, {\"name\": \"점프 옆차기\", \"time\": 1.104, \"count\": 16}, {\"name\": \"돌개차기\", \"time\": 1.08, \"count\": 12}, {\"name\": \"잽 → 어퍼컷 → 훅\", \"time\": 1.76, \"count\": 16}, {\"name\": \"손 짚고 앞회전 양발차기\", \"time\": 1.2, \"count\": 12}, {\"name\": \"빠른 속도로 나래차기\", \"time\": 0.88, \"count\": 16}]);","1.js":"moves.push([{\"name\":\"주먹지르기\",\"time\":1.16,\"poses\":[[0,0],[0.2,1],[0.42,2],[0.74,3],[1,0]],\"move\":[[0,-9],[0.22,-22],[0.43,46],[0.63,54],[1.02,10],[1.16,0]]},{\"name\":\"장타\",\"time\":1.24,\"poses\":[[0,0],[0.2,1],[0.45,2],[0.82,3],[1.08,0]],\"move\":[[0,-12],[0.2,-27],[0.46,49],[0.68,58],[1.09,13],[1.24,0]]},{\"name\":\"전소퇴\",\"time\":1.45,\"poses\":[[0,0],[0.23,1],[0.44,2],[1.06,3],[1.32,0]],\"yaw\":[[0.41,1],[0.5,2],[0.58,3],[0.65,4],[0.73,5],[0.81,6],[0.88,7],[0.98,0]],\"move\":[[0,0],[0.33,-17],[0.63,12],[1.14,4],[1.45,0]]},{\"name\":\"등공비각\",\"time\":1.44,\"poses\":[[0,0],[0.28,1],[0.6,2],[1.02,3],[1.31,0]],\"jump\":{\"start\":0.28,\"end\":1.02,\"height\":80},\"scale\":0.92,\"move\":[[0,-32],[0.28,-17],[0.6,35],[1.02,62],[1.44,62]]},{\"name\":\"선풍각\",\"time\":1.48,\"poses\":[[0,0],[0.27,1],[0.54,2],[1.02,3],[1.32,0]],\"yaw\":[[0.31,1],[0.39,2],[0.46,3],[0.54,4],[0.62,5],[0.7,6],[0.78,7],[0.88,0]],\"jump\":{\"start\":0.27,\"end\":1.02,\"height\":85},\"scale\":0.9,\"move\":[[0,-17],[0.27,-22],[0.6,11],[1.02,37],[1.48,37]]},{\"name\":\"점프 무릎 공격\",\"time\":1.4,\"poses\":[[0,0],[0.31,1],[0.58,2],[0.99,3],[1.29,0]],\"jump\":{\"start\":0.31,\"end\":0.99,\"height\":69},\"scale\":0.94,\"move\":[[0,-32],[0.25,-43],[0.57,29],[0.99,60],[1.4,60]]},{\"name\":\"하체 잡아 뒤집어 메다 꽂기\",\"time\":1.92,\"poses\":[[0,0],[0.4,1],[0.81,2],[1.35,3]]}]);","2.js":"moves.push([\n {name:'정권 · 훅 · 어퍼컷',time:2.36,frames:[[0,0],[.25,1],[.51,0],[.87,2],[1.14,0],[1.49,3],[1.83,0]],motion:[[0,0],[.25,29],[.40,29],[.65,0],[.87,22],[1.01,23],[1.33,0],[1.49,25],[1.69,25],[1.98,0]]},\n {\"name\":\"앞차기\",\"time\":1.12,\"frames\":[[0,0],[0.1,1],[0.25,2],[0.38,3],[0.47,4],[0.56,5],[0.69,6],[0.85,7],[1.03,0]],\"motion\":[[0,0],[0.19,-7],[0.32,5],[0.44,37],[0.54,38],[0.7,22],[0.88,12],[1.03,0]]},\n {\"name\":\"앞돌려차기\",\"time\":1.23,\"frames\":[[0,0],[0.11,1],[0.26,2],[0.4,3],[0.48,4],[0.58,5],[0.71,6],[0.91,7],[1.14,0]],\"motion\":[[0,0],[0.18,-8],[0.33,1],[0.48,31],[0.59,40],[0.74,25],[0.96,13],[1.14,0]]},\n {name:'점프 앞차기',time:1.25,frames:[[0,0],[.23,1],[.48,2],[.87,3],[1.08,0]],jump:{start:.23,end:.87,height:70},motion:[[0,0],[.85,24],[1.25,24]]},\n {name:'달려가서 점프 내려찍기',time:1.69,frames:[[0,0],[.115,1],[.23,2],[.345,3],[.46,4],[.57,5],[.92,6],[1.28,7]],jump:{start:.57,end:1.28,height:82},scale:.88,motion:[[0,-91],[.46,-29],[1.28,66],[1.69,66]]},\n {name:'몸통으로 부딪치기',time:1.15,frames:[[0,0],[.24,1],[.44,2],[.72,3]],motion:[[0,-29],[.24,-23],[.49,27],[.74,46],[1.15,46]]},\n {name:'허리 잡고 뒤로 메다 꽂기',time:1.89,frames:[[0,0],[.40,1],[.83,2],[1.27,3]]},\n {name:'빠른 정권 · 훅 · 어퍼컷',time:1.02,bank:0,frames:[[0,0],[.13,1],[.235,0],[.33,2],[.45,0],[.53,3],[.76,0]],motion:[[0,0],[.13,24],[.25,13],[.34,27],[.46,18],[.55,31],[.68,31],[.91,0]]}\n]);","3.js":"moves.push([\n {name:'머리치기',time:1.18,phases:[0,0.19,0.41,0.64,0.87],returnToGuard:true},\n {name:'허리치기',time:1.15,phases:[0,0.18,0.41,0.64,0.87],returnToGuard:true},\n {name:'찌르기',time:1.09,phases:[0,0.17,0.4,0.62,0.86],returnToGuard:true},\n {name:'베어치기',time:1.2,phases:[0,0.19,0.43,0.65,0.87],returnToGuard:true},\n {name:'점프하여 머리베기',time:1.31,phases:[0,.26,.52,.77]},\n {name:'무릎 꿇고 허리베기',time:1.24,phases:[0,.26,.56,.76]},\n {name:'점프 2연속 대각선 베기',time:1.43,\n  phases:[0,.11,.23,.38,.48,.59,.72,.82,.96],returnToGuard:true,\n  jump:{takeoff:.23,landing:.82,height:62}\n },\n {name:'달려가다 점프하여 찌르기',time:1.43,phases:[0,.21,.51,.76]}\n]);","stages.js":"const stages=[\n {id:1,name:'도시',image:'seoul-new.png',x:-8,y:-6,\n  subtitle:'도심 · 낮',intro:'중앙 사거리에서 골목 조직원과 맞서세요. 보행로로 들어서면 16개 블록의 상점가가 이어집니다.',tip:'편의점 · 병원 · 약국'},\n {id:2,name:'달빛 항구',image:'harbor.png',x:1000,y:0,\n  subtitle:'부두 · 밤',intro:'달빛 아래 창고와 컨테이너 사이를 누비며 적의 포위를 벗어나세요. 순환로를 따라가면 누리분식이 보입니다.',tip:'GS25 · 누리분식'}\n, {id:3,name:'제3 기계창고',image:'hall.png',x:-1000,y:105,\n  subtitle:'산업단지 · 심야',intro:'03번 출입구에서 북쪽으로 진입하세요. 기둥과 크레인 사이에 적이 숨어 있습니다. 입구 오른쪽 카페에서 쉬어 가세요.',tip:'스타벅스 · 로봇 주문 · 체력 회복'},\n {id:4,name:'잊힌 유원지',image:'park.png',x:-2000,y:49,\n  subtitle:'폐놀이공원 · 밤',intro:'입구 왼쪽은 츄러스 전문점, 오른쪽은 롯데리아입니다. 관람차 아래 북쪽 광장에서 유원지 보스가 기다립니다.',tip:'입구 양쪽 간판을 눌러 주문하세요'},\n {id:5,name:'심야 특급',image:'train.png',x:-2995,y:1,\n  subtitle:'달리는 열차 · 밤',intro:'1호차에서 출발해 8호차까지 돌파하세요. 객차를 오가는 판매원에게 간식을 사고 마지막 객차의 보스와 맞서세요.',tip:'8량 편성 · 이동 매점 · 특급열차 보스'},\n {id:6,name:'한강공원',image:'hangang.png',x:-4086,y:1,\n  subtitle:'한강 산책로 · 노을',intro:'강을 따라 동쪽으로 나아가세요. 중앙 광장에는 GS25와 투썸플레이스가 있고, 동쪽 끝에는 보스가 기다립니다.',tip:'편의점 · 카페 · 휴식 회복'},\n {id:7,name:'미드나이트 몰',image:'mall.png',x:-5000,y:47,\n  subtitle:'쇼핑몰 · 폐점 후',intro:'남문에서 중앙 아트리움으로 진입하세요. 에스컬레이터와 실내 정원 사이를 돌아 북문까지 돌파하세요.',tip:'중앙 안내대 · 동서 회랑'},\n {id:8,name:'적철 공단',image:'factory.png',x:-6092,y:0,\n  subtitle:'공장지대 · 심야',intro:'서쪽 작업 도로에서 저장 탱크와 배관을 지나 동쪽 발전소로 진입하세요. 굴뚝 아래에서 공단 보스가 기다립니다.',tip:'저장 탱크 · 배관 설비 · 발전소'}\n]\n","engine.js":"function moveToward(entity,target,d){\n    const gap=distance(entity,target);\n    if(gap<1)return;\n    const step=Math.min(d,gap);\n    walk(entity,(target.x-entity.x)*step/gap,(target.y-entity.y)*step/gap);\n}\n"}}
 const status=document.getElementById('cloudStatus')
 const label=text=>status.textContent=text
 const sessions=new Map(),records=new Map(),dirty=new Set(),timers=[]
 let current,running,conflict=false,mainSession,closing=false
 const read=name=>config.files[name]
 const timer=(fn,ms)=>timers.push([fn,ms])
 const auth={get:key=>sessions.get(key),logout:key=>sessions.delete(key)}
 const blocked=()=>false
 const fields='hp effects bonus bag meals cash collected med kills xp speedGrowth speedBoost armor coat tint'.split(' ')
 const support={
  load:(_,hero)=>JSON.parse(records.get(hero)?.state||'null'),
  save(p){
   const state=JSON.stringify(Object.fromEntries(fields.map(k=>[k,p[k]])))
   let record=records.get(p.hero)
   if(record?.state===state)return
   records.set(p.hero,{state,revision:record?.revision||0})
   dirty.add(p.hero)
   label('저장 대기 중')
  }
 }
 const owners=new WeakMap(),logins=new WeakMap()
const {allowed,districtAt,inRiver,rail,inTrain,carNumber,inHall,inPark,usesGrid,hallX,hallY,hallTurn,inPort,portGrid,portX,portY,cityTurn,closestStreet,cityColumns,cityRows,cityLane,cityRow,placeCityShops}=Function(read('map.js')+';return {allowed,districtAt,inRiver,rail,inTrain,carNumber,inHall,inPark,usesGrid,hallX,hallY,hallTurn,inPort,portGrid,portX,portY,cityTurn,closestStreet,cityColumns,cityRows,cityLane,cityRow,placeCityShops}')()
const {attackDamage,goods,refreshStats,moves,enemyTimes,strikeBeats,shops,trainVendor,twosomeShop,distance,near,direction,onScreen}=Function(['common',0,1,2,3].map(n=>read(n+'.js')).join('\n')+';setup();return {attackDamage,goods,refreshStats,moves,enemyTimes,strikeBeats,shops,trainVendor,twosomeShop,distance,near,direction,onScreen}')()
placeCityShops(shops)
const stages=Function(read('stages.js')+';return stages')()
const gameSpeed=1.82, tickMs=20, playerAttackRate=1.30
function walk(p,x,y){
 const ox=p.x,oy=p.y
 if(allowed(p.x+x,p.y))p.x+=x
 if(allowed(p.x,p.y+y))p.y+=y
 const traveled=Math.hypot(p.x-ox,p.y-oy)
 const cycle=p.hero==null?.962:p.mode==="run"?2.436:2.16
 p.gait=((p.gait||0)+traveled/cycle)%1
 if(!traveled){if(p.hero==null)p.moving=false;else p.mode=""}
}
// A held north/south key follows the closest opening instead of stopping on a corner.
function walkInput(p,x,y,step){
 const length=Math.hypot(x,y)
 if(!length)return
 if(usesGrid(p.x)&&(!x||!y)&&!allowed(p.x+x*step,p.y+y*step)){
  const gap=y?hallX(p.x)-p.x:hallY(p.y)-p.y
  const slide=Math.sign(gap)*Math.min(step,Math.abs(gap))
  walk(p,y?slide:0,x?slide:0)
  return
 }
 if(!inRiver(p.x)&&!inTrain(p.x)&&!usesGrid(p.x)&&!inPort(p.x)&&(!x||!y)&&!allowed(p.x+x*step,p.y+y*step)){
  const gap=y?closestStreet(p.x,cityColumns)-p.x:closestStreet(p.y,cityRows)-p.y
  const slide=Math.sign(gap)*Math.min(step,Math.abs(gap))
  walk(p,y?slide:0,x?slide:0)
  return
 }
 if(inPort(p.x)&&(!x||!y)&&!allowed(p.x+x*step,p.y+y*step)){
  if(!inPort(p.x+x*step))return
  const gap=y?portX(p.x)-p.x:portY(p.y)-p.y
  const slide=Math.sign(gap)*Math.min(step,Math.abs(gap))
  walk(p,y?slide:0,x?slide:0)
  return
 }
 walk(p,x/length*step,y/length*step)
}
const moveToward=Function('distance','walk',read('engine.js')+';return moveToward')(distance,walk)
const users=new Map()
const drops=[]
let dropId=0
// Keep one crew near the entrance and leave clear stretches between encounters.
const attackSlots=[[-1.52,-.48],[0,1.56],[1.52,-.48],[-.78,-1.35],[.78,-1.35]]
const slots=[[-1.55,-.74],[0,.25],[1.55,-.74],[-.80,1.95],[.80,1.95]]
// Keep crews separated along the street, with several safe locations per zone.
const spawnPoints=Array.from({length:13},(_,zone)=>{
 const sites=[]
 for(let x=(zone-6)*20-8;x<=(zone-6)*20+8;x+=2){
  if(zone===5&&x>-24||zone===6&&x>2)continue
  for(let y=-6;y<=6;y+=2){
   if(Math.hypot(x+8,y+6)<8)continue
   if(slots.every(([dx,dy])=>allowed(x+dx,y+dy)))sites.push({x,y})
  }
 }
 return sites
})
// Keep only occupied neighborhoods active, shared across connected players.
const docks=new Map()
let nextDock=spawnPoints.length
let hallLoaded=false
function loadHall(){
 if(hallLoaded)return
 hallLoaded=true
 for(let j=-4;j<=4;j++)for(let i=-7;i<=7;i++){
  if((i+2*j)%4!==0&&!(i===0&&j===3)||j===4&&i===0)continue
  const zone=nextDock++,x=-1000+16*i,y=j*24
  spawnPoints[zone]=[{x:x-4,y},{x:x+4,y}]
  mobs.push(...spawnGang(zone))
 }
}
const loadedDistricts=new Set()
function loadDistrict(id){
 if(loadedDistricts.has(id))return
 loadedDistricts.add(id)
 const center=-(id-2)*1000
 const sites=id===6?[[-66,0],[-41,0],[-22,0],[23,0],[48,0],[68,0],[87,0]]:
 id===7?[[0,24],[-32,48],[32,48],[-48,0],[48,0],[0,0],[-32,-24],[32,-24],[0,-48]]:
 [[-72,0],[-48,0],[-16,0],[16,0],[48,0],[80,0]]
 if(id===8)for(const y of [-72,-48,-24,24,48,72])for(const x of [-80,-32,16,64])sites.push([x,y])
 for(const [dx,y] of sites){
  const zone=nextDock++,x=center+dx
  spawnPoints[zone]=[{x:x-3,y},{x:x+3,y}]
  if(dx===-66||dx===-72)spawnPoints[zone].last=spawnPoints[zone][0]
  mobs.push(...spawnGang(zone))
 }
}
function districtRank(x,y,slot,zone){
 const boss=inRiver(x)?x>-3920:districtAt(x).id===7?y===-48&&Math.abs(x+5000)<6:x>-5928&&y===0
 return 12*(boss&&!slot?7:1+(zone+slot)%6)
}
let trainLoaded=false
function loadTrain(){
 if(trainLoaded)return
 trainLoaded=true
 for(let car=0;car<rail.count;car++){
  const zone=nextDock++,x=rail.start+rail.length*car
  spawnPoints[zone]=[{x:x+10,y:1},{x:x+21,y:0}]
  if(!car)spawnPoints[zone].last=spawnPoints[zone][0]
  mobs.push(...spawnGang(zone))
 }
}
function moveVendor(dt){
 if(!trainLoaded)return
 let onboard=false
 for(const u of users.values()){
  if(u.stage!==5)continue
  if(u.inStore)return
  if(!u.pausedAt)onboard=true
 }
 if(!onboard)return
 const v=trainVendor
 v.x+=v.dir*dt*1.15
 if(v.x<=rail.start+2||v.x>=rail.end-2){
  v.x=Math.max(rail.start+2,Math.min(rail.end-2,v.x))
  v.dir*=-1
 }
}
let parkLoaded=false
function loadPark(){
 if(parkLoaded)return
 parkLoaded=true
 for(const [i,j] of [[0,1],[-2,2],[2,2],[-2,0],[2,0],[-1,-1],[1,-1],[-2,-2],[0,-2],[2,-2]]){
  const zone=nextDock++,x=-2000+i*16,y=j*24
  spawnPoints[zone]=[{x:x-4,y},{x:x+4,y}]
  mobs.push(...spawnGang(zone))
 }
}
function setStoreState(p,requested){
 const shop=requested&&near(p,shops,2.6)
 const inside=!!shop&&(shops.indexOf(shop)>=5||goods.some(item=>shops[item.shop]===shop))
 if(inside&&!p.inStore){
  Object.assign(p,{time:0,hit:true,hurt:0,damage:0,mode:'',destination:null,input:[0,0,0],nextWaveSeconds:0})
  for(const e of mobs){
   if(e.target===p.id){e.time=0;e.target=null;e.cool=.3}
   if(pursuits.get(e)?.player===p)pursuits.delete(e)
  }
 }
 p.inStore=inside
}
function restCafe(p,now){
 if(!p.inStore||!(p.stage===3&&distance(p,shops[8])<=2.6||p.stage===6&&distance(p,shops[twosomeShop])<=2.6)){delete p.cafeTick;return}
 p.cafeTick??=now
 if(now-p.cafeTick>=1000){
  p.hp=Math.min(p.maxHP,p.hp+Math.ceil(p.maxHP*.08))
  p.cafeTick=now
 }
}
function streamPort(players){
 const needed=new Set()
 for(const p of players){
  if(!inPort(p.x))continue
  const col=Math.round((p.x-1000)/portGrid.dx),row=Math.round(p.y/24)
  for(let i=Math.max(-20,col-2);i<=col+2;i++)for(let j=row-2;j<=row+2;j++){
   if((i+j+1)%3===0)continue // Leave one in three sectors clear on the narrower map.
   const key=i+','+j
   needed.add(key)
   if(docks.has(key))continue
   const vertical=(i+j)&1
   const zone=nextDock++,x=1000+i*portGrid.dx+(vertical?0:portGrid.dx/2),y=j*24+(vertical?12:0)
   docks.set(key,zone)
   spawnPoints[zone]=vertical?[{x,y:y-3},{x,y:y+3}]:[{x:x-3,y},{x:x+3,y}]
   mobs.push(...spawnGang(zone))
  }
 }
 for(const [key,zone] of docks)if(!needed.has(key)){
  for(let i=mobs.length-1;i>=0;i--)if(mobs[i].zone===zone)mobs.splice(i,1)
  delete spawnPoints[zone]
  docks.delete(key)
 }
}
// Route through the nearest street intersection when a block cuts the diagonal.
function portTurn(a,b){
 const ax=portX(a.x),ay=portY(a.y),bx=portX(b.x),by=portY(b.y)
 const av=Math.abs(a.x-ax)<=portGrid.rx,ah=Math.abs(a.y-ay)<=portGrid.ry
 const bv=Math.abs(b.x-bx)<=portGrid.rx,bh=Math.abs(b.y-by)<=portGrid.ry
 if(av&&bv&&ax===bx||ah&&bh&&ay===by)return b
 if(ah&&bv)return {x:b.x,y:a.y}
 if(av&&bh)return {x:a.x,y:b.y}
 return ah?{x:ax,y:a.y}:{x:a.x,y:ay}
}
// Reinforce the street where the last fight finished, even off the main avenue.
function cityReinforcement(player,players){
 const col=cityLane(player.x),row=cityRow(player.y)
 const options=[]
 for(const offset of [-11,11,-9,9,-7,7]){
  if(row!==null)options.push({x:player.x+offset,y:Math.max(-103,Math.min(102,row))})
  if(col!==null)options.push({x:Math.max(-127,Math.min(127,col)),y:player.y+offset})
 }
 const clear=options.filter(site=>slots.every(([dx,dy])=>{
  const point={x:site.x+dx,y:site.y+dy}
  return allowed(point.x,point.y)&&onScreen(player,point)&&players.every(p=>distance(p,point)>5)
 }))
 return clear.find(site=>!mobs.some(e=>e.hp>0&&distance(e,site)<4))||clear[0]
}
function spawnGang(zone,players=[],reinforcement){
 const sites=spawnPoints[zone]
 const choices=sites.filter(site=>!sites.last||distance(site,sites.last)>=6)
 const safe=choices.filter(site=>players.every(p=>distance(site,p)>=8))
 const pool=safe.length?safe:choices
 const {x,y}=sites.last=reinforcement||pool[Math.floor(Math.random()*pool.length)]
 const i=Math.max(0,Math.min(40,Math.floor(x/12)+20)),center=(i-20)*12+6
 const count=3+Math.floor(Math.random()*3)
 return slots.slice(0,count).map(([dx,dy],slot)=>{
  const e=enemy(x+dx,y+dy,inRiver(x)||districtAt(x)?districtRank(x,y,slot,zone):inTrain(x)?12*(carNumber(x)===8&&slot===0?7:1+(carNumber(x)+slot)%6):inPark(x)?(slot===0&&y===-48&&Math.abs(x+2000)<8?84:12*(1+zone%6)):inHall(x)?12*(1+Math.abs(Math.round((x+1000)/16)+Math.round(y/24))%7):inPort(x)?12*(1+Math.abs(Math.round((x-1000)/12)+Math.round(y/12))%7):center,i)
  if(inRiver(x)||districtAt(x))e.title=(inRiver(x)?'한강':districtAt(x).id===7?'쇼핑몰':'공단')+(e.rank===3?' 보스':' 조직원')
  if(inTrain(x))e.title=e.rank===3?"특급열차 보스":carNumber(x)+"호차 조직원"
  if(inPark(x))e.title=e.rank===3?"유원지 보스":"유원지 조직원"
  if(inHall(x)){e.title=e.rank===3?"창고 보스":"창고 경비대"}
  if(inPort(x))e.title=e.rank===3?'부두 보스':'항구 조직원'
  e.d=direction(-dx,-dy)
  e.combo=(slot+zone)%4
  return {...e,zone,slot}
 })
}
const mobs=spawnPoints.flatMap((_,zone)=>spawnGang(zone))
const groupRespawnMs=10000,portRespawnMs=15000
const pursuits=new WeakMap()
function updateGangs(now,players){
 const groups=new Map()
 for(const e of mobs){
  if(e.zone==null)continue
  if(!groups.has(e.zone))groups.set(e.zone,[])
  groups.get(e.zone).push(e)
 }
 const targets=new Map()
 for(const p of players)p.nextWaveSeconds=0
 for(const [zone,group] of groups){
  const alive=group.filter(e=>e.hp>0)
  if(!alive.length){
   // Each zone occupies one contiguous block, even after a size change.
   const last=group.reduce((a,b)=>b.respawnAt>=a.respawnAt?b:a)
   const waiting=near(last,players,14)
   if(now>=last.respawnAt){
    const site=waiting&&!inRiver(last.x)&&!inTrain(last.x)&&!usesGrid(last.x)&&!inPort(last.x)&&cityReinforcement(waiting,players)
    mobs.splice(mobs.indexOf(group[0]),group.length,...spawnGang(zone,players,site))
   }else if(waiting){
    const seconds=Math.ceil((last.respawnAt-now)/1000)
    waiting.nextWaveSeconds=Math.min(waiting.nextWaveSeconds||seconds,seconds)
   }
   continue
  }
  let best=Infinity
  for(const p of players)for(const e of alive){
   if(inPort(e.x)?distance(p,e)>16:!onScreen(p,e))continue
   const gap=distance(e,p)
   if(gap<best){best=gap;targets.set(zone,p)}
  }
  // Let the rest of the crew catch up if the first member falls.
  const previous=pursuits.get(group[0])
  if(targets.has(zone))pursuits.set(group[0],{player:targets.get(zone),until:now+2000})
  else if(previous&&now<previous.until&&players.includes(previous.player)&&Math.abs(previous.player.x-group[0].x)<100&&inTrain(previous.player.x)===inTrain(group[0].x)&&inPark(previous.player.x)===inPark(group[0].x)&&inHall(previous.player.x)===inHall(group[0].x)&&inPort(previous.player.x)===inPort(group[0].x))targets.set(zone,previous.player)
 }
 return targets
}
function battlefieldView(p){
 const players=[],coins=[]
 let online=0
 for(const u of users.values()){
  if(u.stage!==p.stage)continue
  online++
  if(!u.inStore&&!p.inStore)players.push(u)
 }
 if(p.inStore)return {online,indoorSelf:p,players,mobs:[],coins}
 for(const coin of drops)if(distance(p,coin)<35)coins.push(coin)
 return {online,players,coins,mobs:visibleMobs(p)}
}
function visibleMobs(p){
 const nearby=new Set()
 for(const e of mobs)if(e.hp>0&&(distance(p,e)<35||onScreen(p,e)))nearby.add(e.zone)
 return mobs.filter(e=>e.hp>0&&nearby.has(e.zone))
}
function enemy(x,homeY,center,i){
 const slot=Math.floor(Math.abs(center)/12)%8
 const rank=[0,1,0,2,0,1,0,3][slot],maxHP=[75,100,125,150][rank]
 return {x,y:homeY,homeY,hp:maxHP,maxHP,rank,title:['골목 조직원','행동대원','간부','구역 보스'][rank],home:x,cool:0,time:0,d:i%2?2:6,flash:0,combo:i%2}
}
function dropCoin(p,e){
 const rank=e.rank??0
 const value=[100,200,350,500][rank]
 drops.push({coin:++dropId,owner:p.id,x:e.x,y:e.y,value,rank})
}
const attackReach=2.7
const pickupRadius=5
function collectCoins(p,manual=false){
 const radius=manual?pickupRadius:.82
 let total=0
 for(let i=drops.length-1;i>=0;i--){
  const coin=drops[i]
  if((!manual&&coin.owner!==p.id)||distance(p,coin)>radius)continue
  drops.splice(i,1)
  total+=coin.value
 }
 if(!total)return
 p.cash+=total
 p.collected=(p.collected||0)+total
 notify(p,'코인 +'+total.toLocaleString()+'　보유 '+p.cash.toLocaleString())
}
function notify(p,msg){p.msg=msg;p.until=Date.now()+2000}
function stopRest(p){
 p.restAt=0
 p.recovering=false
}
function recover(p,now){
 if(p.time>0||p.destination||p.input[0]||p.input[1]||p.hp>=p.maxHP){
  stopRest(p)
  return
 }
 if(!p.restAt)p.restAt=now+3000
 if(now<p.restAt)return
 p.recovering=true
 // One HP per real second, in quarter-point steps.
 const count=Math.floor((now-p.restAt)/250)
 if(!count)return
 p.restAt+=count*250
 p.hp=Math.min(p.maxHP,Math.round(p.hp*12+count*3)/12)
 refreshStats(p,now)
 if(p.hp>=p.maxHP)stopRest(p)
}
function loseHealth(p,n){
 stopRest(p)
 // Keep health in twelfths so three skill uses cost exactly one HP.
 p.hp=Math.round((p.hp-n)*12)/12
 p.bonus=Math.max(0,Math.round((p.bonus-n)*12)/12)
 if(p.hp<=0){
  if(p.destination)finishMove(p)
  Object.assign(p,{stage:1,x:shops[3].x,y:shops[3].y,hp:100,time:0,bonus:0,effects:{}})
  notify(p,'병원에서 회복했습니다')
 }
 refreshStats(p)
}
function act(p,key){
 refreshStats(p)
 const s=near(p,shops,2.6)
 if(/^buy[0-9]{1,2}$/.test(key)&&goods[Number(key.slice(3))]){
  const i=Number(key.slice(3)),item=goods[i]
  if(!s||(shops[item.shop]!==s&&s.branch!==item.shop)||((item.shop>=7||item.stat==='attackSpeed')&&!p.inStore))return notify(p,'해당 매장으로 이동하세요')
  const price=i===7&&p.coat?0:item.price
  if(p.cash<price)return notify(p,'잔액 부족')
  p.cash-=price
  if(i===7){p.coat=true;p.tint=!p.tint}
  else if(i===6)p.med++
  else if(i>=8)p.meals[i-8]++
  else p.bag[i]++
  return notify(p,item.name+(i===7?' 전환 완료':' 구매 완료 · 보관함에 넣었습니다'))
 }
 if(/^use([0-5]|[89]|[1-9][0-9])$/.test(key)){
  const i=Number(key.slice(3)),item=goods[i]
  const stock=i>=8?p.meals:p.bag,slot=i>=8?i-8:i
  if(!item||!stock[slot])return
  let stat=item.boost?'speed':item.stat
  if(stat&&stat!=='attackSpeed'&&p.effects[stat]>Date.now()){
   if(!item.healPct||p.hp>=p.maxHP)return notify(p,'같은 효과가 이미 적용 중입니다')
   stat=null // Heal without stacking or extending an active buff.
  }
  if(!stat&&p.hp>=p.maxHP)return notify(p,'체력이 가득 찼습니다')
  stock[slot]--
  if(stat){
   p.effects[stat]=Date.now()+(item.duration??60000)
   if(stat==='speed')p.speedBoost=item.boost||5
   if(stat==='hp')p.bonus=20
   if(stat==='defense')p.armor=i===4?30:20
   refreshStats(p)
  }
  if(!item.healPct)return notify(p,item.desc+' · 60초')
  const before=p.hp
  p.hp=Math.min(p.maxHP,before+Math.round(p.maxHP*item.healPct/100))
  refreshStats(p)
  const restored=Number((p.hp-before).toFixed(2))
  return notify(p,item.name+' · 체력 +'+restored+(stat==='attackSpeed'?' · 공격 속도 +30% (20초)':stat==='speed'?' · 스피드 +'+p.speedBoost:stat==='hp'?' · 최대 체력 +20':''))
 }
 if(key==='f'){
  if(!s)return notify(p,'시설 가까이 이동하세요')
  if(goods.some(item=>shops[item.shop]===s))return
  if(p.cash<s.cost)return notify(p,'잔액 부족')
  p.cash-=s.cost
  p.hp=Math.min(p.maxHP,p.hp+(s===shops[0]?40:s===shops[2]?20:p.maxHP))
  notify(p,s.name+' 이용 완료')
 }
 if(key==='r'&&p.med&&p.hp<p.maxHP){p.med--;p.hp=Math.min(p.maxHP,p.hp+55)}
 refreshStats(p)
 if(p.inStore||p.time>0||!(/^[1-8]$/.test(key)))return
 if(p.destination)finishMove(p)
 let e=near(p,mobs.filter(e=>e.hp>0),3)
 if(e)p.d=direction(e.x-p.x,e.y-p.y)
 if(+key>=4){const exhausted=p.hp<=1/3;loseHealth(p,1/3);if(exhausted)return}
 stopRest(p)
 p.a=+key-1;p.time=moves[p.hero][p.a].time;p.hit=false
}
function finishMove(p){
 p.finishedMove=p.destination.token
 p.destination=null
 p.mode=''
}
function advanceToPoint(p,dt){
 const target=inRiver(p.x)||inTrain(p.x)?p.destination:usesGrid(p.x)?hallTurn(p,p.destination):inPort(p.x)?portTurn(p,p.destination):cityTurn(p,p.destination)
 const dx=target.x-p.x,dy=target.y-p.y,gap=Math.hypot(dx,dy)
 if(gap<1e-6)return finishMove(p)
 const running=p.destination.run||p.input[2]
 p.mode=running?'run':'walk'
 p.d=direction(dx,dy)
 const step=Math.min(gap,dt*(running?7:4)*p.speed/15)
 const x=p.x,y=p.y
 walk(p,dx*step/gap,dy*step/gap)
 if(distance(p,p.destination)<1e-6)return finishMove(p)
 if(x===p.x&&y===p.y){
  finishMove(p)
  notify(p,'장애물에 막혔습니다')
 }
}

function setPaused(p,paused){
 if(paused){
  p.pausedAt ||= Date.now()
 }else if(p.pausedAt){
  const elapsed=Date.now()-p.pausedAt
  for(const k in p.effects)if(p.effects[k]>p.pausedAt)p.effects[k]+=elapsed
  if(p.restAt)p.restAt+=elapsed
  if(p.until>p.pausedAt)p.until+=elapsed
  delete p.pausedAt
 }
}
let frozenAt=0
function leave(p){
 setPaused(p,false)
 support.save(p)
 users.delete(p.id)
 for(let i=drops.length-1;i>=0;i--)if(drops[i].owner===p.id)drops.splice(i,1)
}
timer(()=>{
 const dt=gameSpeed*tickMs/1000
 for(let p of users.values()){
  const session=auth.get(owners.get(p))
  if(!session||blocked(session)||Date.now()-p.last>5000){leave(p);continue}

  if(p.pausedAt)continue
  refreshStats(p)
  restCafe(p,Date.now())
  if(p.inStore)continue
  p.hurt=Math.max(0,(p.hurt||0)-dt);if(p.time>0){
   p.time-=dt*playerAttackRate*(p.effects.attackSpeed?1.3:1);p.mode=''
   if(!p.hit&&p.time<moves[p.hero][p.a].time*.6){
    p.hit=true
    let e=near(p,mobs.filter(e=>e.hp>0),attackReach)
    if(e){
     const level=p.level
     const hit=attackDamage(p.hero,p.a,p.skill)
     const remaining=Math.round(e.hp*100)
     e.damage=Math.min(hit,remaining)/100
     e.hp=Math.max(0,remaining-hit)/100
     e.flash=.32;e.cool=.55
     const defeated=e.hp===0
     if(defeated){dropCoin(p,e);p.kills++;e.respawnAt=Date.now()+(inPort(e.x)?portRespawnMs:groupRespawnMs)}
     p.strikes=(p.strikes||0)+1;const earned=defeated?(e.rank??0)+1:0
     p.xp+=earned
     refreshStats(p)
     if(defeated)notify(p,'경험치 +'+earned+(defeated?'　Z키로 주변 코인 모두 줍기':'')+(p.level>level?'　레벨 상승! 기술력 +10':''))
    }
   }
  }else if(p.destination){
   advanceToPoint(p,dt)
  }else{
   const [x,y,run]=p.input,l=Math.hypot(x,y)
   p.mode=l?(run?'run':'walk'):''
   if(l){
    p.d=direction(x,y)
    const step=dt*(run?7:4)*p.speed/15
    walkInput(p,x,y,step)
   }
  }
  collectCoins(p)
 }
 // Shared enemies stop only when everyone has paused.
 if(users.size&&[...users.values()].every(p=>p.pausedAt)){
  frozenAt ||= Date.now()
  return
 }
 if(frozenAt){
  const delta=Date.now()-frozenAt
  for(const e of mobs)if(e.respawnAt)e.respawnAt+=delta
  frozenAt=0
 }
 const players=[...users.values()].filter(u=>!u.pausedAt&&!u.inStore)
 moveVendor(dt)
 streamPort(users.values())
 const targets=updateGangs(Date.now(),players)
 for(const e of mobs){
  if(e.hp<=0)continue
  e.cool-=dt;e.flash-=dt
  e.moving=false
  if(e.time>0){
   const duration=enemyTimes[e.a],previous=duration-e.time
   e.time=Math.max(0,e.time-dt)
   const victim=users.get(e.target)
   if(e.zone!=null){
    if(!victim||victim.pausedAt||victim.inStore||distance(e,victim)>2.55){
     e.time=0;e.cool=.12
     continue
    }
    e.d=direction(victim.x-e.x,victim.y-e.y)
    if(e.a===0&&e.time<.65){e.time=0;e.cool=.55}
   }
   const beats=strikeBeats[e.a]
   if(victim&&!victim.pausedAt&&!victim.inStore&&beats.some(at=>previous<at&&duration-e.time>=at)){
    const angle=e.d*Math.PI/4,dx=victim.x-e.x,dy=victim.y-e.y
    if(Math.hypot(dx,dy)<[1.85,2.25,2.4][e.a]&&dx*Math.sin(angle)+dy*Math.cos(angle)>=0){
     victim.damage=Math.max(1,3-(victim.defense-30)/20)/6
     victim.hurt=.48
     loseHealth(victim,victim.damage)
    }
   }
   continue
  }
  const p=e.zone==null?near(e,players,6.5):targets.get(e.zone)
  const target=p||{x:e.home,y:e.homeY},gap=distance(e,target)
  if(gap>.01)e.d=direction(target.x-e.x,target.y-e.y)
  if(e.zone!=null){
   if(gap>2&&(usesGrid(e.x)||inPort(e.x)||Math.abs(e.y)>9||Math.abs(target.y)>9)){
    const via=usesGrid(e.x)?hallTurn(e,target):inPort(e.x)?portTurn(e,target):cityTurn(e,target)
    e.moving=true
    e.d=direction(via.x-e.x,via.y-e.y)
    moveToward(e,via,dt*(p?3.6:2.6))
    continue
   }
   if(!p){
    e.flank=0
    // Patrol together, with a small phase offset for each member.
    e.phase=(e.phase??(e.zone+e.slot*.28))+dt*.72
    const x=e.home+1.65*Math.sin(e.phase),y=e.homeY+.48*Math.cos(e.phase)
    const d=Math.hypot(x-e.x,y-e.y)
    if(d>.005){
     const step=Math.min(1,dt*(d>2?2.6:1.4)/d)
     e.d=direction(x-e.x,y-e.y)
     e.moving=true
     walk(e,(x-e.x)*step,(y-e.y)*step)
    }
    continue
   }
   // Attack as soon as in reach. Use recovery time to flank the player.
   const [dx,dy]=attackSlots[e.slot]
   const offset=Math.hypot(e.x-p.x-dx,e.y-p.y-dy)
   if(gap>2.4)e.flank=0
   // Limit repositioning so a blocked slot cannot prevent an attack.
   const flank=offset>.46&&(e.flank||0)<1.28
   if(gap<=1.72&&flank)e.flank=(e.flank||0)+dt
   if(e.cool>0||gap>1.72||flank){
    const turn=e.cool>0?(e.combo%2?1:-1)*.32:0
    let x=p.x+dx*.91-dy*turn,y=p.y+dy*.91+dx*turn
    if(!allowed(x,y)){x=p.x;y=p.y}
    if(offset>1.65&&gap<2.35&&(e.x-p.x)*dx+(e.y-p.y)*dy<0){
     const side=dy<0?-1:1
     if(allowed(p.x,p.y+side*1.5))y=p.y+side*1.5
    }
    const d=Math.hypot(x-e.x,y-e.y)
    if(d>.025){
     const step=Math.min(1,dt*(gap>2||flank?2.2:1.7)/d)
     e.moving=true
     e.d=direction(x-e.x,y-e.y)
     walk(e,(x-e.x)*step,(y-e.y)*step)
     if(!e.moving)moveToward(e,p,dt*1.7)
    }
    continue
   }
  }else if(gap>(p?1.55:.1)){
   e.moving=true;moveToward(e,target,dt*(p?1.85:2));continue
  }
  if(p&&e.cool<=0){
   e.flank=0
   e.a=[0,1,0,2][e.combo++%4];e.target=p.id;e.time=enemyTimes[e.a];e.cool=e.time+.58
  }
 }
 const now=Date.now()
 for(const p of users.values())if(!p.pausedAt&&!p.cafeTick)recover(p,now)
},tickMs)
timer(()=>{for(const p of users.values())support.save(p)},1000)
let seq=0

 function step(data,token){
  const session=auth.get(token)
  if(!session)return Response.json({error:'다시 로그인하세요.'},{status:403})
  const reply=body=>new Response(body)
     let {hero,input,key,destination}=data,p=users.get(session.player)
   if(data.selectHero&&session.login==='captain'){
    if(p)leave(p)
    delete session.player
    return reply(JSON.stringify({selectHero:true}))
   }
   if(!p){
    if(!Number.isInteger(hero)||!moves[hero]||users.size>=32)throw Error()
    p={id:++seq,hero,stage:stages[0].id,speedGrowth:0,x:stages[0].x,meals:[0,0],y:stages[0].y,hp:100,effects:{},bonus:0,bag:Array(6).fill(0),cash:3000,collected:0,med:1,kills:0,xp:0,time:0,d:0}
    for(const other of users.values())if(logins.get(other)===session.login){
     auth.logout(owners.get(other));leave(other)
    }
    logins.set(p,session.login)
    Object.assign(p,support.load(session.login,hero))
    p.meals=goods.slice(8).map((_,i)=>p.meals?.[i]||0)
    refreshStats(p);support.save(p);users.set(p.id,p);owners.set(p,token);session.player=p.id
   }
   const stage=stages.find(s=>s.id===data.stage)
   if(stage&&stage.id!==p.stage){
    Object.assign(p,{stage:stage.id,x:stage.x,y:stage.y,time:0,mode:'',destination:null,hurt:0,input:[0,0,0]})
    if(stage.id===3)loadHall()
    if(stage.id===4)loadPark()
    if(stage.id===5)loadTrain()
    if(stage.id>=6)loadDistrict(stage.id)
    input=p.input
    key=destination=null
    stopRest(p)
    notify(p,stage.name)
   }
   p.aspect=Number.isFinite(data.aspect)?Math.max(.2,Math.min(6,data.aspect)):16/9
   p.last=Date.now()
   setStoreState(p,data.inStore===true)
   setPaused(p,data.paused===true)
   if(!p.pausedAt){
   p.input=input.slice(0,3).map(n=>Math.sign(Number(n))||0)
   if(!destination||p.input[0]||p.input[1])p.destination=null
   else if(destination.token!==p.finishedMove&&destination.token!==p.destination?.token){
    const {x,y,run,token}=destination
    if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isSafeInteger(token)&&districtAt(x)===districtAt(p.x)&&inRiver(x)===inRiver(p.x)&&inTrain(x)===inTrain(p.x)&&inPark(x)===inPark(p.x)&&inHall(x)===inHall(p.x)&&inPort(x)===inPort(p.x)&&allowed(x,y)){
     p.destination={x,y,run:run===true,token}
    }
   }
   if(p.inStore){p.input=[0,0,0];p.destination=null}
   if(key&&(!p.inStore||/^(buy|use|r)/.test(key)))act(p,String(key))
   if(!p.inStore&&data.pickup===true)collectCoins(p,true)
   if(key||data.pickup===true)support.save(p)
   }
   return reply(JSON.stringify({id:p.id,portLayout:4,shopVersion:2,vendor:p.stage===5?trainVendor:undefined,gameSpeed,...battlefieldView(p),msg:p.until>Date.now()?p.msg:''}))

 }
 async function call(action,fields={},keepalive=false){
  if(!mainSession||mainSession!==sessionStorage.getItem('eareal.edge.player'))throw Error('메인 로그인을 확인하세요.')
  const r=await fetch('https://qmrllyxywogwwoenxajb.supabase.co/rest/v1/rpc/playdeck_paci_v1',{
   method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_EgVso9yyYAL1l5eP9cN-yQ_Eg3Dt0_c'},
   credentials:'omit',redirect:'error',body:JSON.stringify({op:action,args:fields,ticket:mainSession}),keepalive,signal:AbortSignal.timeout(20000)})
  const result=await r.json()
  if(r.status===409)conflict=true
  if(!r.ok)throw Error(result.message||'클라우드 연결 실패')
  return result
 }
 function snapshot(){for(const p of users.values())support.save(p)}
 async function flush(final=false){
  if(conflict)throw Error('다른 창의 저장 기록과 충돌했습니다. 새로고침하세요.')
  if(running)return running
  running=(async()=>{
   while(dirty.size){
    const hero=dirty.values().next().value
    const {state,revision}=records.get(hero)
    const result=await call('save',{hero,state,revision},final)
    const latest=records.get(hero)
    latest.revision=result.revision
    if(latest.state===state)dirty.delete(hero)
   }
   label('클라우드 저장 완료')
  })().finally(()=>running=null)
  return running
 }
 function autosave(final){
  if(!current)return
  snapshot()
  if(dirty.size)flush(final).catch(e=>label(e.message))
 }
 setInterval(()=>autosave(false),10000)
 addEventListener('pagehide',()=>autosave(true))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave(true)})
 addEventListener('beforeunload',event=>{if(current){snapshot();if(dirty.size){event.preventDefault();event.returnValue=''}}})
 window.paciRequest=async(path,options={})=>{
  if(path==='/port-layout')return new Response('PASI-12')
  const data=JSON.parse(options.body||'{}')
  if(path==='/play')return closing?Response.json({error:'저장 중입니다.'}):step(data,options.headers.Authorization)
  if(path==='/logout'){
   closing=true
   try{
    snapshot()
    await flush(false)
    if(dirty.size)await flush(false)
    sessions.clear();current=null;mainSession=null
    return Response.json({})
   }catch(error){closing=false;throw error}
  }
  if(path!=='/open'||current)return Response.json({error:'요청 오류'},{status:400})
  mainSession=sessionStorage.getItem('eareal.edge.player')
  if(!mainSession)return Response.json({loginRequired:true},{status:401})
  const client=await import('../../client.js?v=field1')
  const check=await client.edgeFetch('/api/me')
  if(check.status===401||check.status===403)return Response.json({loginRequired:true},{status:401})
  const profile=await check.json()
  if(!check.ok||!profile.id||profile.mustChange)throw Error('메인 계정을 확인하세요.')
  const result=await call('open')
  if(result.login!==profile.id||!Array.isArray(result.characters))throw Error('회원 정보가 일치하지 않습니다.')
  for(const row of result.characters){JSON.parse(row.state);records.set(row.hero,row)}
  current=crypto.randomUUID()
  sessions.set(current,{login:result.login})
  for(const [fn,ms] of timers)setInterval(fn,ms)
  label('PLAYDECK · '+result.login+' · 클라우드 연결됨')
  return Response.json({token:current,canSwitch:result.canSwitch})
 }
})()
