import {dragonFire} from './dragon-fire.js';
// The chamber is painted once, then cached by the same camera as other districts.
const tau=2*Math.PI;
function tools(c){
    const paint=(fill,line,width=1)=>{
        if(fill){c.fillStyle=fill;c.fill();}
        if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke();}
    };
    const path=(d,...args)=>{const p=new Path2D(d);if(args[0]){c.fillStyle=args[0];c.fill(p);}
        if(args[1]){c.strokeStyle=args[1];c.lineWidth=args[2]??1;c.stroke(p);}};
    const oval=(x,y,w,h,...args)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(...args);};
    const mirror=fn=>{for(const sign of [-1,1]){c.save();c.scale(sign,1);fn(sign);c.restore();}};
    const glow=(x,y,r,color)=>{
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color+'ac');g.addColorStop(1,color+'00');oval(x,y,r,r,g);
    };
    return {path,oval,mirror,glow};
}
export function chamber(stage){
    const canvas=document.createElement('canvas');
    canvas.width=3344;canvas.height=1882;
    const c=canvas.getContext('2d'),{path,oval,mirror,glow}=tools(c);
    const ink=stage.boss.color;
    c.scale(2,2);c.fillStyle='#090914';c.fillRect(0,0,1672,941);
    c.translate(836,488);
    glow(0,-118,366,ink);
    for(let i=-6;i<=6;i++){
        c.save();c.translate(i*54,0);
        path('M-26 -126V-215Q0 -251 26 -215V-126Z','#131322','#887569',2);
        path('M-19 -131V-209Q0 -237 19 -209V-131Z',ink+'48',ink+'aa');
        path('M0 -224V-143 M-19 -196H19 M0 -192L8 -181 0 -158 -8 -181Z','#15142a',ink,1.5);
        c.restore();
    }
    const floor=c.createLinearGradient(0,-150,0,160);
    floor.addColorStop(0,'#151524');floor.addColorStop(.4,'#433951');floor.addColorStop(1,'#201e30');
    path('M-230 -96L-163 -148H163L230 -96V96L163 148H-163L-230 96Z',floor,'#77614b',9);
    for(let i=-5;i<=5;i++)path('M'+(i*36)+' -135L'+(i*56)+' 140',null,'#100e1e68');
    for(let j=-4;j<=4;j++)c.fillRect(-208,j*30,416,1);
    c.save();c.scale(1,.67);
    for(const r of [177,172,155,152,120,70,63,25])oval(0,0,r,r,null,ink+'69',r===172?3:1);
    for(let k=0;k<48;k++){
        c.rotate(tau/48);
        path('M0 -170L4 -163 0 -157 -4 -163Z',k%4?ink+'4f':ink);
        if(k%4===0)path('M0 -149L16 -86 0 -39 -16 -86Z',ink+'10',ink+'63');
    }
    c.restore();
    for(const y of [-100,0,100])mirror(()=>{
        c.translate(y===0?230:204,y);
        oval(0,0,20,11,'#080714bb');
        path('M-16 0V-8L-10 -14V-51L-18 -61H18L10 -51V-14L16 -8V0Z','#30283e','#ba996a',2);
        path('M-4 -47H4V-17H-4Z',ink+'8a');
        glow(0,-74,44,ink);path('M0 -95L9 -75 0 -59 -9 -75Z',ink,'#fff9ce',1.5);
    });
    c.textAlign='center';c.fillStyle='#ffe6b0';c.font='bold 13px serif';
    c.fillText(stage.districtMaps[stage.boss.area].name,0,-153);
    return canvas;
}

// Decode only the current stage's monster. Keep the vector version for failed loads.
let currentForm,portrait,attack;
export const enemyImpact=.56;
const poseTimes=[0,.11,.27,.46,enemyImpact,.79];
const fireTimes=[0,.11,.27,.46,enemyImpact,.83];
// Jump heights and forward travel in the 448-unit animation preview.
const jump=[27,0,0,66,0,0,49,48,56,26];
const reach=[149,79,114,154,118,160,179,174,169,143];
function ease(t){
    t=Math.max(0,Math.min(1,t));
    return t*t*(3-2*t);
}
export function guardianTravel(form,t,h){
    const rush=ease((t-.33)/(enemyImpact-.33));
    return (reach[form-1]*(rush-ease((t-.68)/.32))-24*ease((t-.09)/.21)*(1-rush))*h/448;
}
export function loadGuardian(form){
    if(form===currentForm)return portrait;
    currentForm=form;
    portrait=new Image();
    portrait.decoding='async';
    portrait.src='./assets/guardians/beast-'+form+'.png';
    attack=new Image();
    attack.decoding='async';
    attack.src='./assets/guardians/attack-'+form+'.webp';
    return portrait;
}

