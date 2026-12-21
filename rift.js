// The sky is generated once. Each crossing gets its own fracture and star field.
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(t,a,b){
    const x=clamp((t-a)/(b-a));
    return x*x*(3-2*x);
}
function randomSource(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
let sky;
function cosmos(){
    if(sky)return sky;
    sky=document.createElement('canvas');
    const w=sky.width=640,h=sky.height=360,c=sky.getContext('2d');
    const random=randomSource(241);
    const grid=Float32Array.from({length:65536},random);
    function noise(x,y){
        let i=Math.floor(x),j=Math.floor(y);
        const dx=ease(x-i,0,1),dy=ease(y-j,0,1);
        const a=(i+j*256)&65535;
        return ((1-dx)*grid[a]+dx*grid[(a+1)&65535])*(1-dy)+
            ((1-dx)*grid[(a+256)&65535]+dx*grid[(a+257)&65535])*dy;
    }
    const img=c.createImageData(w,h),d=img.data;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
        const x=i/w,y=j/h;
        let dust=0;
        for(let f=1;f<=64;f*=2)dust+=(noise(x*6*f,y*4*f)-.5)/Math.pow(f,.62);
        const dist=y-.82+.65*x+.21*dust+.07*Math.sin(x*12);
        const band=Math.exp(-dist*dist*17),veil=Math.exp(-Math.abs(dist)*18);
        const glow=band*(.55+.44*Math.sin(dust*7)+.37*noise(x*48,y*42));
        const blue=.5+.5*Math.cos(8*x-3*y+3*dust);
        d[k]=5+glow*(107-78*blue)+veil*61;
        d[k+1]=8+glow*(16+67*blue)+veil*54;
        d[k+2]=25+glow*124+veil*91;d[k+3]=255;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<3300;i++){
        c.fillStyle='rgba(225,240,255,'+random()*.86+')';
        c.fillRect(random()*w,random()*h,.3+random()*.58,.6);
    }
    return sky;
}
function glow(c,x,y,r,color){
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent');
    c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
}
function cover(c,img,w,h){
    const scale=Math.max(w/img.width,h/img.height);
    const a=img.width*scale,b=img.height*scale;
    c.drawImage(img,-a/2,-b/2,a,b);
}
export async function showRift(stage,figure,map,drawRunner,playSound){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const layer=document.createElement('div'),canvas=document.createElement('canvas');
    layer.id='rift';layer.tabIndex=-1;
    const title=document.createElement('div'),skip=document.createElement('button');
    title.textContent=stage.number+'단계　·　'+stage.name;
    skip.textContent='건너뛰기　Esc';
    layer.append(canvas,title,skip);document.body.append(layer);layer.focus({preventScroll:true});
    let endSound;
    try{
        const c=canvas.getContext('2d'),scale=Math.min(1.5,devicePixelRatio,1750/innerWidth);
        const w=canvas.width=Math.round(innerWidth*scale),h=canvas.height=Math.round(innerHeight*scale);
        const rand=randomSource(stage.number+110),skyMap=cosmos();
        const stars=Array.from({length:540},()=>[rand()*Math.PI*2,rand(),rand()]);
        const cracks=Array.from({length:95},(_,i)=>[i/47-1,rand()-.5,rand()-.5]);
        const heroW=(figure.naturalWidth||figure.width)/(figure.naturalHeight||figure.height);
        function paint(t){
            const open=ease(t,.16,.54),rush=ease(t,.69,1),draw=ease(t,.05,.36);
            const fall=ease(t,.23,.82),span=Math.min(w*.34,h*.45);
            const aperture=open*span*.59+Math.pow(rush,2)*w*1.4;
            c.setTransform(1,0,0,1,w*.5,h*.48);
            cover(c,skyMap,w*(1+t*.19),h*(1+t*.19));
            c.save();c.globalCompositeOperation='lighter';
            glow(c,0,0,h*.74,'rgba(53,68,207,.45)');
            for(const [angle,r,z] of stars){
                const x=Math.cos(angle)*w*.78,y=Math.sin(angle)*h*.83;
                const radius=(r+.06*t+z*(.11*t+1.5*rush))%1;
                const tail=radius*(.001+.009*open+.14*rush)*z;
                c.strokeStyle=z>.85?'#ffe6af':'#caedff';c.globalAlpha=.35+.6*z;
                c.lineWidth=.55+z*1.5;c.beginPath();c.moveTo(x*radius,y*radius);
                c.lineTo(x*(radius-tail),y*(radius-tail));c.stroke();
                if(z>.97)glow(c,x*radius,y*radius,8,'#7ab5ff99');
            }
            c.restore();
            c.save();c.rotate(.15*(1-rush));
            const fissure=new Path2D(),height=h*(.49*draw+1.4*rush);
            for(const side of [1,-1]){
                for(let j=0;j<cracks.length;j++){
                    const [u,a,b]=cracks[side>0?j:cracks.length-1-j];
                    const curve=Math.pow(Math.max(0,1-Math.abs(u)),.66);
                    const fracture=(a*16+Math.sin(u*17+t*5)*6+Math.sin(u*6)*17)*draw;
                    const px=fracture+side*curve*(aperture*(1+b*.18)+draw*1.4);
                    if(!j&&side>0)fissure.moveTo(px,u*height);else fissure.lineTo(px,u*height);
                }
            }
            fissure.closePath();
            if(draw>0){
                c.save();c.clip(fissure);c.rotate(-.15*(1-rush));
                if(map?.naturalWidth)cover(c,map,w*(1.2-.2*rush),h*(1.2-.2*rush));
                else cover(c,skyMap,w*2,h*2);
                c.fillStyle='rgba(46,27,111,'+(.54*(1-rush))+')';c.fillRect(-w,-h,w*2,h*2);
                glow(c,0,0,span,'rgba(146,240,255,'+(.68*(1-rush))+')');c.restore();
                c.lineJoin='round';c.globalCompositeOperation='lighter';
                for(const [ink,size,blur] of [['#713cfe77',21,46],['#42cfffaa',8,24],['#fffde4',2.3,9]]){
                    c.shadowColor=ink;c.shadowBlur=blur*scale;c.strokeStyle=ink;
                    c.lineWidth=size*scale*draw;c.stroke(fissure);
                }
                c.shadowBlur=0;
                for(let i=0;i<54;i++){
                    const u=Math.sin(i*83),v=(i*.73+t*1.8)%1;
                    const radius=(i%2?1:-1)*(aperture*Math.pow(1-Math.abs(u),.66)+v*v*span*.55);
                    c.fillStyle='rgba(164,239,255,'+(1-v)*open+')';
                    c.beginPath();c.moveTo(radius,u*height);c.lineTo(radius+4,u*height-9);
                    c.lineTo(radius+7,u*height+4);c.fill();
                }
            }
            c.restore();
            if(fall<1&&heroW){
                const size=Math.min(w*.52,h*.48)*(1-fall*.96);
                c.save();c.translate(-span*.92*(1-fall),h*.19*(1-fall)-Math.sin(fall*Math.PI)*h*.11);
                c.rotate(.18*fall);c.globalAlpha=(1-ease(t,.70,.82))*ease(t,0,.12);
                c.shadowBlur=23;c.shadowColor='#92e4ff';
                c.translate(0,size*.5);
                if(!drawRunner(c,size,t,fall))c.drawImage(figure,-size*heroW/2,-size,size*heroW,size);
                c.restore();
            }
            title.style.opacity=ease(t,0,.16)*(1-ease(t,.65,.84));
            layer.style.opacity=1-ease(t,.88,1);
        }
        await new Promise((resolve,reject)=>{
            let frame;
            const finish=()=>{cancelAnimationFrame(frame);resolve();};
            skip.onclick=finish;
            layer.onkeydown=e=>{if(e.key==='Escape'||e.key===' ')finish();};
            const duration=2950,start=performance.now();
            endSound=playSound?.(stage.number,duration/1000);
            function run(now){
                try{
                    const t=clamp((now-start)/duration);
                    paint(t);
                    if(t>=1)finish();else frame=requestAnimationFrame(run);
                }catch(e){reject(e);}
            }
            frame=requestAnimationFrame(run);
        });
    }finally{layer.remove();endSound?.();}
}
