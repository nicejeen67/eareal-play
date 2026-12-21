import {movingPalm} from './gait.js?v=grip2';
import {rigFor,drawTorso,armBetween,palm} from './limbs.js?v=grip2';
// Combat coordinates use a 100-unit figure, facing right, with feet at y=100.
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const pi=Math.PI;
const swings=['휘두르기','점프 내려베기','왼쪽 베기','오른쪽 베기','점프 올려베기'];
const families=['도끼','칼','지팡이','활','월륜'];
const legacy={g3w6:1,g3w7:0,g4w6:2,g4w7:4,g5w4:1};
export const weaponRow=(id,item)=>item?.atlasRow??legacy[id];
export const closeMoonRange=height=>height*.78;
import {texture,ordinaryTexture} from './weapon-art.js';
function drawOrdinary(c,id,hand,close){
    const tile=ordinaryTexture(id);
    if(!tile)return;
    const w=close?32:46;
    c.save();c.translate(...hand);c.scale(-1,1);
    c.rotate(-.18);
    c.drawImage(tile,-w*.78,-w*.54,w,w*tile.height/tile.width);c.restore();
}
// Palm centres in the cropped outfit, measured from top centre in % of height.
const palms={
    assault:[[16,50],[15,50],[15,50],[16,50],[16,50],[16,48],[17,48],[16,48],[16,48],[19,48]],
    defense:[[18,50],[18,50],[18,50],[18,50],[17,50],[17,47],[17,47],[17,47],[19,47],[20,47]],
    support:[[19,49],[16,49],[16,49],[17,49],[17,48],[17,48],[22,48],[22,49],[26,49],[23,49]],
    rapid:[[17,51],[15,51],[17,51],[17,51],[20,51],[23,50],[22,50],[22,50],[23,50],[21,50]],
    control:[[20,54],[19,53],[19,53],[19,53],[19,53],[18,53],[19,53],[19,53],[19,53],[20,53]]
};
// Local pixel coordinates in each 240px tile. The crescent is held by its inner rim.
const handles=[
    [[72,176],[80,166],[80,175],[76,174],[82,169]],
    [[71,185],[55,182],[45,188],[48,184],[46,187]],
    [[93,150],[76,158],[76,161],[74,164],[72,167]],
    [[88,103],[87,102],[83,102],[87,103],[89,104]],
    [[55,119],[47,119],[48,119],[66,119],[66,119]]
];
function relic(c,row,grade,size){
    const tile=texture(row,grade);
    const [x,y]=handles[row][grade-1];
    if(tile)c.drawImage(tile,-x*size/240,-y*size/240,size,size);
}
function grasp(c,role,stage){
    const heavy=role==='defense'||role==='control';
    const scale=heavy?1.18:(role==='rapid'||role==='support' ? .91:1);
    const leather=heavy?'#6e4731':role==='support'?'#315542':role==='rapid'?'#514267':'#384964';
    const trim=stage>=6||heavy?'#efbd75':'#bcd5ee';
    c.save();c.scale(scale,scale);c.rotate(-.22);
    c.strokeStyle='#191625';c.lineWidth=.2;
    const pad=(x,y,w,h,fill)=>{
        const light=c.createLinearGradient(x,y,x,y+h);
        light.addColorStop(0,trim);light.addColorStop(.32,fill);light.addColorStop(1,'#151524');
        c.fillStyle=light;c.beginPath();c.roundRect(x,y,w,h,h*.44);c.fill();c.stroke();
    };
    pad(-2.45,-2.65,4.7,5.6,leather);
    for(let i=0;i<4;i++){
        const y=i*1.26-2.4,w=4.1-i*.22;
        pad(-1.35,y,w,1.46,leather);
        c.fillStyle=trim;c.fillRect(.1,y+.19,w*.44,.27);
    }
    c.rotate(-.69);pad(-2,-2.4,4,1.84,leather);
    c.fillStyle=trim;c.fillRect(-1.45,-2.14,2.6,.35);c.restore();
}
function carry(c,id,item,point){
    const row=weaponRow(id,item);
    c.save();c.translate(...point);
    if(row===undefined)drawOrdinary(c,id,[0,0],id.endsWith('w4'));
    else{
        c.rotate([-.14,-.13,-.19,.48,.02][row]);
        relic(c,row,item.grade,[57,item.grade===1?48:56,63,58,42][row]);
    }
    c.restore();

}


