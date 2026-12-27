// Fixed-scale, side-on 2D district. The road uses a compressed vertical axis.
const backdrop=document.getElementById('world'),ink=backdrop.getContext('2d')
let unit,stepY,baseline,prevView='',storefronts=[]
const px=x=>innerWidth/2+(x-cam.x)*unit,py=y=>baseline+(y-cam.z)*stepY
const dark='#1b293e',white='#fff9e6',blue='#0877b6',mint='#20d5c4'
function rect(x,y,w,h,color){
 ink.fillStyle=color;ink.fillRect(x,y,w,h)
}
const seoul=new Image()
seoul.onload=()=>prevView=''
seoul.src='seoul-new.png'
const shopPhotos = new Map([[0,'mcd-front.png'],[5,'gs25-front.png']].map(([id,url])=>{
 const photo=new Image()
 photo.onload=()=>prevView=''
 photo.src=url
 return [id,photo]
}))
const alleyAtlas=new Image()
alleyAtlas.onload=()=>prevView=''
alleyAtlas.src='alley-shops.png'

// Render facades at their front edge in the same depth order as actors.
// Only the overlapping shop or stack fades. The ground remains visible below it.
const structures=[]
function building(x0,y0,x1,y1,rise,paint){
 const left=px(x0),top=py(y0-rise),w=(x1-x0)*unit,h=(y1-y0+rise)*stepY
 if(left+w<0||left>innerWidth||top+h<0||top>innerHeight)return
 const item={x0,x1,y0,y:y1,left,top,w,h,paint}
 structures.push(item)
 return item
}
const fadeLayer=document.createElement('canvas')
const fadeInk=fadeLayer.getContext('2d')
function paintBuilding(b,actors){
 const port=inPort(cam.x)
 const behind=actors.filter(p=>p.y<b.y&&py(p.y)>b.top-2&&
  px(p.x)>b.left-innerHeight*.055&&px(p.x)<b.left+b.w+innerHeight*.055)
 g.save()
 b.faded=behind.length>0
 if(!b.faded)b.paint(g,b.left,b.top,b.w,b.h)
 else{
  // Cut a soft window only around the silhouettes behind this facade.
  const w=Math.ceil(b.w+1),h=Math.ceil(b.h+1)
  if(fadeLayer.width<w)fadeLayer.width=w
  if(fadeLayer.height<h)fadeLayer.height=h
  const c=fadeInk
  c.clearRect(0,0,w,h)
  c.save()
  b.paint(c,0,0,b.w,b.h)
  c.globalCompositeOperation='destination-out'
  for(const actor of behind){
   const x=px(actor.x)-b.left,y=py(actor.y)-b.top
   const radius=innerHeight*.143
   c.save()
   c.translate(x,y-radius*.59)
   c.scale(.84,1.3)
   const mask=c.createRadialGradient(0,0,0,0,0,radius)
   mask.addColorStop(0,'#000000ed');mask.addColorStop(.66,'#000000d9');mask.addColorStop(1,'#00000000')
   c.fillStyle=mask;c.fillRect(-radius,-radius,radius*2,radius*2)
   c.restore()
  }
  c.restore()
  g.drawImage(fadeLayer,0,0,w,h,b.left,b.top,w,h)
 }
 g.restore()
}
function streetImage(src){
 const image=new Image()
 image.onload=()=>prevView=''
 image.src=src
 return image
}
const wideShops=streetImage('wide-shops.png'),materials=streetImage('city-materials.png')
function material(c,t,x,y,w,h){
 if(!materials.naturalWidth||w<=0||h<=0)return
 const sw=materials.naturalWidth/2,sh=materials.naturalHeight/2
 c.drawImage(materials,t%2*sw+2,Math.floor(t/2)*sh+2,sw-4,sh-4,x,y,w,h)
}
const windowsAtlas=streetImage('shop-windows.png')
function windowBay(c,index,x,y,w,h){
 if(!windowsAtlas.naturalWidth||w<=0)return
 const sw=windowsAtlas.naturalWidth/2,sh=windowsAtlas.naturalHeight/2
 c.drawImage(windowsAtlas,index%2*sw+2,Math.floor(index/2)*sh+2,sw-4,sh-4,x,y,w+.7,h)
}
function wing(c,X,Y,w,h,index,trim){
 if(w<1)return
 const n=Math.max(1,Math.round(w/(h*.88)))
 c.fillStyle=trim;c.fillRect(X,Y,w,h)
 for(let i=0;i<n;i++){
  const x=X+w*i/n
  windowBay(c,index,x,Y+h*.23,w/n,h*.77)
  c.fillStyle='#090c1455';c.fillRect(x,Y+h*.23,4,h*.77)
 }
 c.fillStyle='#f3dec544';c.fillRect(X,Y+h*.05,w,2)
 c.fillStyle='#090b1355';c.fillRect(X,Y+h*.23,w,h*.06)
}
function cityFront(b,lot){
 const {x0,x1,shop,wide,index,detail,k}=lot
 const real=shop!=null,art=shopPhotos.get(shop)
 const cuts=[0,382,727,1082,1478,1827,2172]
 const cell=[0,5,1,2,3,4].indexOf(shop)
 const end=b.z1
 const rise=3.6
 const frontHeight=(w,h)=>Math.min(h*.92,innerHeight*(.33+detail%4*.017))
 const part=building(x0,b.z0,x1,end,rise,(c,X,Y,w,h)=>{
  const front=frontHeight(w,h),roof=h-front
  const edge=k===0?unit*.7:0
  const fw=w-edge,fy=Y+roof
  c.save()
  c.translate(X,Y)
  // The back parapet is offset to reveal the masonry return at street corners.
  c.save()
  c.transform(1,0,edge/roof,1,0,0)
  const nx=Math.max(1,Math.round(fw/(unit*10))),ny=3
  for(let a=0;a<nx;a++)for(let d=0;d<ny;d++)
   material(c,(a+d+detail)%5?3:2,a*fw/nx,d*roof/ny,fw/nx+1,roof/ny+1)
  c.strokeStyle='#28313a99';c.lineWidth=2;c.strokeRect(1,1,fw-2,roof-2)
  c.fillStyle='#fff5de88';c.fillRect(2,2,fw-4,2)
  c.restore()
  if(edge){
   c.save()
   c.transform(1,roof/edge,0,1,0,0)
   c.fillStyle='#504945';c.fillRect(0,0,edge,front)
   c.fillStyle='#231e1e88';c.fillRect(0,0,edge,front*.2)
   c.restore()
  }
  c.restore()
  const bay=Math.min(fw,front*(wide&&!real?1.62:(real&&!art) ? .72 : 1.04))
  const left=X+edge+(fw-bay)/2
  const frame=shop===5?1:shop===0||wide&&index===0?0:detail%3
  const trim=shop===5?'#07628d':shop===0?'#282524':['#514032','#46565d','#2c393f'][frame]
  wing(c,X+edge,fy,(fw-bay)/2,front,frame,trim)
  wing(c,left+bay,fy,(fw-bay)/2,front,frame,trim)
  if(real&&art?.naturalWidth)c.drawImage(art,left,fy,bay+.5,front)
  else if(real&&seoul.naturalWidth)c.drawImage(seoul,cuts[cell],0,cuts[cell+1]-cuts[cell],571,left,fy,bay+.5,front)
  else{
   const sheet=wide?wideShops:alleyAtlas
   if(sheet.naturalWidth){
    const cols=wide?2:4,sw=sheet.naturalWidth/cols,sh=sheet.naturalHeight/(wide?2:3)
    c.drawImage(sheet,(index%cols)*sw+2,Math.floor(index/cols)*sh+2,sw-4,sh-4,left,fy,bay+.5,front)
   }
  }
  const lip=c.createLinearGradient(0,fy,0,fy+front*.14)
  lip.addColorStop(0,'#150e1155');lip.addColorStop(1,'#100e0d00')
  c.fillStyle=lip;c.fillRect(X+edge,fy,fw,front*.14)
  c.fillStyle='#251b1b70';c.fillRect(X+edge,fy,2,front)
  c.fillStyle='#fff2d687';c.fillRect(X+edge,fy,fw,2)
  if(!real&&detail%3===0&&front>75){
   const pipe=X+w-6
   c.fillStyle='#19171188';c.fillRect(pipe+2,fy,5,front*.97)
   c.fillStyle='#82786d';c.fillRect(pipe,fy,4,front*.96)
   c.fillStyle='#dfd9c9';c.fillRect(pipe,fy,1,front*.96)
  }
 })
 if(!part)return
 const front=frontHeight(part.w,part.h)
 const edge=k===0?unit*.7:0
 const X=part.left+edge,Y=py(end),w=part.w-edge
 ink.save()
 ink.fillStyle='#19223747'
 ink.beginPath();ink.moveTo(X,Y);ink.lineTo(X+w,Y);ink.lineTo(X+w+unit*.8,Y+stepY*1.5);ink.lineTo(X+unit*.5,Y+stepY*1.5);ink.fill()
 rect(X,Y,w,stepY*.25,'#312c2ba8')
 ink.restore()
 if(real&&cam.z>=end){
  const hitWidth=Math.min(w,front*(art?1.04:.72))/2
  if(art)storefronts.push({p:shops[shop],X:X+w/2,Y:Y-front*.72,width:hitWidth,height:front*.28,enter:shop})
  storefronts.push({p:shops[shop],X:X+w/2,Y,width:hitWidth,height:front})
 }
}
function laneArrow(x,y,angle){
 ink.save();ink.translate(x,y);ink.rotate(angle)
 ink.scale(unit*.65,stepY*1.45)
 ink.fillStyle='#f6f3e1d6';ink.beginPath()
 ink.moveTo(0,-1);ink.lineTo(.57,-.16);ink.lineTo(.17,-.27)
 ink.lineTo(.17,1);ink.lineTo(-.17,1);ink.lineTo(-.17,-.27);ink.lineTo(-.57,-.16);ink.fill()
 ink.restore()
}
function road(W,H){
 storefronts=[]
 rect(0,0,W,H,'#999b98')
 const x0=Math.floor(cam.x/8)-2,y0=Math.floor(cam.z/8)-3
 for(let j=y0;j<=y0+6;j++)for(let i=x0;i<=x0+4;i++)
  material(ink,1,px(i*8),py(j*8),unit*8+1,stepY*8+1)
 const curb='#e8e4d9',stripe='#f7d072'
 for(const x of cityColumns){
  const lanes=lanesX(x)
  if(!lanes||Math.abs(x-cam.x)>19)continue
  const r=lanes===2?3.65:1.66,L=px(x-r),R=px(x+r)
  for(let j=y0;j<=y0+6;j++)material(ink,0,L,py(j*8),R-L,8*stepY+1)
  for(const side of [-1,1]){
   const edge=px(x+r*side)
   rect(edge-2,0,4,H,curb);rect(edge-1-side*3,0,2,H,'#171c27aa')
   if(lanes===2)rect(px(x)+side*2,0,1.6,H,stripe)
   else rect(edge-side*6,0,1.7,H,'#ffda7a99')
  }
  for(let j=y0;j<=y0+6;j++){
   const y=j*8+4
   if(cityRows.some(z=>lanesY(z)&&Math.abs(z-y)<6))continue
   if(j%2===0){laneArrow(px(x-1.8),py(y),Math.PI);laneArrow(px(x+1.8),py(y),0)}
  }
 }
 for(const y of cityRows){
  const lanes=lanesY(y)
  if(!lanes||Math.abs(y-cam.z)>24)continue
  const r=lanes===2?4:2.2,T=py(y-r),B=py(y+r)
  for(let i=x0;i<=x0+4;i++)material(ink,0,px(i*8),T,8*unit+1,B-T)
  for(const side of [-1,1]){
   const edge=py(y+side*r)
   rect(0,edge-2,W,4,curb);rect(0,edge-side*4,W,2,'#181c25aa')
   if(lanes===2)rect(0,py(y)+side*2,W,1.7,stripe)
   else rect(0,edge-side*7,W,1.5,'#fff9e3a0')
  }
  for(const x of cityColumns){
   if(Math.abs(x-cam.x)>19)continue
   const a=lanesX(x)===2?3.65:1.66,L=px(x-a),R=px(x+a)
   if(lanesX(x)){
    for(const e of [T,B])material(ink,0,L,e-5,R-L,11)
    if(lanesX(x)===2)material(ink,0,L,T-4,R-L,B-T+8)
   }
   if(lanes===2&&lanesX(x)){
    for(let j=-3;j<=3;j++)rect(px(x-a*.58),py(y+j),unit*a*1.16,stepY*.41,'#f6f3dcbc')
   }
  }
 }
 // Paver ribbons along the four mid-block pedestrian paths.
 for(const side of [-1,1]){
  const x=side*64.5,y=side*52
  for(const edge of [-1,1]){
   const u=px(x+edge*2.65),v=py(y+edge*3.5)
   for(let j=y0;j<=y0+6;j++)if(Math.abs(j*8+4)>6)
    rect(u,py(j*8),5,stepY*8,'#88765d88')
   for(let i=x0;i<=x0+4;i++)if(Math.abs(i*8+4)>6)
    rect(px(i*8),v,unit*8,4,'#88765d88')
  }
  for(let n=-3;n<=3;n++){
   rect(px(x-1.9),py(n),unit*3.8,stepY*.4,'#f3f3dfbb')
   rect(px(n),py(y-2.5),unit*.4,stepY*5,'#f3f3dfbb')
  }
  const limit=py(side*104)
  if(limit>0&&limit<H)rect(0,side<0?0:limit,W,side<0?limit:H-limit,'#101927c9')
 }
 for(const b of footprints){
  if(b.x0>cam.x+15||b.x1<cam.x-15||py(b.z0-6)>H||py(b.z1)<0)continue
  const x=px(b.x0),y=py(b.z0),w=(b.x1-b.x0)*unit,h=(b.z1-b.z0)*stepY
  const shade=ink.createLinearGradient(x+w,y,x+w+unit*.86,y)
  shade.addColorStop(0,'#17112172');shade.addColorStop(1,'#17112100')
  rect(x+w,y,unit*.86,h,shade)
  for(const lot of b.lots)cityFront(b,lot)
 }
 for(const side of [-1,1]){
  const edge=px(side<0?cityBounds.xmin:cityBounds.xmax)
  if(edge<0||edge>W)continue
  rect(side<0?0:edge,0,side<0?edge:W-edge,H,'#101927c9')
  rect(edge-2,0,4,H,'#302e2b')
  for(let j=Math.floor(cam.z-20);j<cam.z+20;j++)rect(edge-2,py(j),4,stepY*.55,'#efc263')
 }
}
function paintDistrict(W,H){
 // Sprites are anchored at their feet, about half a body below screen center.
 unit=W/27;stepY=H*.028;baseline=H*(inRiver(cam.x)||districtAt(cam.x) ? .67:inTrain(cam.x)?.69:inPark(cam.x)?.68:inHall(cam.x)?.64:inPort(cam.x)?.61:.51)
 const view=[W,H,cam.x,cam.z].join('/')
 if(view===prevView)return
 structures.length=0
 prevView=view;backdrop.width=W;backdrop.height=H
 if(inRiver(cam.x)||districtAt(cam.x))paintDistrictScene(W,H)
 else if(inTrain(cam.x))paintTrain(W,H)
 else if(inPark(cam.x))paintPark(W,H)
 else if(inHall(cam.x))paintHall(W,H)
 else if(inPort(cam.x))paintPort(W,H)
 else road(W,H)
}



