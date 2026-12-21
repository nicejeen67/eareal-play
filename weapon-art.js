const atlas=new Image();
atlas.src='./assets/relics.png';
const cache=new Map();

// The first pixel can be part of a light border. Sample inside all four corners.
function matte(p,w,h){
    const samples=[[],[],[]];
    for(const x of [5,w-10])for(const y of [5,h-10]){
        for(let j=y;j<y+5;j++)for(let i=x;i<x+5;i++){
            for(let k=0;k<3;k++)samples[k].push(p[(j*w+i)*4+k]);
        }
    }
    return samples.map(values=>values.sort((a,b)=>a-b)[50]);
}

function cutout(source,row,grade){
    const sheet=row!=null, tile=document.createElement('canvas');
    const w=tile.width=sheet?240:source.naturalWidth;
    const h=tile.height=sheet?240:source.naturalHeight;
    const c=tile.getContext('2d');
    if(sheet){
        // The two ornate crescents extend left of the regular grid.
        if(row===4&&grade===5)c.drawImage(source,986,984,266,260,0,0,w,h);
        else if(row===4&&grade===4)c.drawImage(source,744,994,240,240,0,0,w,h);
        else{
            const x=[130,383,625,878,1125][grade-1],y=[125,369,614,863,1114][row];
            c.drawImage(source,x-120,y-120,w,h,0,0,w,h);
        }
    }else c.drawImage(source,0,0);
    const pixels=c.getImageData(0,0,w,h),p=pixels.data;
    const [r,g,b]=sheet?[1,5,40]:matte(p,w,h);
    for(let i=0;i<p.length;i+=4){
        const contrast=sheet?Math.max(p[i]-r,p[i+1]-g,p[i+2]-b)
            :Math.max(Math.abs(p[i]-r),Math.abs(p[i+1]-g),Math.abs(p[i+2]-b));
        const alpha=Math.min(1,Math.max(0,(contrast-9)/(sheet?(grade>=4?65:34):22)));
        // Remove the navy matte from partially transparent light effects.
        if(sheet&&alpha>0&&alpha<1){
            p[i]=r+(p[i]-r)/alpha;
            p[i+1]=g+(p[i+1]-g)/alpha;
            p[i+2]=b+(p[i+2]-b)/alpha;
        }
        p[i+3]*=alpha;
    }
    c.putImageData(pixels,0,0);
    // Discard border pixels, including the horizontal rule on grade five tiles.
    c.clearRect(0,0,w,1);
    c.clearRect(0,h-1,w,1);
    c.clearRect(0,0,1,h);
    c.clearRect(w-1,0,1,h);
    return tile;
}

function artwork(id,row,grade){
    const key=row==null?id:row*5+grade;
    if(!cache.has(key)){
        const source=row==null?new Image():atlas;
        if(row==null)source.src='./assets/'+id+'.webp';
        const entry={};
        const prepare=()=>entry.tile=cutout(source,row,grade);
        if(source.naturalWidth)prepare();
        else source.addEventListener('load',prepare,{once:true});
        entry.source=source;
        cache.set(key,entry);
    }
    return cache.get(key);
}

export function texture(row,grade){return artwork(null,row,grade).tile;}
export function ordinaryTexture(id){return artwork(id).tile;}
export function weaponTexture(id,item){return artwork(id,item.atlasRow,item.grade).tile;}

export function weaponIcon(id,item){
    const entry=artwork(id,item.atlasRow,item.grade);
    const icon=new Image();
    icon.alt=item.name;
    if(item.atlasRow!=null)icon.className='relic-icon';
    const show=()=>{icon.src=entry.url??=entry.tile.toDataURL();};
    if(entry.tile)show();
    else entry.source.addEventListener('load',show,{once:true});
    return icon;
}
