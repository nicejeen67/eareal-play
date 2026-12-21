// The original plaza stays at (0,0) so existing snapshots retain their coordinates.
const W=1672,H=941;
const themes=['','별빛','별바람','금빛 사구','비취','서리별','돌망치','네온','잿빛','성운','여명'];
const names=['달빛 천문대','비공정 부두','유리 온실','천상의 음악당'];
const colors=['','#224575','#105577','#a65728','#30634c','#5671a2','#715438','#473983','#754239','#394271','#496fa3'];
const serial=(x,y)=>String.fromCharCode(68+x)+(y+4);
const tileKind=(x,y)=>((x+2*y+(y<0?2:0))%4+4)%4;
export function sector(g){
    const x=Math.floor(g.hero.x/g.scale/W),y=Math.floor(g.hero.y/g.scale/H);
    const n=g.stage.number;
    return serial(x,y)+' · '+(!x&&!y?g.district.illustration.name:n===1?names[tileKind(x,y)]:themes[n]+' 외곽');
}
export function createField(stage){
    const n=stage.number;
    const page=Math.floor((n-2)/4);
    const files=n===1?['obs','harbor','garden','lyre']:n===10?['atlas2']:['atlas'+page,'alt'+page];
    const art=files.map(file=>{
        const image=new Image();
        image.src='./skyway/'+file+'.png';
        return image;
    });
    return {...stage.field,n,art,loaded:Promise.all(art.map(image=>image.decode()))};
}
function tile(c,d,x,y){
    const {art,n}=d.field;
    if(!x&&!y){c.drawImage(d.image,0,0,W,H);return;}
    const kind=tileKind(x,y),image=art[n===1?kind:n===10?0:((x+y)&1)];
    const split=n===1?1:2,index=n===1?0:n===10?kind:(n-2)%4;
    const w=image.naturalWidth/split,h=image.naturalHeight/split;
    c.save();
    if((x*x+3*y+x*y)&2){c.translate(W,0);c.scale(-1,1);}
    c.drawImage(image,index%2*w+2,Math.floor(index/2)*h+2,w-4,h-4,0,0,W,H);
    c.restore();
}
// Each original city has a closed perimeter. Continue its four roads with
// raised stone causeways using the paving from its own outdoor artwork.
function causeway(c,d,vertical,reverse,central){
    const {n,art}=d.field;
    const i=(n-2)%4,img=art[0],w=img.naturalWidth/2,h=img.naturalHeight/2;
    const length=vertical?(central&&n===2?350:218):(central&&n===2?525:474);
    const width=2*d.field.road[vertical?0:1]+8;
    c.save();c.translate(vertical?836:reverse?W:0,vertical?(reverse?H:0):450);
    if(vertical)c.rotate(reverse?-Math.PI/2:Math.PI/2);
    else if(reverse)c.rotate(Math.PI);
    const half=width/2;
    c.fillStyle='#15112055';c.fillRect(0,-half-8,length,width+19);
    const count=Math.ceil(length/75),step=length/count;
    for(let k=0;k<count;k++){
        c.save();c.translate(k*step,0);
        if(k%2){c.translate(step,0);c.scale(-1,1);}
        c.drawImage(img,(i%2+.074)*w,(Math.floor(i/2)+.427)*h,w*.144,h*.106,
            0,-half,step+1,width);
        c.restore();
    }
    for(let k=0;k<6;k++){
        c.fillStyle=k%2?'#fff1ca18':'#2b19170d';
        c.fillRect(0,-half+width*k/6,length,width/6);
        for(let a=0;a<length;a+=step){
            const x=a+(k%2)*step/2;
            c.strokeStyle='#28193256';c.lineWidth=.65;
            c.strokeRect(x,-half+width*k/6,Math.min(step,length-x),width/6);
        }
    }
    const shade=c.createLinearGradient(0,-half,0,half);
    for(const [at,tone] of [[0,'#170f2866'],[.18,'#14031a00'],[.8,'#fff6ce08'],[1,'#1a113954']])
        shade.addColorStop(at,tone);
    c.fillStyle=shade;c.fillRect(0,-half,length,width);
    for(const side of [-1,1]){
        c.save();c.scale(1,side);c.translate(0,half);
        c.fillStyle=colors[n];c.fillRect(0,-4,length,11);
        for(const y of [-4,-2,5,7]){
            c.fillStyle=y===-2?'#c79754':'#ffeab1';
            c.fillRect(0,y,length,1);
        }
        c.lineWidth=1;c.strokeStyle='#fbdc98';
        for(let k=0;k<count*3;k++){
            const x=k*step/3;
            c.beginPath();c.moveTo(x,2);c.lineTo(x+step/6,-1);c.lineTo(x+step/3,2);
            c.lineTo(x+step/6,5);c.closePath();c.stroke();
        }
        for(let k=0;k<=count;k++){
            c.save();c.translate(k*step,4);c.rotate(Math.PI/4);
            for(const [r,tint] of [[7,'#433044'],[6,'#ffdc98'],[4.6,colors[n]],[3,'#78ddfa'],[1.6,'#fffadc']]){
                c.fillStyle=tint;c.fillRect(-r,-r,2*r,2*r);
            }
            c.restore();
        }
        c.restore();
    }
    c.fillStyle='#ffe3a585';c.fillRect(length-2,-half,1,width);
    c.restore();
}
export function drawField(c,d,left,top,right,bottom,overview=false){
    const {radius:r,n}=d.field;
    for(let j=Math.max(-r,Math.floor(top/H));j<=Math.min(r,Math.floor(bottom/H));j++){
        for(let i=Math.max(-r,Math.floor(left/W));i<=Math.min(r,Math.floor(right/W));i++){
            c.save();c.translate(i*W,j*H);
            tile(c,d,i,j);
            if(n!==1&&d.field.road){
                for(const axis of [false,true])for(const side of [false,true])causeway(c,d,axis,side,!i&&!j);
            }
            // Each crossing has a narrow sill with a jewel at its midpoint.
            c.fillStyle='#26183752';
            c.fillRect(0,0,W,4);c.fillRect(0,0,4,H);
            if(!overview){
                const [rx,ry]=d.field.road??[72,47];
                for(const [x,y,angle,len] of [[0,450,0,ry+6],[W,450,0,ry+6],[836,0,Math.PI/2,rx+6],[836,H,Math.PI/2,rx+6]]){
                    c.save();c.translate(x,y);c.rotate(angle);
                    c.fillStyle=colors[n];c.fillRect(-4,-len,8,2*len);
                    c.fillStyle='#e8c68e';c.fillRect(-4,-len,1,2*len);c.fillRect(3,-len,1,2*len);
                    c.rotate(Math.PI/4);
                    for(const [r,tint] of [[10,'#866033'],[9,'#ffe4a5'],[7,colors[n]],[4,'#ffda8e'],[2,'#fff']]){
                        c.fillStyle=tint;c.fillRect(-r,-r,2*r,2*r);
                    }
                    c.restore();
                }
            }
            if(overview){
                c.fillStyle='#091936bb';c.fillRect(34,32,310,169);
                c.font='bold 123px system-ui';c.textAlign='center';c.fillStyle='#fff2cf';
                c.fillText(serial(i,j),189,163);
            }
            c.restore();
        }
    }
}
export function fieldOverview(c,d,width,height){
    const r=d.field.radius,size=2*r+1;
    c.save();c.scale(width/(W*size),height/(H*size));c.translate(r*W,r*H);
    drawField(c,d,-r*W,-r*H,(r+1)*W,(r+1)*H,true);
    c.restore();
}