const dockArt=streetImage('dock-blocks.png'),dockShops=streetImage('dock-shops.png')
const nuriFront=streetImage('nuri.png'),harbor=streetImage('harbor.png')
function portBlocks(x,y,r,draw){
 const {origin,dx,dy,minCol}=portGrid
 const col=Math.floor((x-origin)/dx),row=Math.floor(y/dy)
 for(let i=Math.max(minCol,col-r);i<=col+r;i++)
  for(let j=row-r;j<=row+r;j++)draw(portBlock(i,j))
}
function paintPort(W,H){
 storefronts=[]
 rect(0,0,W,H,'#122334')
 if(!harbor.naturalWidth)return
 const sw=harbor.naturalWidth,sh=harbor.naturalHeight,horizon=H*.18
 // Anchor the wet pavement to the same coordinates as the buildings.
 // Mirrored edges keep the texture continuous across adjoining tiles.
 const col=Math.floor((cam.x-1000+13.5)/27),row=Math.floor((cam.z+16)/32)
 for(let i=col-1;i<=col+1;i++)for(let j=row-1;j<=row+1;j++){
  const left=px(1000+i*27-13.5),top=py(j*32-16),height=stepY*32
  if(left>=W||left+W<=0||top>=H||top+height<=horizon)continue
  ink.save()
  ink.translate(left+(i&1?W:0),top+(j&1?height:0))
  ink.scale(i&1?-1:1,j&1?-1:1)
  ink.drawImage(harbor,0,sh*.58,sw,sh*.42,-.5,-.5,W+1,height+1)
  ink.restore()
 }
 rect(0,horizon,W,H-horizon,'#07152791')
 portBlocks(cam.x,cam.z,2,({x,y,w,h,kind})=>{
  const L=px(x),T=py(y),bw=w*unit,bh=h*stepY,B=T+bh
  if(L>W+30||L+bw<-30||B<horizon||T>H*1.12)return
  ink.save()
  ink.shadowColor='#020811';ink.shadowBlur=16
  rect(L,T,bw,bh,'#0a1421')
  ink.shadowBlur=0
  const glow=ink.createRadialGradient(L+bw*.6,B,0,L+bw*.6,B,bw*.42)
  glow.addColorStop(0,kind===4?'#49eaff50':'#ffb65445')
  glow.addColorStop(1,'#f8943100')
  rect(L,B,bw,bh*.65,glow)
  ink.restore()
  const shop=kind>=4,img=shop?dockShops:dockArt
  if(!img.naturalWidth)return
  const cw=img.naturalWidth/2,ch=img.naturalHeight/(shop?1:2)
  const part=building(x,y,x+w,y+h,shop?1:2.5,(c,X,Y,width,height)=>{
   c.save()
   c.globalAlpha*=Math.min(1,(B-horizon)/(H*.10))
   c.drawImage(img,(kind%2)*cw,!shop&&kind>=2?ch:0,cw,ch,X,Y,width,height)
   c.restore()
  })
  if(part&&shop&&me.y>=y+h){
   const enter=kind+2
   storefronts.push({p:shops[enter],enter,X:L+bw*.54,Y:part.top+part.h*.51,width:bw*.445,height:part.h*.20})
  }
 })
 rect(0,0,Math.max(0,px(portWest)),H,'#05101d')
 ink.drawImage(harbor,0,0,sw,sh*.572,0,0,W,horizon+1)
}
function portMap(canvas,large=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const scale=large?Math.min(h/96,w/120):Math.min(h/78,w/100),X=x=>w/2+(x-me.x)*scale,Y=y=>h/2+(y-me.y)*scale
 c.fillStyle='#588296';c.fillRect(0,0,w,h)
 c.fillStyle='#091622';c.fillRect(0,0,Math.max(0,X(portWest)),h)
 portBlocks(me.x,me.y,Math.ceil(Math.max(w,h)/scale/(2*portGrid.dx))+1,b=>{
  c.fillStyle=['#142338','#091622','#332e2c','#17243b','#007e97','#bc441f'][b.kind]
  c.fillRect(X(b.x),Y(b.y),b.w*scale,b.h*scale)
 })
 c.strokeStyle='#e8b565';c.lineWidth=2;c.setLineDash([6,4])
 c.strokeRect(X(1000),Y(-24),2*portGrid.dx*scale,24*scale);c.setLineDash([])
 c.strokeStyle='#ffe9b0';c.strokeRect(X(cam.x-13.5),Y(cam.z-.43/.028),27*scale,.82/.028*scale)
 for(const p of [...state.mobs,...state.players]){
  c.fillStyle=p===me?'#76ffcc':p.hero==null?'#ff806c':'white'
  c.beginPath();c.arc(X(p.x),Y(p.y),p===me?7:4,0,Math.PI*2);c.fill()
 }
 c.font='bold 15px Malgun Gothic';c.textAlign='center'
 const labelW=Math.min(68,scale*(portGrid.dx-1))
 for(const [k,label] of ['GS25','누리분식'].entries()){
  const s=shops[6+k],u=X(s.x),v=Y(s.y)
  c.fillStyle=k?'#bc441f':'#007e97';c.fillRect(u-labelW/2,v-21,labelW,20)
  c.fillStyle='white';c.fillText(label,u,v-6,labelW-2)
 }
}

