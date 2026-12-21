const {sin,cos,min,max,abs,floor}=Math,cl=x=>min(1,max(0,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,t)=>a+(b-a)*t;
let seed=1234;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
const n=Float32Array.from({length:65536},rnd);
function noise(x,y){
 const a=floor(x),b=floor(y),u=sm(x-a),v=sm(y-b),k=(a+b*256)&65535;
 return mix(mix(n[k],n[(k+1)&65535],u),mix(n[(k+256)&65535],n[(k+257)&65535],u),v)
}
function light(c,x,y,r,color,alpha,flat=1){
 if(alpha<=0)return;c.save();c.translate(x,y);c.scale(1,flat);c.globalCompositeOperation='lighter';c.globalAlpha=cl(alpha);
 const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
// Sample in preview coordinates, reusing one half-resolution texture for both jets.
const layer=document.createElement('canvas');layer.width=240;layer.height=100;
const l=layer.getContext('2d'),buf=l.createImageData(layer.width,layer.height);
const sparks=Array.from({length:170},()=>[rnd(),rnd(),rnd(),rnd()]);
function jet(c,x,y,tx,ty,t,heat,front,id){
 const len=Math.hypot(tx-x,ty-y),turn=Math.atan2(ty-y,tx-x),a=buf.data;a.fill(0);
 const time=t*16+id*61;
 for(let i=0;i<480;i+=2){
  let u=i/350;if(u>front+.17)break;
  const rad=6+u*(id?46:49),mid=100+(id?-19:12)*sin(Math.PI*min(1,u))+u*7*sin(u*12-time*1.5);
  for(let j=max(0,2*floor(mid/2-rad));j<min(200,mid+rad*2);j+=2){
   const q=i*.033-time,r=j*.045+id*23;
   const f=noise(q,r)*.54+noise(q*2.4,r*2.5)*.27+noise(q*5.6,r*5)*.14+noise(q*12,r*12)*.05;
   const d=abs(j-mid+(f-.5)*rad*1.8)/rad;
   const h=(1-d*.86+(f-.5)*1.65-u*.21-max(0,u-front+.16)*2.3)*heat;
   if(h<=0)continue;
   const k=(j/2*layer.width+i/2)*4;
   a[k]=155+420*h;a[k+1]=420*h-22;a[k+2]=460*h-205;a[k+3]=h*760*cl((1.335-u)*8)
  }
 }
 l.putImageData(buf,0,0);c.save();c.translate(x,y);c.rotate(turn);c.scale(len/350,1.75);c.drawImage(layer,0,-100,480,200);
 c.globalCompositeOperation='lighter';
 for(const [a,b,d,e] of sparks){
  const u=(a+t*(1.8+e))%1.25;if(u>front)continue;
  c.globalAlpha=heat*cl(u*6)*(1-u*.65);c.fillStyle=b>.5?'#ff9629':'#ffd989';
  c.fillRect(u*350,(b-.5)*(9+u*161)+sin(d*120+u*12)*u*15,2+e*8,1+d*1.4)
 }
 c.restore()
}
// Mouth coordinates in the 512px attack tiles, before facing and camera transforms.
const mouths=[[[128,224],[338,270]],[[121,246],[306,316]],[[136,182],[300,279]],[[87,268],[245,309]],[[39,410],[178,426]],[[130,220],[309,264]]];

export function dragonFire(c,foe,visual,h,frame,t){
    if(t<=.16||t>=1)return;
    const charge=sm((t-.16)/.27)*(1-sm((t-.75)/.08));
    const blast=sm((t-.455)/.07)*(1-sm((t-.73)/.10));
    const front=1.22*sm((t-.46)/.10);
    const burn=sm((t-.53)/.1)*(1-sm((t-.79)/.21));
    // Aim along the direction locked at wind-up, including vertical attacks.
    const flip=foe.face>0?-1:1;
    const tx=256+flip*(foe.motion.dx*foe.range-visual.x)*512/h;
    const ty=456+(foe.motion.dy*foe.range-visual.y)*512/h;
    c.save();
    c.scale(h/512,h/512);
    c.translate(-256,-512);
    light(c,tx,ty+55,300,'#ff4309',blast*.85,.28);
    for(let i=0;i<2;i++){
        const [x,y]=mouths[frame][i];
        light(c,x,y,60+charge*32,'#ff3908',charge*.74);
        const endX=tx+(i?1:-1)*26*foe.motion.dy;
        const endY=ty+(i?1:-1)*26*Math.abs(foe.motion.dx);
        if(blast>.01)jet(c,x,y,endX,endY,t,blast,front,i);
        light(c,x,y,30,'#ffba31',charge);
        light(c,x,y,13,'#fff6a1',charge);
    }
    if(burn>0){
        light(c,tx,ty,175,'#ff5009',burn*.78);
        c.globalCompositeOperation='lighter';
        for(const [a,b,d,e] of sparks){
            const u=(a+t*1.7)%1;
            c.globalAlpha=burn*(1-u);
            c.fillStyle=e>.4?'#ff7320':'#ffde68';
            c.fillRect(tx+160*(b-.5)-u*45,ty+75*(d-.5)-u*u*(90+130*e),1+3*d,2+6*d);
        }
    }
    c.restore();
}