export function guardian(c,foe,h,now,visual,part,hero,effectTime=now){
    const sprite=loadGuardian(foe.form);
    if(!sprite.complete||!sprite.naturalWidth)return fallbackGuardian(c,foe,h,now,visual,part,effectTime);
    const {oval,glow}=tools(c),ink=foe.color;
    const width=h*sprite.naturalWidth/sprite.naturalHeight;
    const x=foe.x+visual.x,y=foe.y+visual.y;
    const float=[2,4,9].includes(foe.form);
    const animated=foe.motion&&attack.complete&&attack.naturalWidth;
    const breath=animated&&foe.form===10;
    const rise=animated&&part>.24&&part<enemyImpact?
        jump[foe.form-1]*h/448*Math.sin(Math.PI*(part-.24)/(enemyImpact-.24)):0;
    const lift=(float?5+3*Math.sin(now*.004):!foe.motion&&foe.walking?3*Math.abs(Math.sin(now*.011)):0)+rise;
    visual.top=Math.min(0,visual.y-lift);
    const pulse=foe.motion?Math.sin(part*Math.PI):0;
    c.save();
    c.translate(x,y);
    c.save();c.scale(1,.25);
    glow(0,0,width*.61,ink);
    oval(0,0,width*.42,width*.36,'#080416bb',ink+'b0',1.6);
    c.restore();
    c.translate(0,-lift);
    // Fade the creature when it stands in front of the hero at melee range.
    if(hero&&hero.y<foe.y&&foe.y-hero.y<h&&Math.abs(hero.x-x)<width*.43)c.globalAlpha=.66;
    c.save();
    c.scale(foe.face>0?-1:1,1);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(effectTime<foe.flashUntil)c.filter='brightness(1.65) saturate(.72)';
    if(animated){
        const frame=(breath?fireTimes:poseTimes).findLastIndex(t=>part>=t);
        const tile=attack.naturalWidth/3;
        const trim=breath&&frame===4?12:0;
        c.drawImage(attack,frame%3*tile+trim,Math.floor(frame/3)*tile,tile-trim,tile,-h/2+h*trim/tile,-h,h*(1-trim/tile),h);
        if(breath){
            c.filter='none';
            dragonFire(c,foe,visual,h,frame,part);
        }
    }else c.drawImage(sprite,-width/2,-h,width,h);
    c.restore();
    // Orbiting embers brighten during the attack wind-up.
    for(let i=0;i<8;i++){
        const t=(now*.0005+i*.381)%1;
        const px=(i%2?1:-1)*width*(.39+.08*Math.sin(i*7+t*5)),py=-h*t*.84;
        c.save();c.globalAlpha*=Math.sin(t*Math.PI)*(.46+.5*pulse);
        glow(px,py,5+pulse*3,ink);oval(px,py,1,1.6,'#fff3dc');c.restore();
    }
    if(!breath&&foe.motion&&part>.42&&part<.84){
        const progress=(part-.42)/.42;
        c.translate(0,-h*.34);c.rotate(Math.atan2(foe.motion.dy,foe.motion.dx));
        c.globalAlpha*=Math.sin(progress*Math.PI);
        c.lineCap='round';c.shadowBlur=8;c.shadowColor=ink;
        for(const j of [-1,0,1]){
            const r=h*(.29+progress*.29)+j*7;
            c.beginPath();c.arc(0,0,r,-1.1+progress*.65,.28+progress*.73);
            c.lineWidth=j===0?3:1.4;c.strokeStyle=j===0?'#fff5d4':ink;c.stroke();
        }
    }
    c.restore();
}

