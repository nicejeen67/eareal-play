const towers=new Image();
towers.src='./assets/portals.png';
const themes=[1,0,0,1,3,0,2,2,2,3];
const colors=['#ffda8c','#afffac','#82d5ff','#ffe6a0'];

// The middle of the threshold coincides with the route destination.
export function drawTower(c,gate,stage,now,label){
    const style=themes[stage-1],phase=now*.003+gate.x;
    const k=Math.min(1,gate.y/137);
    c.save();c.translate(gate.x,gate.y);c.scale(k,k);
    c.fillStyle='#0c122954';c.beginPath();c.ellipse(3,2,60,13,0,0,Math.PI*2);c.fill();
    if(towers.naturalWidth){
        c.drawImage(towers,style%2*627,Math.floor(style/2)*627,627,626,-70,-130,140,140);
    }
    c.save();
    c.lineWidth=1.1;c.strokeStyle='#aafff9';
    c.globalAlpha=.5+.23*Math.sin(phase);
    c.beginPath();c.ellipse(0,1,19+2*Math.cos(phase),4,0,0,Math.PI*2);c.stroke();
    c.translate(0,-18);c.rotate(phase);c.lineWidth=.65;
    for(let i=0;i<3;i++){
        c.rotate(Math.PI*2/3);
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(10,-10,20,7,0,14);c.stroke();
    }
    c.restore();
    if(label){
        c.font='bold 10px system-ui';c.textAlign='center';c.textBaseline='middle';
        const w=c.measureText(label).width+18;
        c.beginPath();c.roundRect(-w/2,12,w,18,6);
        c.fillStyle='#101627ed';c.fill();c.strokeStyle=colors[style];c.lineWidth=.85;c.stroke();
        c.fillStyle='#fff3d1';c.fillText(label,0,21);
    }
    c.restore();
}

const motes=['#ffd899','#acf47c','#ebfaff','#ffd175','#95daff','#ff8138','#6de2ff','#ffedb8'];
export function drawAtmosphere(c,g,now,width,height){
    const stage=g.stage.number;
    if(stage<3)return;
    const time=now/1000;
    c.save();
    if(stage===10&&(g.area===3||!g.area)){
        for(const x of [445,820,1220]){
            const base=x*g.scale,foot=(g.area?505:340)*g.scale;
            const beam=c.createLinearGradient(base-52,0,base+52,0);
            beam.addColorStop(0,'#6adfff00');beam.addColorStop(.46,'#87eaff40');
            beam.addColorStop(.5,'#fffeceaa');beam.addColorStop(.54,'#87eaff40');beam.addColorStop(1,'#6adfff00');
            c.globalAlpha=(g.area ? .62:.28)+.08*Math.sin(time+x);
            c.fillStyle=beam;c.fillRect(base-52,0,104,foot);
            c.beginPath();c.ellipse(base,foot,42,10,0,0,Math.PI*2);c.fill();
        }
    }
    c.translate(g.camera.x,g.camera.y);
    c.fillStyle=motes[stage-3];
    const falling=stage===5||stage===7;
    const count=stage===5?84:stage===9?14:38;
    for(let i=0;i<count;i++){
        const speed=1+(i%7)*.13;
        const x=((i*179.23+time*(stage===3?80:12)*speed+Math.sin(time+i)*8-g.camera.x*.2)%width+width)%width;
        const y=((i*87.44+time*(falling?stage===7?145:47:-20)*speed-g.camera.y*.2)%height+height)%height;
        c.globalAlpha=.22+.32*(.5+.5*Math.sin(i+time*2));
        c.beginPath();c.ellipse(x,y,speed*.7,stage===7?4:speed*.8,.2,0,Math.PI*2);c.fill();
    }
    c.restore();
}