const hallArt=streetImage('hall.png'),works=streetImage('works.png'),cafeFront=streetImage('coffee-front.png')
function paintHall(W,H){
 storefronts=[]
 rect(0,0,W,H,'#101720')
 if(!hallArt.naturalWidth)return
 const sw=hallArt.naturalWidth,sh=hallArt.naturalHeight
 const col=Math.round((cam.x+1000)/27),row=Math.round(cam.z/32)
 for(let i=col-1;i<=col+1;i++)for(let j=row-1;j<=row+1;j++){
  const l=px(-1000+i*27-13.5),t=py(j*32-16),h=stepY*32
  if(l>=W||l+W<=0||t>=H||t+h<0)continue
  ink.save();ink.translate(l+(i&1?W:0),t+(j&1?h:0));ink.scale(i&1?-1:1,j&1?-1:1)
  ink.drawImage(hallArt,sw*.14,sh*.75,sw*.72,sh*.25,-.5,-.5,W+1,h+1)
  ink.restore()
 }
 rect(0,0,W,H,'#111b2990')
 const edge=Math.max(.14*H,py(-102))
 ink.drawImage(hallArt,0,0,sw,sh*.62,0,edge-H*.34,W,H*.34)
 rect(0,0,W,edge-H*.34,'#080d13')
 rect(0,0,Math.max(0,px(-1129)),H,'#080d13')
 rect(px(-871),0,W,H,'#080d13')
 if(py(102)<H){
  const t=py(102)
  ink.save()
  const wall=ink.createLinearGradient(0,t,0,t+stepY*12)
  wall.addColorStop(0,'#48525b');wall.addColorStop(.06,'#202935');wall.addColorStop(1,'#080d13')
  rect(0,t,W,H,wall)
  for(let i=-43;i<=43;i++){
   const x=px(-1000+i*3)
   rect(x,t,unit*.13,H,'#01060c80')
   rect(x+unit*.13,t,unit*.04,H,'#9bb6ca29')
  }
  ink.drawImage(hallArt,sw*.3,sh*.76,sw*.4,sh*.24,px(-1003),t,unit*6,stepY*6)
  const darken=ink.createLinearGradient(0,t,0,t+stepY*6)
  darken.addColorStop(0,'#10192530');darken.addColorStop(1,'#080d13')
  rect(px(-1003),t,unit*6,H,darken)
  ink.restore()
 }
 const cw=works.naturalWidth/2,ch=works.naturalHeight/2
 function machine(c,k,X,Y,w,h){
  if(cw)c.drawImage(works,k%2*cw,Math.floor(k/2)*ch,cw,ch,X,Y,w,h)
 }
 for(const {x,y,kind,column} of hallBlocks){
  const l=px(x),b=py(y+12),w=10*unit
  if(l>W||l+w<0||b<0||py(y-7)>H)continue
  const light=ink.createRadialGradient(l+w/2,b,0,l+w/2,b,w*.77)
  light.addColorStop(0,kind===4?'#f7a75699':kind===1?'#eda04152':'#669ac542')
  light.addColorStop(1,'#24334a00')
  rect(l-w/2,b-w,2*w,2*w,light)
  ink.save();ink.shadowBlur=20;ink.shadowColor='#000'
  ink.fillStyle='#04081075';ink.beginPath();ink.ellipse(l+w/2,b-stepY*2,w*.5,stepY*2,0,0,Math.PI*2);ink.fill();ink.restore()
  const part=building(x,y,x+10,y+12,kind===4?1:kind===1?6:3,(c,X,Y,w,h)=>{
   if(kind===4){
    if(cafeFront.naturalWidth)c.drawImage(cafeFront,X,Y,w,h)
   }else machine(c,kind,X,Y,w,h)
   if(column){
    const r=w*.086
    c.fillStyle='#161f28';c.fillRect(X,Y-h*.2,r,h*1.2)
    c.fillStyle='#566473';c.fillRect(X+r*.15,Y-h*.2,r*.55,h*1.2)
    c.fillStyle='#11161d';c.fillRect(X,Y+h*.75,r,h*.25)
    c.fillStyle='#d79939'
    for(let i=0;i<3;i++)c.fillRect(X,Y+h*(.76+i*.08),r,h*.032)
   }
  })
  if(kind===4&&part)storefronts.push({enter:8,p:shops[8],X:l+w/2,Y:part.top+part.h*.91,width:w*.47,height:part.h*.53})
 }
 if(cam.z>88){
  const opacity=Math.max(0,Math.min(1,(me.y-98)/5))
  if(opacity)building(-1004,102,-996,103,12,(c,X,Y,w,h)=>{
   c.save();c.globalAlpha*=opacity;machine(c,3,X,Y,w,h);c.restore()
  })
 }
}
function hallMap(canvas,large){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const s=large?Math.min(w/270,h/220):Math.min(w/75,h/46)
 const X=x=>w/2+(x-(large?-1000:me.x))*s,Y=y=>h/2+(y-(large?2:me.y))*s
 c.fillStyle='#0b141e';c.fillRect(0,0,w,h)
 c.fillStyle='#738493';c.fillRect(X(-1129),Y(-102),258*s,204*s)
 for(const b of hallBlocks){
  c.fillStyle=b.kind===4?'#00bb86':'#222c38';c.fillRect(X(b.x),Y(b.y),10*s,12*s)
 }
 c.fillStyle='#ffc870';c.fillRect(X(-1003),Y(102),6*s,4*s)
 c.textAlign='center';c.font='bold 13px Malgun Gothic';c.fillStyle='#fff'
 c.fillText('스타벅스',X(-992),Y(86))
 for(const p of [...state.mobs,...state.players]){
  c.fillStyle=p===me?'#86ffdc':p.hero==null?'#ff775f':'white'
  c.beginPath();c.arc(X(p.x),Y(p.y),p===me?5:3,0,Math.PI*2);c.fill()
 }
}

