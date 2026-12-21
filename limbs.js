// All rig coordinates are in units of one percent of standing height.
// Sample one unobstructed sleeve from the atlas, including its own glove.
// Each tuple is shoulder, elbow, wrist, fingertips, upper/forearm width.
import {drawGait} from './gait.js?v=grip2';
const samples={
 assault:[[11,21,14,36,16,49,16,56,6,5],[11,21,15,36,17,46,17,53,6.5,5.3],[10,22,13,34,15,45,15,53,7,5.5]],
 defense:[[13,20,17,34,19,48,19,55,8.7,6.7],[14,20,18,34,20,46,20,55,9,7.5],[14,22,18,36,20,46,20,54,10,7.8]],
 control:[[12,23,16,36,19,50,19,59,8,6.6],[13,24,17,37,18,47,18,54,8,7],[14,25,17,37,20,49,19,58,9,7]],
 rapid:[[-9,24,-11,36,-13,47,-14,53,5,4],[10,24,13,36,15,46,15,53,5.6,4.5],[10,24,13,36,15,46,15,53,6,4.5]],
 support:[[-10,22,-13,35,-16,46,-16,55,5.7,4.5],[10,24,13,36,16,46,16,54,6,5],[10,24,14,36,17,44,17,51,6,5]]
};
const cache=new WeakMap();
let wingArt;
export function setWingArt(file){wingArt=file;}
const scale=3;
function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=120*scale;canvas.height=104*scale;
    const c=canvas.getContext('2d');
    c.scale(scale,scale);c.translate(60,0);
    return c;
}
function stamp(c,canvas){c.drawImage(canvas,-60,0,120,104);}
function clip(c,pts){
    c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.clip();
}
function segment(sheet,x,y,x2,y2,width){
    const length=Math.hypot(x2-x,y2-y),angle=Math.atan2(y2-y,x2-x);
    const patch=document.createElement('canvas');
    patch.width=Math.ceil(width*scale);patch.height=Math.ceil((length+1)*scale);
    const c=patch.getContext('2d');
    c.scale(scale,scale);c.translate(width/2,.5);
    c.beginPath();c.roundRect(-width/2,-.5,width,length+1,width*.37);c.clip();
    c.rotate(Math.PI/2-angle);c.translate(-x,-y);stamp(c,sheet);
    return {patch,width,length};
}
function bone(c,part,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const len=Math.hypot(dx,dy);
    c.save();c.translate(...a);c.rotate(Math.atan2(dy,dx)-Math.PI/2);
    c.drawImage(part.patch,-part.width/2,-part.width*.32,part.width,len+part.width*.64);
    c.restore();
}
export function armBetween(c,rig,root,hand,bend,fold=1,elbow=null){
    const dx=hand[0]-root[0],dy=hand[1]-root[1],length=Math.max(.05,Math.hypot(dx,dy));
    const flex=Math.sqrt(Math.max(0,16.2**2-(length*.5)**2))*bend*fold;
    const joint=elbow??[root[0]+dx*.5-dy/length*flex,root[1]+dy*.5+dx/length*flex];
    bone(c,rig.upper,root,joint);
    bone(c,rig.lower,joint,hand);
    return Math.atan2(hand[1]-joint[1],hand[0]-joint[0]);
}
export function palm(c,rig,point,angle){
    const {patch,width,length}=rig.hand;
    c.save();c.translate(...point);c.rotate(angle-Math.PI/2);
    c.drawImage(patch,-width*.55,-length*.47,width*1.1,length);c.restore();
}
function stripArms(raw,role,dir,tier,file,stage){
    const c=layer(),heavy=role==='defense'||role==='control',slim=role==='rapid'||role==='support';
    const waist=(heavy?10:slim?6:7.7)*(dir===2?.87:1);
    const shoulder=heavy?14:slim?9:11;
    const cap=tier&&role==='control'?27:role==='support'&&tier?29:21;
    // Clip past the fingertips on both sides before widening to the legs.
    const hip=waist+1.1;
    const hem=heavy?58:55;
    const edge=s=>[[s*16,0],[s*16,13],[s*(shoulder+3),cap-2],
        [s*shoulder,cap],[s*waist,33],[s*(waist-.6),42],[s*hip,51],
        [s*(hip+2),hem],[s*(role==='rapid'&&tier===2?14:27),hem+12],[s*38,91],[s*48,103]];
    if(role==='rapid'&&tier===2){
        // Clean the near-white border of the high-level gait atlas.
        const cx=raw.getContext('2d'),pixels=cx.getImageData(0,0,raw.width,raw.height),rgba=pixels.data;
        for(let i=3;i<rgba.length;i+=4)rgba[i]=Math.max(0,(rgba[i]-135)*2.125);
        cx.putImageData(pixels,0,0);
    }
    c.save();clip(c,[...edge(-1),...edge(1).reverse()]);stamp(c,raw);c.restore();
    // Replace the belt area obscured by the old forearm with clean fabric.
    // Keep rear cape and hair on the back-facing views.
    if(dir<3){
        const w=file.width/file.height*100;
        const center=role==='rapid'?([0,0,1,2,2,3,4,5,6,2,0][stage]??0):0;
        const half=waist*.92;
        c.save();clip(c,[[-half,24],[half,24],[half*.93,40],[half+1,50],[-half-1,50],[-half*.93,40]]);
        c.scale(dir===2?.86:1,1);c.drawImage(file,-w/2-center,0,w,100);c.restore();
    }
    return c.canvas;
}
export function rigFor(file,role,stage,dir){
    let entry=cache.get(file);
    if(!entry){
        const tier=stage>=({assault:8,defense:7,control:7,rapid:6,support:8}[role])?2:
            stage>=(role==='defense'||role==='control'?3:2)?1:0;
        const front=layer();front.translate(0,100);
        if(!drawGait(front,{heading:0},{role},100,stage))return null;
        const [x,y,u,v,a,b,h,k,w,r]=samples[role][tier];
        entry={tier,frames:new Map(),upper:segment(front.canvas,x,y,u,v,w),
            lower:segment(front.canvas,u,v,a,b,r),hand:segment(front.canvas,a,b,h,k,r*1.12)};
        cache.set(file,entry);
    }
    if(!entry.frames.has(dir)){
        const raw=layer();raw.translate(0,100);
        drawGait(raw,{heading:dir},{role},100,stage);
        const torso=stripArms(raw.canvas,role,dir,entry.tier,file,stage);
        entry.frames.set(dir,{upper:entry.upper,lower:entry.lower,hand:entry.hand,torso});
    }
    return entry.frames.get(dir);
}
export function drawTorso(c,rig,file,role,stage,dir,walk=null){
    const w=file.width/file.height*100;
    if(role==='rapid'&&stage>=4&&wingArt?.width){
        // Trace the separated feather group on the left of the 8th outfit.
        for(const sign of [-1,1]){
            const span=.52+.093*(stage-4);
            c.save();c.translate(dir===2?-4:0,11);
            c.scale(sign*span*(dir===2?.82:1)/3.21,span/3.21);
            c.translate(-109,-20);
            clip(c,[[0,0],[89,0],[97,49],[95,95],[60,165],[38,245],[0,245]]);
            c.drawImage(wingArt,0,0);c.restore();
        }
    }
    if(role==='support'&&stage>1){
        c.save();
        c.translate(dir===2?-4:0,0);
        clip(c,[[-8,37],[6,42],[14,77],[8,87],[-18,83]]);
        c.drawImage(file,-w/2,0,w,100);c.restore();
    }
    if(role==='support'&&stage>=8){
        c.save();c.translate(0,27);c.scale([1,.78,.38,.78,1][dir],1);
        for(const radius of [27,28.5]){
            c.beginPath();c.arc(0,0,radius,0,2*Math.PI);
            c.strokeStyle=radius===27?'#99ffc3':'#e8bf70';c.lineWidth=1;c.stroke();
        }
        c.restore();
    }
    if(!walk){stamp(c,rig.torso);return;}
    // Keep the arms and shoulders isolated while playing the moving legs.
    c.save();c.beginPath();c.rect(-60,0,120,54);c.clip();stamp(c,rig.torso);c.restore();
    c.save();c.beginPath();c.rect(-60,53,120,55);c.clip();c.translate(0,100);
    if(!drawGait(c,{heading:dir,stride:walk.stride},{role,gait:walk.gait},100,stage)){
        c.translate(0,-100);stamp(c,rig.torso);
    }
    c.restore();
}
