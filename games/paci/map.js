const cityBounds={xmin:-129,xmax:129,zmin:-104,zmax:104}
const cityColumns=[-129,-64.5,0,64.5,129],cityRows=[-104,-52,0,52,104]
const lanesX=x=>x===0?2:0,lanesY=y=>y===0?2:0
const laneRadius=x=>x===0?6:3
const rowRadius=y=>y===0?9:4
// The server and every client use the same seeded draw. No reroll on stage changes.
let blockSeed=7
const drawBlock=()=>((blockSeed=(Math.imul(blockSeed,1664525)+1013904223)>>>0)/4294967296)
const footprints=Array.from({length:16},(_,n)=>{
 const i=n%4,j=Math.floor(n/4),a=cityColumns[i],b=cityColumns[i+1],c=cityRows[j],d=cityRows[j+1]
 return {id:n+1,i,j,x0:a+laneRadius(a),x1:b-laneRadius(b),z0:c+rowRadius(c),z1:d-rowRadius(d),count:1+Math.floor(drawBlock()*3)}
})
for(const b of footprints){
 const weights=Array.from({length:b.count},()=>.85+drawBlock()*.3)
 const total=weights.reduce((a,v)=>a+v,0)
 let x=b.x0
 b.lots=weights.map((weight,k)=>{
  const x0=x
  x=k===b.count-1?b.x1:x+weight*(b.x1-b.x0)/total
  const wide=b.count===1||drawBlock()>.6
  return {k,x0,x1:x,detail:Math.floor(drawBlock()*17),wide,index:(b.id+k*5)%(wide?4:12)}
 })
}
const avenue=footprints.filter(b=>b.j===1).flatMap(b=>b.lots)
const west=avenue.filter(l=>l.x1<0).reverse(),east=avenue.filter(l=>l.x0>0)
function placeCityShops(list){
 for(const [i,lot] of [west[1],west[2],east[0],east[1],east[2],west[0]].entries()){
  lot.shop=i
  list[i].x=(lot.x0+lot.x1)/2
  list[i].y=-6
 }
}
function cityLane(x){
 return cityColumns.find(c=>Math.abs(x-c)<=laneRadius(c))??null
}
function cityRow(y){return cityRows.find(c=>Math.abs(y-c)<=rowRadius(c))??null}
function closestStreet(v,list){return list.reduce((a,b)=>Math.abs(v-a)<=Math.abs(v-b)?a:b)}
function cityTurn(a,b){
 const ax=cityLane(a.x),bx=cityLane(b.x),ay=cityRow(a.y),by=cityRow(b.y)
 if(ax!==null&&ax===bx||ay!==null&&ay===by)return b
 if(ay!==null&&bx!==null)return {x:b.x,y:a.y}
 if(ax!==null&&by!==null)return {x:a.x,y:b.y}
 if(ay!==null)return {x:closestStreet(a.x,cityColumns),y:a.y}
 return {x:a.x,y:closestStreet(a.y,cityRows)}
}
// The port occupies a separate coordinate range shared by client and server.
const portGrid={origin:1000,dx:11.2,dy:24,rx:2.1,ry:6,minCol:-20}
const portWest=portGrid.origin+portGrid.minCol*portGrid.dx-portGrid.rx
function inPort(x){return x>=portWest}
function portX(x){return 1000+Math.round((x-1000)/portGrid.dx)*portGrid.dx}
function portY(y){return Math.round(y/portGrid.dy)*portGrid.dy}
function portBlock(i,j){
 const {origin,dx,dy,rx,ry}=portGrid
 const kind=j===-2&&(i===0||i===1)?4+i:((i+2*j+Math.floor((i+2)/5))%4+4)%4
 return {x:origin+i*dx+rx,y:j*dy+ry,w:dx-2*rx,h:dy-2*ry,kind}
}
const rail={start:-3000,length:27,count:8}
rail.end=rail.start+rail.length*rail.count
const inTrain=x=>x>=rail.start&&x<=rail.end
const carNumber=x=>Math.min(rail.count,1+Math.floor((x-rail.start)/rail.length))
const inHall=x=>x>=-1129&&x<=-871
const inPark=x=>x>=-2051&&x<=-1949
const inRiver=x=>Math.abs(x+4000)<=96
const districts=[
 {id:7,center:-5000,rows:['33211333','32021023','31200213','33021233'],names:['에스컬레이터','안내대','실내 정원','빈 점포']},
 {id:8,center:-6000,rows:['102113022310','220301021102','010210203213','121301102003','302012301201','100322012302'],names:['저장소','공장','배관','발전소']}
]
for(const d of districts){
 d.rx=d.rows[0].length*8+3
 d.ry=d.rows.length*12+6
 d.blocks=d.rows.flatMap((row,j)=>[...row].map((k,i)=>({kind:+k,x:d.center-d.rx+6+i*16,y:-d.ry+12+j*24})))
}
const districtAt=x=>districts.find(d=>Math.abs(x-d.center)<=d.rx)
const usesGrid=x=>inHall(x)||inPark(x)||!!districtAt(x)
const parkBlocks=['231402','140104','402341','215643'].flatMap((row,j)=>
 [...row].map((kind,i)=>({x:-2045+i*16,y:-42+j*24,kind:Number(kind)})))