// Flight follows the current battlefield, independent of tester costumes.
export function flightSeconds(stage){
    return stage>=2?3+(stage-2)*2:0;
}
// Positive canvas Y faces the viewer. Keep this direction throughout a swing.
export function attackView(hero,enemy){
    const dx=enemy.x-hero.x,dy=enemy.y-hero.y;
    return directions[(Math.round(Math.atan2(dx,dy)*4/pi)+8)%8];
}
export function weaponMotion(g,id,item,enemy,now,damage,running,moving,jump,height,targetHeight=height,role=null){
    const row=weaponRow(id,item);
    if(row===undefined){
        const close=id.endsWith('w4'),dx=enemy.x-g.hero.x,dy=enemy.y-g.hero.y;
        const gap=Math.max(1,Math.hypot(dx,dy));
        const lunge=close?Math.max(0,gap-height*.62)/gap:0;
        const color=['#ffab54','#a0d5ff','#9ce973','#ffd08b','#daaaff'][Number(id.at(-1))-1];
        ordinaryTexture(id);
        return {view:attackView(g.hero,enemy),heavy:role==='defense'||role==='control',weapon:true,ordinary:true,id,close,bolt:!close,release:.32,damage,height,
            enemy,face:dx<0?-1:1,start:now,hit:false,lungeX:dx*lunge,lungeY:dy*lunge,
            move:{name:item.name,length:close?440:470,impact:close ? .52:.66,color}};
    }
    const staff=row===2,bow=row===3,moon=row===4,shot=bow||moon||staff;
    const flying=bow&&!!g.flying;
    const archer=bow&&role==='rapid';
    const step=g.swingWeapon===id?g.swingStep:0;
    if(!shot){g.swingWeapon=id;g.swingStep=(step+1)%swings.length;}
    const air=flying?false:bow?(jump||(!archer&&!moving)):!shot&&(step===1||step===4);
    const name=flying?'비행 사격':staff?'방향 지정 시전':moon?'왕복 2연타':bow?(air?'점프 사격':!moving?'제자리 사격':running?'달리며 사격':'걸으며 사격'):swings[step];
    const dx=enemy.x-g.hero.x,dy=enemy.y-g.hero.y,gap=Math.hypot(dx,dy);
    const reach=height*(row===1&&item.grade===1 ? .68:1.05);
    const lunge=shot?0:Math.max(0,gap-reach)/Math.max(1,gap);
    const bolt=staff;
    // Measure aim relative to the casting hand in the mirrored sprite frame.
    const aimX=Math.abs(dx)*100/height-20,aimY=(dy-targetHeight*.55)*100/height+70;
    const aim=Math.atan2(aimY,Math.max(8,aimX));
    const castReach=Math.min(78,Math.max(18,Math.hypot(aimX,aimY)*.93));
    const release=moon ? .24:archer&&!flying ? .48:shot ? .38:.53;
    const length=moon?1000:archer&&!flying?730:shot?610:air?640:510;
    const impact=moon ? .42+Math.min(.08,gap/2400):shot?release+.18+Math.min(.28,gap/1000):.55;
    const motion={view:attackView(g.hero,enemy),heavy:role==='defense'||role==='control',weapon:true,row,grade:item.grade,step,air,bow,flying,archer,moving,stage:g.formStage,moon,returnImpact:moon?impact+.17:null,catchAt:moon ? .87:null,staff,aim,castReach,bolt,release,damage,height,
        face:dx<0?-1:1,enemy,start:now,hit:false,running,
        lungeX:dx*lunge,lungeY:dy*lunge,
        move:{name:families[row]+' · '+name,length,impact,color:item.color??'#ffdb92'}};
    if(moon&&role==='control'){
        motion.closeMoon=true;
        motion.move.name='월륜 · 근접 1회전';
        motion.move.impact=.31;
        motion.returnImpact=.80;
    }
    if(flying)aimFlyingBow(motion,g.hero,targetHeight);
    return motion;
}
function jumpArc(t){
    const u=clamp((t-.12)/.78);
    return 4*u*(1-u);
}
export function poseOffset(m,t){
    if(m.flying)return {x:0,y:0,lift:flightLift(m,t)};
    const air=m.air?jumpArc(t):0;
    const thrust=smooth((t-.12)/.41)*(1-smooth((t-.61)/.39));
    return {x:m.lungeX*thrust,y:m.lungeY*thrust,lift:m.height*air*(m.step===4 ? .77:.58)};
}
export function launchPoint(m,hero){
    const v=poseOffset(m,m.release),h=m.height;
    if(m.view&&!(m.flying&&(m.view==='left'||m.view==='right'))){
        const {tip,flip}=jointPose(m,m.release);
        if(tip)return {x:hero.x+flip*tip[0]*h/100,y:hero.y-v.lift+(tip[1]-100)*h/100};
    }
    if(m.flying)return {x:hero.x+m.face*h*(.12+.56*Math.cos(m.flightAim)),
        y:hero.y-v.lift+h*(-.42+.56*Math.sin(m.flightAim))};
    if(m.archer){
        const pose=archerPose(m,m.release,hero.stride??0);
        return {x:hero.x+m.face*h*.48,y:hero.y-v.lift+h*(pose.bob-81)/100};
    }
    if(m.moon)return {x:hero.x+m.face*h*.43,y:hero.y-h*.75};
    if(m.staff)return {x:hero.x+m.face*h*(20+m.castReach*Math.cos(m.aim))/100,
        y:hero.y+h*(-70+m.castReach*Math.sin(m.aim))/100};
    return {x:hero.x+v.x+m.face*h*(m.ordinary ? .5:m.bolt ? .95:.43),y:hero.y+v.y-v.lift-h*(m.bolt ? .65:.76)};
}
export function releaseShot(m,hero,targetHeight){
    // Use the same octant as the hands. Freeze both the ground target and
    // the projected flight at release, even while the archer keeps moving.
    const angle=directions.indexOf(m.view)*pi/4;
    const dx=Math.sin(angle),dy=Math.cos(angle);
    m.axis={dx,dy};
    m.origin=launchPoint(m,hero);
    if(m.closeMoon){
        m.center={x:hero.x,y:hero.y-m.height*.55};
        m.bearing=Math.atan2(m.enemy.y-hero.y,m.enemy.x-hero.x);
        m.contact=moonPoint(m,0);
        return;
    }
    m.targetAtRelease={x:m.enemy.x,y:m.enemy.y};
    const range=(m.enemy.x-m.origin.x)*dx+(m.enemy.y-targetHeight*.55-m.origin.y)*dy;
    const distance=Math.max(m.height*.12,range);
    m.contact={x:m.origin.x+dx*distance,y:m.origin.y+dy*distance};
}
export function onShotPath(m,targetHeight){
    if(m.moon||!m.contact)return true;
    // Collision is in ground coordinates, independent of launch height and the
    // hand offset. A target that walks away from the original path can dodge.
    const dx=m.contact.x-m.origin.x,dy=m.contact.y-m.origin.y;
    const x=m.enemy.x-m.targetAtRelease.x+dx,y=m.enemy.y-m.targetAtRelease.y+dy;
    const t=clamp((x*dx+y*dy)/(dx*dx+dy*dy||1));
    return Math.hypot((x-dx*t)/.32,(y-dy*t)/.46)<=targetHeight;
}
function line(c,x,y,x2,y2,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
}
function arrow(c,color){
    line(c,-48,0,0,0,'#38251f',3);
    line(c,-48,0,0,0,'#ffedbf',1.5);
    for(const side of [-1,1]){
        line(c,-38,0,-47,side*3,color,2.5);
        line(c,-7,side*3,0,0,color,2.6);
    }
}
function crescent(c,m,t,size){
    const tile=texture(4,m.grade);
    c.save();c.rotate(t*4*pi);
    c.shadowBlur=8;c.shadowColor=m.move.color;
    if(tile)c.drawImage(tile,-size/2,-size/2,size,size);
    else{c.beginPath();c.arc(0,0,size*.4,.6,5.7);c.strokeStyle=m.move.color;c.lineWidth=5;c.stroke();}
    c.restore();
}
function moonPoint(m,u){
    const a=m.bearing+2*pi*u*m.face,r=m.height*.55;
    return {x:m.center.x+r*Math.cos(a),y:m.center.y+r*Math.sin(a)};
}
export function drawFlight(c,m,now,targetHeight,front=true){
    if(!m?.origin||(m.hit&&!m.moon))return;
    const part=(now-m.start)/m.move.length;
    if(part<m.release||(m.moon&&part>=m.catchAt))return;
    const around=m.moon&&part>=m.move.impact&&part<m.returnImpact;
    const returning=m.moon&&part>=m.returnImpact;
    const start=returning?m.returnImpact:around?m.move.impact:m.release;
    const finish=returning?m.catchAt:around?m.returnImpact:m.move.impact;
    const t=clamp((part-start)/(finish-start));
    // Loop past the target and cross it again before flying back to the hand.
    const contact=m.contact??{x:m.enemy.x,y:m.enemy.y-targetHeight*.55};
    const {x,y}=returning?contact:m.origin,end=returning?m.origin:contact;
    const dx=end.x-x,dy=end.y-y;
    // Keep both passes on the throw axis. The crescent spins at the far end.
    const at=around&&m.closeMoon?u=>{
        const p=moonPoint(m,u);
        return [p.x,p.y];
    }:around?u=>{
        const advance=.13*m.height*Math.sin(pi*u);
        return [contact.x+m.axis.dx*advance,contact.y+m.axis.dy*advance];
    }:u=>[x+dx*u,y+dy*u];
    const [px,py]=at(t);
    if(m.closeMoon&&(py>=m.center.y)!==front)return;
    c.save();c.lineCap='round';
    for(let i=1;i<=8;i++){
        c.globalAlpha=.65*(1-i/9);
        line(c,...at(Math.max(0,t-i*.035)),...at(Math.max(0,t-(i-1)*.035)),m.move.color,m.height*(m.moon ? .09:.035));
    }
    c.globalAlpha=1;c.translate(px,py);
    if(m.moon)c.scale(m.face,1);
    else c.rotate(Math.atan2(dy,dx));
    c.scale(m.height/100,m.height/100);
    if(m.moon)crescent(c,m,t,43);
    else if(m.staff){
        c.shadowColor=m.move.color;c.shadowBlur=10;
        line(c,-32,0,-3,0,m.move.color,3.4);
        line(c,-32,0,0,0,'#ffffff',1.3);
        c.fillStyle='#e5fff9';c.strokeStyle=m.move.color;c.lineWidth=1.2;
        c.beginPath();c.moveTo(0,0);c.lineTo(-12,-5);c.lineTo(-9,0);c.lineTo(-12,5);c.closePath();c.fill();c.stroke();
    }
    else if(m.archer&&!m.flying)archerArrow(c,m.move.color);
    else if(m.bow)arrow(c,m.move.color);
    else{
        c.fillStyle='#f4fffa';c.shadowColor=m.move.color;c.shadowBlur=12;
        c.beginPath();c.ellipse(0,0,13,6,0,0,2*pi);c.fill();
    }
    c.restore();
}

// Segment coordinates on the standing character art. The near arm is sampled
// once per pose and mirrored for the far arm, keeping each costume's bracers.
function bodyPart(c,art,polygon){
    c.save();c.beginPath();
    for(const [x,y] of polygon)c.lineTo(x,y);
    c.closePath();c.clip();c.drawImage(art.file,-art.w/2-(art.offset??0),0,art.w,100);c.restore();
}
function bone(c,art,from,to,start,end,width){
    const dx=to[0]-from[0],dy=to[1]-from[1],ax=end[0]-start[0],ay=end[1]-start[1];
    const len=Math.hypot(dx,dy),base=Math.hypot(ax,ay);
    c.save();c.translate(...from);c.rotate(Math.atan2(dy,dx)-pi/2);
    line(c,0,0,0,len,art.trim,width*.68);
    c.scale(1,len/base);
    c.beginPath();c.roundRect(-width/2,-2,width,base+4,width*.4);c.clip();
    c.rotate(pi/2-Math.atan2(ay,ax));c.translate(-start[0],-start[1]);
    c.drawImage(art.file,-art.w/2-(art.offset??0),0,art.w,100);
    c.restore();
}
function arm(c,art,side,hand,bend){
    const {shoulder,thick}=art;
    const root=[side*shoulder,20];
    const dx=hand[0]-root[0],dy=hand[1]-root[1],len=Math.max(.01,Math.hypot(dx,dy));
    const rise=bend*Math.sqrt(Math.max(0,17**2-(len/2)**2));
    const joint=[root[0]+dx*.49-dy/len*rise,root[1]+dy*.49+dx/len*rise];
    bone(c,art,root,joint,[-shoulder,19],[-shoulder-3,34],thick);
    bone(c,art,joint,hand,[-shoulder-3,34],[-shoulder-5,50],thick*.94);
}
function fist(c,art,hand){
    c.fillStyle=art.trim;c.beginPath();c.arc(...hand,art.thick*.37,0,pi*2);c.fill();
    c.save();c.translate(...hand);c.translate(art.shoulder+5,-50);
    bodyPart(c,art,[[-art.shoulder-10,46],[-art.shoulder,46],[-art.shoulder,54],[-art.shoulder-10,54]]);
    c.restore();
}
function leg(c,art,side,thigh,shin){
    const hip=[side*6,48],knee=[side*8,72];
    c.save();c.translate(...hip);c.rotate(thigh);c.translate(-hip[0],-hip[1]);
    bodyPart(c,art,[[0,44],[side*(art.shoulder+1),44],[side*(art.shoulder+2),54],
        [side*21,59],[side*22,75],[0,75]]);
    c.translate(...knee);c.rotate(shin);c.translate(-knee[0],-knee[1]);
    bodyPart(c,art,[[0,69],[side*23,69],[side*24,100],[0,100]]);
    c.restore();
}

