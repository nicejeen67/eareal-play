import {drawField,fieldOverview} from './skyway.js?v=roads2';
// World-anchored surface details retain their own source resolution at close zoom.
const stone=new Image(),rose=new Image();
stone.src='./스테이지 1/stone.webp';
rose.src='./스테이지 1/rose.webp';
let paving;
function drawFloor(ctx,zone){
    if(zone.terrain&&!zone.crop)return;
    if(!['ship.webp','inn.webp'].includes(zone.file)&&stone.naturalWidth){
        ctx.save();
        ctx.clip(zone.boundary.path,'evenodd');
        paving??=ctx.createPattern(stone,'repeat');
        ctx.scale(196/stone.naturalWidth,132/stone.naturalHeight);
        ctx.globalCompositeOperation='multiply';
        ctx.globalAlpha=zone.terrain ? .16:.39;
        ctx.fillStyle=paving;
        ctx.fillRect(0,0,9*stone.naturalWidth,8*stone.naturalHeight);
        ctx.restore();
    }
    const medallion=zone.medallion;
    if(!medallion||!rose.naturalWidth)return;
    const [x,y,rx,ry]=medallion;
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.clip();
    ctx.drawImage(rose,x-rx,y-ry,rx*2,ry*2);
    ctx.restore();
}
// Both stages use a single outer contour and disjoint solid footprints.
// Use the same vertices for the painted edge and the navigation mesh.
function drawBoundaries(ctx,zone,scale){
    if(!zone.boundary){
        const path=new Path2D();
        for(const points of [...zone.walkAreas,...zone.blockedAreas]){
            path.moveTo(...points[0]);
            for(const point of points.slice(1))path.lineTo(...point);
            path.closePath();
        }
        const shade=new Path2D(path);
        shade.rect(0,0,1672,941);
        zone.boundary={path,shade};
    }
    ctx.save();
    ctx.scale(scale,scale);
    drawFloor(ctx,zone);
    ctx.fillStyle='rgba(20,16,49,.21)';
    ctx.fill(zone.boundary.shade,'evenodd');
    ctx.lineJoin='round';
    ctx.strokeStyle='rgba(48,26,46,.58)';
    ctx.lineWidth=1.45;
    ctx.stroke(zone.boundary.path);
    ctx.lineWidth=.62;
    ctx.strokeStyle='#ffe09c';
    ctx.stroke(zone.boundary.path);
    ctx.restore();
}

// Cache the static surface around the camera, including an overscan margin.
// Foreground fading and characters remain dynamic. Only the active room owns a cache.
export function drawDistrictImage(ctx,district,x,y,width,height){
    if(district.field)return fieldOverview(ctx,district,width,height);
    const {image,illustration}=district;
    const crop=illustration.crop;
    if(!crop){ctx.drawImage(image,x,y,width,height);return;}
    const [left,top,right,bottom]=crop;
    ctx.drawImage(image,left*image.naturalWidth,top*image.naturalHeight,
        (right-left)*image.naturalWidth,(bottom-top)*image.naturalHeight,x,y,width,height);
}

export function drawTerrain(ctx,district,camera,width,height,scale){
    const {image,illustration}=district;
    const quality=illustration.terrain?1.6:2.75,margin=105;
    const ready=stone.complete&&rose.complete;
    let cache=district.cache;
    if(!cache||cache.canvas.width!==Math.ceil((width+2*margin)*quality)||cache.canvas.height!==Math.ceil((height+2*margin)*quality)){
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil((width+2*margin)*quality);
        canvas.height=Math.ceil((height+2*margin)*quality);
        cache=district.cache={canvas};
    }
    const {canvas}=cache;
    if(cache.ready!==ready||Math.abs(camera.x-cache.x)>margin-2||Math.abs(camera.y-cache.y)>margin-2){
        cache.x=camera.x;cache.y=camera.y;cache.ready=ready;
        const brush=canvas.getContext('2d',{alpha:false});
        brush.setTransform(quality,0,0,quality,(margin-cache.x)*quality,(margin-cache.y)*quality);
        brush.imageSmoothingQuality='high';
        if(district.field){
            brush.save();brush.scale(scale,scale);
            drawField(brush,district,(cache.x-margin)/scale,(cache.y-margin)/scale,
                (cache.x+width+margin)/scale,(cache.y+height+margin)/scale);
            if(stone.naturalWidth){
                // Anchor the fine paving grain in world coordinates across tile joins.
                paving??=brush.createPattern(stone,'repeat');
                brush.globalCompositeOperation='multiply';
                brush.globalAlpha=.18;
                const unit=240/stone.naturalWidth;
                brush.scale(unit,unit);
                brush.fillStyle=paving;
                brush.fillRect((cache.x-margin)/(scale*unit),(cache.y-margin)/(scale*unit),
                    (width+2*margin)/(scale*unit),(height+2*margin)/(scale*unit));
            }
            brush.restore();
            if(district.field.n===1)drawBoundaries(brush,illustration,scale);
        }else{
            drawDistrictImage(brush,district,0,0,1672*scale,941*scale);
            drawBoundaries(brush,illustration,scale);
        }
    }
    ctx.drawImage(canvas,cache.x-margin,cache.y-margin,canvas.width/quality,canvas.height/quality);
}

// Reveal the floor beneath foreground objects locally around actors.
function prepareFront(zone,image){
    const patch=document.createElement('canvas');
    patch.width=patch.height=56;
    const brush=patch.getContext('2d');
    const ratio=image.naturalWidth/1672;
    const [x,y]=zone.tile;
    brush.drawImage(image,x*ratio,y*ratio,32*ratio,32*ratio,0,0,56,56);
    const fade=brush.createRadialGradient(28,28,9,28,28,28);
    fade.addColorStop(0,'rgba(0,0,0,.72)');
    fade.addColorStop(1,'transparent');
    brush.globalCompositeOperation='destination-in';
    brush.fillStyle=fade;
    brush.fillRect(0,0,56,56);
    const shapes=zone.front.map(points=>{
        const path=new Path2D();
        for(const [x,y] of points)path.lineTo(x,y);
        path.closePath();
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        return {path,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
    });
    return {patch,shapes};
}
export function revealMarket(ctx,district,actors,scale){
    const {image,illustration}=district;
    if(!illustration.front?.length||!image.complete||!image.naturalWidth)return;
    const {patch,shapes}=illustration.mask??=prepareFront(illustration,image);
    ctx.save();
    ctx.scale(scale,scale);
    for(const actor of actors){
        const x=actor.x/scale,y=actor.y/scale;
        for(const shape of shapes){
            if(x<shape.left-10||x>shape.right+10||y<shape.top||y>shape.bottom)continue;
            ctx.save();
            ctx.clip(shape.path);
            ctx.drawImage(patch,x-28,y-38);
            ctx.restore();
        }
    }
    ctx.restore();
}
