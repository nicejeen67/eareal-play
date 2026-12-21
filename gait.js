// Distance, rather than a wall-clock timer, drives the gait. Use the actual
// displacement after collision resolution for keyboard, route and pursuit movement.
export function recordStep(actor,dx,dy){
    const distance=Math.hypot(dx,dy);
    actor.walking=distance>.001;
    if(!actor.walking)return;
    actor.stride=(actor.stride??0)+distance;
    actor.heading=Math.round(Math.atan2(dx,dy)*4/Math.PI);
}

const creatures=[[0,0],[1,0],[2,0],null,[2,1],[0,1],[1,1],[0,2],null,[2,2]];
const sheets=new Map();
function heroSheet(role,stage){
    const late={assault:8,control:7,defense:7,rapid:6,support:8};
    return role+(stage>=late[role]?'9':stage>=(role==='control'||role==='defense'?3:2)?'2':'');
}
function unpack(source,id){
    const mob=/^m[0-9]/.test(id);
    const profile=id.startsWith('movement-');
    const columns=mob?6:4,rows=profile?2:mob?(id==='m1'?2:3):5;
    const canvas=document.createElement('canvas');
    const w=canvas.width=source.width,h=canvas.height=source.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(source,0,0);
    const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
    // Trim the low-alpha matte without discarding opaque armour highlights.
    for(let i=3;i<d.length;i+=4)d[i]=(d[i]-192)*255/54;
    // The atlas gutters are not all on exact multiples of the cell height.
    const density=new Uint16Array(h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=128)density[y]++;
    const cuts=[0];
    for(let row=1;row<rows;row++){
        const nominal=Math.round(row*h/rows);
        let cut=nominal;
        for(let i=1;i<=h/rows*.14&&density[cut];i++){
            for(const y of [nominal-i,nominal+i])if(density[y]<density[cut])cut=y;
        }
        cuts.push(cut);
    }
    cuts.push(h);
    const frames=[];
    for(let row=0;row<rows;row++){
        const line=[];
        for(let col=0;col<columns;col++){
            // Tail clearance on the two quadruped profiles extends past the nominal cell.
            const edges=id==='m1'?[0,354,675,1115,1556,1855,w]:mob||profile?null:[0,320,558,820,w];
            const x0=edges?edges[col]:Math.round(col*w/columns);
            const x1=edges?edges[col+1]:Math.round((col+1)*w/columns);
            const y0=cuts[row],y1=cuts[row+1];
            let left=x1,right=x0,top=y1,bottom=y0;
            for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
                if(d[(y*w+x)*4+3]<128)continue;
                left=Math.min(left,x);right=Math.max(right,x);
                top=Math.min(top,y);bottom=Math.max(bottom,y);
            }
            if(right<=left||bottom<=top)throw Error('빈 걷기 프레임 '+id);
            // Anchor at the torso, not the changing centre of the outstretched feet.
            let sum=0,count=0;
            for(let y=top+Math.floor((bottom-top)*.27);y<top+(bottom-top)*.48;y++)
                for(let x=left;x<=right;x++)if(d[(y*w+x)*4+3]>128){sum+=x;count++;}
            const axis=count?sum/count:(left+right)/2;
            line.push({x:left,y:top,w:right-left+1,h:bottom-top+1,anchor:axis-left});
        }
        frames.push(line);
    }
    ctx.putImageData(pixels,0,0);
    return {canvas,frames};
}
function load(id){
    if(!sheets.has(id)){
        const source=new Image(),record={};
        source.src=(id.startsWith('movement-')?'./assets/':'./assets/gait/')+id+'.png';
        record.ready=source.decode().then(()=>record.sheet=unpack(source,id)).catch(error=>console.warn(id,error));
        sheets.set(id,record);
    }
    return sheets.get(id).ready;
}
export function loadGaits(role,stage){
    const ids=[heroSheet(role,stage),'m0','m1','m2'];
    if(stage===1)ids.push('movement-'+role);
    return Promise.all(ids.map(load));
}
// Visible palm centres measured at 200px height, relative to the torso axis.
// Front (2), front diagonal (4), side (4), rear diagonal (4), back (2).
// Axial frames include the opposite palm for the mirrored half of the cycle.
const gaitHands={
    assault:[[32,108,-25,90],[34,109,-32,102],[27,105],[36,101],[39,85],[36,95],[30,89],[38,94],[39,88],[33,94],[44,85],[31,108],[32,101],[23,110],[33,84,-32,98],[34,106,-28,99]],
    assault2:[[32,101,-28,87],[34,100,-34,100],[27,96],[30,102],[35,88],[32,101],[32,83],[23,94],[30,88],[30,89],[39,84],[32,94],[39,83],[23,102],[32,85,-30,99],[29,101,-31,98]],
    assault9:[[32,99,-25,90],[32,102,-27,100],[32,98],[32,101],[35,85],[31,99],[32,84],[26,90],[30,86],[26,87],[39,85],[35,103],[36,95],[31,100],[33,85,-28,100],[33,101,-29,97]],
    defense:[[36,103,-26,87],[35,103,-35,103],[35,103],[34,103],[32,103],[34,103],[34,85],[23,96],[40,83],[24,96],[44,85],[29,105],[46,83],[34,103],[34,81,-37,102],[37,98,-35,101]],
    defense2:[[40,103,-25,92],[38,100,-32,98],[35,101],[36,103],[44,78],[43,98],[29,83],[17,101],[37,83],[28,88],[45,85],[36,100],[44,75],[37,101],[37,93,-41,101],[36,101,-36,101]],
    defense9:[[40,99,-28,97],[39,100,-30,99],[36,98],[38,98],[34,97],[35,98],[27,85],[30,85],[30,86],[36,86],[41,91],[43,88],[42,86],[44,87],[36,90,-40,99],[35,91,-36,103]],
    support:[[27,84,-31,103],[29,99,-32,108],[38,78],[32,100],[36,78],[32,88],[39,86],[22,97],[41,79],[24,95],[41,81],[32,101],[40,78],[32,100],[31,98,-29,89],[28,100,-29,100]],
    support2:[[32,99,-26,86],[29,98,-23,99],[28,97],[30,103],[32,104],[28,100],[36,88],[24,93],[33,91],[26,95],[40,85],[34,91],[37,90],[33,82],[33,79,-31,102],[28,94,-26,89]],
    support9:[[34,96,-24,96],[34,96,-25,94],[39,94],[33,95],[37,92],[39,91],[42,82],[25,93],[41,81],[24,91],[43,82],[35,96],[44,76],[38,88],[40,82,-28,98],[36,96,-27,96]],
    rapid:[[27,86,-29,100],[28,100,-28,100],[24,99],[25,101],[34,85],[31,90],[33,87],[21,97],[39,88],[33,87],[37,84],[31,103],[39,83],[31,101],[26,80,-29,103],[30,109,-29,102]],
    rapid2:[[28,101,-20,90],[27,99,-26,97],[27,94],[26,97],[29,86],[22,92],[26,85],[19,96],[31,83],[21,97],[39,79],[32,91],[37,78],[29,95],[26,78,-26,99],[27,95,-28,99]],
    rapid9:[[30,91,-20,85],[29,88,-26,96],[36,102],[40,97],[42,80],[40,95],[44,84],[43,97],[54,81],[40,90],[52,88],[45,97],[46,81],[43,94],[41,91,-18,99],[41,98,-19,99]],
    control:[[37,109,-26,95],[32,104,-35,103],[35,106],[34,106],[41,90],[37,91],[31,93],[27,97],[42,92],[40,93],[42,91],[35,105],[36,105],[40,105],[36,91,-37,103],[35,105,-26,94]],
    control2:[[34,105,-27,96],[37,104,-30,92],[35,98],[36,98],[44,91],[32,95],[33,87],[28,95],[34,89],[21,95],[44,85],[32,100],[44,78],[36,101],[36,84,-35,102],[30,87,-34,101]],
    control9:[[34,100,-26,97],[36,103,-36,101],[34,100],[35,102],[29,89],[28,94],[33,91],[29,96],[32,93],[32,92],[45,90],[38,94],[39,89],[36,99],[34,92,-37,100],[31,87,-36,98]],
    'movement-assault':[[47,62],[48,50],[39,65],[53,48]],
    'movement-defense':[[50,67],[58,49],[43,71],[47,51]],
    'movement-support':[[40,70],[48,54],[39,74],[42,52]],
    'movement-rapid':[[48,66],[49,53],[40,76],[41,58]],
    'movement-control':[[44,74],[52,55],[20,93],[46,59]]
};
export function movingPalm(actor,visual,height,stage){
    const {sheetId,index,flip,bounce,dir}=heroFrame(actor,visual,height,stage);
    const points=gaitHands[sheetId][index];
    const opposite=flip&&(dir===0||dir===4);
    const [x,y]=opposite?points.slice(2):points;
    return [Math.abs(x)/2,y/2-bounce*100/height];
}