// The bow, arrow and drawing hand share a pivot below the forward shoulder.
function wingBeat(m,t){
    return Math.sin((m.start+t*m.move.length)*2*pi/530);
}
function flightLift(m,t){return m.height*(.54+.05*wingBeat(m,t))}
function wing(c,beat,far,grade){
    c.save();c.translate(5,46);
    c.rotate((far?.32:-.12)+beat*(far?.32:.41));
    c.scale(far?.82:1,far?.92:1);
    const bright=grade>=4?'#e2bcff':'#bcdfff',deep=grade>=4?'#7750bb':'#526fb9';
    // The outer primaries lag behind the shoulder on each downstroke.
    function feather(x,y,len,width,angle,inner){
        c.save();c.translate(x,y);c.rotate(angle);
        const flex=(inner?1:5)*(beat+.35);
        const ink=c.createLinearGradient(0,-width,0,width);
        ink.addColorStop(0,far?'#9580c8':deep);
        ink.addColorStop(.53,far?'#bcb2ea':bright);ink.addColorStop(1,'#fffafd');
        c.fillStyle=ink;c.strokeStyle=far?'#9c94d4':'#e9deff';c.lineWidth=.42;
        c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(-len*.12,-width*1.4,-len*.54,-width,-len,flex);
        c.bezierCurveTo(-len*.64,width*.86+flex,-len*.24,width,0,0);
        c.fill();c.stroke();
        c.strokeStyle='#fff9';c.beginPath();c.moveTo(0,0);
        c.quadraticCurveTo(-len*.35,-1,-len*.86,flex*.86);c.stroke();c.restore();
    }
    for(let i=0;i<10;i++){
        const u=i/9;
        feather(-4-27*u,-5-35*u,44+8*Math.sin(u*pi)-12*u,6.8,.08+u*.45+beat*.09,false);
    }
    for(let i=0;i<8;i++)feather(-3-i*3,-2-i*5,28-i*.55,6,.13+i*.075,true);
    for(let i=0;i<6;i++)feather(-i*3.9,-i*6,19,5,.45+i*.08,true);
    c.strokeStyle='#ffdf97';c.lineWidth=1.6;c.beginPath();c.moveTo(0,1);
    c.bezierCurveTo(-6,-9,-10,-41,-39,-46);c.stroke();
    c.fillStyle='#fff4ae';c.beginPath();c.arc(-5,-9,2.7,0,pi*2);c.fill();c.restore();
}
function drawFlyingArcher(c,art,m,t){
    const beat=wingBeat(m,t),pull=smooth(t/.32)*(1-smooth((t-.36)/.06));
    const angle=m.flightAim;
    wing(c,beat,true,m.grade);
    // Rotate about the pelvis, keeping the boots behind the body and head up.
    c.save();c.translate(-14,54);c.rotate(pi/2-.07+beat*.045);c.translate(0,-48);
    leg(c,art,-1,.13,-.28+.1*beat);
    leg(c,art,1,-.13,.32+.13*beat);
    bodyPart(c,art,[[-10,16],[10,16],[9,36],[12,56],[-12,56],[-9,35]]);
    c.restore();
    wing(c,beat,false,m.grade);
    c.save();c.translate(24,47);c.rotate(.23+angle*.2);c.translate(0,-11);
    bodyPart(c,art,[[-13,0],[13,0],[11,15],[6,22],[-8,22],[-12,14]]);c.restore();
    c.save();c.translate(12,58);c.rotate(angle);
    const grip=[34,0],nock=[18-20*pull,0],elbow=[-11-6*pull,10];
    bone(c,art,[0,0],grip,[-9,19],[-14,50],8);
    bone(c,art,[-2,-4],elbow,[-9,19],[-12,34],9);
    bone(c,art,elbow,nock,[-12,34],[-14,50],8);
    drawBow(c,m,t,grip,nock);fist(c,art,grip);fist(c,art,nock);
    c.restore();
}
export function aimFlyingBow(m,hero,targetHeight){
    const x=m.enemy.x-hero.x;
    m.face=x<0?-1:1;
    const y=m.enemy.y-targetHeight*.55-hero.y+flightLift(m,m.release)+.42*m.height;
    m.flightAim=m.view==='right'||m.view==='left'?0:Math.atan2(y,Math.max(.32*m.height,Math.abs(x)-.12*m.height));
}
export function flyingIdle(item,height,now,face){
    return {flying:true,bow:true,face,grade:item.grade,height,start:now,release:.38,
        flightAim:.22,move:{length:0,impact:.8,color:item.color??'#ffdb92'}};
}
function drawBow(c,m,t,hand,pull){
    const color=m.move.color;
    c.save();c.translate(...hand);
    const draw=smooth(t/.32)*(1-smooth((t-.34)/.06));
    const end=-9-6*draw;
    for(const side of [-1,1]){
        for(const [width,ink] of [[6,'#462d2b'],[3.6,m.grade>2?'#ffcc68':'#bd8658'],[1,'#fff6c7']]){
            c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(0,0);
            c.bezierCurveTo(9,side*20,end-8,side*27,end,side*40);c.stroke();
        }
        if(m.grade>1){
            c.save();c.scale(1,side);
            for(let i=0;i<m.grade-1;i++){
                c.fillStyle=i%2?'#ffe9ad':color;c.beginPath();
                c.moveTo(-2,6+i*3);c.quadraticCurveTo(7,12+i*3,8-i*3,21+i*4);
                c.quadraticCurveTo(1-i*3,16+i*4,-2,6+i*3);c.fill();
            }
            c.fillStyle='#fff9c8';c.shadowBlur=4;c.shadowColor=color;
            c.beginPath();c.ellipse(2,9,2,4,0,0,pi*2);c.fill();c.restore();
        }
        line(c,end,side*40,pull[0]-hand[0],pull[1]-hand[1],'#ffeac5',1);
    }
    if(t<m.release){c.translate(pull[0]-hand[0]+48,pull[1]-hand[1]);arrow(c,color);}
    c.restore();
}
function castPose(m,t){
    const extend=smooth(t/m.release)*(1-smooth((t-.74)/.26));
    return {extend,hand:[mix(12,20,extend),mix(42,30,extend)],angle:mix(-1.18,m.aim,extend)};
}
function drawStaff(c,m,t,pose){
    c.save();c.translate(...pose.hand);c.rotate(pose.angle);
    c.save();c.scale(mix(1,m.castReach/78,pose.extend),1);c.rotate(pi/4);
    relic(c,2,m.grade,90);
    c.restore();
    const glow=smooth(t/.34)*(1-smooth((t-.56)/.29));
    c.globalAlpha=glow;c.shadowBlur=12;c.shadowColor=m.move.color;
    c.strokeStyle=m.move.color;c.lineWidth=1.2;
    c.beginPath();c.arc(m.castReach,0,7+5*glow,0,pi*2);c.stroke();
    c.fillStyle='#fcfff1';c.beginPath();c.arc(m.castReach,0,5,0,pi*2);c.fill();c.restore();
}
function swing(t,step){
    const slash=smooth((t-.25)/.46),returning=smooth((t-.74)/.26),load=smooth(t/.22);
    const a=[-2.35,-2.05,-1.16,1.05,1.48][step],b=[1.06,1.28,.58,-.60,-1.1][step];
    const angle=mix(mix(-1.1,mix(a,b,slash),load),-.8,returning);
    const across=step===2||step===3;
    const turn=across?Math.sin((slash-.5)*pi)*(step===2?1:-1):0;
    return {angle,hand:[-5+26*Math.cos(angle*.83),25+22*Math.sin(angle*.83)+turn*4],
        scale:across?1-.32*Math.abs(turn):1};
}
function drawSwing(c,m,t,pose){
    const size=m.row===1&&m.grade===1?60:80;
    const radius=size*.92;
    if(t>.25&&t<.85){
        c.save();c.globalCompositeOperation='lighter';
        for(let i=0;i<10;i++){
            const a=swing(t-i*.014,m.step),b=swing(t-(i+1)*.014,m.step);
            const tip=(p,r)=>[p.hand[0]+r*Math.cos(p.angle)*p.scale,p.hand[1]+r*Math.sin(p.angle)];
            c.globalAlpha=.42*(1-i/10)*(1-smooth((t-.68)/.16));c.fillStyle=m.move.color;
            c.beginPath();c.moveTo(...tip(a,radius));c.lineTo(...tip(b,radius));
            c.lineTo(...tip(b,radius*.52));c.lineTo(...tip(a,radius*.52));c.closePath();c.fill();
            line(c,...tip(a,radius),...tip(b,radius),'#fffde6',2.8);
        }
        c.restore();
    }
    c.save();c.translate(...pose.hand);c.scale(pose.scale,1);c.rotate(pose.angle+pi/4);
    relic(c,m.row,m.grade,size);

    c.restore();
}