function hallX(x){
 const center=Math.round(x/1000)*1000
 return center+16*Math.round((x-center)/16)
}
const hallY=y=>24*Math.round(y/24)
function hallTurn(a,b){
 const ax=hallX(a.x),ay=hallY(a.y),bx=hallX(b.x),by=hallY(b.y)
 const av=Math.abs(a.x-ax)<=3,ah=Math.abs(a.y-ay)<=6
 const bv=Math.abs(b.x-bx)<=3,bh=Math.abs(b.y-by)<=6
 if(av&&bv&&ax===bx||ah&&bh&&ay===by)return b
 if(ah&&bv)return {x:b.x,y:a.y}
 if(av&&bh)return {x:a.x,y:b.y}
 return ah?{x:ax,y:a.y}:{x:a.x,y:ay}
}
const hallBlocks=[]
for(let i=-8;i<8;i++)for(let j=-4;j<4;j++){
 const kind=i===0&&j===3?4:i===-1&&j===3?0:Math.abs(i*17+j*7+i*j*3+79)%3
 hallBlocks.push({x:-997+i*16,y:j*24+6,kind,column:(i+j)%3===0&&kind!==4})
}
function allowed(x,z){
 if(inRiver(x))return Math.abs(z)<=6
 const district=districtAt(x)
 if(district)return Math.abs(z)<=district.ry&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)
 if(inTrain(x))return Math.abs(z)<=5
 if(inPark(x))return Math.abs(z)<=54&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)
 if(inHall(x))return z>=-102&&z<=102&&(Math.abs(x-hallX(x))<=3||Math.abs(z-hallY(z))<=6)||z>102&&z<=106&&Math.abs(x+1000)<=3
 if(inPort(x))return Math.abs(x-portX(x))<=portGrid.rx||Math.abs(z-portY(z))<=portGrid.ry
 if(x<cityBounds.xmin||x>cityBounds.xmax||z<cityBounds.zmin||z>cityBounds.zmax)return false;
 return cityLane(x)!==null||cityRow(z)!==null
}
function mapTransform(w,h){
 const scale=Math.min((w-22)/(cityBounds.xmax-cityBounds.xmin),(h-24)/215);
 const cx=w/2,cy=h/2;
 return {scale,dx:x=>cx+x*scale,dz:z=>cy+z*scale,from:(x,z)=>[(x-cx)/scale,(z-cy)/scale]};
}
function drawMap(surface,large=false){
 if(inRiver(me.x)||districtAt(me.x))return districtMap(surface,large)
 if(inTrain(me.x))return trainMap(surface,large)
 if(inPark(me.x))return parkMap(surface,large)
 if(inHall(me.x))return hallMap(surface,large)
 if(inPort(me.x))return portMap(surface,large)
 const g=surface.getContext('2d'),w=surface.width,h=surface.height,m=mapTransform(w,h);
 g.clearRect(0,0,w,h);
 g.fillStyle='#111e28';g.fillRect(0,0,w,h);
 function area(x0,z0,x1,z1,color){
  x0=Math.max(cityBounds.xmin,x0);x1=Math.min(cityBounds.xmax,x1)
  z0=Math.max(cityBounds.zmin,z0);z1=Math.min(cityBounds.zmax,z1)
  g.fillStyle=color;g.fillRect(m.dx(x0),m.dz(z0),(x1-x0)*m.scale,(z1-z0)*m.scale);
 }
 area(cityBounds.xmin,-104,cityBounds.xmax,104,'#8598a5');
 for(const col of cityColumns)area(col-laneRadius(col),-104,col+laneRadius(col),104,'#b6cbd2')
 for(const row of cityRows)area(cityBounds.xmin,row-rowRadius(row),cityBounds.xmax,row+rowRadius(row),'#b6cbd2')
 for(const b of footprints){
  area(b.x0,b.z0,b.x1,b.z1,'#314555')
  for(const lot of b.lots){
   area(lot.x0,b.z1-5,lot.x1,b.z1,lot.shop!=null?'#54d4bc':'#738fa0')
   if(lot.k)area(lot.x0,b.z1-5,lot.x0+.65,b.z1,'#243646')
  }
 }
 for(const x of cityColumns)if(lanesX(x)){
  const r=lanesX(x)===2?3.65:1.66
  area(x-r,-104,x+r,104,lanesX(x)===2?'#7592a5':'#bb9766')
 }
 for(const y of cityRows)if(lanesY(y)){
  const r=lanesY(y)===2?4:2.2
  area(cityBounds.xmin,y-r,cityBounds.xmax,y+r,lanesY(y)===2?'#7592a5':'#bb9766')
 }
 const x=m.dx(me.x),z=m.dz(me.y),radius=large?9:7;
 g.save();g.translate(x,z);g.rotate(cam.yaw);
 g.fillStyle='#ffe19f';g.strokeStyle='#20222c';g.lineWidth=2;
 g.beginPath();g.moveTo(radius*1.5,0);g.lineTo(-radius,radius*.72);g.lineTo(-radius,-radius*.72);g.closePath();g.fill();g.stroke();g.restore();
 if(large){
  g.textAlign='center';g.textBaseline='middle';g.font='600 '+Math.max(12,Math.round(6*m.scale))+'px system-ui, sans-serif';
  g.fillStyle='#edf3f6';
  for(const b of footprints){
   const X=m.dx((b.x0+b.x1)/2),Y=m.dz((b.z0+b.z1)/2)
   g.fillStyle='#edf3f6';g.fillText(b.id+' 블록',X,Y-10)
   g.fillStyle='#a8ccda';g.fillText('점포 '+b.count+'개',X,Y+10)
  }
  for(const lot of avenue)if(lot.shop!=null){
   g.fillStyle='#062532';g.font='bold 10px system-ui'
   g.fillText(shops[lot.shop].name.split(' ')[0],m.dx((lot.x0+lot.x1)/2),m.dz(-11.5),(lot.x1-lot.x0)*m.scale-2)
  }
  const sx=24,sy=h-48;
  g.strokeStyle='#e9d0ab';g.lineWidth=2;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+25*m.scale,sy);g.stroke();
  g.font='13px system-ui, sans-serif';g.textAlign='left';g.fillText('25m',sx+25*m.scale+8,sy);
 }
}
const cam={x:0,z:0,yaw:0},keys=new Set(),mini=typeof document==='undefined'?null:document.querySelector('#minimap');