function fallbackGuardian(c,foe,h,now,visual,part,effectTime=now){
    const {path,oval,mirror,glow}=tools(c),n=foe.form,a=foe.color;
    const dark='#110e21',gold='#eabc76',edge='#ffecbb',light='#ffffea';
    const beat=Math.sin(now*.005),swing=foe.motion?Math.sin(Math.PI*part):0;
    c.save();c.translate(foe.x+visual.x,foe.y+visual.y);c.scale(h/100,h/100);
    c.lineJoin='round';c.lineCap='round';
    oval(0,-2,36,8,'#080515a8');oval(0,-3,40,10,null,a+'8a',1.3);
    c.translate(0,-2+beat*2-swing*5);c.rotate(foe.face*swing*.13);
    const metal=c.createLinearGradient(-30,0,30,0);
    for(const [stop,color] of [[0,dark],[.24,a],[.45,'#453953'],[.8,'#201b32'],[1,a]])metal.addColorStop(stop,color);
    const shell=d=>path(d,metal,dark,2.6);
    const gem=(x,y,r)=>{glow(x,y,r*2,a);oval(x,y,r,r,a,edge,1);oval(x-r*.22,y-r*.24,r*.38,r*.48,light);};
    const eye=(x,y)=>{oval(x,y,6,4,dark);oval(x,y,4,2.2,a);oval(x,y,1,2,light);};
    glow(0,-49,57,a);
    if(n===1){ // Spore king
        mirror(()=>{
            path('M7 -43Q36 -31 27 -6L35 -2H6L0 -27Z','#d5ae7d',dark,2);
            path('M17 -39Q41 -33 39 -18',null,'#76404b',9);
            gem(39,-18,5);
        });
        path('M-23 -60Q-16 -27 0 -19Q22 -29 22 -60Z','#ffdfad',dark,2);
        oval(0,-44,17,12,dark);mirror(()=>{eye(8,-43);
            path('M2 -39L9 -37 6 -32Z',edge);
            path('M14 -17L31 -11 29 -8 13 -14Z','#6f3f36');
        });
        path('M-49 -56Q-26 -110 0 -95Q29 -106 49 -56Q4 -41 -49 -56Z','#ab3548',dark,2);
        oval(0,-56,49,5,'#ffb476',gold);
        for(let j=-4;j<=4;j++)path('M'+j*10+' -57l'+(-j*2)+' 5',null,'#b85738',1.3);
        path('M-36 -65Q-11 -74 6 -90Q-13 -100 -36 -65Z','#ffd28355');mirror(()=>{gem(19,-76,6);gem(36,-63,3);});
        path('M-11 -83L-14 -98 -5 -90 0 -101 6 -90 14 -98 11 -83Z',gold,dark);
    }else if(n===2||n===8){
        mirror(sign=>{
            for(let j=0;j<3;j++){
                const x=17+j*12,y=-8+Math.sin(now*.009+j+sign)*6;
                const d='M8 -54Q'+(x+12)+' -39 '+x+' '+y+'Q'+(x-8)+' -26 '+(x+9)+' -30';
                path(d,null,dark,12-j);path(d,null,n===2?a:'#654054',7-j);
            }
        });
        if(n===2){
            shell('M0 -94Q50 -86 26 -36L0 -19 -26 -36Q-48 -85 0 -94Z');
            mirror(()=>{path('M8 -69L42 -90 32 -54Z',a,dark,2);eye(12,-52);path('M2 -82L19 -68 4 -62Z','#173150',a);
                for(let i=0;i<3;i++)oval(18+i*12,-24-i,2,2,edge);});
            path('M-9 -42L0 -24 9 -42Z',gold,dark);
        }else{
            path('M-37 -16Q-26 -94 0 -99Q26 -94 37 -16L0 -33Z','#3d283e',gold,2);
            oval(0,-62,20,24,dark);path('M-15 -69L0 -75 15 -69 9 -51 0 -39 -9 -51Z','#e4d0aa');
            mirror(()=>{eye(7,-62);gem(29,-33,5);});
            path('M-6 -52L0 -57 6 -52 0 -47Z',dark);
        }
    }else if(n===3||n===6){
        if(n===3){
            path('M-13 -37C-80 -68 14 -126 29 -84',null,dark,16);
            path('M-13 -37C-80 -68 14 -126 29 -84',null,gold,11);
            path('M14 -90L37 -91 33 -65Z',a,dark,2);
        }else mirror(()=>{path('M12 -60V-90H28V-60Z','#77604c',gold,2);gem(20,-91,5);});
        mirror(()=>{
            for(let i=0;i<(n===3?3:1);i++){
                c.save();c.translate(i*9,-i*4);path('M8 -30L19 -24 23 -4 13 -3Z',gold,dark,2);c.restore();
            }
            c.translate(27,-40);c.rotate(.3*beat+swing*.9);
            if(n===3)path('M-9 1Q-8 -30 10 -22L3 -9 20 -16Q24 8 0 12Z','#db8139',dark,2);
            else {oval(8,3,15,18,metal,dark,2);gem(8,4,7);}
        });
        shell('M-29 -49L-15 -71H15L29 -49 18 -21 0 -13 -18 -21Z');
        if(n===3){
            mirror(()=>{eye(10,-52);path('M1 -48L21 -46 5 -36Z','#af531a',gold);
                path('M4 -36L13 -32 6 -21Z',edge,dark);
                });
            gem(0,-61,5);
        }else{
            oval(0,-46,19,15,dark,gold,2);gem(0,-46,10);
            for(const x of [-9,-3,3,9])path('M'+x+' -27v5',null,gold,2);
            mirror(()=>{oval(26,-78,4,4,dark,gold);path('M27 -45H46L44 -39H26Z',gold,dark);});
        }
    }else if(n===7||n===9){
        c.save();c.translate(0,-48);
        for(let j=0;j<3;j++){
            c.rotate(tau/3);c.save();c.rotate(now*.001);
            if(n===9)oval(0,0,49,18,null,gold,2);
            else path('M-31 -25L0 -49 31 -25 0 -33Z',metal,a,1.5);
            gem(0,n===9?-18:-42,5);c.restore();
        }
        c.rotate(-now*.001);
        if(n===7)shell('M-26 -15L0 -30 26 -15 26 15 0 30 -26 15Z');
        else oval(0,0,26,26,dark,a,2);
        oval(0,0,18,18,dark,gold,2);gem(0,0,10+swing*5);c.restore();
    }else{
        mirror(()=>{
            if(n===5)path('M8 -59Q55 -61 39 -99Q35 -76 16 -84L5 -81Z','#d2ecff',a,2);
            else{
                c.save();c.rotate(beat*.08);
                path(n===4?'M4 -16Q70 -50 43 -94Q25 -75 4 -64Z':'M8 -30L17 -85 57 -97 48 -35 36 -53 22 -27Z',metal,a,2);
                for(let j=0;j<3;j++){path('M9 -31L'+(22+j*10)+' -76',null,gold,1.4);if(n===4)gem(22+j*10,-74,5);}
                c.restore();
            }
            path('M4 -35L22 -26 28 -3 9 -6Z',metal,dark,2);
            if(n===5){
                oval(30,-39,12,21,metal,edge,2);
                path('M15 -52L22 -74 31 -64 43 -72 38 -50 26 -44Z','#74adcb',edge,1.5);
                path('M26 -44L31 -64 38 -50Z',a);
                path('M19 -31L41 -29 38 -21 22 -23Z',dark,edge);
            }
        });
        shell('M0 -81L26 -59 14 -18 0 -9 -14 -18 -26 -59Z');gem(0,-35,7);
        if(n===4){
            for(let j=-1;j<=1;j++){
                path('M0 -76L'+(j*12)+' -92',null,gold,2);gem(j*12,-92,4);
            }
            mirror(()=>{path('M2 -43L16 -47 11 -30 3 -24Z','#136353',gold);
                path('M4 -22L9 -20 12 -9Z',gold);});
        }
        if(n===10)mirror(()=>{
            path('M4 -41Q38 -50 22 -70L15 -90 34 -81 43 -57 26 -60 12 -37Z','#582442',a,2);
            path('M21 -79L36 -81 48 -66 39 -66 42 -57 29 -61Z','#60223b',gold);
            path('M30 -62L37 -61 33 -54Z',light);
            path('M15 -29L25 -17 40 -21 31 -13 37 -5 19 -9Z','#692649',a);
            path('M0 -75L10 -58 0 -40Z','#911846',gold);
            eye(30,-71);
        });
        else if(n===5){
            path('M-26 -65L-15 -85 0 -94 15 -85 26 -65 15 -48 0 -38 -15 -48Z','#254566',a,2);
            path('M-15 -85L0 -94 15 -85 0 -65Z',a,edge);
            mirror(()=>{eye(10,-61);path('M2 -55L18 -52 7 -26Z','#92cbe3',edge);});
            path('M-6 -50L0 -54 6 -50 0 -20Z',light);
        }else{mirror(()=>eye(9,-58));path('M-9 -51L0 -39 9 -51Z',gold,dark);}
    }
    if(effectTime<foe.flashUntil)glow(0,-48,42,'#ffffff');
    c.restore();
}
