import {WORLD} from './stage.js?v=roads2';

export const DISTRICT_COUNT=10;
const columns=5;
export const DISTRICTS=[1,2,0,3,4,5,6,7,8,9];
const names=['중심 전장','북서 외곽','서쪽 회랑','동쪽 회랑','북동 전망대','남서 전초','남서 고개','남부 광장','남동 회랑','남동 전초'];
const exits=[
    {dx:-1,dy:0,x:100,y:470,label:'서쪽'},
    {dx:1,dy:0,x:1572,y:470,label:'동쪽'},
    {dx:0,dy:-1,x:836,y:90,label:'북쪽'},
    {dx:0,dy:1,x:836,y:851,label:'남쪽'}
];
const borderEntrances={0:{x:125,y:460},1:{x:1545,y:455},3:{x:810,y:886}};
const palettes=[
    ['#3a2b48','#906e9a','#b477b8'],['#233341','#637b8c','#b0cde5'],
    ['#312745','#72648a','#bc9ae6'],['#2f4354','#8296a6','#bcd8eb'],
    ['#402820','#956853','#f8a560'],['#1c3b43','#5e8990','#75d9d3'],
    ['#253b45','#648b9b','#83dcbb'],['#26364f','#738cb1','#afcffc'],
    ['#49353f','#997688','#f2b7b2'],['#392844','#8c6f9a','#e1b0f1']
];

export function districtName(area){return names[area]??names[0];}

export function districtExits(area){
    const index=DISTRICTS.indexOf(area);
    if(index<0)return [];
    const row=Math.floor(index/columns),col=index%columns;
    return exits.flatMap((exit,direction)=>{
        const x=col+exit.dx,y=row+exit.dy;
        if(x<0||x>=columns||y<0||y>=DISTRICT_COUNT/columns)return [];
        const to=DISTRICTS[y*columns+x];
        return [{...exit,...(area===0?borderEntrances[direction]:null),to,returnDirection:direction^1}];
    });
}

export function districtPalette(stage){return palettes[stage-1]??palettes[0];}

function pavingPattern(ctx,stone){
    const tile=document.createElement('canvas');
    tile.width=96;tile.height=72;
    const graphics=tile.getContext('2d');
    graphics.fillStyle=stone;graphics.fillRect(0,0,tile.width,tile.height);
    for(let row=0;row<4;row++)for(let column=-1;column<4;column++){
        const x=column*32+(row%2)*16,y=row*18;
        graphics.fillStyle=(row*3+column*5)%4===0?'#eadbb516':'#2419290d';
        graphics.fillRect(x+1,y+1,30,16);
        graphics.fillStyle='#120b201a';graphics.fillRect(x,y+17,32,1);graphics.fillRect(x+31,y,1,18);
    }
    return ctx.createPattern(tile,'repeat')??stone;
}

export function drawFlatGround(ctx,stage){
    const {width,height}=WORLD;
    const [shade,stone]=districtPalette(stage);
    ctx.fillStyle=pavingPattern(ctx,stone);
    ctx.fillRect(0,0,width,height);
    ctx.strokeStyle=shade;ctx.lineWidth=4;
    ctx.strokeRect(2,2,width-4,height-4);
}