// Angles in degrees: kicking thigh, knee flexion, supporting thigh and knee,
// torso lean, near glove X/Y, far glove X/Y, pelvis yaw. Frame 3 is contact.
const guard=[0,0,0,0,0,1,22,20,19,0];
const dip=[-36,65,-25,47,-6,0,18,21,23,0];
const spin=[-66,101,-9,17,11,-20,33,20,31,165];
const sequences={
    front:[guard,[-35,70,1,0,-4,1,16,20,15,0],[-92,110,0,0,-9,0,17,19,16,0],
        [-97,2,0,0,-12,2,18,24,18,0],[-83,105,1,0,-8,0,17,20,18,0],guard],
    round:[guard,[-40,70,-3,5,-8,0,19,19,16,20],[-106,124,-5,8,-29,-8,21,21,21,55],
        [-139,2,0,0,-45,-13,29,18,19,12],[-99,107,0,0,-27,-3,24,18,22,-26],guard],
    side:[guard,[-31,63,-8,13,-7,3,16,19,20,-12],[-114,133,-4,7,-31,-5,18,18,23,-43],
        [-127,0,0,0,-57,-3,25,26,25,-16],[-104,129,-2,4,-34,-4,17,19,22,-34],guard],
    flying:[guard,dip,[-100,125,-75,132,-22,-8,24,21,17,40],
        [-97,2,-54,125,-48,-35,33,36,24,12],[-86,111,-42,91,-20,-9,24,24,25,0],guard],
    spin:[guard,[-24,51,0,0,-5,-10,21,24,26,67],spin,
        [-115,3,0,0,-36,-26,38,17,21,321],[-58,73,-6,9,-14,-17,26,24,19,350],[...guard.slice(0,9),360]],
    jumpSpin:[guard,dip,[-87,107,-30,69,8,-22,32,22,28,170],
        [-123,3,-15,36,-27,-7,21,23,20,333],[-65,105,-31,74,-13,-15,28,23,19,358],[...guard.slice(0,9),360]]
};
export function kickPose(move,t){
    const peak=move.impact,frames=sequences[move.kick];
    const timeline=[0,.16,peak-.18,peak,peak+.17,1];
    const segment=Math.min(4,timeline.filter(at=>at<=t).length-1);
    const f=smooth((t-timeline[segment])/(timeline[segment+1]-timeline[segment]));
    const values=frames[segment].map((v,i)=>mix(v,frames[segment+1][i],f));
    const [thigh,knee,support,bend,lean,nx,ny,fx,fy,yaw]=values;
    const angle=pi/180;
    const u=clamp((t-.17)/.69);
    const lift=move.lift?4*u*(1-u)*move.lift:0;
    const compression=move.lift?8*(Math.sin(pi*clamp(t/.24))**2+Math.sin(pi*clamp((t-.82)/.18))**2):0;
    return {thigh:thigh*angle,knee:knee*angle,support:support*angle,bend:bend*angle,
        lean:lean*angle,yaw:yaw*angle,near:[nx,ny],far:[fx,fy],lift:lift-compression};
}

