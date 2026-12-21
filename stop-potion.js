export const throwDuration=440,burstDuration=960;
const tau=Math.PI*2;

function glow(c,radius,color){
    const light=c.createRadialGradient(0,0,0,0,0,radius);
    light.addColorStop(0,color);
    light.addColorStop(1,'rgba(34,151,255,0)');
    c.fillStyle=light;
    c.fillRect(-radius,-radius,2*radius,2*radius);
}

function flask(c,p,t){
    const arc=4*t*(1-t);
    c.translate(p.face*(p.height*.48*(1-t)+arc*11),-p.height*(1-t)-arc*(24+p.height*.45));
    c.rotate(p.face*(tau*t+.45));
    c.scale(1.25,1.25);
    glow(c,14,'#70fffede');
    c.fillStyle='#154076';c.strokeStyle='#dcfeff';c.lineWidth=.85;
    c.beginPath();c.moveTo(-1.6,-6);c.lineTo(-1.6,-3.6);
    c.arc(0,0,4,4.3,Math.PI*2+5.12,true);
    c.lineTo(1.6,-6);c.closePath();c.fill();c.stroke();
    c.fillStyle='#56f7ef';c.beginPath();c.arc(0,0,3.4,-.2,Math.PI+.2);c.fill();
    c.fillStyle='#ffe099';c.fillRect(-2,-7.5,4,2);
    c.fillStyle='white';c.beginPath();c.arc(-1.6,-1.5,.9,0,tau);c.fill();
}

function wave(c,r,t){
    const q=Math.min(1,t/.48),edge=r*(1-(1-q)**3);
    if(edge<=0)return;
    const fade=1-t;
    c.globalAlpha=fade;
    const halo=c.createRadialGradient(0,0,0,0,0,edge);
    halo.addColorStop(0,'#95fdff14');
    halo.addColorStop(.72,'#598aff11');
    halo.addColorStop(.96,'#34e6ff66');
    halo.addColorStop(1,'#efffffcb');
    c.fillStyle=halo;
    c.beginPath();c.arc(0,0,edge,0,tau);c.fill();
    c.strokeStyle='#b7ffff';c.lineWidth=1.3*fade+.4;c.stroke();
    c.strokeStyle='#91a8ff';c.lineWidth=.8;
    c.beginPath();c.arc(0,0,edge*.93,0,tau);c.stroke();
    // A rotating clock face leaves the centre clear for combat.
    c.save();c.rotate(.36*fade*fade);
    for(let i=0;i<60;i++){
        c.rotate(tau/60);
        const major=i%5===0;
        c.fillStyle=major?'#fff4bc':'#91faff';
        c.fillRect(major?-.8:-.4,-edge*.98,major?1.6:.8,edge*(major?.085:.03));
        if(major){
            c.beginPath();c.moveTo(0,-edge*.8);c.lineTo(-2,-edge*.86);
            c.lineTo(0,-edge*.89);c.lineTo(2,-edge*.86);c.fill();
        }
    }
    c.restore();
    c.globalAlpha=fade**4;
    glow(c,Math.min(90,r)*(.48+q),'#e9ffff');
    for(let i=0;i<16;i++){
        c.rotate(tau/16);
        const length=edge*(i%2?.48:.8);
        c.fillStyle='#97faff99';c.beginPath();c.moveTo(-2,0);
        c.lineTo(0,-length);c.lineTo(2,0);c.fill();
    }
}

function shards(c,t,r){
    for(let i=0;i<38;i++){
        const a=i*2.39996,u=Math.min(1,t*(1+i%7*.12));
        if(u===1)continue;
        const d=(i<16?24+i%5*7:r*(.45+i%6*.1))*(1-(1-u)**2);
        const lift=(i<16?28:12)*(1+i%4*.28)*4*u*(1-u);
        c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d-lift);
        c.globalAlpha=1-u*u;
        c.rotate(a+u*8);
        c.fillStyle=i%3?'#93faff':'#fff8d8';
        if(i<16){
            c.beginPath();c.moveTo(-1.6,1);c.lineTo(.8,-4);c.lineTo(1.6,2);c.fill();
        }else{
            const s=.4+Math.sin(Math.PI*u);
            c.fillRect(-s*2,-.45,s*4,.9);c.fillRect(-.45,-s*2,.9,s*4);
        }
        c.restore();
    }
}

export function drawStopPotion(c,p,age){
    c.save();c.translate(p.x,p.y);
    if(!p.broken)flask(c,p,Math.max(0,Math.min(1,age/throwDuration)));
    else{
        const t=Math.max(0,Math.min(1,(age-throwDuration)/burstDuration));
        c.globalCompositeOperation='lighter';
        wave(c,p.range,t);
        shards(c,t,p.range);
    }
    c.restore();
}
