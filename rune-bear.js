// Side steps and attacks use the original sheet. The other views use four footfalls per row.
const clans=[
 ['포자숲',[1.04,1.02,.9],[135,188,93]],
 ['해일',[.68,.91,1.12],[95,211,235]],
 ['태양석',[1.24,1.06,.78],[255,177,66]],
 ['비취운',[.78,.96,.87],[90,218,164]],
 ['빙하',[1.2,1.43,1.63],[166,225,255]],
 ['용광로',[.84,.67,.66],[255,100,39]],
 ['광자',[.85,.89,1.15],[146,163,255]],
 ['잿빛 성당',[.68,.74,.83],[173,218,196]],
 ['성운',[.83,.76,1.21],[199,134,255]],
 ['균열왕',[.87,.54,.62],[255,76,61]]
];
export const bearName=stage=>clans[stage-1][0]+' 룬곰';
const source=new Image();
source.src=new URL('./assets/rune-bear.webp',import.meta.url).href;
const turns=new Image();
turns.src=new URL('./assets/rune-walk.webp',import.meta.url).href;
const cache=new Map();
// Tint only the coat and crystal facets. Preserve bronze filigree, highlights and fur detail.
function sheet(stage,image){
 if(!image.naturalWidth)return null;
 const previous=cache.get(image);
 if(previous?.stage===stage)return previous.atlas;
 const atlas=previous?.atlas??document.createElement('canvas');
 atlas.width=image.naturalWidth;
 atlas.height=image.naturalHeight;
 const pen=atlas.getContext('2d',{willReadFrequently:true});
 pen.drawImage(image,0,0);
 const frame=pen.getImageData(0,0,atlas.width,atlas.height),p=frame.data;
 const [,coat,stone]=clans[stage-1];
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  const r=p[i],g=p[i+1],b=p[i+2],light=(r+2*g+b)/4;
  const gem=Math.min(1,Math.max(0,(Math.min(g,b)-r-2)/15));
  const bronze=Math.min(1,Math.max(0,(r-b-29)/31));
  const shade=(1-bronze)*Math.min(1,(255-light)/65);
  for(let k=0;k<3;k++){
   const fur=p[i+k]*(1+shade*(coat[k]-1));
   p[i+k]=fur*(1-gem)+stone[k]*light/155*gem;
  }
 }
 pen.putImageData(frame,0,0);
 cache.set(image,{stage,atlas});
 return atlas;
}
// Direction zero faces the camera. Positive headings turn toward screen right.
// Per-frame ground anchors prevent the feet from sliding as the stride changes.
const anchors=[
 [160,298],[471,288],[786,298],[1103,292],
 [151,612],[469,592],[786,603],[1098,585],
 [156,912],[483,910],[790,901],[1110,910],
 [156,1238],[472,1229],[784,1238],[1098,1227]
];
function drawTurn(ctx,img,index,height,flip){
 const row=index>>2,col=index%4;
 const x=Math.round(col*img.width/4),y=Math.round(row*img.height/4);
 const w=Math.round((col+1)*img.width/4)-x,h=Math.round((row+1)*img.height/4)-y;
 const [center,base]=anchors[index];
 const scale=height/[282,275,270,286][row];
 ctx.scale(flip?-scale:scale,scale);
 ctx.drawImage(img,x,y,w,h,x-center,y-base,w,h);
}
const foot=[121,122,126,128,123,130,127,122,124,105,95,106,122,113,109,128];
const ground=[248,249,249,249,249,248,249,249,249,249,249,249,249,249,249,249];
export function drawBear(ctx,foe,stage,height,now,part,heading,walking,stopped){
 const swing=foe.motion;
 const dir=foe.heading??heading*2;
 const axis=Math.abs(dir);
 const row=[0,1,-1,2,3][axis];
 const turn=!swing&&row>=0?sheet(stage,turns):null;
 const img=turn||sheet(stage,source);
 if(!img)return 0;
 const phase=Math.floor((foe.stride??0)/Math.max(1,height*.073))%8;
 let frame=3,reach=0;
 if(swing){
  const row=swing.paw===-1?12:8;
  // Claws reach the target on the same frame as the combat impact at 56%.
  frame=part<.07||part>.96?3:row+(part<.23?0:part<.49?1:part<.68?2:part<.88?3:0);
  reach=Math.max(0,1-Math.abs(part-.56)/.36)*height*.16;
 }else if(walking){
  frame=phase;
 }
 if(stopped)frame=foe.bearFrame??frame;
 else foe.bearFrame=frame;
 const scale=height/179;
 ctx.save();
 ctx.translate(foe.x,foe.y);
 ctx.save();
 const width=turn?(axis===0||axis===4 ? .36 : .5):(frame<8 ? .67 : .48);
 ctx.scale(height*width,height*.115);
 const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
 shadow.addColorStop(0,'#17131bab');shadow.addColorStop(.58,'#17131b59');shadow.addColorStop(1,'#17131b00');
 ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);
 ctx.restore();
 ctx.translate(reach*(swing?.dx??0),reach*(swing?.dy??0));
 ctx.imageSmoothingEnabled=true;
 if(turn){
  drawTurn(ctx,img,row*4+(frame>>1)%4,height,dir<0&&axis!==4);
 }else{
  ctx.scale((!swing&&axis===2?Math.sign(dir):heading)*scale,scale);
  ctx.drawImage(img,(frame%4)*256,(frame>>2)*256,256,256,-foot[frame],-ground[frame],256,256);
 }
 ctx.restore();
 return frame<8?0:-height*(frame===8||frame===11||frame===15 ? .18 : .37);
}
