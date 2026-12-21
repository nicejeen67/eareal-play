// The two halves of the spiral pass behind and in front of the character.
const lights=new WeakMap();
const duration=1650;
const palettes={
    potion:['#ffad31','#ffe588','#fffce1'],
    magic:['#183dff','#189bff','#bceaff']
};

export function raiseLight(actor,kind='magic'){
    lights.set(actor,{start:performance.now(),colors:palettes[kind]});
}

export function drawRisingLight(c,actor,height,front){
    const light=lights.get(actor);
    if(!light)return;
    const t=(performance.now()-light.start)/duration;
    if(t>=1){lights.delete(actor);return;}
    const [base,edge,core]=light.colors;
    const intensity=Math.min(1,t*9,(1-t)*3);
    c.save();
    c.scale(height/100,height/100);
    c.globalCompositeOperation='source-over';
    if(!front){
        c.globalAlpha=intensity;
        const aura=c.createLinearGradient(0,5,0,-218);
        aura.addColorStop(0,edge+'cf');
        aura.addColorStop(.35,base+'a8');
        aura.addColorStop(1,base+'00');
        c.fillStyle=aura;
        for(let i=0;i<13;i++){
            const x=34*Math.sin(i*2.4+t*2);
            const h=(125+90*((i*7)%13)/13)*Math.min(1,t*4);
            c.beginPath();c.moveTo(x-5,0);c.lineTo(x*1.2,-h);c.lineTo(x+5,0);c.fill();
        }
        c.strokeStyle=edge;c.lineWidth=2;
        c.beginPath();c.ellipse(0,0,39,10,0,0,Math.PI*2);c.stroke();
    }
    for(let i=0;i<32;i++){
        const u=(t-i%8*.052)/.64;
        if(u<=0||u>=1)continue;
        const angle=i*2.4+u*4.6;
        if((Math.sin(angle)>0)!==front)continue;
        const r=32+6*Math.cos(i*7)+u*9;
        const x=r*Math.cos(angle),y=9*Math.sin(angle)-u*(198+14*(i%5));
        c.globalAlpha=intensity*Math.sin(Math.PI*u)**.55;
        const tail=c.createLinearGradient(x,y,x,y+34);
        tail.addColorStop(0,edge);tail.addColorStop(1,base+'00');
        c.strokeStyle=tail;c.lineWidth=i%3?1.4:2.6;
        c.beginPath();c.moveTo(x,y);
        c.quadraticCurveTo(x+9*Math.sin(angle),y+17,r*Math.cos(angle-.77),y+34);
        c.stroke();
        const size=i%3?2:4;
        c.globalCompositeOperation='lighter';
        c.fillStyle=core;c.beginPath();c.moveTo(x,y-2*size);
        c.lineTo(x+size,y);c.lineTo(x,y+2*size);c.lineTo(x-size,y);c.fill();
        c.globalCompositeOperation='source-over';
    }
    c.restore();
}