function heroFrame(actor,visual,height,stage){
    const heading=actor.heading??0,dir=Math.abs(heading);
    const running=visual.gait==='run';
    const phase=(actor.stride??0)/(height*(running?1.65:1.14));
    const step=Math.floor(phase*4)%4;
    const bounce=Math.sin(phase*2*Math.PI)**2*height*(running?.06:.019);
    const axial=dir===0||dir===4;
    const flip=axial?step>=2:heading<0;
    const profile='movement-'+visual.role;
    if(running&&stage===1&&dir===2&&sheets.get(profile)?.sheet){
        return {sheetId:profile,index:step,row:1,col:step,flip,bounce,dir};
    }
    const col=axial?step%2:step;
    return {sheetId:heroSheet(visual.role,stage),index:[0,2,6,10,14][dir]+col,row:dir,col,flip,bounce,dir};
}
export function drawGait(ctx,actor,visual,height,stage){
    let frame,sheet,flip,bounce;
    if(visual.role){
        const pose=heroFrame(actor,visual,height,stage);
        sheet=sheets.get(pose.sheetId)?.sheet;
        if(!sheet)return false;
        frame=sheet.frames[pose.row][pose.col];
        ({flip,bounce}=pose);
    }else{
        const creature=creatures[actor.art];
        if(!creature)return false;
        const id='m'+creature[0];
        sheet=sheets.get(id)?.sheet;
        if(!sheet)return false;
        const heading=actor.heading??0,dir=Math.abs(heading),running=visual.gait==='run';
        const phase=(actor.stride??0)/(height*(running?1.65:1.14));
        const step=Math.floor(phase*4)%4;
        bounce=Math.sin(phase*2*Math.PI)**2*height*(running?.06:.019);
        const side=dir===2;
        const base=side?2:dir<2?0:4;
        const index=side?step%2:Math.floor(step/2);
        frame=sheet.frames[creature[1]][base+index];
        flip=side&&heading<0;
        if(id==='m1'&&!side&&index===1)flip=true;
    }
    const unit=height/frame.h;
    ctx.save();
    if(flip)ctx.scale(-1,1);
    ctx.drawImage(sheet.canvas,frame.x,frame.y,frame.w,frame.h,
        -frame.anchor*unit,-height-bounce,frame.w*unit,height);
    ctx.restore();
    return true;
}