const parkSky=streetImage('park.png'),rides=streetImage('rides.png')
const parkShops=[streetImage('churros-front.png'),streetImage('lotteria-front.png')]
function paintPark(W,H){
 storefronts=[]
 rect(0,0,W,H,'#0d1929')
 if(!parkSky.naturalWidth)return
 const sw=parkSky.naturalWidth,sh=parkSky.naturalHeight
 const col=Math.round((cam.x+2000)/27),row=Math.round(cam.z/26)
 for(let i=col-1;i<=col+1;i++)for(let j=row-1;j<=row+1;j++){
  const x=px(-2000+i*27-13.5),y=py(j*26-13),h=stepY*26
  if(x>=W||x+W<0||y>H||y+h<0)continue
  ink.save()
  ink.translate(x+(i&1?W:0),y+(j&1?h:0))
  ink.scale(i&1?-1:1,j&1?-1:1)
  ink.drawImage(parkSky,0,sh*.64,sw,sh*.36,-.5,-.5,W+1,h+1)
  ink.restore()
 }
 rect(0,0,W,H,'#06101f66')
 const edge=Math.max(.26*H,py(-54))
 // In the north plaza, frame the wheel between the two HUD panels.
 const plaza=Math.max(0,Math.min(1,(-cam.z-24)/20))
 const skyH=H*.43+plaza*Math.max(0,edge-H*.43)
 const shift=W*.32*plaza
 const left=shift-W*.08-(cam.x+2000)*W*.001
 if(left>0)ink.drawImage(parkSky,sw*.76,0,sw*.24,sh*.627,0,edge-skyH,left+1,skyH)
 ink.drawImage(parkSky,0,0,sw,sh*.627,left,edge-skyH,W*1.16,skyH)
 const mist=ink.createLinearGradient(0,edge-40,0,edge+60)
 mist.addColorStop(0,'#5f8ebe00');mist.addColorStop(.4,'#5f8ebe52');mist.addColorStop(1,'#5f8ebe00')
 rect(0,edge-40,W,100,mist)
 rect(0,py(54),W,H,'#030b17b0')
 rect(0,0,Math.max(0,px(-2051)),H,'#030b17ba')
 rect(px(-1949),0,W,H,'#030b17ba')
 const cw=rides.naturalWidth/2,ch=rides.naturalHeight/2
 for(const {x,y,kind} of parkBlocks){
  const L=px(x),B=py(y+12),w=unit*10
  if(L>W||L+w<0||B<edge-20||py(y-6)>H)continue
  const light=ink.createRadialGradient(L+w/2,B,0,L+w/2,B,w*.62)
  light.addColorStop(0,kind===3?'#e1553066':'#ffc07350');light.addColorStop(1,'#ffbe5700')
  rect(L-w*.2,B,w*1.4,w*.65,light)
  ink.fillStyle='#030913aa';ink.beginPath();ink.ellipse(L+w/2,B-stepY*1.6,w*.52,stepY*2,0,0,7);ink.fill()
  if(kind>=5){
   const enter=kind+4,front=parkShops[kind-5]
   const part=building(x,y,x+10,y+12,1,(c,X,Y,w,h)=>{
    const roof=c.createLinearGradient(0,Y,0,Y+h*.22)
    roof.addColorStop(0,'#51627a');roof.addColorStop(1,'#1b263a')
    c.fillStyle=roof
    c.beginPath();c.moveTo(X,Y+h*.22);c.lineTo(X+w*.08,Y);c.lineTo(X+w*.92,Y);c.lineTo(X+w,Y+h*.22);c.fill()
    for(let i=1;i<10;i++){
     c.strokeStyle='#192737';c.beginPath();c.moveTo(X+w*(.08+i*.084),Y);c.lineTo(X+w*i/10,Y+h*.22);c.stroke()
    }
    if(front.naturalWidth)c.drawImage(front,19,10,1632,878,X,Y+h*.21,w,h*.79)
    c.fillStyle='#06173a32';c.fillRect(X,Y+h*.21,w,h*.79)
    c.fillStyle='#ffe6a614';c.fillRect(X,Y+h*.25,w,h*.16)
    const bx=X+w*(enter===9?.74:.26),by=Y+h*.75
    const size=Math.max(12,Math.min(18,w*.043)),bw=Math.min(w*.48,size*9)
    c.fillStyle=enter===9?'#59291a':'#831526'
    c.strokeStyle='#ffdb94';c.lineWidth=1.5
    c.beginPath();c.roundRect(bx-bw/2,by-size,bw,size*2,5);c.fill();c.stroke()
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Malgun Gothic'
    c.fillStyle='#fff1d1';c.fillText((enter===9?'츄러스':'롯데리아')+' 입장',bx,by,bw-6)
   })
   if(part)storefronts.push({enter,p:shops[enter],X:L+w/2,Y:part.top+part.h*.98,width:w*.49,height:part.h*.77})
   continue
  }
  building(x,y,x+10,y+12,[4,2,1,6,3][kind],(c,X,Y,width,height)=>{
   c.save()
   c.globalAlpha*=Math.min(1,Math.max(0,(B-edge+20)/70))
   if(kind===4){
    // The drained fountain in the old gardens.
    for(const [level,r] of [[.77,.48],[.71,.48],[.7,.42],[.52,.18],[.49,.18],[.32,.10]]){
     c.fillStyle=level===.7?'#152639':level===.77||level===.52?'#283443':'#687887'
     c.beginPath();c.ellipse(X+width/2,Y+height*level,width*r,height*r*.46,0,0,7);c.fill()
     if(level===.7){c.fillStyle='#444e58';c.fillRect(X+width*.46,Y+height*.32,width*.08,height*.4)}
    }
   }else if(cw)c.drawImage(rides,(kind%2)*cw,kind>=2?ch:0,cw,ch,X,Y,width,height)
   c.restore()
  })
 }
}
function parkMap(canvas,large){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const s=large?Math.min(w/115,h/122):Math.min(w/78,h/52)
 const X=x=>w/2+(x-(large?-2000:me.x))*s,Y=y=>h/2+(y-(large?0:me.y))*s
 c.fillStyle='#0b1627';c.fillRect(0,0,w,h)
 c.fillStyle='#657a8c';c.fillRect(X(-2051),Y(-54),102*s,108*s)
 c.textAlign='center';c.font='bold 14px Malgun Gothic'
 for(const b of parkBlocks){
  c.fillStyle=['#783d43','#664938','#244c54','#342942','#20374b','#b35d30','#bd223d'][b.kind]
  c.fillRect(X(b.x),Y(b.y),10*s,12*s)
  if(large){
   c.fillStyle='#f9e7c9'
   c.fillText(['회전목마','매표소','찻잔','유령의 집','분수','츄러스','롯데리아'][b.kind],X(b.x+5),Y(b.y+6)+5,9*s)
  }
 }
 if(!large){
  c.font='bold 21px Malgun Gothic'
  for(const id of [9,10]){
   const x=X(shops[id].x),y=Y(36)
   c.fillStyle=id===9?'#743917':'#9f1b30'
   c.fillRect(x-7.7*s,y-14,15.4*s,28)
   c.fillStyle='#fff4df';c.fillText(id===9?'츄러스':'롯데리아',x,y+7,14*s)
  }
 }
 c.fillStyle='#ffce80';c.fillText('관람차 광장',X(-2000),Y(-54))
 for(const p of [...state.mobs,...state.players]){
  c.fillStyle=p===me?'#81ffdf':p.hero==null?'#ff806d':'white'
  c.beginPath();c.arc(X(p.x),Y(p.y),p===me?6:3,0,Math.PI*2);c.fill()
 }
}