// Body centres differ because later costumes include asymmetric wings.
const archerCenters=[0,5,4,4,4,4,11,11,10,8,6];
function archerCycle(stride,height,running){
    return 2*pi*stride/(height*(running?1.65:1.14));
}
function archerPose(m,t,stride){
    const cycle=archerCycle(stride,m.height,m.running);
    const moving=m.moving&&!m.air;
    const swing=moving?Math.sin(cycle):0;
    const pace=m.running?1:.56;
    const raise=m.carry?0:smooth(t/.34)*(1-smooth((t-.68)/.32));
    const draw=m.carry?0:smooth((t-.19)/.245)*(1-smooth((t-m.release)/.045));
    const recoil=m.carry?0:smooth((t-m.release)/.05)*(1-smooth((t-.62)/.29));
    // The far (left) hand carries the bow. The visible right arm swings freely.
    const grip=[mix(11-pace*swing*4,39,raise),mix(49-pace*Math.abs(swing)*3,20,raise)];
    const pitch=mix(-1.29+.10*swing,.025*recoil,raise);
    const bob=moving?(m.running?3+4*Math.cos(cycle*2):2.3-2.2*Math.cos(cycle*2)):0;
    return {cycle,swing,raise,draw,recoil,grip,pitch,bob};
}
function archerArrow(c,color){
    line(c,-48,0,-2,0,'#342336',1.7);
    line(c,-48,0,-2,0,'#fff4c9',.78);
    c.fillStyle=color;
    for(const sign of [1,-1]){
        c.beginPath();c.moveTo(-46,0);c.lineTo(-47,sign*1.8);
        c.lineTo(-42,sign*1.55);c.lineTo(-39,0);c.fill();
    }
    c.fillStyle='#fff4c9';c.strokeStyle='#705035';c.lineWidth=.36;
    c.beginPath();c.moveTo(0,0);c.lineTo(-5,-1.9);c.lineTo(-4,0);c.lineTo(-5,1.9);
    c.closePath();c.fill();c.stroke();
}
function glove(c,p,grade){
    c.save();c.translate(...p);c.rotate(.13);
    c.fillStyle=grade>=4?'#493e66':'#554f60';c.strokeStyle='#d1bfad';c.lineWidth=.52;
    c.beginPath();c.roundRect(-2.1,-2.7,4.6,5.5,1.6);c.fill();c.stroke();
    for(let n=-1;n<=1;n++)line(c,.3,n,2.3,n,'#bfac8d',.48);
    c.restore();
}
function groundBow(c,m,p,t){
    const {grip,pitch,draw}=p;
    c.save();c.translate(...grip);c.rotate(pitch);c.lineCap='round';
    // Both ends and the nocking point move in the same local coordinate system.
    const end=-7-6*draw,span=35+1.4*m.grade-3*draw,nock=end-(26*draw);
    const gold=['','#c58746','#c4e3f1','#f8c261','#c1bbff','#ffda78'][m.grade];
    const accent=['','#f4d1a1','#95dfff','#ff812e','#9766ff','#fff8da'][m.grade];
    for(const side of [-1,1]){
        line(c,end,side*span,nock,0,'#251d3599',1.15);
        line(c,end,side*span,nock,0,'#ffeacb',.6);
        c.save();c.scale(1,side);
        for(const [width,col] of [[3.8,'#312039'],[2.65,gold],[.7,'#fff1c7']]){
            c.beginPath();c.moveTo(0,0);
            c.bezierCurveTo(1,9,5,13,end+3,span-8);
            c.quadraticCurveTo(end-2,span-4,end,span);
            c.strokeStyle=col;c.lineWidth=width;c.stroke();
        }
        for(let i=0;i<m.grade-1;i++){
            const y=7+i*4,x=1-i*.7;
            c.fillStyle=i%2?gold:accent;c.strokeStyle=gold;c.lineWidth=.68;
            c.beginPath();c.moveTo(x,y-3);c.quadraticCurveTo(x+3,y,x+6+i*.6,y+6);
            c.quadraticCurveTo(x+2,y+5,x-1,y+2);c.fill();c.stroke();
        }
        c.fillStyle=accent;c.beginPath();c.arc(end,span,1,0,pi*2);c.fill();c.restore();
    }
    line(c,0,-4,0,4,'#55383a',2.5);
    if(!m.carry&&t<m.release&&t>.23){
        c.globalAlpha=smooth((t-.23)/.06);c.translate(nock+48,-1);
        archerArrow(c,m.move.color);
    }
    c.restore();
    glove(c,grip,m.grade);
}
function archerLeg(c,art,side,phase,m,t){
    const swing=Math.sin(phase),bent=Math.max(0,Math.cos(phase+.36));
    // At mid-stride the leading foot swings forward with the heel tucked.
    const hip=side*4,knee=side===1?3:-13,run=m.running;
    const thigh=m.air?jumpArc(t)*(side===1?-.82:.32):
        (side===1 ? .04:-.30)-swing*(run ? .63:.40)-bent*(run ? .99:.43);
    const shin=m.air?jumpArc(t)*.77:bent*(run?1.58:.80)+(run?.24:.05);
    c.save();c.translate(hip,47);c.rotate(thigh);c.translate(-hip,-47);
    const outside=side===1?12:-20;
    bodyPart(c,art,[[-1,43],[side*8,43],[side*10,54],[outside,68],[outside,74],[-2,74]]);
    c.translate(knee,72);c.rotate(shin);c.translate(-knee,-72);
    bodyPart(c,art,[[-2,70],[outside,70],[side*24,100],[-2,100]]);
    c.restore();
}
function drawArcher(c,art,m,t,stride){
    const p=archerPose(m,t,stride);
    const center=archerCenters[m.stage]??4;
    const {swing,cycle,raise,draw,recoil,grip}=p;
    const level=m.stage??1;
    c.save();c.translate(0,p.bob);
    // Work in body-relative coordinates so the bow grip stays attached across costumes.
    art={...art,offset:center,trim:level>=8?'#66547b':'#8e8593'};
    if(!m.moving&&!m.air&&raise===0){
        c.drawImage(art.file,-art.w/2-center,0,art.w,100);
        groundBow(c,m,p,t);
        // Restore only the body and near arm in front of the low bow.
        bodyPart(c,art,[[-21,26],[7,26],[8,52],[16,66],[-21,66]]);
        c.restore();return;
    }
    // Lean into the stride but steady the torso as the string reaches the cheek.
    const lean=m.moving&&!m.air?(m.running ? .14:.035)*(1-raise):0;
    const upper=()=>{c.translate(0,47);c.rotate(lean);c.translate(0,-47);};
    if(level>=5){
        c.save();upper();
        for(const side of [-1,1]){
            const edge=side*art.w/2-center;
            bodyPart(c,art,[[side*10,0],[edge,0],[edge,78],[side*29,78],
                [side*22,43],[side*14,29],[side*10,18]]);
        }
        c.restore();
    }
    c.save();
    upper();
    const lift=m.running?10:3;
    const elbow=[mix((m.running?6:9)-3*swing,23,raise),mix(35-lift*.35*Math.abs(swing),20,raise)];
    bone(c,art,[6,21],elbow,[-7,20],[-11,34],7);
    bone(c,art,elbow,grip,[-11,34],[-16,49],5.4);
    groundBow(c,m,p,t);
    c.restore();
    if(m.moving||m.air){
        archerLeg(c,art,1,cycle,m,t);
        archerLeg(c,art,-1,cycle+pi,m,t);
    }else bodyPart(c,art,[[-9,42],[8,42],[9,55],[14,67],[18,100],[-26,100],[-24,73],[-10,54]]);
    upper();
    bodyPart(c,art,[[-19,0],[13,0],[11,17],[8,24],[6,34],[8,46],[8,51],
        [-8,51],[-7,37],[-8,26],[-12,21],[-19,20]]);
    const tension=!m.carry?smooth((t-.19)/.245)*(1-smooth((t-.64)/.26)):0;
    const back=[mix(-11+swing*9,mix(7,-23,tension),raise),
        mix(34,mix(31,18,tension),raise)];
    const hand=[mix(-12+swing*(m.running?16:12),mix(32,0,tension)-6*recoil,raise),
        mix(48-lift*Math.abs(swing)-(m.running?4:0),19+2*recoil,raise)];
    if(!m.carry&&t>.19&&t<m.release){
        const lineUp=smooth((t-.19)/.07),nock=-7-32*draw;
        hand[0]=mix(hand[0],grip[0]+nock*Math.cos(p.pitch),lineUp);
        hand[1]=mix(hand[1],grip[1]+nock*Math.sin(p.pitch)-1,lineUp);
    }
    bone(c,art,[-6,21],back,[-7,20],[-11,34],8);
    bone(c,art,back,hand,[-11,34],[-16,49],5.8);
    glove(c,hand,m.grade);
    c.restore();
}
// The far hand carries the equipment behind the figure. Restore the outer
// part over wings and trailing fabric, then close the fingers over the grip.
export function drawHeld(c,id,item,visual,actor,height,stage,paintBody){
    const {role,gait}=visual;
    const flip=gait?(actor.heading<0&&actor.heading!==-4?-1:1):visual.face;
    const point=gait?movingPalm(actor,visual,height,stage):palms[role][stage-1];
    const [x,y]=point;
    const local=()=>{
        c.scale(flip*height/100,height/100);
        c.translate(0,-100);
    };
    // Split the prop into complementary regions to preserve translucent effects.
    const outer=new Path2D();
    const winged=role==='rapid'&&stage>=4;
    if(winged&&gait&&Math.abs(actor.heading)===4){
        // The back view places both the bow hand and the grip under the wing.
        c.save();local();carry(c,id,item,point);
        c.translate(x,y);grasp(c,role,stage);c.restore();
        return paintBody();
    }
    const draped=role==='support'&&stage>=2;
    const edge=winged||draped?Math.max(14,x-2):x+12;
    outer.moveTo(edge,-40);
    outer.lineTo(edge,y-10);
    outer.lineTo(x-2,y-3);outer.lineTo(x-2,y+3);
    outer.lineTo(winged?Math.max(20,x+1):x+9,y+9);
    outer.lineTo(winged?Math.max(22,x+3):x+16,110);
    outer.lineTo(120,110);outer.lineTo(120,-40);outer.closePath();
    const inner=new Path2D(outer);
    inner.rect(-120,-80,260,230);
    c.save();local();c.clip(inner,'evenodd');carry(c,id,item,point);c.restore();
    const drawn=paintBody();
    c.save();local();
    c.save();c.clip(outer);carry(c,id,item,point);c.restore();
    c.translate(x,y);grasp(c,role,stage);c.restore();
    return drawn;
}
export function drawCombatPose(c,file,role,m,t,stride){
    const w=(file.naturalWidth??file.width)*100/(file.naturalHeight??file.height);
    const heavy=role==='defense'||role==='control',slim=role==='rapid'||role==='support';
    const art={file,w,shoulder:heavy?14:slim?9:11,thick:heavy?13:slim?8:10,
        trim:heavy?'#594438':slim?'#b2a7a0':'#374556'};
    if(m.flying)return drawFlyingArcher(c,art,m,t);
    if(m.archer)return drawArcher(c,art,m,t,stride);
    const phase=m.move.impact;
    const power=smooth(t/phase)*(1-smooth((t-phase)/(1-phase)));
    const kick=m.move.kick?kickPose(m.move,t):null;
    if(kick){
        leg(c,art,-1,kick.support,kick.bend);
        const depth=Math.cos(kick.yaw);
        c.save();c.translate(6,48);c.scale(Math.max(.36,Math.abs(depth)),1);c.translate(-6,-48);
        leg(c,art,1,kick.thigh,kick.knee);
        c.restore();
    }else{
        const gait=m.bow&&!m.air?stride/(m.height*(m.running?1.65:1.14))*2*pi:0;
        const step=Math.sin(gait)*(m.running ? .68:.4);
        const brace=m.weapon&&!m.bow ? .1:0;
        const tuck=m.air?jumpArc(t)*.64:0;
        leg(c,art,1,-brace-step-tuck,Math.max(0,step)*.95+tuck*.82);
        leg(c,art,-1,brace+step+tuck*.5,Math.max(0,-step)*.95+tuck*.73);
    }
    c.save();c.translate(0,47);
    c.rotate(m.staff||m.moon?0:kick?kick.lean:(m.bow ? .03:.18)*power);
    if(kick){
        const turn=Math.cos(kick.yaw);
        c.scale((turn<0?-1:1)*(.52+.48*Math.abs(turn)),1);
    }
    c.translate(0,-47);
    const s=art.shoulder;
    // Preserve wing, cape and halo silhouettes behind the animated limbs.
    if(w>51&&(slim||role==="assault")){
        for(const sign of [-1,1])bodyPart(c,art,[[0,0],[sign*w/2,0],[sign*w/2,75],
            [sign*(s+14),75],[sign*(s+15),49],[sign*(s+11),25],[0,18]]);
    }
    let near=[5,25],far=[19,18],pose;
    if(m.ordinary){
        const reach=m.close?power:1-.5*Math.sin(pi*clamp((t-.32)/.24));
        near=[mix(-4,21,reach),mix(37,24,reach)];
        far=[near[0]+10,near[1]+3];
    }else if(m.bow){
        const pull=smooth(t/.32)*(1-smooth((t-.34)/.06));
        far=[41,24];near=[19-22*pull,24];
    }else if(m.moon){
        const reach=smooth(t/m.release)*(1-smooth((t-m.catchAt)/(1-m.catchAt)));
        const relax=smooth((t-m.release)/.2)*(1-smooth((t-.62)/(m.catchAt-.62)));
        const push=reach-.52*relax;
        near=[mix(-5,29,push),mix(41,31,push)];
        far=[mix(17,39,push),mix(49,21,push)];
    }else if(m.staff){
        pose=castPose(m,t);near=pose.hand;far=[9,34];
    }else if(m.weapon){
        pose=swing(t,m.step);near=pose.hand;
        far=[mix(13,22,power),mix(30,19,power)];
    }else if(!kick){
        const upper=m.index===2,hook=m.index===3;
        near=[mix(1,hook?16:22,power),upper?35-36*power:23-7*power];
        far=[16,20];
    }else{
        near=kick.near;far=kick.far;
    }
    arm(c,art,1,far,1);fist(c,art,far);
    bodyPart(c,art,[[-s-6,0],[s+6,0],[s+6,19],[s,29],[s,39],[s+1,52],
        [-s-1,52],[-s,38],[-s,28],[-s-6,19]]);
    arm(c,art,-1,near,1);
    if(m.ordinary)drawOrdinary(c,m.id,near,m.close);
    if(m.staff)drawStaff(c,m,t,pose);
    else if(pose)drawSwing(c,m,t,pose);
    if(m.bow)drawBow(c,m,t,far,near);
    if(m.moon&&(t<m.release||t>=m.catchAt)){
        c.save();c.translate(...near);relic(c,4,m.grade,43);c.restore();
    }
    fist(c,art,near);c.restore();
}

