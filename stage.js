const BASE_WORLD={width:1672,height:941};
export const WORLD={...BASE_WORLD,left:0,top:0};
let field=null;
let roadX,roadY;
let worldScale=1;
export const CAMP={x:836,y:815,radius:90};
export const SHOP={x:424,y:435,radius:112};
const paths=[
    [37,[[836,878],[837,805],[863,739],[911,635],[953,569],[982,508]]],
    [34,[[912,635],[821,649],[756,678],[655,690],[671,636],[663,597],[615,561],[550,526],[535,478],[584,432]]],
    [54,[[584,432],[491,451],[425,435],[337,455],[232,473],[137,445]]],
    [31,[[137,445],[105,398],[106,345],[143,297],[214,257],[279,242],[374,251],[478,254],[548,229]]],
    [33,[[584,432],[695,424],[791,429],[842,472],[940,503],[982,508],[1092,487],[1213,449],[1232,399],[1165,338],[1063,309],[963,302],[857,331],[792,386],[791,429]]],
    [32,[[548,229],[601,175],[649,117],[751,102],[831,129],[903,176],[974,215],[1054,243]]],
    [28,[[963,302],[1001,264],[1054,243],[1145,247],[1237,289],[1293,308],[1312,263],[1338,215],[1393,187],[1453,179]]],
    [34,[[1213,449],[1318,495],[1425,448],[1494,475],[1584,527],[1621,598],[1606,681],[1541,734],[1450,772],[1363,767],[1265,714],[1183,636],[1104,602],[1036,573],[982,508]]]
];
function segmentGap(x,y,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
    return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2;
}
function roadsFrom(layout){
    return layout.flatMap(([radius,points])=>points.slice(1).map((b,i)=>({a:points[i],b,radius:radius**2})));
}
let roads=roadsFrom(paths);
let walkAreas=[];
let blockedAreas=[];
let flatGround=false;
const footOffsets=[[0,0],[-3,0],[3,0],[0,-3],[0,3]];
function polygonRegion(vertices){
    return {
        vertices,
        left:Math.min(...vertices.map(([x])=>x)),right:Math.max(...vertices.map(([x])=>x)),
        top:Math.min(...vertices.map(([,y])=>y)),bottom:Math.max(...vertices.map(([,y])=>y))
    };
}
function insideRegion(x,y,area){
    if(x<area.left||x>area.right||y<area.top||y>area.bottom)return false;
    let inside=false;
    for(let i=0,j=area.vertices.length-1;i<area.vertices.length;j=i++){
        const [ax,ay]=area.vertices[i], [bx,by]=area.vertices[j];
        if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside;
}
export const COMBO=[
    {name:'주먹',range:89,damage:17,length:325,impact:.44,step:12,lift:0,color:'#ffc773'},
    {name:'앞차기',kick:'front',range:100,damage:20,length:410,impact:.48,step:16,lift:0,color:'#f5c698'},
    {name:'어퍼컷',range:90,damage:22,length:383,impact:.48,step:11,lift:6,color:'#ffd98a'},
    {name:'훅',range:94,damage:19,length:365,impact:.47,step:14,lift:0,color:'#ffd07d'},
    {name:'앞돌려차기',kick:'round',range:104,damage:23,length:480,impact:.54,step:16,lift:0,color:'#e4c8ff'},
    {name:'뒤돌려차기',kick:'spin',range:111,damage:24,length:510,impact:.58,step:18,lift:0,color:'#b7ddff'},
    {name:'점프 뒤돌려차기',kick:'jumpSpin',range:118,damage:29,length:650,impact:.60,step:20,lift:24,color:'#91ebff'},
    {name:'옆차기',kick:'side',range:106,damage:23,length:475,impact:.53,step:18,lift:0,color:'#a4d4ff'},
    {name:'이단옆차기',kick:'flying',range:117,damage:27,length:615,impact:.55,step:21,lift:34,color:'#ffe0a8'}
];
export const KICKS=['front','round','side','flying','jumpSpin'].map(kind=>COMBO.findIndex(move=>move.kick===kind));
export const COIN_RADIUS=150;
export function randomAttackPair(random=Math.random){
    const first=Math.floor(random()*COMBO.length);
    const roll=Math.floor(random()*(COMBO.length-1));
    return [first,roll>=first?roll+1:roll];
}
export function canWalk(x,y){
    if(!(x>=WORLD.left&&y>=WORLD.top&&x<=WORLD.left+WORLD.width&&y<=WORLD.top+WORLD.height))return false;
    if(field){
        const u=x/worldScale,v=y/worldScale;
        const a=u-1672*Math.floor(u/1672),b=v-941*Math.floor(v/941);
        if(Math.abs(a-836)<roadX||Math.abs(b-450)<roadY)return true;
        if(u!==a||v!==b)return insideRegion(a,b,field);
    }
    if(flatGround)return true;
    if(walkAreas.length){
        return footOffsets.every(([dx,dy])=>
            walkAreas.some(area=>insideRegion((x+dx)/worldScale,(y+dy)/worldScale,area))&&
            !blockedAreas.some(area=>insideRegion((x+dx)/worldScale,(y+dy)/worldScale,area)));
    }
    return roads.some(edge=>segmentGap(x/worldScale,y/worldScale,edge.a,edge.b)<=edge.radius);
}
export function canTravel(from,to){
    // Sample narrow corners at the same resolution as movement on the expanded market.
    const steps=Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/(worldScale>1?2:5));
    for(let i=0;i<=steps;i++){
        const t=i/Math.max(steps,1);
        if(!canWalk(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t))return false;
    }
    return true;
}
let GRID=10, COLS=Math.ceil(BASE_WORLD.width/GRID), ROWS=Math.ceil(BASE_WORLD.height/GRID);
function point(index){return {x:WORLD.left+index%COLS*GRID*worldScale,y:WORLD.top+Math.floor(index/COLS)*GRID*worldScale};}
function walkableNodes(){
    return Array.from({length:COLS*ROWS},(_,index)=>{
        const p=point(index);return canWalk(p.x,p.y);
    });
}
let nodes=walkableNodes();
let roadPoints=[];
function nearby(origin,radius){
    if(!field||!Number.isFinite(radius))return roadPoints;
    const size=GRID*worldScale,points=[];
    const x=(origin.x-WORLD.left)/size,y=(origin.y-WORLD.top)/size,r=radius/size;
    for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(ROWS-1,y+r);j++)
        for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(COLS-1,x+r);i++)
            if(nodes[j*COLS+i])points.push(point(j*COLS+i));
    return points;
}
export function nearestRoad(target,maxDistance=Infinity){
    if(canWalk(target.x,target.y))return target;
    let nearest=null,best=maxDistance;
    for(const candidate of nearby(target,field?Math.min(1200,maxDistance):maxDistance)){
        const gap=Math.hypot(candidate.x-target.x,candidate.y-target.y);
        if(gap<best){nearest=candidate;best=gap;}
    }
    return nearest;
}
export function randomEnemyPosition(origin,excluded,random=Math.random,minDistance=115,maxDistance=490,visible=()=>true){
    const candidates=nearby(origin,maxDistance).filter(point=>{
        const gap=Math.hypot(point.x-origin.x,point.y-origin.y);
        return gap>=minDistance&&gap<=maxDistance&&visible(point)&&excluded.every(area=>Math.hypot(point.x-area.x,point.y-area.y)>=area.radius);
    });
    while(candidates.length){
        const index=Math.floor(random()*candidates.length);
        const [candidate]=candidates.splice(index,1);
        if(routeTo(origin,candidate).length)return candidate;
    }
    return origin;
}
export function configureStage(spec){
    worldScale=spec.worldScale??1;
    field=spec.field?polygonRegion(spec.field.contour):null;
    [roadX,roadY]=spec.field?.road??[72,47];
    const radius=spec.field?.radius??0;
    WORLD.left=-radius*BASE_WORLD.width*worldScale;
    WORLD.top=-radius*BASE_WORLD.height*worldScale;
    WORLD.width=BASE_WORLD.width*worldScale*(2*radius+1);
    WORLD.height=BASE_WORLD.height*worldScale*(2*radius+1);
    GRID=field?24:10;
    COLS=Math.ceil(WORLD.width/(GRID*worldScale));
    ROWS=Math.ceil(WORLD.height/(GRID*worldScale));
    flatGround=spec.flatGround===true;
    roads=roadsFrom(Array.isArray(spec.roads)&&spec.roads.length ? spec.roads : paths);
    walkAreas=(spec.walkAreas??[]).map(polygonRegion);
    blockedAreas=(spec.blockedAreas??[]).map(polygonRegion);
    nodes=walkableNodes();
    roadPoints=field?[]:nodes.flatMap((walkable,index)=>walkable?[point(index)]:[]);
    const tier=spec.number-1;
    return ENEMIES.map((enemy,index)=>({
        ...enemy,
        x:spec.positions[index][0]*worldScale,y:spec.positions[index][1]*worldScale,
        health:Math.round(enemy.health*(1+tier*.11)),
        damage:enemy.damage+Math.floor(tier*.55),
        ...spec.enemies?.[index]
    }));
}
function closestNode(p){
    const cx=Math.round((p.x-WORLD.left)/(GRID*worldScale)),cy=Math.round((p.y-WORLD.top)/(GRID*worldScale));
    let closest=-1,best=Infinity;
    for(let y=Math.max(0,cy-3);y<=Math.min(ROWS-1,cy+3);y++){
        for(let x=Math.max(0,cx-3);x<=Math.min(COLS-1,cx+3);x++){
            const index=y*COLS+x,at=point(index);
            if(!nodes[index])continue;
            const d=(p.x-at.x)**2+(p.y-at.y)**2;
            if(d<best&&canTravel(p,at)){best=d;closest=index;}
        }
    }
    return closest;
}
export function routeTo(from,to){
    if(canTravel(from,to))return [to];
    if(field){
        // All plazas meet on the same two axes. Long paths only need local searches at the ends.
        const hub=p=>({x:(Math.floor(p.x/worldScale/1672)*1672+836)*worldScale,
                      y:(Math.floor(p.y/worldScale/941)*941+450)*worldScale});
        const a=hub(from),b=hub(to);
        if(a.x!==b.x||a.y!==b.y){
            const first=localPath(from,a),last=localPath(b,to);
            if(!first.length||!last.length)return [];
            return [...first,...(a.x!==b.x&&a.y!==b.y?[{x:b.x,y:a.y}]:[]),b,...last];
        }
    }
    return localPath(from,to);
}
function localPath(from,to){
    if(canTravel(from,to))return [to];
    const first=closestNode(from),last=closestNode(to);
    if(first<0||last<0)return [];
    const prev=new Int32Array(nodes.length).fill(-1);
    const queue=[first];prev[first]=first;
    for(let head=0;head<queue.length&&prev[last]<0;head++){
        const index=queue[head],cx=index%COLS,cy=Math.floor(index/COLS);
        for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]){
            const x=cx+dx,y=cy+dy,next=y*COLS+x;
            if(x<0||x>=COLS||y<0||y>=ROWS||!nodes[next]||prev[next]>=0)continue;
            if(!canTravel(point(index),point(next)))continue;
            prev[next]=index;queue.push(next);
        }
    }
    if(prev[last]<0)return [];
    const reversed=[to];
    for(let index=last;;index=prev[index]){
        reversed.push(point(index));if(index===first)break;
    }
    const ordered=reversed.reverse(), path=[];
    let anchor=from, cursor=0;
    while(cursor<ordered.length){
        let next=cursor;
        while(next+1<ordered.length&&canTravel(anchor,ordered[next+1]))next++;
        anchor=ordered[next];path.push(anchor);cursor=next+1;
    }
    return path;
}
export const ENEMIES=[
 {art:0,name:'폐역 방랑자',x:895,y:681,health:46,damage:4,range:48,speed:57,interval:2000},
 {art:1,name:'수정여우',x:949,y:570,health:47,damage:4,range:46,speed:83,interval:1880,effect:'slow'},
 {art:4,name:'이끼 연금술사',x:949,y:498,health:59,damage:5,range:85,speed:44,interval:2250},
 {art:2,name:'폐역 순찰자',x:841,y:472,health:64,damage:5,range:58,speed:51,interval:2050},
 {art:3,name:'별빛 그림자',x:698,y:423,health:66,damage:5,range:76,speed:68,interval:2210,effect:'slow'},
 {art:5,name:'환승역 경비병',x:330,y:456,health:77,damage:6,range:60,speed:56,interval:2000},
 {art:6,name:'수정갈기 늑대',x:548,y:229,health:78,damage:6,range:54,speed:81,interval:1850},
 {art:8,name:'월광 망령',x:751,y:103,health:83,damage:6,range:88,speed:57,interval:2150,effect:'slow'},
 {art:9,name:'청동 갑충',x:1054,y:242,health:94,damage:7,range:58,speed:59,interval:1950},
 {art:7,name:'석문 수호자',x:1419,y:183,health:151,damage:9,range:85,speed:45,interval:2250,effect:'burn',boss:true}
];
export function weaponProfile(id,kind=''){
    const known=({
        w1:{range:280,cooldown:365,color:'#f9bd6c'},
        w2:{range:323,cooldown:550,color:'#a9d5fe'},
        w3:{range:251,cooldown:678,color:'#b7e680'},
        w4:{range:87,cooldown:475,color:'#ffbb89'},
        w5:{range:285,cooldown:790,color:'#ffc995'}
    })[id];
    if(known)return known;
    if(kind.includes('활'))return {range:340,cooldown:550,color:'#ffe488'};
    return kind.includes('근접')?{range:92,cooldown:485,color:'#edcd9c'}
        :kind.includes('연사')?{range:287,cooldown:390,color:'#ffe3a5'}
        :{range:263,cooldown:650,color:'#b9adff'};
}