const coachArt=streetImage('train.png'),vendorArt=streetImage('vendor.png')
function visibleCars(fn){
 for(let i=0;i<rail.count;i++){
  const left=px(rail.start+i*rail.length),width=rail.length*unit
  if(left<innerWidth&&left+width>0)fn(i,left,width)
 }
}
function paintTrain(W,H){
 storefronts=[]
 rect(0,0,W,H,'#101824')
 visibleCars((i,x,w)=>{
  if(coachArt.naturalWidth){
   const sw=coachArt.naturalWidth,sh=coachArt.naturalHeight
   ink.drawImage(coachArt,0,0,sw,sh*.645,x,0,w+1,H*.55)
   ink.drawImage(coachArt,0,sh*.645,sw,sh*.355,x,H*.55,w+1,H*.45)
  }
  rect(x,0,w,H,['#24182b26','#132b4645','#4614172e','#13273152'][i%4])
  rect(x,H*.87,w,H*.13,'#040d1aaf')
  const mid=x+w/2
  rect(mid-52,H*.16,104,29,'#0b1b26')
  ink.fillStyle='#ffdc8e';ink.textAlign='center';ink.font='bold 16px Malgun Gothic'
  ink.fillText('0'+(i+1)+'  호차',mid,H*.16+20)
  for(const side of [x,x+w]){
   const end=side===x?i===0:i===rail.count-1
   const d=w*.035
   rect(side-d,0,d*2,end?H:H*.55,'#101821')
   for(let j=-3;j<=3;j++)rect(side+d*j/4,0,d*.10,H*.55,'#38404a')
   rect(side-d,H*.13,2*d,5,end?'#d34336':'#73ffe1')
   if(!end){
    rect(side-d,H*.55,d*2,H*.32,'#48515a')
    for(let j=-4;j<=4;j++)rect(side+d*j/5,H*.55,2,H*.32,'#252935')
   }
  }
 })
}
function trainLights(c,t,W,H){
 c.save()
 visibleCars((i,x,w)=>{
  c.save();c.beginPath()
  for(let k=0;k<5;k++)c.rect(x+w*(.044+.198*k),H*.291,w*.124,H*.052)
  c.clip()
  for(let k=0;k<7;k++){
   const u=(k*.173+t*.00024+i*.12)%1.15
   c.fillStyle=k%3?'#ffd98e95':'#b6e5ff85'
   c.fillRect(x+w*(1-u),H*(.306+.008*(k%4)),w*.018,2)
  }
  c.restore()
 })
 c.restore()
}
function drawVendor(p,u){
 const X=px(p.x),Y=py(p.y),h=u*1.98,w=h*(vendorArt.naturalWidth/vendorArt.naturalHeight||1)
 if(X<-w||X>innerWidth+w)return
 targets.push({p,X,Y,width:Math.max(w/2,36),height:h+24})
 g.save();g.translate(X,Y)
 g.fillStyle='#07101c66';g.beginPath();g.ellipse(0,0,w*.46,h*.052,0,0,7);g.fill()
 g.save();g.scale(p.dir,1)
 if(vendorArt.naturalWidth)g.drawImage(vendorArt,-w/2,-h,w,h)
 g.restore()
 label('이동 매점 · F',-h-9,'#ffda77')
 g.restore()
}
function trainMap(canvas,large){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,u=(w-12)/8
 c.fillStyle='#071421';c.fillRect(0,0,w,h)
 const y=h*.36,b=h*.28
 for(let i=0;i<8;i++){
  const x=6+i*u
  c.fillStyle=carNumber(me.x)===i+1?'#2f806f':'#354d63'
  c.fillRect(x+1,y,u-2,b)
  c.fillStyle='white';c.textAlign='center';c.font='bold '+Math.min(20,u*.39)+'px Malgun Gothic'
  c.fillText(large?(i+1)+'호차':i+1,x+u/2,y-10)
 }
 const X=p=>6+(p.x-rail.start)/rail.length*u
 for(const p of [...state.mobs,...state.players,trainVendor]){
  c.fillStyle=p.vendor?'#ffce62':p===me?'#82ffdf':'#ff7c73'
  c.beginPath();c.arc(X(p),y+b*(.5+p.y*.07),p.vendor||p===me?6:3,0,Math.PI*2);c.fill()
 }
 c.fillStyle='#ffdc8e';c.font='bold 19px Malgun Gothic'
 c.fillText('이동 매점  ·  '+carNumber(trainVendor.x)+'호차',w/2,y+b+28)
}

