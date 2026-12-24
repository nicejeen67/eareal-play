// The atlas has two rows of footfalls and one row per striking forepaw.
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
let atlas,paintedStage;
// Tint only the coat and crystal facets. Preserve bronze filigree, highlights and fur detail.
function sheet(stage){
 if(paintedStage===stage)return atlas;
 if(!source.naturalWidth)return null;
 atlas??=document.createElement('canvas');
 atlas.width=atlas.height=1024;
 const pen=atlas.getContext('2d',{willReadFrequently:true});
 pen.drawImage(source,0,0);
 const frame=pen.getImageData(0,0,1024,1024),p=frame.data;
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
 paintedStage=stage;
 return atlas;
}
const gait=[0,1,2,3,4,5,6,7];
const foot=[121,122,126,128,123,130,127,122,124,105,95,106,122,113,109,128];
const ground=[248,249,249,249,249,248,249,249,249,249,249,249,249,249,249,249];
export function drawBear(ctx,foe,stage,height,now,part,heading,walking,stopped){
 const img=sheet(stage);
 if(!img)return 0;
 const swing=foe.motion;
 let frame=3,reach=0;
 if(swing){
  const row=swing.paw===-1?12:8;
  // Claws reach the target on the same frame as the combat impact at 56%.
  frame=part<.07||part>.96?3:row+(part<.23?0:part<.49?1:part<.68?2:part<.88?3:0);
  reach=Math.max(0,1-Math.abs(part-.56)/.36)*height*.16;
 }else if(walking){
  frame=gait[Math.floor(now/74+(foe.bearPhase??=Math.abs(foe.x)%8))%8];
 }
 if(stopped)frame=foe.bearFrame??frame;
 else foe.bearFrame=frame;
 const scale=height/179;
 ctx.save();
 ctx.translate(foe.x,foe.y);
 ctx.save();
 ctx.scale(height*(frame<8 ? .67 : .48),height*.115);
 const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
 shadow.addColorStop(0,'#17131bab');shadow.addColorStop(.58,'#17131b59');shadow.addColorStop(1,'#17131b00');
 ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);
 ctx.restore();
 ctx.translate(reach*(swing?.dx??0),reach*(swing?.dy??0));
 ctx.scale(heading*scale,scale);
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(img,(frame%4)*256,(frame>>2)*256,256,256,-foot[frame],-ground[frame],256,256);
 ctx.restore();
 return frame<8?0:-height*(frame===8||frame===11||frame===15 ? .18 : .37);
}