// Coordinates use the same 100-unit height as the side-view rig. The drawn
// projectile tip and the world-space release use this single anchor.
function axialTip(m){
    const back=m.view==='back';
    const x=(back?-1:1)*(m.bow?10:m.moon?0:-16);
    const y=m.flying?46:30;
    return [x,y+(back?-1:1)*(m.staff?51:m.ordinary?32:m.moon?27:39)];
}
const armour={assault:'#587e99',defense:'#946038',control:'#805537',rapid:'#9986bb',support:'#a7ae83'};
export function drawAxialAttack(c,m,t,role,body){
    const back=m.view==='back',dir=back?-1:1;
    const peak=m.release??m.move.impact;
    const push=smooth(t/peak)*(1-smooth((t-Math.max(peak,.58))/(1-Math.max(peak,.58))));
    const pulse=smooth(t/m.move.impact)*(1-smooth((t-m.move.impact)/(1-m.move.impact)));
    const color=m.move.color??'#ffeab5',metal=armour[role];
    const [x,y]=axialTip(m),shoulder=m.flying?46:26;
    const width=role==='defense'||role==='control'?17:12;
    const knee=m.move.kick;
    const side=m.bow?dir:-dir;
    c.save();c.lineCap='round';c.lineJoin='round';
    const limb=(a,b,w)=>{
        for(const [size,ink] of [[w+1.5,'#241e2b'],[w,metal],[w*.4,'#ffffff55']])
            line(c,...a,...b,ink,size);
    };
    const reach=(sign,hand)=>{
        const root=[sign*width,shoulder];
        const elbow=[sign*(width+5+4*(1-push)),mix(40,hand[1],.45)];
        limb(root,elbow,7);limb(elbow,hand,6);glove(c,hand,m.grade);
    };
    const attack=()=>{
        if(m.bow){
            const grip=[x,mix(45,y-dir*10,push)];
            const draw=smooth(t/peak)*(1-smooth((t-peak)/.09));
            const stringY=grip[1]-dir*(8+13*draw);
            reach(side,grip);reach(-side,[x-7*dir,stringY]);
            c.save();c.translate(...grip);c.rotate(dir*pi/2);
            c.scale(.8,.9);
            drawBow(c,m,Math.max(t,m.release),[0,0],[-(8+13*draw)/.8,0]);
            c.restore();
            if(t<m.release){
                c.save();c.translate(x,grip[1]+dir*(20-10*draw));c.rotate(dir*pi/2);
                c.scale(.66,.88);archerArrow(c,color);c.restore();
            }
            glove(c,grip,m.grade);
        }else if(m.staff){
            const hand=[x,mix(44,30+dir*5,push)];
            reach(side,hand);
            drawStaff(c,{...m,castReach:46},t,{hand,angle:mix(-pi*.7,dir*pi/2,push),extend:1});
            glove(c,hand,m.grade);
        }else if(m.moon){
            const throwOut=smooth(t/m.release)*(1-smooth((t-m.release)/.26));
            const take=smooth((t-.64)/.23)*(1-smooth((t-.87)/.13));
            const f=throwOut+take;
            for(const sign of [-1,1])reach(sign,[sign*mix(17,7,f),mix(41,y-dir*6,f)]);
            if(t<m.release||t>=m.catchAt){
                c.save();c.translate(mix(-dir*16,0,f),mix(42,y,f));crescent(c,m,t,43);c.restore();
            }
        }else if(m.ordinary&&!m.close){
            const recoil=smooth((t-m.release)/.05)*(1-smooth((t-m.release-.05)/.18));
            const hand=[x,mix(44,30,push)-dir*6*recoil];
            reach(side,hand);
            c.save();c.translate(...hand);c.rotate(dir*pi/2);drawOrdinary(c,m.id,[0,0],false);c.restore();
            if(recoil){c.save();c.globalAlpha=recoil;c.fillStyle=color;c.beginPath();c.arc(x,y,7,0,pi*2);c.fill();c.restore();}
        }else if(m.weapon&&!m.ordinary){
            const sweep=u=>{
                const k=smooth((u-.18)/.55);
                const cross=(m.step===3||m.step===4)?-1:1;
                const angle=dir*pi/2+cross*mix(1.6,-1.22,k);
                return {angle,hand:[-dir*9+Math.cos(angle)*15,32+Math.sin(angle)*12]};
            };
            const {hand,angle}=sweep(t);
            const size=m.row===1&&m.grade===1?47:64;
            reach(side,hand);
            if(t>.25&&t<.8){
                c.save();c.globalCompositeOperation='lighter';
                for(let i=0;i<9;i++){
                    const tip=u=>{const v=sweep(u);return [v.hand[0]+size*.87*Math.cos(v.angle),v.hand[1]+size*.87*Math.sin(v.angle)];};
                    c.globalAlpha=.82-i*.09;
                    line(c,...tip(t-i*.012),...tip(t-(i+1)*.012),color,3);
                }
                c.restore();
            }
            c.save();c.translate(...hand);c.rotate(angle+pi/4);
            relic(c,m.row,m.grade,size);
            c.restore();glove(c,hand,m.grade);
        }else if(knee){
            const leg=(m.index%2?1:-1)*dir;
            const foot=[leg*(8+8*pulse),mix(94,back?-4:68,pulse)];
            const joint=[leg*(7+6*pulse),mix(73,back?26:45,pulse)];
            limb([leg*6,48],joint,11);limb(joint,foot,9);
            c.fillStyle='#403638';c.strokeStyle='#bda77d';c.lineWidth=1;
            c.beginPath();c.ellipse(...foot,4+3*pulse,7+3*pulse,leg*.22,0,2*pi);c.fill();c.stroke();
        }else{
            const hand=[side*mix(17,5,pulse),mix(43,back?-4:55,pulse)];
            reach(side,hand);
            if(m.ordinary)drawOrdinary(c,m.id,hand,true);
            c.fillStyle=metal;c.beginPath();c.arc(...hand,4+3*pulse,0,pi*2);c.fill();
        }
    };
    if(back)attack();
    c.save();
    if(m.flying){
        const beat=wingBeat(m,t);
        for(const sign of [-1,1]){
            c.save();c.translate(0,46);c.scale(sign*1.12,dir*.77);
            c.rotate(-.34+.18*beat);c.translate(-5,-46);
            wing(c,beat,false,m.grade);c.restore();
        }
        // Feet trail the shoulders in depth. Keep the head upright when
        // looking down the flight path toward the viewer.
        if(!back){
            c.save();c.beginPath();c.rect(-23,6,46,43);c.clip();
            c.translate(0,8);c.scale(.9,-.56);body();c.restore();
            c.beginPath();c.rect(-20,29,40,26);c.clip();
            c.translate(0,114);c.scale(1,.85);
        }else{
            c.translate(0,85);c.scale(1,.57);
        }
    }else{
        c.translate(0,100);c.rotate((m.bow?-.025:.07)*side*pulse);
        c.scale(1+.045*pulse,1-.045*pulse);
    }
    body();c.restore();
    if(!back)attack();
    c.restore();
}