const hangang=streetImage('hangang.png'),twosomeFront=streetImage('twosome-front.png')
const districtArt={7:[streetImage('mall.png'),streetImage('mall-art.png')],8:[streetImage('factory.png'),streetImage('factory-art.png')]}
function paintDistrictScene(W,H){
 storefronts=[]
 const d=districtAt(cam.x),river=!d,mall=d?.id===7
 const [bg,art]=river?[hangang]:districtArt[d.id]
 rect(0,0,W,H,'#101928')
 if(!bg.naturalWidth)return
 const sw=bg.naturalWidth,sh=bg.naturalHeight,center=river?-4000:d.center
 const edge=river?py(-6):Math.max(H*.26,py(-d.ry))
 const cut=river?.62:mall?.69:.53
 const col=Math.round((cam.x-center)/27),row=Math.round(cam.z/28)
 for(let i=col-1;i<=col+1;i++)for(let j=row-1;j<=row+1;j++){
  const x=px(center+i*27-13.5),y=py(j*28-14),h=28*stepY
  if(x>=W||x+W<=0||y>=H||y+h<edge)continue
  ink.save();ink.translate(x+(i&1?W:0),y+(j&1?h:0));ink.scale(i&1?-1:1,j&1?-1:1)
  ink.drawImage(bg,0,sh*cut,sw,sh*(1-cut),-.5,-.5,W+1,h+1)
  ink.restore()
 }
 rect(0,0,W,H,mall?'#10233858':'#11172b40')
 const skyH=Math.max(edge,H*(river?.5:.41))
 ink.drawImage(bg,0,0,sw,sh*cut,-W*(.12+(cam.x-center)*.0011),edge-skyH,W*1.24,skyH)
 if(river){
  rect(0,py(6),W,H,'#09111f98')
  for(const id of [riverGS,twosomeShop]){
   const s=shops[id],gs=id===riverGS,img=gs?dockShops:twosomeFront
   if(!img.naturalWidth)continue
   const part=building(s.x-5.25,-19,s.x+5.25,-6,1,(c,X,Y,w,h)=>{
    c.drawImage(img,0,0,img.naturalWidth/(gs?2:1),img.naturalHeight,X,Y,w,h)
    c.fillStyle=gs?'#036477':'#741932';c.strokeStyle='#ffedc8'
    c.beginPath();c.roundRect(X+w*.26,Y+h*.71,w*.48,h*.135,5);c.fill();c.stroke()
    c.textAlign='center';c.font='bold 17px Malgun Gothic';c.fillStyle='white'
    c.fillText(gs?'GS25 입장':'투썸플레이스 입장',X+w*.5,Y+h*.802,w*.44)
   })
   if(part)storefronts.push({enter:id,p:s,X:part.left+part.w/2,Y:part.top+part.h*.96,width:part.w*.49,height:part.h*.72})
  }
  return
 }
 rect(0,py(d.ry),W,H,'#050c18ca')
 rect(0,0,Math.max(0,px(center-d.rx)),H,'#050c18ca')
 rect(px(center+d.rx),0,W,H,'#050c18ca')
 const cw=art.naturalWidth/2,ch=art.naturalHeight/2
 if(!cw)return
 for(const {x,y,kind} of d.blocks){
  const left=px(x),base=py(y+12),w=unit*10
  if(left+w<0||left>W||base<edge-25||py(y-8)>H)continue
  const opacity=Math.min(1,(base-edge+25)/80)
  ink.save();ink.globalAlpha=opacity*.55
  ink.fillStyle='#030713';ink.shadowColor='#030713';ink.shadowBlur=18
  ink.beginPath();ink.ellipse(left+w/2,base-1.2*stepY,w*.49,stepY*1.65,0,0,7);ink.fill();ink.restore()
  const rise=mall?[5,2,4,3][kind]:[4,4,2,7][kind]
  building(x,y,x+10,y+12,rise,(c,X,Y,width,h)=>{
   c.save();c.globalAlpha*=opacity
   if(mall&&kind===0&&x<center){c.translate(2*X+width,0);c.scale(-1,1)}
   c.drawImage(art,(kind%2)*cw+5,(kind>>1)*ch+5,cw-10,ch-10,X,Y,width,h)
   c.restore()
  })
 }
}
function districtMap(surface,large){
 const c=surface.getContext('2d'),w=surface.width,h=surface.height,d=districtAt(me.x)
 const center=d?d.center:-4000,rx=d?d.rx:96,ry=d?d.ry:6
 const s=d?(large?Math.min(w/(2*rx+12),h/(2*ry+12)):Math.min(w/85,h/54)):w/205
 const X=x=>w/2+(x-(large||!d?center:me.x))*s,Y=y=>h/2+(y-(large||!d?0:me.y))*s
 c.fillStyle='#101f31';c.fillRect(0,0,w,h)
 c.fillStyle='#8699a4';c.fillRect(X(center-rx),Y(-ry),2*rx*s,2*ry*s)
 c.textAlign='center';c.font='bold 14px Malgun Gothic'
 if(d)for(const b of d.blocks){
  c.fillStyle=['#38485d','#664736','#1c4440','#242936'][b.kind]
  c.fillRect(X(b.x),Y(b.y),10*s,12*s)
  if(large){c.fillStyle='#fff';c.fillText(d.names[b.kind],X(b.x+5),Y(b.y+6)+4,9*s)}
 }
 else{
  c.font='bold 18px Malgun Gothic'
  c.fillStyle='#75ffce';c.fillText('GS25',w/2-51,Y(-6)-12)
  c.fillStyle='#ffbcad';c.fillText('투썸',w/2+51,Y(-6)-12)
 }
 for(const p of [...state.mobs,...state.players]){
  c.fillStyle=p===me?'#63ffcd':'#ff785c'
  c.beginPath();c.arc(X(p.x),Y(p.y),p===me?6:3,0,Math.PI*2);c.fill()
 }
}