// The eight views share a single skeleton with the inspection video.
// All hand positions and launch points use the same local coordinates.
const directions=['front','front-right','right','back-right','back','back-left','left','front-left'];
// Wind-up and landing bracket three airborne turns. The combat clock uses
// the same normalized flight interval as the poses and sword trail.
const takeoff=.08,landing=.88;
export const spinFlight=t=>clamp((t-takeoff)/(landing-takeoff));
export const volleySize=9;
export function spinArrow(m,index,hero,enemy,targetHeight,offset=0){
    // Use the pose at the scheduled release, even when a frame covers multiple shots.
    const u=(index+.5)/m.shotCount,t=takeoff+u*(landing-takeoff);
    const pose=spinVisual(m,t,3,m.height);
    const {l,r,flip,dx}=jointPose(pose,.5),grip=m.ordinary?r:l;
    const lean=dx*pose.altitude*.11,h=m.height/100;
    const origin={
        x:hero.x+flip*h*(grip[0]*Math.cos(lean)-(grip[1]-100)*Math.sin(lean)),
        y:hero.y-pose.lift+h*(grip[0]*Math.sin(lean)+(grip[1]-100)*Math.cos(lean))+offset
    };
    const contact=enemy?{x:enemy.x,y:enemy.y-targetHeight*.55+offset}:
        {x:origin.x+m.range*Math.sin(pose.spinAngle),y:origin.y+m.range*Math.cos(pose.spinAngle)};
    const length=Math.min(220,76+Math.hypot(contact.x-origin.x,contact.y-origin.y)*.38);
    return {origin,contact,enemy,targetAtRelease:enemy&&{x:enemy.x,y:enemy.y},bow:!m.ordinary,bolt:m.ordinary,
        height:m.height,start:m.start+t*m.move.length,release:0,move:{length,impact:1,color:m.move.color}};
}
export function drawMoonOrbit(c,hero,m,now,turns,front){
    const t=clamp((now-m.start)/m.move.length);
    const phase=spinFlight(t)*turns,angle=phase*2*pi;
    const power=smooth(t/takeoff)*smooth((1-t)/(1-landing));
    const radius=m.range*(.12+.88*power);
    c.save();
    c.translate(hero.x,hero.y-m.height*.45-spinVisual(m,t,turns,m.height).lift);
    c.scale(m.face,1);
    c.globalAlpha=power;
    if(!front){
        c.strokeStyle='#cbaaff70';c.lineWidth=1.3;
        c.beginPath();c.arc(0,0,radius,0,2*pi);c.stroke();
    }
    // Split the ribbon around the hero so the returning half passes behind the body.
    c.lineCap='round';
    for(let i=28;i>=1;i--){
        const a=angle-i*.078;
        if(a<0||(Math.sin(a)>0)!==front)continue;
        const fade=1-i/29;
        c.globalAlpha=fade*power;
        c.strokeStyle=m.move.color;c.lineWidth=9*fade;
        c.beginPath();c.arc(0,0,radius,a,a+.08);c.stroke();
        c.strokeStyle='#e2faff';c.lineWidth=2.8*fade;
        c.beginPath();c.arc(0,0,radius-6*fade,a,a+.08);c.stroke();
    }
    if((Math.sin(angle)>0)===front){
        c.globalAlpha=power;
        c.rotate(angle);
        const glow=c.createLinearGradient(0,0,radius,0);
        glow.addColorStop(0,'#9b71ff00');glow.addColorStop(1,'#e1cfff97');
        c.fillStyle=glow;c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,-.36,0);c.fill();
        c.translate(radius,0);
        crescent(c,m,phase,43);
    }
    c.restore();
}
const jumpHeight=u=>4*u*(1-u);
// Extend at the half-turn hit, then chamber the leg for the next sweep.
const kickExtension=turn=>smooth(1-Math.abs(turn%1-.5)/.35);
export function spinVisual(m,t,turns,height){
    const u=spinFlight(t),altitude=jumpHeight(u);
    const brace=t<takeoff?Math.sin(pi*t/takeoff):t>landing?Math.sin(pi*(t-landing)/(1-landing)):0;
    const phase=u*turns+(m.face>0?.25:.75);
    return {...m,view:directions[Math.round(phase*8)%8],spinAngle:phase*2*pi,
        height,u,turns,altitude,brace,lift:height*1.32*altitude+(m.hover??0),
        extension:m.spinKick?kickExtension(u*turns):0,
        weapon:!m.spinKick&&!m.orbit,row:m.row??1,staff:m.row===2,bow:m.row===3,
        drawPhase:m.volley?(u*m.shotCount)%1:.55,release:m.volley ? .5 : .55};
}
export function drawSpinArc(c,hero,m,t,front){
    const r=m.range,a=pi/2-m.spinAngle;
    c.save();c.translate(hero.x,hero.y);
    if(!front){
        // A ring stays at the foot of the jump and expands on touchdown.
        const land=t>=landing;
        const k=land?(t-landing)/(1-landing):clamp((t-takeoff)/.19);
        if(land||t>=takeoff){
            c.save();c.scale(1,.4);
            c.strokeStyle=m.move.color;c.shadowColor=m.move.color;c.shadowBlur=8;
            c.globalAlpha=(1-k)*.85;c.lineWidth=land?4:2;
            const radius=(.14+.85*k)*(land?r:m.height);
            c.beginPath();c.arc(0,0,radius,0,2*pi);c.stroke();
            for(let j=0;j<12;j++){
                c.rotate(pi/6);
                line(c,radius*.72,0,radius*(1.1+.16*(j%2)),0,'#ccfaff',1.7);
            }
            c.restore();
        }
    }
    const power=smooth(m.u*9)*smooth((1-m.u)*9);
    if(power>0&&!m.volley){
        c.globalCompositeOperation='lighter';c.lineCap='butt';
        // Trace the boot close to the body, keeping the wider trail for swords.
        const point=(lag,radius)=>{
            const u=m.u-lag/(2*pi*m.turns),angle=a+lag;
            if(m.spinKick){
                const kick=kickExtension(u*m.turns),reach=m.height*(.25+.37*kick);
                return [reach*Math.cos(angle),reach*.33*Math.sin(angle)-m.lift-m.height*(.26+.44*kick)];
            }
            return [radius*Math.cos(angle),radius*.36*Math.sin(angle)-m.height*(.61+1.32*jumpHeight(u))];
        };
        for(let j=0;j<36;j++){
            const lag=j*.1;
            if(lag>m.u*2*pi*m.turns)break;
            if((Math.sin(a+lag)>=0)!==front)continue;
            const fade=1-j/36;
            c.globalAlpha=power*fade*fade*.65;
            if(m.spinKick){
                line(c,...point(lag,0),...point(lag+.101,0),m.move.color,4*fade);
                continue;
            }
            line(c,...point(lag,r*.91),...point(lag+.101,r*.91),m.move.color,9*fade);
            line(c,...point(lag,r*.91),...point(lag+.101,r*.91),'#e2ffff',2*fade);
            line(c,...point(lag,r*.77),...point(lag+.101,r*.77),m.move.color,1.6);
        }
        if(!m.spinKick&&(Math.sin(a)>=0)===front){
            c.globalAlpha=power*.8;
            line(c,...point(0,m.height*.2),...point(0,r*.93),m.move.color,5);
            line(c,...point(0,m.height*.24),...point(0,r*.93),'#ffffff',1.5);
        }
    }
    c.restore();
}
function jointPose(m,t){
    const i=directions.indexOf(m.view),dir=Math.min(i,8-i),flip=i>4?-1:1;
    const angle=(2-dir)*pi/4,dx=Math.cos(angle),dy=Math.sin(angle);
    const back=dir>2,side=back?-1:1;
    const peak=m.release??m.move.impact;
    const hold=(m.staff||m.bow)?m.move.impact:Math.max(.6,peak);
    const power=smooth(t/peak)*(1-smooth((t-hold)/(1-hold)));
    const shoulder=m.flying?45:23;
    const wide=(m.heavy?13:10)*[1,.76,.33,.76,1][dir];
    const left=[side*wide,shoulder],right=[-side*wide,shoulder];
    const target=(a,d,h)=>[a[0]+dx*d,a[1]+dy*d+h];
    let l=[left[0]+side*3,shoulder+27],r=[right[0]-side*3,shoulder+26];
    const blend=(a,b,f=power)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)];
    let pitch=angle,tip;
    if(m.bow){
        const pull=smooth((t-.13)/Math.max(.03,peak-.13))*(1-smooth((t-peak)/.07));
        pitch=angle-(1-power)*1.04;
        l=blend(l,target(left,30,-2));
        const len=9+23*pull;
        r=blend(r,[l[0]-Math.cos(pitch)*len,l[1]-Math.sin(pitch)*len]);
        tip=target(l,10,0);
    }else if(m.moon){
        const thrust=smooth(t/peak)*(1-smooth((t-peak)/.18))+smooth((t-.66)/.21)*(1-smooth((t-.87)/.13));
        const mid=target([0,shoulder],29,1);
        // Hold the rim at both ends of the flight. Keep the free hand clear.
        const [gx,gy]=handles[4][m.grade-1];
        const ox=(120-gx)*43/240,oy=(120-gy)*43/240;
        l=blend(l,[left[0]+side*5,shoulder+19],thrust);
        r=blend([right[0]-side*5,shoulder+26],[mid[0]-ox,mid[1]-oy],thrust);
        tip=[r[0]+ox,r[1]+oy];
    }else if((m.staff&&!m.spin)||m.ordinary){
        pitch=mix(-1.14,angle,power);
        r=blend(r,target(right,m.staff?15:18,3));
        l=blend(l,target(left,12,7));
        tip=target(r,m.staff?46:26,0);
    }else if(m.spinKick){
        l=[left[0]+dx*18,shoulder-5+dy*6];
        r=[right[0]-dx*21,shoulder+12-dy*6];
    }else if(m.spin){
        const sx=Math.sin(m.spinAngle)*flip,sy=Math.cos(m.spinAngle);
        pitch=Math.atan2(sy*.44,sx);
        r=[right[0]+sx*26,shoulder+12+sy*12];
        l=[left[0]-sx*17,shoulder+17-sy*10];
    }else if(m.weapon){
        const f=smooth((t-.19)/.49);
        const turn=(m.step===3||m.step===4)?-1:1;
        const ready=smooth(t/.22)*(1-smooth((t-.7)/.3));
        pitch=mix(-1.2,angle+turn*(f-smooth((m.move.impact-.19)/.49))*2.85,ready);
        r=blend(r,[right[0]+Math.cos(pitch)*23,shoulder+Math.sin(pitch)*21+3],ready);
        l=blend(l,[left[0]+dx*10,shoulder+10+dy*6]);
    }else{
        r=blend(r,target(right,m.move.kick?9:28,1));
        l=blend(l,target(left,10,4));
    }
    return {dir,flip,angle,dx,dy,back,side,left,right,l,r,tip,pitch,power};
}
function drawSpinKick(c,file,m,dx,dy,torso){
    const art={file,w:file.width*100/file.height,shoulder:11};
    const tuck=smooth(m.u*14)*smooth((1-m.u)*14);
    const kick=m.extension;
    // Project the hip-to-foot distance as the boot turns toward the camera.
    const swing=()=>{
        c.save();c.translate(6,48);c.scale(1-tuck*(1-dx)*.59,1);
        c.translate(-6,-48);
        leg(c,art,1,-1.07*tuck-kick*(.68-dy*.36),1.65*tuck-1.57*kick);
        c.restore();
    };
    leg(c,art,-1,-.32*tuck,1.22*tuck);
    if(dy<0)swing();
    c.save();c.beginPath();c.rect(-60,-4,120,57);c.clip();torso();c.restore();
    if(dy>=0)swing();
}
export function drawRig(c,file,role,stage,m,t,stride=0){
    const p=jointPose(m,t),{dir,flip,angle,dx,dy,back,side,left,right,l,r,tip,pitch,power}=p;
    const rig=rigFor(file,role,stage,dir);
    if(!rig)return false;
    c.save();c.scale(flip,1);c.lineCap='round';c.lineJoin='round';
    if(m.spin){
        const pivot=m.spinKick?48:100;
        c.translate(0,pivot);
        c.rotate(dx*(m.spinKick?m.brace*.16-m.extension*.32:m.brace*.16+m.altitude*.11));
        c.translate(0,-pivot);
    }
    const color=m.move.color??'#ffe4aa';
    const arms=[{root:left,hand:l,bend:-side},{root:right,hand:r,bend:side}];
    if(m.bow&&dir===2)arms[1].bend=1;
    const showArm=(a)=>{
        const fold=m.bow&&a===arms[1]&&dir===2?1:.60;
        let elbow=null;
        if(m.spinKick&&a===arms[0])elbow=[left[0]+dx*9+side*4,left[1]+10];
        if(m.bow&&a===arms[1]&&dir===2){
            const tension=smooth((t-.14)/(m.release-.14))*(1-smooth((t-m.release)/.16));
            elbow=[mix(-9,-19,tension),mix(36,22,power)];
        }
        a.angle=armBetween(c,rig,a.root,a.hand,a.bend,fold,elbow);
    };
    const fingers=a=>{
        const holding=m.weapon&&a===arms[m.bow?0:1]&&(!m.moon||t<m.release||t>=m.catchAt);
        if(!holding)return palm(c,rig,a.hand,a.angle);
        c.save();c.translate(...a.hand);grasp(c,role,stage);c.restore();
    };
    const equipment=()=>{
        if(m.bow){
            c.save();c.translate(...l);c.rotate(pitch);c.scale(.85,.86);
            const delta=[r[0]-l[0],r[1]-l[1]];
            const along=(delta[0]*Math.cos(pitch)+delta[1]*Math.sin(pitch))/.85;
            const across=(-delta[0]*Math.sin(pitch)+delta[1]*Math.cos(pitch))/.86;
            const ready=smooth(t/(m.release*.76))*(1-smooth((t-m.release)/.085));
            drawBow(c,m,1,[0,0],[mix(-8,along,ready),across*ready]);
            if(t>m.release*.48&&t<m.release){
                c.translate(along+48,across*ready);arrow(c,color);
            }
            c.restore();
        }else if(m.moon){
            if(t<m.release||t>=m.catchAt){
                c.save();c.translate(...tip);crescent(c,m,0,43);c.restore();
            }
        }else if(m.staff){
            drawStaff(c,{...m,castReach:46},t,{hand:r,angle:pitch,extend:1});
        }else if(m.ordinary){
            c.save();c.translate(...r);c.rotate(pitch);drawOrdinary(c,m.id,[0,0],m.close);c.restore();
        }else if(m.weapon){
            const size=m.row===1&&m.grade===1?49:64;
            if(!m.spin&&t>.22&&t<.78){
                c.save();c.globalCompositeOperation='lighter';
                const end=u=>{
                    const v=jointPose(m,u);
                    return [v.r[0]+size*.9*Math.cos(v.pitch),v.r[1]+size*.9*Math.sin(v.pitch)];
                };
                for(let n=0;n<9;n++){
                    c.globalAlpha=.68*(1-n/9);
                    line(c,...end(t-n*.012),...end(t-(n+1)*.012),color,3.8);
                }
                c.restore();
            }
            c.save();c.translate(...r);c.rotate(pitch+pi/4);
            relic(c,m.row,m.grade,size);
            c.restore();
        }
    };
    const body=()=>{
        c.save();
        if(m.flying){
            for(const sign of [-1,1]){
                c.save();c.translate(0,46);c.scale(sign*1.1,back?-.7:.7);
                c.rotate(-.28);c.translate(-5,-46);wing(c,wingBeat(m,t),false,m.grade);c.restore();
            }
            if(!back){
                c.save();c.beginPath();c.rect(-24,6,48,42);c.clip();c.translate(0,79);c.scale(.92,-.72);
                drawTorso(c,rig,file,role,stage,dir);c.restore();
                c.beginPath();c.rect(-24,29,48,27);c.clip();
            }
            c.translate(0,back?28:30);c.scale(1,back?.63:.78);
        }else{
            c.translate(0,23);c.rotate(dx*power*.065);c.translate(0,-23);
        }
        const walk=m.spin&&m.altitude>.1
            ?{stride:48+74*m.u,gait:'run'}
            :m.moving&&!m.air&&!m.flying
            ?{stride:stride*100/m.height,gait:m.running?'run':'walk'}:null;
        if(m.spinKick)drawSpinKick(c,file,m,dx,dy,()=>drawTorso(c,rig,file,role,stage,dir));
        else drawTorso(c,rig,file,role,stage,dir,walk);
        c.restore();
    };
    // Only the arms on the far side pass behind the torso. Palms are
    // composited after the weapon so each grip has exactly one visible hand.
    const far=back?arms:dir===2&&!m.bow?[arms[0]]:[];
    const near=arms.filter(a=>!far.includes(a));
    far.forEach(showArm);
    if(back)equipment();
    far.forEach(fingers);
    body();
    near.forEach(showArm);
    if(!back)equipment();
    near.forEach(fingers);
    c.restore();
    return true;
}
