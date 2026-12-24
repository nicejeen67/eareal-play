import {bearName,drawBear} from './rune-bear.js?v=walk8';
import {edgeFetch,fieldSocketURL} from './client.js?v=field1';
import {weaponSound,swordWind,impactSound,coinSound,travelSound,setMusicActive,riftSound,combatMusic,shatterSound} from './sound.js?v=glass1';
import {drawStopPotion,throwDuration,burstDuration} from './stop-potion.js';
import {raiseLight,drawRisingLight} from './rising-light.js';
import {weaponTexture,weaponIcon} from './weapon-art.js';
import {chamber,guardian,loadGuardian,guardianTravel,enemyImpact,castLength,startGuardianCast,inGuardianCast} from './guardians.js?v=paths1';
import {showRift} from './rift.js?v=rift2';
import {drawMoonOrbit,spinFlight,spinVisual,drawSpinArc,weaponRow,spinArrow,volleySize,
    flightSeconds,aimFlyingBow,flyingIdle,kickPose,drawHeld,weaponMotion,poseOffset,attackView,
    releaseShot,onShotPath,drawRig,drawAxialAttack,drawCombatPose,drawFlight,closeMoonRange} from './combat-motion.js?v=airspin3';
import {setWingArt} from './limbs.js?v=grip2';
import {recordStep,loadGaits,drawGait} from './gait.js?v=grip2';
import {clearFloor} from './footing.js?v=4';
import {drawTerrain,revealMarket,drawDistrictImage} from './market.js?v=roads2';
import {createField,sector} from './skyway.js?v=roads2';
import {drawTower,drawAtmosphere} from './towers.js';
import {COMBO,KICKS, COIN_RADIUS, CAMP, SHOP, WORLD, ENEMIES, canWalk, canTravel, configureStage, routeTo, nearestRoad, randomEnemyPosition, randomAttackPair, weaponProfile} from './stage.js?v=roads2';
import {renderEvolution} from './evolution-gallery.js';
import {DISTRICT_COUNT,DISTRICTS,districtName,districtExits,drawFlatGround} from './districts.js?v=roads2';

import {heroStats,abilities,castRange} from './hero.js?v=seraelBow4';
const $=id=>document.getElementById(id);
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const notice=(id,text='')=>{if($(id).textContent!==text)$(id).textContent=text;};
const catalog=await fetch('./assets/catalog.json?v=glass1').then(response=>response.json());
const lifePotions={lifeBloom:['생명의 꽃이슬',800,'본인 또는 주변 한 명의 체력 완전 회복'],lifeChorus:['동맹의 성수',2000,'같은 단계에 접속한 동맹 전원과 본인의 체력 완전 회복']};
for(const [id,[name,price,effect]] of Object.entries(lifePotions)){
    const summary='루미에나 전용 · '+effect+' · 부활 불가';
    catalog.items[id]={name,category:'마법',summary,description:summary,grade:1,shopStage:1,damage:0};
    catalog.shop[id]=price;
}
const items=catalog.items,roles=catalog.roles,prices=catalog.shop;
function weaponLife(id,w,price){
    const trait=w.kind??['','연사','정밀','범위','근접','중격'][Number(id.at(-1))];
    const bonus=trait.includes('연사')?6:trait.includes('근접')?5:trait.includes('범위')?3:trait.includes('정밀')?2:1;
    return 12+4*w.grade+3*w.shopStage+Math.round(Math.sqrt(price)/2)+bonus;
}
for(const [id,w] of Object.entries(items))if(w.category==='무기')w.durability=weaponLife(id,w,prices[id]);
$('magic-bar').max=Math.max(...Object.keys(roles).map(role=>heroStats(role,10).magic));
const imageCache=new Map();
const stageOutfits=new Map();
function image(key){
    if(!imageCache.has(key)){const img=new Image();img.src='./assets/'+key+'.webp';imageCache.set(key,img);}
    return imageCache.get(key);
}
function outfitSource(role,stage){
    return './assets/evolution/'+role+'-'+String(stage).padStart(2,'0')+'.webp';
}
function prepareOutfit(original){
    const width=original.naturalWidth,height=original.naturalHeight;
    const buffer=document.createElement('canvas');
    buffer.width=width;buffer.height=height;
    const graphics=buffer.getContext('2d');
    graphics.drawImage(original,0,0);
    const pixels=graphics.getImageData(0,0,width,height),data=pixels.data;
    const edges=[[],[],[]];
    for(let y=0;y<height;y+=4){
        for(const x of [1,width-2]){
            const offset=(y*width+x)*4;
            edges.forEach((channel,index)=>channel.push(data[offset+index]));
        }
    }
    const background=edges.map(channel=>channel.sort((a,b)=>a-b)[Math.floor(channel.length/2)]);
    // Remove contiguous patches of studio backdrop, preserving small highlights
    // on pale fabric. A separate low-chroma tolerance handles floor shadows.
    const total=width*height,mask=new Uint8Array(total),queue=new Int32Array(total);
    for(let i=0;i<total;i++){
        const k=i*4,r=data[k],g=data[k+1],b=data[k+2];
        const delta=Math.max(Math.abs(r-background[0]),Math.abs(g-background[1]),Math.abs(b-background[2]));
        const floor=i>=total*.84&&Math.max(r,g,b)-Math.min(r,g,b)<12&&r>121&&r<207;
        if(delta<=12||floor)mask[i]=1;
    }
    for(let i=0;i<total;i++){
        if(mask[i]!==1)continue;
        let count=1;
        queue[0]=i;mask[i]=2;
        for(let j=0;j<count;j++){
            const k=queue[j];
            if(k%width&&mask[k-1]===1){mask[k-1]=2;queue[count++]=k-1;}
            if((k+1)%width&&mask[k+1]===1){mask[k+1]=2;queue[count++]=k+1;}
            if(mask[k-width]===1){mask[k-width]=2;queue[count++]=k-width;}
            if(mask[k+width]===1){mask[k+width]=2;queue[count++]=k+width;}
        }
        if(count>=65||i<width)for(let j=0;j<count;j++)data[queue[j]*4+3]=0;
    }
    let left=width,top=height,right=-1,bottom=-1;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const offset=(y*width+x)*4;
        if(data[offset+3]>=128){
            left=Math.min(left,x);right=Math.max(right,x);
            top=Math.min(top,y);bottom=Math.max(bottom,y);
        }
    }
    if(right<left||bottom<top)return null;
    graphics.putImageData(pixels,0,0);
    const figure=document.createElement('canvas');
    figure.width=right-left+1;figure.height=bottom-top+1;
    figure.getContext('2d').drawImage(buffer,left,top,figure.width,figure.height,0,0,figure.width,figure.height);
    return figure;
}
function loadStageOutfit(role,stage){
    if(stage===1)return Promise.resolve(null);
    const url=outfitSource(role,stage);
    if(!stageOutfits.has(url))stageOutfits.set(url,new Promise(resolve=>{
        const source=new Image();
        source.onerror=()=>resolve(null);
        source.onload=()=>{
            try{resolve(prepareOutfit(source));}
            catch{resolve(null);}
        };
        source.src=url;
    }));
    return stageOutfits.get(url);
}

async function api(path,data){
    const response=await edgeFetch('/api'+path,data===undefined?{}:{
        keepalive:['/stage/elite','/stage/patrol','/stage/defeat','/stage/coins','/stage/field-coins','/stage/collect'].includes(path),
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    });
    const value=await response.json();
    if(!response.ok){
        const oldBag=me?.inventoryLimit<bagKeys.length&&value.error?.includes('보관함에 빈 공간');
        const error=new Error(oldBag?bagRestartMessage():value.error??'요청을 처리할 수 없습니다.');
        error.status=response.status;
        throw error;
    }
    return value;
}
let me=null,selected=null,player=null,isBattle=false,game=null,busy=false,loginMode=true;
const field=$('field'),ctx=field.getContext('2d');
let viewWidth=field.width,viewHeight=field.height;
// Scale the world once, keeping movement, hit boxes and HUD in their own units.
const battleScale=.7;
let cameraZoom=2.45*battleScale;
let cameraWidth=viewWidth/cameraZoom,cameraHeight=viewHeight/cameraZoom;
const heroHeight=24;
const heroScale=1.15*1.15*.8;
const enemyHeight=foe=>heroHeight*heroScale*(game?.actorScale??1)*(foe.boss?3:foe.elite?2:1)*.85;
const gameSpeed=.7;
const attackSpeed=1.5;
const weaponAttackSpeed=attackSpeed*1.5;
const respawnMs=500;
const burrowDuration=840;
function burrowPosition(g,now){
    const {from,start}=g.burrow;
    const t=clamp((now-start)/burrowDuration,0,1);
    const travel=clamp((t-.25)/.5,0,1);
    const u=travel*travel*(3-2*travel);
    return {x:from.x+(g.hero.x-from.x)*u,y:from.y+(g.hero.y-from.y)*u,t};
}
const gameTime=()=>game?.readyTime??performance.now()*gameSpeed;
const inputs=new Set();
import {createChat} from './chat.js?v=party4';
import {createFieldSync} from './field-sync.js?v=field9';
const fieldSync=createFieldSync(typeof fieldSocketURL==='undefined'?null:fieldSocketURL,roles,WORLD,scalePoint,(peer,stage)=>{
    loadStageOutfit(peer.role,stage).then(art=>{if(peer.form===stage)peer.outfit=art;});
    loadGaits(peer.role,stage);
},streamMonsters,combatTargets);
window.addEventListener('pagehide',fieldSync.stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)fieldSync.stop();});
const chat=createChat(api,inputs,openAlliance);
const effects=[];
const loot=[];
const coins=[];
let camp=CAMP,shop=SHOP,stageEnemies=ENEMIES;
const enemyRangeScale=.5;
const enemyRange=kind=>kind.range*game.reachScale*enemyRangeScale;
let districtMap=null;
const districtArtwork=new Map();
let lastSave=0;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let priorFrame=0;

function resizeBattle(){
    if(!isBattle||!game||!field.clientWidth||!field.clientHeight)return;
    const w=field.clientWidth,h=field.clientHeight;
    // Keep the original 16:9 framing and extend the longer axis.
    const unit=Math.max(.59,Math.min(w/1120,h/630),w/(WORLD.width*cameraZoom),h/(WORLD.height*cameraZoom));
    viewWidth=w/unit;viewHeight=h/unit;
    cameraWidth=viewWidth/cameraZoom;cameraHeight=viewHeight/cameraZoom;
    followCamera(true);
}
addEventListener('resize',resizeBattle);
$('guide').onclick=()=>{inputs.clear();$('guide-panel').showModal();};
const transparency=$('hud-transparency');
function updateGlass(){
    const percent=transparency.valueAsNumber;
    document.body.style.setProperty('--shade',String(1-percent/100));
    $('hud-value').value=percent+'%';
}
try{transparency.value=localStorage.getItem('eareal.hudTransparency')??'60';}catch{}
updateGlass();
transparency.oninput=updateGlass;
transparency.onchange=()=>{
    try{localStorage.setItem('eareal.hudTransparency',transparency.value);}catch{}
};
for(const panel of document.querySelectorAll('main dialog')){
    panel.addEventListener('click',event=>{
        if(event.target!==panel)return;
        const rect=panel.getBoundingClientRect();
        if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)panel.close();
    });
}
let battleFullscreen=false;
$('fullscreen').hidden=!document.fullscreenEnabled;
$('fullscreen').onclick=async()=>{
    try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else {
            await document.documentElement.requestFullscreen();
            battleFullscreen=true;
        }
    }catch{notice('battle-status','전체화면을 사용할 수 없습니다. PC에서는 F11을 눌러 보세요.');}
};
document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement)battleFullscreen=false;
    $('fullscreen').querySelector('span').textContent=document.fullscreenElement?'전체화면 종료':'전체화면';
    resizeBattle();
});
function screen(id){
    setMusicActive(['lobby','ready','battle'].includes(id));
    for(const key of ['auth','password-panel','lobby','ready','battle'])$(key).hidden=key!==id;
    $('account-actions').hidden=!me;
    isBattle=id==='battle';
    const waiting=id==='ready';
    if(waiting)$('room-chat').append($('chat'));
    else if($('room-chat').contains($('chat')))$('battle').insertBefore($('chat'),$('battle').querySelector('.utilities'));
    $('chat').setAttribute('aria-label',waiting?'대기실 전체 채팅':'전장 채팅');
    chat.start(isBattle||waiting?game:null,player?.id,me?.id,waiting);
    document.body.classList.toggle('playing',isBattle);
    document.body.classList.toggle('preparing',id==='ready');
    (isBattle?$('guide-panel'):document.querySelector('.hero-banner')).append($('account-actions'));
    if(isBattle)resizeBattle();
    else if(battleFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    inputs.clear();
    if(!isBattle)closeDialogs();
}
function closeDialogs(){
    for(const id of ['sale-panel','ally-panel','inventory-panel','armory-panel','shop-panel','portal-panel','guide-panel','travel-panel'])if($(id).open)$(id).close();
}
function menuOpen(){return !!$('life-panel')?.open||['sale-panel','ally-panel','inventory-panel','armory-panel','shop-panel','portal-panel','guide-panel','travel-panel'].some(id=>$(id).open);}
function authMode(log){
    loginMode=log;
    $('login').hidden=!log;$('signup').hidden=log;
    $('show-login').classList.toggle('primary',log);
    $('show-signup').classList.toggle('primary',!log);
    notice('auth-status');
}
const basicTestForm=new Set();
function testerForm(stage,id=selected){return me?.testTravel===true&&stage===1&&!basicTestForm.has(id);}
const testStage=$('test-stage');
testStage.add(new Option('1단계 · 10단계 변신','transformed'));
for(let n=1;n<=10;n++)testStage.add(new Option(n+'단계',String(n)));
$('test-apply').onclick=()=>applyTestStage(false);
$('test-boss').onclick=()=>applyTestStage(true);
async function applyTestStage(boss){
    if(busy||!me?.testTravel||!selected)return;
    const owner=me.players.find(p=>p.id===selected),value=testStage.value;
    const target=value==='transformed'?1:Number(value);
    busy=true;
    try{
        if(target!==owner.stage){
            const result=await api('/stage/travel',{player:owner.id,stage:target});
            if(!me)return;
            me.players=me.players.map(p=>p.id===owner.id?result.player:p);
        }
        if(value==='1')basicTestForm.add(owner.id);
        else basicTestForm.delete(owner.id);
        lobby();
    }catch(e){if(!sessionError(e))notice('lobby-status',e.message);return;}
    finally{busy=false;}
    if(boss)await start(false,false,false,true);
}
function heroSource(role,stage){return stage===1?'./assets/hero-'+role+'.webp':outfitSource(role,stage);}
const portraitSources=new Map();
function setPortrait(target,role,stage){
    const src=heroSource(role,stage);
    if(target.dataset.source===src)return;
    target.dataset.source=src;
    if(stage!==1){target.src=src;return;}
    const key='hero-'+role,file=image(key);
    if(!portraitSources.has(key)){
        portraitSources.set(key,file.decode().then(()=>clearFloor(key,file).toDataURL()).catch(()=>src));
    }
    portraitSources.get(key).then(url=>{if(target.dataset.source===src)target.src=url;});
}
function roleImage(role,stage=1){
    const i=node('img');
    i.alt=roles[role].name+' '+stage+'단계';
    if(stage===1)setPortrait(i,role,stage);
    else{
        // Tester cards use the same transparent silhouette as the battlefield.
        const src=outfitSource(role,stage);
        if(!portraitSources.has(src)){
            portraitSources.set(src,loadStageOutfit(role,stage).then(figure=>figure?.toDataURL()||src));
        }
        portraitSources.get(src).then(url=>{i.src=url;});
    }
    return i;
}
function roleDetails(id,role){
    const detail=$(id);detail.replaceChildren();
    if(!role){detail.append(node('p','플레이어를 눌러 특징을 확인하세요.'));return;}
    detail.append(node('h3',role.name+' · '+role.title));
    const entries=[
        ['전투 특징',role.description],
        ['주무기',role.weapon],
        ['성장 후 주특기',role.specialty],
        ['1단계 기본 공격','모든 플레이어가 동일한 7동작 맨손·발차기 연계를 사용합니다.']
    ];
    for(const [heading,value] of entries){
        const line=node('p');line.append(node('strong',heading+' · '),document.createTextNode(value));detail.append(line);
    }
}
function roleFields(where,detail,used=[]){
    $(where).replaceChildren();roleDetails(detail);
    const gallery=where==='signup-roles'?$('signup-evolution'):null;
    if(gallery)renderEvolution(gallery,'');
    for(const [id,role] of Object.entries(roles)){
        const label=node('label');label.className='role';
        const radio=node('input');radio.type='radio';radio.name='role';radio.value=id;radio.required=true;
        radio.disabled=used.includes(id);
        const title=node('small',radio.disabled?'보유 중':role.title);
        radio.addEventListener('change',()=>{
            if(!radio.checked)return;
            roleDetails(detail,role);
            if(gallery){
                const stages=Array.from({length:10},(_,index)=>'./assets/evolution/'+id+'-'+String(index+1).padStart(2,'0')+'.webp');
                renderEvolution(gallery,role.name,stages);
            }
        });
        label.append(roleImage(id),node('strong',role.name),title,radio);$(where).append(label);
    }
}
function lobby(){
    screen('lobby');
    notice('lobby-title',me.testTravel?'테스트할 캐릭터 선택':'플레이어 선택');
    notice('lobby-status','');
    if(!me.players.some(p=>p.id===selected))selected=me.testTravel?null:me.players[0]?.id;
    $('players').replaceChildren();
    for(const p of me.players){
        const role=roles[p.role];const button=node('button');button.type='button';button.className='role';
        button.setAttribute('aria-pressed',String(p.id===selected));
        const transformed=testerForm(p.stage??1,p.id);
        if(me.testTravel)button.classList.add('outlined-hero');
        button.append(roleImage(p.role,transformed?10:me.testTravel?p.stage:1),node('strong',role.name),node('small',(p.campaignDone?'10단계 완료':(p.stage??1)+'단계')+' · '+(p.coins??0).toLocaleString('ko-KR')+'코인'));
        if(transformed)button.append(node('small','10단계 변신'));
        button.addEventListener('click',()=>{selected=p.id;lobby();});
        $('players').append(button);
    }
    const current=me.players.find(p=>p.id===selected);
    roleDetails('lobby-detail',current?roles[current.role]:null);
    $('test-travel').hidden=!me.testTravel||!current;
    if(current&&me.testTravel)testStage.value=testerForm(current.stage)?'transformed':String(current.stage);
    preBattleWeapons($('lobby-weapons'),current,me.weaponStock?.[current?.id]);
    $('start-stage').disabled=$('lobby-buy').disabled=!current;
    $('start-stage').textContent='개인 정비 대기실 · '+(current?.stage??1)+'단계';
    if(me.testTravel&&!current)$('start-stage').textContent='캐릭터를 선택하세요';
    $('add-panel').hidden=me.testTravel||me.players.length>=3;$('add-panel').open=false;
    roleFields('add-roles','add-detail',me.players.map(p=>p.role));
}
async function refreshAccount(enterBattle=false){
    me=await api('/me');
    if(!me.armoryEquipment)return returnToLogin('무기고 업데이트를 적용하려면 운영자에게 서버 업데이트를 요청하세요.');
    if(me.mustChange){passwordPanel(true);return;}
    if(enterBattle){
        let last;
        try{last=localStorage.getItem('eareal.last.'+me.id);}catch{}
        selected=me.players.find(p=>String(p.id)===last)?.id??me.players[0]?.id;
    }
    lobby();
    if(enterBattle&&selected)await start(false,true);
    else if(enterBattle)notice('lobby-status','개인 정비 대기실에 입장하려면 캐릭터를 추가하세요.');
}
function passwordPanel(required){
    screen('password-panel');
    $('password-form').reset();
    $('current-label').hidden=required;
    $('cancel-password').hidden=required;
    notice('password-status',required?'임시 비밀번호를 확인했습니다. 새 비밀번호를 정하세요.':'');
}
function sessionError(error){
    if(error.status!==401&&error.status!==403)return false;
    returnToLogin(error.message);
    return true;
}
function returnToLogin(message){
    const login=$('login'),account=me?.id??login.elements.namedItem('id').value;
    me=null;game=null;player=null;selected=null;
    history.replaceState(null,'','./?login=1');
    login.reset();
    login.elements.namedItem('id').value=account;
    login.elements.namedItem('password').type='password';
    screen('auth');authMode(true);notice('auth-status',message);
    login.elements.namedItem(account?'password':'id').focus();
}
async function leaveGame(logout){
    const g=game,playing=isBattle;
    if(g?.leaving)return;
    if(g)g.leaving=true;
    isBattle=false;
    try{
        if(g&&!g.returnPortal){
            await g.patrolPending;
            for(let i=0;i<100&&(g.fighting||busy);i++)await new Promise(resolve=>setTimeout(resolve,40));
            if(game!==g)return;
            if(g.fighting||busy||!await saveProgress(true))throw Error('진행 저장을 확인하지 못했습니다. 다시 시도해 주세요.');
        }
        if(logout){
            await api('/logout',{});
            returnToLogin('저장 후 로그아웃했습니다. 다시 로그인할 수 있습니다.');
        }else{
            await refreshAccount();
            game=null;player=null;
            notice('lobby-status','진행 상황을 저장했습니다.');
        }
    }catch(e){
        if(!me||sessionError(e))return;
        isBattle=playing;
        notice($('guide-panel').open?'exit-status':playing?'battle-status':g?'ready-status':'lobby-status',e.message);
    }finally{if(g)g.leaving=false;}
}
$('logout').onclick=()=>leaveGame(true);
$('show-login-password').onchange=event=>{
    $('login').elements.namedItem('password').type=event.target.checked?'text':'password';
};
$('login').addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.target,submit=form.querySelector('button[type="submit"]');
    if(submit.disabled)return;
    submit.disabled=true;
    notice('auth-status','로그인 중입니다.');
    try{
        const data=Object.fromEntries(new FormData(form));
        data.id=data.id.trim().toLowerCase();
        await api('/login',data);
        form.reset();form.elements.namedItem('password').type='password';
        history.replaceState(null,'','./');
        await refreshAccount(true);
    }catch(e){notice('auth-status',e.message);}
    finally{submit.disabled=false;}
});
$('signup').addEventListener('submit',async event=>{
    event.preventDefault();
    const submit=event.target.querySelector('button[type="submit"]');
    if(submit.disabled)return;
    const fields=new FormData(event.target);
    if(fields.get('password')!==fields.get('confirmation')){
        notice('auth-status','비밀번호와 비밀번호 확인이 일치하지 않습니다.');
        event.target.elements.namedItem('confirmation').focus();
        return;
    }
    fields.delete('confirmation');
    submit.disabled=true;
    notice('auth-status','가입 신청을 보내는 중입니다.');
    try{
        const data=Object.fromEntries(fields);
        data.birth=Number(data.birth);
        for(const field of ['phone','email'])data[field]=data[field].trim();
        const result=await api('/register',data);
        history.replaceState(null,'',result.signedIn?'./':'./?login=1');
        event.target.reset();roleFields('signup-roles','signup-detail');authMode(true);
        if(result.signedIn){
            await refreshAccount(true);
        }else notice('auth-status',result.message??'가입이 완료되었습니다. 로그인해 주세요.');
    }catch(e){notice('auth-status',e.message);}
    finally{submit.disabled=false;}
});
$('signup').addEventListener('invalid',event=>{
    const field=event.target;
    if(field.name==='role')notice('signup-detail','플레이어를 한 명 선택하세요.');
    else if(field.name==='id')notice('auth-status','아이디는 영문 소문자·숫자·밑줄 3~24자로 입력하세요.');
},true);
$('show-password').onclick=()=>passwordPanel(false);
$('cancel-password').onclick=()=>lobby();
$('password-form').addEventListener('submit',async event=>{
    event.preventDefault();const data=Object.fromEntries(new FormData(event.target));
    if(data.password!==data.confirmation){notice('password-status','새 비밀번호가 일치하지 않습니다.');return;}
    try{await api('/password',data);await refreshAccount(me.mustChange);}
    catch(e){if(!sessionError(e))notice('password-status',e.message);}
});
$('add-player').addEventListener('submit',async event=>{
    event.preventDefault();
    try{await api('/player/add',Object.fromEntries(new FormData(event.target)));await refreshAccount(!me.players.length);}
    catch(e){if(!sessionError(e))notice('lobby-status',e.message);}
});

function burrowWait(){return Math.max(0,Math.ceil(((player.relics?.burrowReadyAt??0)-Date.now())/1000));}
function stepName(){return player.role==='control'?'지하 이동':'순간이동';}
function stepStatus(){
    const s=player.step;
    if(!s)return '게임 서버 재시작 필요';
    if(player.role==='control')return burrowWait()?'지하 이동 '+burrowWait()+'초 후 사용 가능':'지하 이동 준비';
    const team=s.capacity===1?' · 동행 '+s.groups+'회':s.capacity?' · 최대 3명 동행':'';
    return stepName()+' '+s.left+'회'+team;
}
function cancelStep(){
    if(!game?.aimStep)return;
    game.aimStep=false;game.companions=[];
    field.style.cursor='';
    notice('battle-status','이동 선택 취소');
}
function attackRadius(g){
    return player.equipped?weaponReach(player.equipped):Math.max(...COMBO.map(move=>move.range))*g.reachScale;
}
function drawStepSeal(g,now){
    const r=COIN_RADIUS,tau=Math.PI*2,t=now/1000;
    ctx.save();
    ctx.translate(g.hero.x,g.hero.y);
    const aura=ctx.createRadialGradient(0,0,0,0,0,r);
    aura.addColorStop(0,'#70ffda16');
    aura.addColorStop(.72,'#4524aa36');
    aura.addColorStop(1,'#40ffdc78');
    ctx.fillStyle=aura;
    ctx.strokeStyle='#baffee';
    ctx.lineWidth=1.6;
    ctx.shadowColor='#00ffe5';
    ctx.shadowBlur=9+3*Math.sin(t*4);
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;
    ctx.rotate(-t*.38);
    ctx.strokeStyle='#f2ccff';ctx.lineWidth=.8;
    ctx.setLineDash([r*tau/32,r*tau/40]);
    ctx.beginPath();ctx.arc(0,0,r*.9,0,tau);ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(t*.64);
    for(let i=0;i<16;i++){
        ctx.rotate(tau/16);
        const d=i%4===0?6:3;
        ctx.fillStyle=i%4===0?'#ffe6a0':'#efffff';
        ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r-d,d*.53);
        ctx.lineTo(r-2*d,0);ctx.lineTo(r-d,-d*.53);ctx.fill();
    }
    ctx.restore();
}
function drawStepPrompt(g){
    const waiting=busy||g.motion||g.fighting;
    const label=g.stepping?'순간이동 중':waiting?'순간이동 준비 · 동작 종료 후 선택':'순간이동 준비  ·  원 밖의 바닥 클릭  ·  Esc 취소';
    ctx.save();
    ctx.translate(viewWidth/2,viewHeight*.22);
    ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const w=ctx.measureText(label).width+32;
    ctx.scale(Math.min(1,(viewWidth-16)/w),1);
    ctx.fillStyle='#10132bef';ctx.strokeStyle='#81ffde';ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(-w/2,-16,w,32,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#c2fff0';ctx.fillText(label,0,0);
    ctx.restore();
}
function aimStep(){
    const g=game;
    if(g.stepping)return;
    if(g.aimStep)return cancelStep();
    if(g.over||menuOpen()||(player.role!=='support'&&(busy||g.fighting||g.motion)))return;
    if(player.role!=='control'&&!player.step?.left){
        notice('battle-status',!player.step?'게임 서버를 다시 시작해 주세요.':
            g.stage.number===1?'1단계 순간이동 횟수를 모두 사용했습니다.':'이동 횟수를 모두 사용했습니다. 공간 이동 마법약을 사용하세요.');
        return;
    }
    inputs.clear();g.aim=0;g.chain=null;g.target=null;g.path=[];g.spaceUntil=0;g.aimStep=true;
    field.style.cursor='crosshair';
    notice('battle-status',stepStatus()+(player.role==='support'?' · 빛나는 원 밖의 바닥 클릭':' · 원 안의 바닥 클릭')+' · Esc 취소'+(g.companions.length?' · 동행 '+g.companions.length+'명':''));
}
function burrowAttack(manual){
    const g=game;
    if(!g||g.stepping||g.burrow||g.over||menuOpen())return;
    if(burrowWait())return notice('battle-status',stepStatus());
    if(manual)return aimStep();
    if(g.motion||g.fighting||busy){
        g.pendingBurrow={area:g.area,until:performance.now()+3000};
        notice('battle-status','현재 동작이 끝나면 지하 기습을 사용합니다. Esc 취소');
        return;
    }
    g.pendingBurrow=null;
    if(g.aimStep)cancelStep();
    const h=g.hero;
    const targets=livingEnemies().sort((a,b)=>distance(h,b)-distance(h,a));
    for(const foe of targets){
        // Look around the target for a walkable exit with a clear attack path.
        const toward=Math.atan2(h.y-foe.y,h.x-foe.x);
        for(const radius of [Math.min(24,19*g.scale),16,12,8]){
            for(const offset of [0,1,-1,2,-2,3,-3,4]){
                const angle=toward+offset*Math.PI/4;
                const point={x:foe.x+radius*Math.cos(angle),y:foe.y+radius*Math.sin(angle)};
                const gap=distance(h,point);
                if(gap<4||!canWalk(point.x,point.y)||!canTravel(point,foe))continue;
                if(g.district.gates.some(gate=>distance(gate,point)<40))continue;
                return executeStep(point,foe);
            }
        }
    }
    notice('battle-status','현재 구역에 기습할 적이 없습니다. 적이 나타나면 R을 누르세요.');
}
function arrive(g,result,ally=false){
    const from={...g.hero},point=scalePoint(result,g.scale);
    g.revision=result.revision;
    g.target=null;g.path=[];g.aim=0;g.chain=null;g.entryGate=null;
    g.aimStep=false;g.companions=[];field.style.cursor='';inputs.clear();
    Object.assign(g.hero,point,{walking:false});
    if(ally||player.role==='support')raiseLight(g.hero);
    const underground=!ally&&player.role==='control';
    const color=underground?'#deb1ff':'#83ffcd';
    g.burrow=underground?{from,start:gameTime()}:null;
    if(!underground){
        lineEffect(from,g.hero,color,420);
        hitEffect(from,from,color);hitEffect(g.hero,g.hero,color);
        followCamera(true);
    }
    if(ally)notice('battle-status','동맹 루미에나와 함께 순간이동했습니다.');
}
async function executeStep(point,ambushTarget=null){
    const g=game;
    if(busy||g.stepping||(!g.aimStep&&!ambushTarget)||g.motion||g.over)return;
    if(player.role==='support'&&(g.fighting||distance(point,g.hero)<=COIN_RADIUS)){
        notice('battle-status',g.fighting?'전투 동작이 끝나면 선택하세요.':'코인 획득 범위 밖의 바닥을 클릭하세요.');
        return;
    }
    const dest=storagePoint(point,g.scale);
    const gap=distance(point,g.hero)/g.scale;
    if(gap<1||(!ambushTarget&&player.role!=='support'&&gap>player.step.radius)||!canWalk(point.x,point.y)||g.district.gates.some(gate=>distance(gate,point)<40)){
        notice('battle-status',(player.role==='support'?'원 밖에서':'원 안에서')+' 타워 입구를 제외한 이동 가능한 바닥을 클릭하세요.');return;
    }
    busy=true;g.stepping=true;
    if(ambushTarget){
        inputs.clear();g.aim=0;g.chain=null;g.target=null;g.path=[];
        notice('battle-status','지하 기습 · '+ambushTarget.name);
    }
    try{
        const revision=g.revision;
        const saved=await saveProgress(true);
        if(game!==g||revision!==g.revision)return;
        if(!saved)throw Error('위치 저장 후 다시 시도하세요.');
        const ambush=ambushTarget?.patrol?storagePoint(ambushTarget,g.scale):ambushTarget?'campaign':undefined;
        const result=await api('/stage/step',{player:player.id,run:g.run,revision,area:g.area,
            ...dest,ambush,alliance:g.alliance,companions:g.companions});
        if(game!==g)return;
        const companions=g.companions,count=companions.length;
        setPlayer(result.player);
        arrive(g,result);g.ignoreTapUntil=performance.now()+350;
        for(const peer of g.nearby??[])if(companions.includes(peer.id))raiseLight(peer);
        if(g.burrow){
            g.burrow.target=ambushTarget;
            if(ambushTarget)g.face=ambushTarget.x<g.hero.x?-1:1;
        }
        if(player.role==='support')heal(g.stats.hp*.3,gameTime());
        notice('battle-status',g.burrow?(ambushTarget?'지하 이동 중 · '+ambushTarget.name:stepStatus()):stepStatus()+' 남음'+(count?' · '+count+'명 동행 완료':''));
        await saveProgress(true);
    }catch(e){
        if(!sessionError(e)){
            cancelStep();g.companions=[];notice('battle-status',e.message);
        }
    }finally{busy=false;g.stepping=false;}
}
function showAllies(){
    const g=game,box=$('ally-list'),s=player.step;
    if($('ally-panel').open)g.companions=[...box.querySelectorAll('input:checked')].map(e=>Number(e.value));
    const choose=g.stage.number>=5&&player.role==='support'&&s?.groups>0&&s?.left>0;
    notice('ally-summary',areaName(g.area)+' · '+(g.alliance?'동맹 참여 중':'동맹 없음')+(player.role==='support'?' · '+stepStatus():''));
    const near=$('ally-near');
    near.replaceChildren();
    for(const peer of g.roster??[]){
        const row=node('div'),title=node('strong',peer.userId??'');
        row.style.cssText='background:#172637;border-radius:10px;padding:.7em;margin:.5em 0';
        const gear=node('div',[items[peer.equipped]?.name??'기본 공격',...Object.values(peer.armor).map(id=>items[id]?.name)].join(' · '));
        gear.style.color='#ffdf9e';
        row.append(title,gear);
        const action=(label,kind)=>{
            const button=node('button',label);
            button.onclick=()=>partyChange({kind,id:peer.id});
            row.append(button);
        };
        if(peer.invited){action('동맹 수락','accept');action('거절','reject');}
        else if(g.allies.some(a=>a.id===peer.id))row.append(node('small','동맹 · 방어력 +20%'));
        else action('동맹 신청','invite');
        near.append(row);
    }
    if(!near.childElementCount)near.append(node('p','주변에 다른 플레이어가 없습니다.'));
    box.replaceChildren();
    for(const ally of g.allies){
        const label=node('label'),check=node('input');
        check.type='checkbox';check.value=ally.id;check.disabled=!choose;
        check.checked=choose&&g.companions.includes(ally.id);
        label.append(check,document.createTextNode(' '+(ally.userId??'')));box.append(label);
    }
    if(!g.allies.length)box.append(node('p','같은 구역에 접속 중인 동맹이 없습니다.'));
    $('ally-choose').hidden=!choose;
    $('ally-leave').hidden=!g.alliance;
}
function openAlliance(){
    if(!game||game.over||menuOpen()||game.stepping)return;

    cancelStep();inputs.clear();notice('ally-status');$('ally-code').value=game.alliance;
    showAllies();$('ally-panel').showModal();saveProgress(true);
}
async function partyChange(action){
    const g=game;
    if(g.partyBusy)return;
    g.partyBusy=true;
    try{
        if(!await saveProgress(true,false,action)){
            notice('ally-status',g.partyError||'잠시 후 다시 시도하세요.');return;
        }
        if(game!==g)return;
        if(action?.kind==='accept'||action?.kind==='join')$('ally-panel').close();
        notice('ally-status',({invite:'동맹을 신청했습니다. 30초 동안 유효합니다.',reject:'신청을 거절했습니다.',leave:'동맹에서 나왔습니다.'})[action?.kind]??'목록을 갱신했습니다.');
    }finally{g.partyBusy=false;}
}
function syncAlliance(code){
    if(code&&(code.length<4||code.length>32)){notice('ally-status','동맹 코드는 4~32자로 입력하세요.');return;}
    return partyChange(code?{kind:'join',code}:{kind:'leave'});




}
$('ally-join').onclick=()=>{
    const code=$('ally-code').value.trim();
    if(!code)return notice('ally-status','동맹 코드를 입력하세요.');
    syncAlliance(code);
};
$('ally-refresh').onclick=()=>partyChange();
$('ally-leave').onclick=()=>{$('ally-code').value='';syncAlliance('');};
$('ally-choose').onclick=()=>{
    const ids=[...$('ally-list').querySelectorAll('input:checked')].map(e=>Number(e.value));
    if(ids.length>player.step.capacity)return notice('ally-status','한 번에 최대 '+player.step.capacity+'명까지 선택하세요.');
    game.companions=ids;$('ally-panel').close();aimStep();
};
$('ally-open').onclick=openAlliance;
function updateAbilityTitles(){
    const s=game.stats;
    for(const [slot,a] of Object.entries(abilities)){
        const text=slot==='special'&&player.role==='control'?'R 지하 기습 · Shift+R 출구 선택 · 공통 대기시간 10초':
            slot==='special'&&player.role==='support'?'R · '+s.r:`${a.key} ${s[slot]} · MP ${a.cost} · ${a.seconds}초마다 — ${s[a.info]}`;
        $(slot).title=text;
    }
}
function abilityHud(now){
    const g=game,orbit=$('moon-orbit');
    const spin=spinName();
    orbit.hidden=!spin;
    if(!orbit.hidden){
        const left=Math.ceil((g.spinUntil-now)/(1000*gameSpeed));
        orbit.disabled=left>0||g.over||g.fighting||g.stepping||!!g.burrow||!!g.motion;
        orbit.title=hasFlame()?'화염 파동 · 마력 20% 소모 · 마법약으로 20% 회복 · 영원의 세계수 장착 시 최대 8회':spin;
        orbit.querySelector('span').textContent=left>0?left+'초':spin==='공중 3회전 발차기'?'회전 발차기':spin;
    }
    $('mp').max=g.stats.mp;$('mp').value=g.mp;
    notice('mp-number',Math.floor(g.mp)+' / '+g.stats.mp);
    const defense=totalDefense(g.stats.defense);
    $('defense-bar').value=defense;
    const flame=hasFlame()?flameStatus():null;
    if(flame){
        if(flame.wait)orbit.title+=' · '+flame.wait+' 후 2회 충전';
        orbit.querySelector('span').textContent=flame.left&&flame.mana>=20?flame.left+'회 '+flame.mana+'%':'+2 '+flame.wait;
        orbit.setAttribute('aria-label','화염 파동 '+flame.left+'회 남음 · 마력 '+flame.mana+'%');
    }else orbit.removeAttribute('aria-label');
    $('magic-bar').value=flame?$('magic-bar').max*flame.mana/100:g.stats.magic;
    notice('battle-defense',defense+'%');
    notice('battle-magic',flame?flame.mana+'%':String(g.stats.magic));
    for(const [slot,a] of Object.entries(abilities)){
        if(slot==='special'&&player.role==='control'){
            const wait=burrowWait();
            $('special').disabled=g.over||g.stepping||!!g.burrow||wait>0;
            $('special').querySelector('span').textContent=wait?'지하 기습 '+wait+'초':'지하 기습';
            continue;
        }
        if(slot==='special'&&player.role==='support'){
            $('special').disabled=g.over||g.fighting||!player.step?.left;
            $('special').querySelector('span').textContent='순간이동 '+(player.step?.left??0);
            continue;
        }
        const button=$(slot),remaining=(g[slot+'Until']-now)/(1000*gameSpeed);
        button.disabled=g.over||remaining>0||g.mp<a.cost||g.fighting;
        const label=remaining>0?(Math.ceil(remaining*10)/10).toFixed(1)+'초':g.mp<a.cost?'MP '+a.cost:g.stats[slot];
        const span=button.querySelector('span');
        if(span.textContent!==label)span.textContent=label;
    }
}
function cast(slot,manual=false){
    if(slot==='special'&&player?.role==='control')return burrowAttack(manual);
    if(slot==='special'&&player?.role==='support')return aimStep();
    const g=game,now=gameTime(),a=abilities[slot];
    if(!g||g.aimStep||g.over||g.fighting||busy||menuOpen()||now<g[slot+'Until'])return;
    updateResources(g,now);
    if(g.motion){notice('battle-status','공격 동작이 끝나면 사용할 수 있습니다.');return;}
    if(g.mp<a.cost){notice('battle-status','마나가 부족합니다. MP '+a.cost+' 필요');return;}
    const role=player.role,s=g.stats,h=g.hero,range=castRange(role,slot)*g.reachScale;
    const special=slot==='special',wingFlight=special&&hasWings();
    let foe;
    if(range){
        const candidates=attackTargets().filter(e=>distance(h,e)<=range&&canTravel(h,e));
        foe=candidates.includes(g.enemy)?g.enemy:candidates.sort((a,b)=>distance(h,a)-distance(h,b))[0];
        if(!foe&&!wingFlight){notice('battle-status','사거리 안에 적이 없습니다. 적에게 더 가까이 이동하세요.');return;}
        if(foe){
            selectEnemy(foe);
            g.face=foe.x<h.x?-1:1;
        }
    }else if(role==='support'&&!special&&g.hp>=s.hp&&now>=g.slowUntil&&now>=g.burnUntil){
        notice('battle-status','현재 회복하거나 해제할 상태가 없습니다.');return;
    }
    g.mp-=a.cost;g[slot+'Until']=now+a.seconds*1000*gameSpeed;
    g.aim=0;g.chain=null;g.target=null;g.path=[];
    notice('battle-status',s[slot]+' · '+s[a.info]);
    if(wingFlight){
        startFlight(flightSeconds(10));
        if(!foe)return;
    }
    if(role==='support'){
        g.burnUntil=g.slowUntil=0;
        heal(s.magic,now);
        raiseLight(h);
        hitEffect(h,h,s.color);
    }else if(!special&&role==='defense'){
        grantShield(s.magic,now+6000*gameSpeed);
        raiseLight(h);
        hitEffect(h,h,s.color);
    }else if(!special){
        lineEffect(h,foe,s.color);
        if(now<g.twinUntil)lineEffect({...h,y:h.y-10},{...foe,y:foe.y-10},'#85faff',410);
        if(role==='assault')foe.slow=now+2000*gameSpeed;
        if(role==='control'){foe.stun=now+1500*gameSpeed;foe.motion=null;}
        strikeTarget(foe,Math.round(s.magic*(role==='rapid'?1.6:1.2)));
        if(foe.hp<=0)defeat(foe);
    }else if(role==='rapid'&&!wingFlight){
        const bow=items[player.equipped]?.atlasRow===3?items[player.equipped]:items.relic_bow_1;
        const height=(heroHeight+1)*heroScale*g.actorScale;
        const pose=weaponMotion(g,player.equipped,bow,foe,now,0,false,false,false,height,enemyHeight(foe),role);
        const interval=500*gameSpeed;
        pose.move.length=interval;
        pose.move.impact=.94;
        g.motion={special:true,burst:true,enemy:foe,pose,face:g.face,range,start:now,interval,
            shots:[],hits:seraelHits(s),twin:now<g.twinUntil,move:{name:s.special,length:3*interval}};
    }else{
        const gap=distance(h,foe),step=Math.max(0,gap-35)/Math.max(1,gap);
        const hits={
            assault:[[.32,s.attack*.7],[.49,s.attack*.8],[.66,s.attack+s.magic*.45]],
            defense:[[.3,s.attack],[.7,s.magic*2]],
            rapid:seraelHits(s)
        }[role];
        const move={name:s.special,length:role==='rapid'?1200*gameSpeed:720/attackSpeed,impact:.56,lift:role==='rapid'&&g.stage.number>=2?95:0,color:s.color};
        g.motion={view:attackView(h,foe),face:g.face,special:true,twin:now<g.twinUntil,hits,index:role==='rapid'?6:0,start:now,move,enemy:foe,
            triple:role==='rapid',lungeX:(foe.x-h.x)*step,lungeY:(foe.y-h.y)*step};
        lineEffect(h,foe,s.color,520);
    }
    hud();
}
const seraelKicks=[1,4,7];
function seraelHits(stats){
    const total=Math.round(stats.attack*1.9+stats.magic),first=Math.floor(total/3);
    return seraelKicks.map((index,i)=>[(i+COMBO[index].impact)/3,i===2?total-2*first:first]);
}
function settleBurst(m,part){
    const g=game,h=g.hero;
    while(m.shots.length<3&&part*3>=m.shots.length+m.pose.release){
        const candidates=attackTargets().filter(e=>distance(h,e)<=m.range&&canTravel(h,e));
        const target=candidates.includes(m.enemy)?m.enemy:candidates.sort((a,b)=>distance(h,a)-distance(h,b))[0];
        if(target)m.enemy=target;
        const i=m.shots.length,foe=m.enemy;
        const shot={...m.pose,hit:false,enemy:foe,start:m.start+i*m.interval,view:attackView(h,foe),face:foe.x<h.x?-1:1};
        if(shot.flying)aimFlyingBow(shot,h,enemyHeight(foe));
        releaseShot(shot,h,enemyHeight(foe));
        shot.contact={x:foe.x,y:foe.y-enemyHeight(foe)*.55};
        shot.damage=target?m.hits[i][1]:0;
        m.pose=shot;m.face=g.face=shot.face;
        m.shots.push(shot);
        weaponSound(shot,player.role);
        notice('battle-status','활 3연사 · '+(i+1)+' / 3발');
    }
    for(const shot of m.shots){
        if(shot.hit||m.start+part*m.move.length<shot.start+m.interval*shot.move.impact)continue;
        shot.hit=true;
        const foe=shot.enemy;
        if(!shot.damage||foe.hp<=0||!onShotPath(shot,enemyHeight(foe)))continue;
        strikeTarget(foe,shot.damage,m.twin);
        hitEffect(shot.origin,foe,shot.move.color);
        if(foe.hp<=0){selectEnemy(foe);defeat(foe);}
    }
    if(part>=1)g.motion=null;
}
function settleSpecial(motion,part){
    if(motion.burst)return settleBurst(motion,part);
    const {hero,stats}=game;
    let foe=motion.enemy;
    if(motion.triple&&motion.hits.length&&!game.fighting){
        if(foe.hp<=0){
            const range=castRange('rapid','special')*game.reachScale;
            const next=attackTargets().filter(e=>distance(hero,e)<=range&&canTravel(hero,e))
                .sort((a,b)=>distance(foe,a)-distance(foe,b))[0];
            if(next)foe=motion.enemy=next;
        }
        if(foe.hp>0){
            selectEnemy(foe);
            motion.face=game.face=foe.x<hero.x?-1:1;
            const gap=distance(hero,foe),step=Math.max(0,gap-28)/Math.max(1,gap);
            motion.lungeX=(foe.x-hero.x)*step;
            motion.lungeY=(foe.y-hero.y)*step;
        }
    }
    while(motion.hits.length&&part>=motion.hits[0][0]&&game.enemy===foe&&canAttack()){
        const [at,power]=motion.hits.shift();
        if(player.role==='defense'){
            if(at===.3&&!foe.boss){
                const gap=Math.max(1,distance(hero,foe));
                walk(foe,48*(foe.x-hero.x)/gap,48*(foe.y-hero.y)/gap);
            }else lineEffect(hero,foe,stats.color);
        }
        hitEffect(hero,foe,stats.color);
        if(motion.triple)notice('battle-status',motion.move.name+' · '+(3-motion.hits.length)+' / 3타');
        strikeTarget(foe,Math.round(power),motion.twin);
        if(foe.hp<=0)defeat(foe);
    }
    if(part>=1)game.motion=null;
}
function grantShield(value,until){
    if(gameTime()>=game.shieldUntil||value>=game.shield){
        game.shield=value;game.shieldUntil=until;
    }
}
function hasWings(){
    return player?.role==='rapid'&&game.formStage>=4;
}
function canFly(){
    return hasWings()||(player?.role==='rapid'&&flightSeconds(game.stage.number)>0&&items[player.equipped]?.atlasRow===3);
}
function land(g){
    g.flying=false;
    g.flightUntil=0;
    // A shot in progress continues from the ground. Already launched arrows keep their origin.
    if(g.motion?.flying){
        if(g.motion.echo)g.motion.echo.flying=false;
        g.motion.flying=false;
        g.motion.move.name='활 · 지상 사격';
    }
}
const spinTurns=3;
const spinNames=['도끼 회전','칼 회전','지팡이 회전','회전 연사','월륜 회전'];
function usesSpinKick(){
    return game.stage.number===1&&(player.role==='assault'||(player.role==='rapid'&&!player.equipped));
}
function hasFlame(){
    return player?.role==='support'&&game?.stage.number>=6;
}
function flameStatus(){
    const {used=0,mana=100,timed=0,since,at}=player.relics?.flame?.[game.stage.number]??{};
    const limit=player.equipped==='relic_staff_5'?8:5;
    const elapsed=used<5?0:Math.max(0,Date.now()/1000-(since??at??Date.now()/1000));
    const reserve=Math.max(0,2*Math.floor(elapsed/1800)-timed);
    const seconds=Math.ceil(1800-elapsed%1800);
    const wait=used<5?'':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    return {used,mana:Math.min(100,mana+20*reserve),left:Math.max(0,limit-used+timed)+reserve,limit,wait};
}
async function castFlame(g){
    const {used,left,mana,wait}=flameStatus();
    if(g.flameWave||g.readyTime||g.advanceAt||g.returnPortal)return;
    if(!left)return notice('battle-status','화염 파동 · '+wait+' 후 2회 충전');
    if(mana<20)return notice('battle-status','마력 부족 · 마법약 1개로 20% 충전할 수 있습니다.');
    const range=(player.equipped?weaponReach(player.equipped):115*g.reachScale)*(gameTime()<g.rangeUntil?1+g.rangeBoost:1);
    const origin={x:g.hero.x,y:g.hero.y,area:g.area};
    busy=true;
    try{
        const result=await api('/stage/flame',{player:player.id,run:g.run,used});
        if(game!==g)return;
        setPlayer(result.player);
        if(g.over||g.area!==origin.area)return;
        const now=gameTime();
        g.flameWave={...origin,range,start:now,hit:new Set(),cast:result.flame.used};
        g.spinUntil=now+1150*gameSpeed;
        weaponSound({staff:true,grade:5},'support');
        notice('battle-status','화염 파동 · 마력 '+flameStatus().mana+'% · '+flameStatus().left+'회 남음');
        hud();
    }catch(e){if(!sessionError(e))notice('battle-status',e.message);}
    finally{busy=false;}
}
function updateFlame(g,now){
    const wave=g.flameWave;
    if(wave.area!==g.area){g.flameWave=null;return;}
    const age=(now-wave.start)/gameSpeed;
    if(!wave.done){
        wave.radius=wave.range*Math.min(1,age/820);
        const targets=spinTargets(wave,wave.radius).sort((a,b)=>Number(a===g.campaignEnemy)-Number(b===g.campaignEnemy));
        for(const foe of targets){
            if(wave.hit.has(foe)||foe.hp<=0)continue;
            wave.hit.add(foe);
            const damage=foe.boss?1:foe.elite?Math.ceil(foe.health*.6):foe.hp;
            hitEffect(foe,{x:foe.x,y:foe.y-20},'#ffad38');
            if(foe.owner){assistStrike(foe,damage,false,null,wave.cast);continue;}
            strikeTarget(foe,damage,false);
            if(foe.hp<=0){selectEnemy(foe);defeat(foe);}
        }
        wave.done=age>=820;
    }
    if(age>=1150)g.flameWave=null;
}
function drawFlame(ctx,wave,now){
    const age=(now-wave.start)/gameSpeed,r=wave.radius??0;
    if(r<1)return;
    ctx.save();
    ctx.translate(wave.x,wave.y);
    ctx.globalAlpha*=clamp((1150-age)/330,0,1);
    const ground=ctx.createRadialGradient(0,0,0,0,0,r);
    ground.addColorStop(0,'#31141a33');ground.addColorStop(.68,'#66190b70');
    ground.addColorStop(.94,'#ff5303ae');ground.addColorStop(1,'#ffcf60cc');
    ctx.fillStyle=ground;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<100;i++){
        const a=i*2.39996,phase=(age/470+i*.38197)%1;
        const d=r*(1-.36*phase),x=d*Math.cos(a),y=d*Math.sin(a);
        const h=(6+15*(.5+.5*Math.sin(i*37+age*.014)))*(1-phase);
        ctx.fillStyle=i%3?'#ff54058c':'#ffbf5dad';
        ctx.beginPath();ctx.moveTo(x-3,y);
        ctx.quadraticCurveTo(x-4,y-h*.6,x+Math.sin(i+age*.01)*5,y-h);
        ctx.quadraticCurveTo(x+5,y-h*.4,x+3,y);ctx.fill();
    }
    ctx.lineWidth=1.6;ctx.strokeStyle='#ffce74';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    ctx.restore();
}
function spinName(){
    if(hasFlame())return '화염 파동';
    const row=weaponRow(player.equipped,items[player.equipped]);
    if(row!==undefined)return spinNames[row];
    if(player.equipped)return player.equipped.endsWith('w4')?'회전 타격':'회전 사격';
    if(player.role==='control')return '월륜 회전';
    if(usesSpinKick())return '공중 3회전 발차기';
    if(player.role==='assault')return '청뢰 회전';
    return '';
}
function spinProfile(){
    const id=player.equipped,item=items[id],row=weaponRow(id,item);
    const ordinary=!!id&&row===undefined,close=ordinary&&id.endsWith('w4');
    const orbit=row===4||(!id&&player.role==='control'),volley=row===3||(ordinary&&!close);
    const range=(volley?weaponProfile(id,item.kind).range:115)*game.reachScale;
    return {id,item,row,ordinary,close,orbit,volley,range};
}
function spinTargets(origin,range){
    return attackTargets().filter(foe=>distance(origin,foe)<=range&&canTravel(origin,foe));
}
async function startSpin(){
    const g=game,name=spinName(),{id,item,row,ordinary,close,orbit,volley,range}=spinProfile();
    const spinKick=!id&&usesSpinKick();
    const rapidKick=spinKick&&player.role==='rapid';
    if(!name||g.over||busy||g.fighting||g.motion||g.stepping||g.burrow||menuOpen())return;
    let now=gameTime();
    cancelStep();
    if(now<g.spinUntil){
        notice('battle-status',name+' · '+Math.ceil((g.spinUntil-now)/(1000*gameSpeed))+'초 후 사용 가능');
        return;
    }
    if(hasFlame())return castFlame(g);
    let damage=g.stats.attack*(rapidKick?1.5:1);
    if(id){
        const base=await weaponDamage(id,item,true);
        if(base==null||g!==game||g.over)return;
        now=gameTime();
        damage=base*(volley?1:1.5);
    }
    inputs.clear();g.target=null;g.path=[];g.pursuit=[];g.aim=0;g.chain=null;
    g.spinUntil=now+abilities.special.seconds*1000*gameSpeed;
    g.motion={spin:true,orbit,spinKick,row,damage,volley,shots:[],fired:0,id,ordinary,close,
        shotCount:row===3?volleySize:spinTurns,hover:g.flying?(heroHeight+1)*heroScale*g.actorScale*.54:0,
        height:(heroHeight+1)*heroScale*g.actorScale,heavy:['defense','control'].includes(player.role),
        contacts:new Set(),face:g.face,start:now,range,turn:0,windTurn:0,twin:now<g.twinUntil,
        grade:item?.grade??Math.max(1,Math.ceil(g.formStage/2)),
        move:{name,length:spinTurns*(volley?900:orbit?680:510)/(id?weaponAttackSpeed:attackSpeed),impact:.5,color:item?.color??(ordinary?weaponProfile(id,item.kind).color:g.stats.color)}};
    notice('battle-status',name+(rapidKick?' · 발차기 1회당 공격력의 1.5배':volley?' · 공중 3회전 · '+(ordinary?'3발':'화살 9발'):id?
        ' · 3회전 · 한 바퀴마다 무기 피해 1.5배':' · 한 바퀴마다 주변 적을 공격합니다.'));
}
function settleVolley(m,part){
    const g=game,now=m.start+part*m.move.length,phase=spinFlight(part);
    m.turn=Math.floor(phase*spinTurns);
    while(m.fired<m.shotCount&&phase*m.shotCount>=m.fired+.5){
        const enemies=spinTargets(g.hero,m.range);
        const target=enemies.includes(g.enemy)?g.enemy:enemies.sort((a,b)=>distance(g.hero,a)-distance(g.hero,b))[0];
        for(const offset of m.twin?[0,-7]:[0]){
            m.shots.push(spinArrow(m,m.fired,g.hero,target,target?enemyHeight(target):0,offset));
        }
        weaponSound({id:m.id,bow:!m.ordinary,bolt:m.ordinary,grade:m.grade},player.role);
        m.fired++;
    }
    for(const shot of m.shots){
        if(shot.hit||now<shot.start+shot.move.length)continue;
        shot.hit=true;
        const foe=shot.enemy;
        if(!foe||foe.hp<=0||!onShotPath(shot,enemyHeight(foe)))continue;
        strikeTarget(foe,m.damage,false,false,m.id);
        hitEffect(shot.origin,foe,m.move.color);
        if(foe.hp<=0){selectEnemy(foe);defeat(foe);}
    }
}
function settleSpin(m,part){
    const g=game;
    const turns=spinFlight(part)*spinTurns;
    if(m.volley)settleVolley(m,part);
    else if(m.windTurn<spinTurns&&turns>=m.windTurn+.2){
        if(m.orbit)weaponSound({moon:true,grade:m.grade},'control');
        else if(m.row===1||!m.id)swordWind(m.windTurn,.28,m.face);
        else weaponSound({...m,staff:m.row===2},player.role);
        m.windTurn=Math.floor(turns-.2)+1;
    }
    // Count all elapsed sweeps even if a frame spans several impacts.
    while(!m.volley&&m.turn<spinTurns&&turns>=m.turn+(m.orbit?.001:.5)){
        const foes=spinTargets(g.hero,m.range);
        // Resolve patrols before the campaign defeat starts its asynchronous save.
        foes.sort((a,b)=>Number(!!(b.patrol||b.elite))-Number(!!(a.patrol||a.elite)));
        for(const foe of foes){
            if(m.orbit){
                const angle=Math.atan2(foe.y-g.hero.y,(foe.x-g.hero.x)*m.face);
                const bearing=(angle/(2*Math.PI)+1)%1;
                if(m.contacts.has(foe)||turns-m.turn<bearing)continue;
                m.contacts.add(foe);
            }
            strikeTarget(foe,m.damage,m.twin,false,m.id);
            hitEffect(g.hero,foe,m.move.color);
            if(foe.hp<=0){
                selectEnemy(foe);
                defeat(foe);
            }
        }
        if(m.orbit&&turns<m.turn+1)break;
        m.turn++;
        m.contacts.clear();
    }
    if(part>=1){
        g.motion=null;
        if(!g.enemy&&g.campaignEnemy?.hp>0)selectEnemy(g.campaignEnemy);
    }
}
function toggleFlight(){
    if(player.role!=='rapid'||game.over)return;
    const seconds=hasWings()?flightSeconds(10):flightSeconds(game.stage.number);
    if(!seconds){notice('battle-status','세라엘은 2단계부터 비행할 수 있습니다.');return;}
    if(game.flying){land(game);notice('battle-status','착지 · Shift+F 비행');return;}
    if(!canFly()){notice('battle-status','활을 장착하면 Shift+F로 비행할 수 있습니다.');return;}
    if(game.motion||busy||game.fighting)return;
    startFlight(seconds);
}
function startFlight(seconds){
    game.flying=true;
    game.flightUntil=performance.now()+seconds*1000;
    for(const foe of livingEnemies())if(!pursuitPoint(foe))foe.motion=null;
    notice('battle-status',seconds+'초간 비행 중 피해 면역 · Shift+F 착지');
}
function showDurability(weapon,remaining){
    const row=$('weapon-condition'),bar=$('weapon-durability');
    row.hidden=!weapon;
    if(!weapon){row.classList.remove('low');return;}
    if(row.title!==weapon.name)row.title=weapon.name;
    const max=relicInfo(weapon).durability;
    bar.hidden=!max||remaining==null;
    row.classList.toggle('low',!bar.hidden&&remaining*10<=max*3);
    if(!bar.hidden){
        if(bar.max!==max)bar.max=max;
        if(bar.value!==remaining)bar.value=remaining;
    }
    notice('durability-number',(remaining??'—')+' / '+max);
}
function hud(){
    if(!game||!player)return;
    if(game.readyTime)return renderReady();
    renderQuickBag();
    $('hero-name').textContent=me.id;
    const portrait=$('portrait').querySelector('img');
    setPortrait(portrait,player.role,game.formStage);
    $('hp').max=game.stats.hp;$('hp').value=game.hp;notice('hp-number',Math.ceil(game.hp)+' / '+game.stats.hp);
    abilityHud(gameTime());
    notice('stage-name',game.stage.number+'단계 · '+game.stage.name+' · '+areaName(game.area));
    const goal=(game.stage.killGoal??stageEnemies.length)-1;
    const boss=game.campaignEnemy?.boss?game.campaignEnemy:null;
    const count=boss?boss.health-boss.hp:Math.min(goal,killCount(game));
    const entry=$('boss-entry');
    const opened=!!game.bossUnlocked;
    entry.hidden=!!boss||(!opened&&!me.testTravel&&game.clear);
    if(!entry.hidden){
        notice('boss-entry',opened?bossEntryLabel(game):me.testTravel?'대장방 입장':bossGuide(game));
    }
    if(game.shareUntil>performance.now())notice('battle-status',game.shareText);
    notice('battle-progress',(boss?'적중 ':'처치 ')+count+' / '+(boss?.health??goal));
    $('kill-meter').max=boss?.health??goal;
    $('kill-meter').value=count;
    notice('battle-experience','경험치 '+(player.experience??0).toLocaleString('ko-KR'));
    const armor=Object.values(player.armor).length,remaining=player.relics?.vault?.[player.equipped]?.[0];
    showDurability(items[player.equipped],remaining);
    notice('battle-wear',(items[player.equipped]?.name??'기본 공격')+(remaining?' · 내구도 '+remaining:'')+(armor?' · 방어구 '+armor+'개':''));
    notice('coin-count',(player.coins??0).toLocaleString('ko-KR')+'코인');
    const remainingFlight=game.flying?Math.max(0,game.flightUntil-performance.now())/1000:0;
    notice('ally-open',game.roster?.some(p=>p.invited)?'동맹 요청 ● H':hasAllies()?'동맹 +20% H':'동맹 맺기 H');
    const active=game.motion;
    const spinWait=Math.ceil((game.spinUntil-gameTime())/(1000*gameSpeed));
    notice('combo-step',active?.spin?active.move.name+' · '+active.turn+' / '+spinTurns:game.flying?'비행 '+remainingFlight.toFixed(1)+'초 · Shift+F 착지':active?.special||active?.weapon||active?.single ? active.move.name : active ? (active.hitNumber+1)+'/2 · '+active.move.name :
        spinName()?'F '+spinName()+(spinWait>0?' · '+spinWait+'초':'')+(canFly()?' · Shift+F 비행':''):
        player.role==='support'?'R '+stepStatus():player.equipped?'클릭 · 장착 무기 공격':game.chain ? '연계 공격 준비' : '클릭 · 무작위 2연타');
    const guard=Math.max(0,game.guardUntil-gameTime())/(1000*gameSpeed);
    notice('guard-count',game.twinUntil>gameTime()?'쌍격 '+Math.ceil((game.twinUntil-gameTime())/(1000*gameSpeed))+'초':game.shieldUntil>gameTime()&&game.shield>0?'보호막 '+Math.ceil(game.shield):guard ? '피해 감소 · '+guard.toFixed(1)+'초' :
        game.burnUntil>gameTime()?'화상':game.slowUntil>gameTime()?'감속':
        game.quickCharge?'중격 충전 대기':'');
    const rest=player.equipped?Math.max(0,game.skillAt-gameTime())/(1000*gameSpeed):0;
    const nextKick=COMBO[KICKS[game.kickStep??0]].name;
    $('skill').title=!player.equipped?'다음 발차기 · '+nextKick:game.flying?'이동 중 E 비행 사격 · Shift+F 착지':items[player.equipped]?.family==='활'?(player.role==='rapid'?'E 제자리·이동 사격 · Shift+E 점프 사격':'이동 중 E 사격 · 정지 또는 Shift+E 점프 사격'):'장착한 무기의 공격을 실행합니다.';
    $('skill').disabled=rest>0||game.over||game.fighting||!!game.motion;
    $('skill').querySelector('span').textContent=game.flying?'비행 '+remainingFlight.toFixed(1)+'초':rest>0?rest.toFixed(1)+'초':player.equipped?'무기 공격':'발차기';
    $('pickup-coins').disabled=game.over;
    notice('find-enemy',opened&&!game.clear?'대장방 위치':game.clear&&!boss&&game.stage.portal?'2단계 포털 위치':boss?'대장 몹 위치':'다음 몹 위치');
}
function readyFigure(){
    const file=game.outfit??clearFloor('hero-'+player.role,image('hero-'+player.role));
    const srcH=file.naturalHeight??file.height;
    if(!srcH)return;
    const c=$('ready-body').getContext('2d'),w=(file.naturalWidth??file.width)/srcH;
    const weapon=items[player.equipped];
    const reach=[.74,.74,.73,.69,.61][weapon?.atlasRow]??.74;
    const h=Math.min(735,784/w,480/reach);
    c.clearRect(0,0,880,920);
    c.save();c.translate(player.equipped?400:440,831);
    drawRisingLight(c,game.hero,h,false);
    const body=()=>c.drawImage(file,-w*h/2,-h,w*h,h);
    if(player.equipped)drawHeld(c,player.equipped,weapon,{role:player.role,face:1},{},h,game.formStage,body);
    else body();
    drawRisingLight(c,game.hero,h,true);
    c.restore();
}
const weaponStage=item=>item.grade===1?1:item.shopStage;
const armorNames={shield:'방패',head:'투구',body:'방호복',arms:'팔 보호대',legs:'하체 보호대'};
const gear=id=>['무기','방어'].includes(items[id].category);
const worn=id=>player.equipped===id||Object.values(player.armor).includes(id);
function equipmentList(){
    return [['무기',player.equipped],...Object.entries(armorNames).map(([key,name])=>[name,player.armor[key]])];
}
function preBattleWeapons(panel,owner,stock){
    panel.replaceChildren();
    panel.hidden=!owner;
    if(!owner)return;
    panel.className='prebuy';
    const weapons=(stock??[]).filter(id=>items[id]?.affinity===owner.role);
    weapons.sort((a,b)=>items[a].grade-items[b].grade);
    panel.append(node('strong',roles[owner.role].name+' · '+mainFamily(owner.role)+' 구매'));
    if(!weapons.length){
        panel.append(node('small',!me.weaponStock?'이전 서버가 실행 중입니다. 운영자에게 서버 업데이트를 요청하세요.':'무기는 2단계부터 구매할 수 있습니다.'));
        return;
    }
    const select=node('select'),buy=node('button','구매'),status=node('small');
    select.setAttribute('aria-label','구매할 무기');
    buy.type='button';buy.className='primary';
    status.setAttribute('role','status');
    for(const id of weapons){
        const item=items[id];
        select.add(new Option(item.grade+'등급 · '+item.name+' · '+prices[id].toLocaleString('ko-KR')+' 코인',id));
    }
    const preferred=weapons.find(id=>items[id].affinity===owner.role&&items[id].grade===Math.max(1,Math.floor(owner.stage/2)));
    if(preferred)select.value=preferred;
    const update=()=>{
        const missing=prices[select.value]-owner.coins;
        buy.disabled=missing>0||(owner.armory[select.value]??0)>=30;
        status.textContent='장착 중 · '+(items[owner.equipped]?.name??'맨손')+
            ((owner.armory[select.value]??0)>=30?'　무기고 수량 초과':missing>0?'　'+missing.toLocaleString('ko-KR')+' 코인 부족':
                '　구매 후 무기고에서 착용');
    };
    select.onchange=update;
    update();
    panel.append(select,buy,status);
    buy.onclick=async()=>{
        if(busy||selected!==owner.id)return;
        const id=select.value,inLobby=panel.id==='lobby-weapons';
        busy=true;buy.disabled=true;select.disabled=true;
        try{
            const result=await api('/shop/buy',{player:owner.id,item:id,quantity:1});
            if(!me)return;
            if(inLobby){
                me.players=me.players.map(p=>p.id===owner.id?result.player:p);
                if(selected!==owner.id)return;
                lobby();
            }else{
                setPlayer(result.player);
                renderReady();
            }
            panel.querySelector('select').value=id;
            panel.querySelector('select').onchange();
            panel.querySelector('small').textContent=items[id].name+' 구매 · 무기고 보관 · 잔액 '+result.player.coins.toLocaleString('ko-KR')+' 코인';
        }catch(e){
            if(!sessionError(e))status.textContent=e.message;
        }finally{busy=false;buy.disabled=false;select.disabled=false;}
    };
}
function renderReady(){
    const g=game,s=g.stats,role=roles[player.role];
    if(!g.readyTime)return;
    notice('ready-stage',g.stage.number+'단계'+(g.formStage!==g.stage.number?' · '+g.formStage+'단계 변신':''));
    notice('ready-place',g.stage.name+' · '+areaName(g.area));
    notice('ready-name',role.name);
    preBattleWeapons($('ready-weapons'),player,g.stage.stock);
    $('ready-body').setAttribute('aria-label',role.name+' 전신 · '+(items[player.equipped]?.name??'맨손'));
    notice('ready-coins',player.coins.toLocaleString('ko-KR')+' 코인');
    for(const [key,label] of [['hp','health'],['mp','mana']]){
        $('ready-'+key).max=s[key];$('ready-'+key).value=g[key];
        notice('ready-'+label,Math.ceil(g[key])+' / '+s[key]);
    }
    const stats=$('ready-stats');stats.replaceChildren();
    for(const [key,value] of [['공격력',s.attack],['방어력',totalDefense(s.defense)+'%'],['마법력',s.magic],['마나 회복',s.regen+'/초'],['경험치',player.experience]]){
        const row=node('div');row.append(node('dt',key),node('dd',value));stats.append(row);
    }
    const equipment=$('ready-gear');equipment.replaceChildren();
    for(const [type,id] of equipmentList()){
        const row=node('div'),text=node('div'),item=items[id];
        if(item)row.append(itemIcon(id));
        const remaining=player.relics?.vault?.[id]?.[0];
        const bonus=!item?'':type!=='무기'?' · 피해 감소 '+armorProtection(id)+'%':' · 공격력 '+(item.affinity?relicInfo(item).damage:item.damage);
        text.append(node('small',type+bonus),node('strong',item?.name??'미장착'));
        if(remaining)text.append(node('small','내구도 '+remaining));
        row.append(text);equipment.append(row);
    }
    const magic=$('ready-magic');magic.replaceChildren();
    for(const [slot,a] of Object.entries(abilities)){
        const step=slot==='special'&&player.role==='support';
        const wait=Math.ceil((g[slot+'Until']-gameTime())/(1000*gameSpeed));
        const status=slot==='special'&&player.role==='control'?'Shift+R과 공통 대기시간 10초':
            step?(player.step?.left??0)+'회 남음':wait>0?wait+'초 후 사용':a.cost+' MP';
        const line=node('div',a.key+'　'+s[slot]);
        line.append(node('small',status));magic.append(line);
    }
    notice('ready-bag','보관소 '+player.inventory.length+'/'+inventoryLimit());
    notice('ready-status',g.over?'체력이 소진되었습니다. 출전하면 시작 지점에서 다시 시작합니다.':
        '무기와 방어구는 개인 무기고에서 착용하세요. 보관함에는 음식과 마법시약만 넣을 수 있습니다.');
    notice('ready-enter',g.stage.number+'단계 전장 '+(g.over?'다시 시작':'입장')+'　›');
    g.redraws=12;readyFigure();
}
function enterBattle(g){
    if(game!==g||!me)return;
    const elapsed=performance.now()*gameSpeed-g.readyTime;
    delete g.readyTime;
    for(const key of Object.keys(g))if(key.endsWith('Until')&&g[key]>0)g[key]+=elapsed;
    for(const foe of livingEnemies())foe.attackAt+=elapsed;
    if(g.patrolAt)g.patrolAt+=elapsed;
    if(g.spawnAt)g.spawnAt+=elapsed/gameSpeed;
    g.resourceAt=gameTime();lastSave=gameTime();priorFrame=lastSave;
    screen('battle');followCamera(true);hud();
}
async function crossRift(g){
    closeDialogs();inputs.clear();isBattle=false;
    try{
        const art=g.outfit??clearFloor('hero-'+player.role,image('hero-'+player.role));
        const role=player.role,id=player.equipped;
        await showRift(g.stage,art,g.district.image,(c,size,t,fall)=>{
            const actor={heading:fall>.75?4:fall>.22?3:2,stride:size*1.65*Math.max(0,t-.23)*4.6};
            const pose={role,face:1,gait:t>.23?'run':null};
            const body=()=>{
                if(pose.gait)return drawGait(c,actor,pose,size,g.formStage);
                const ratio=(art.naturalWidth??art.width)/(art.naturalHeight??art.height);
                c.drawImage(art,-size*ratio/2,-size,size*ratio,size);
                return true;
            };
            return id?drawHeld(c,id,items[id],pose,actor,size,g.formStage,body):body();
        },riftSound);
    }catch(error){console.warn(error);}
    finally{enterBattle(g);}
}
for(const button of $('ready-shop').children){
    button.onclick=()=>openShop(button.dataset.type);
}
$('ready-sell').onclick=()=>openShop('판매');
$('ready-bag').onclick=openInventory;
$('ready-armory').onclick=openArmory;
$('ready-switch').onclick=()=>leaveGame(false);
$('ready-enter').onclick=enterPreparedBattle;
async function enterPreparedBattle(){
    if(busy||!game?.readyTime)return;
    if(game.over)return start(true,false,true);
    busy=true;
    try{
        await crossRift(game);
    }catch(e){
        if(!sessionError(e))notice('ready-status',e.message);
    }finally{busy=false;}
}
async function start(restart=false,prepare=false,transition=!restart&&!prepare,testBoss=false){
    if(busy||!selected||!me)return;
    busy=true;
    try{
        const chosen=me.players.find(p=>p.id===selected);
        player=chosen;
        image('hero-'+player.role);
        for(const pose of [0,1,3,4])image('combo-'+player.role+'-'+pose);
        testBoss=testBoss||Boolean(restart&&game?.testBoss);
        const testPortal=game?.returnPortal&&game.testBoss?game.run:undefined;
        const autoPortal=Boolean(game?.returnPortal);
        const portalReward=autoPortal&&game.portalReward;
        const response=await api('/stage/start',{player:player.id,restart,testBoss,testPortal,revive:restart&&game?.over});
        if(testBoss&&!response.run.startsWith('boss:'))throw Error('대장방 바로 입장을 위해 게임 서버를 다시 시작하세요.');
        const stage=response.stage;
        if(stage.field){
            stage.field=createField(stage);
            await stage.field.loaded;
        }
        if(chosen.equipped&&weaponStage(items[chosen.equipped])>stage.number)chosen.equipped=null;
        loadGuardian(stage.number);
        if(!stage.boss)throw Error('보스방 적용을 위해 게임 서버를 다시 시작하세요.');
        // A server started before the map update can still serve the static manifests.
        if(!stage.districtMaps){
            const folder=n=>n===1?'./스테이지 1/':'./stages/'+String(n).padStart(2,'0')+'/';
            const base=folder(stage.number);
            const manifest=await fetch(base+'districts.json',{cache:'no-store'});
            if(!manifest.ok)throw new Error('지도 목록을 읽지 못했습니다. 게임 서버를 다시 시작해 주세요.');
            stage.districtMaps=(await manifest.json()).map(zone=>({...zone,image:folder(zone.assetStage??stage.number)+zone.file}));
            stage.areaCount=stage.districtMaps.length;
            const updated=await fetch(base+'stage.json',{cache:'no-store'});
            if(updated.ok){
                const {name,spawn,camp,shop,enemies}=await updated.json();
                Object.assign(stage,{name,spawn,camp,shop,enemies});
            }
        }
        const formStage=testerForm(stage.number)?10:stage.number;
        const [outfit,,wings]=await Promise.all([
            loadStageOutfit(player.role,formStage), loadGaits(player.role,formStage),
            player.role==='rapid'&&formStage>=4?loadStageOutfit('rapid',8):null
        ]);
        if(wings)setWingArt(wings);
        if(!me||selected!==chosen.id)return;
        if(prepare||transition)await image('hero-'+player.role).decode();
        const state=response.snapshot;
        // Older market saves used separate compass rooms. Place their occupants
        // on the corresponding adjoining plaza, retaining the saved drop IDs.
        if(stage.field&&stage.number===1){
            const offsets=[[0,0],[1672,0],[-1672,0],[0,941],[0,-941]];
            for(const entry of [state,...response.loot,...response.coins]){
                if(!entry?.area||!offsets[entry.area])continue;
                const [x,y]=offsets[entry.area];
                entry.x=(entry.x??836)+x;entry.y=(entry.y??450)+y;
                if(entry===state){entry.area=0;entry.enemyX+=x;entry.enemyY+=y;}
                else entry.legacyArea=entry.area;
            }
        }
        let scale=stageWorldScale(stage);
        const expandedMap=scale>1;
        cameraZoom=(expandedMap?2.1:2.45)*battleScale;
        cameraWidth=viewWidth/cameraZoom;cameraHeight=viewHeight/cameraZoom;
        // A stage visit starts at its entrance, never in the previous boss chamber.
        const freshVisit=response.cleared||(!state&&Boolean(game&&game.stage.number!==stage.number));
        const area=freshVisit?0:validArea(stage,state?.area);
        scale=districtScale(stage,area);
        const district=configureDistrict(stage,area);
        if(expandedMap){
            try{await district.image.decode?.();}
            catch{throw new Error('지도 파일을 읽지 못했습니다. 게임 서버를 다시 시작해 주세요.');}
        }
        if(!me)return;
        for(const enemy of stageEnemies){image('enemy-'+enemy.art);image('enemy-attack-'+enemy.art);}
        const spawn=scalePoint(autoPortal&&response.portalReady?{x:stage.portal.x-48,y:stage.portal.y}:stage.spawn??CAMP,scale);
        const saved=state&&!freshVisit?nearestRoad(scalePoint(state,scale),expandedMap?Infinity:150*scale):null;
        const hero={...(saved??nearestRoad(spawn)??camp)};
        const cleared=Boolean(response.cleared||response.portalReady);
        const needsRestart=!cleared&&state?.hp===0;
        const stats=heroStats(player.role,stage.number);
        if(player.role==='rapid'&&formStage!==stage.number){
            const form=heroStats(player.role,formStage);
            stats.special=form.special;stats.r=form.r;
        }
        field.style.cursor='';
        game={stats,revision:state?.revision??0,alliance:'',companions:[],allies:[],flying:false,flightUntil:0,mp:stats.mp*(state?.mana??100)/100,
              resourceAt:gameTime(),spellUntil:0,specialUntil:0,regenUntil:0,quickCharge:state?.quickCharge===true,
              meleeFastUntil:0,meleeDmgUntil:0,anchorUntil:0,frostUntil:0,spinUntil:0,
              run:response.run,testBoss,stage,formStage,outfit,area,scale,actorScale:expandedMap?2.1:1,reachScale:expandedMap?1.35:1,
              bossStarted:!!state?.bossStarted,bossHits:state?.bossHits??0,
              portal:stage.portal?{...stage.portal,...scalePoint(stage.portal,scale)}:null,
              district,twinUntil:0,entryGate:null,index:response.progress,repeatKills:response.repeatKills??0,fieldKills:response.fieldKills??(response.progress+(response.repeatKills??0)),roomKills:freshVisit?0:state?.roomKills??0,spawnHistory:new Map(),hero,enemy:null,campaignEnemy:null,patrols:[],patrolAt:0,
              elites:[],elitePending:0,eliteKills:player.relics?.eliteKills?.[stage.number]??0,
              patrolKills:response.patrolKills??0,patrolPending:Promise.resolve(),
              hp:stats.hp*(cleared&&state?.hp===0?100:(state?.hp??100))/100,target:null,path:[],pursuit:[],pursuitAt:0,
              camera:{x:0,y:0},aim:0,chain:null,motion:null,face:1,skillAt:0,coinPulse:0,coinQueued:false,
              guardUntil:0,speedUntil:0,speedBoost:0,rangeUntil:0,fastUntil:0,resistUntil:0,healUntil:0,
              burnUntil:0,burnAt:0,slowUntil:0,clear:cleared,over:needsRestart,restartAt:needsRestart?performance.now()+1200:0,
              fighting:false,nextStage:cleared&&stage.number<10?stage.number+1:null,
              guardReduction:.10,shield:0,shieldUntil:0,immuneUntil:0,reviveUntil:0,dmgUntil:0,dmgBoost:0,
              rangeBoost:.15,fastBoost:.05,slowResist:0};
        if(state){
            for(const kind of ['guard','speed','range','fast','resist','heal','burn','slow','shield','immune','revive','dmg','spell','special','regen','meleeFast','meleeDmg','anchor','frost','twin','spin'])
                if(state[kind])game[kind+'Until']=gameTime()+state[kind];
            game.speedBoost=state.speedBoost??0;
            for(const field of ['guardReduction','rangeBoost','fastBoost','slowResist','dmgBoost'])
                if(state[field]!==undefined)game[field]=state[field];
            game.shield=(state.shieldValue??0)*stats.hp/100;
        }
        effects.length=0;loot.length=0;coins.length=0;$('retry').hidden=!cleared||Boolean(stage.portal);
        const position=entry=>{
            const [x,y]=stage.positions[enemySlot(stage,Math.max(0,entry.enemy))];
            const storedArea=entry.area??0;
            return {...scalePoint({x:entry.x??x,y:entry.y??y},scale),area:entry.legacyArea?0:validArea(stage,storedArea),storedArea,
                    enemy:entry.enemy,run:game.run,pending:false,retry:0};
        };
        for(const entry of response.loot)addLoot({...position(entry),until:entry.until,expires:Date.now()+1000*(entry.ttl??30),item:entry.item??stage.drops[enemySlot(stage,entry.enemy)]});
        for(const entry of response.coins){const coin=position(entry);coins.push({...coin,x:coin.x+21,y:coin.y+8,value:entry.value??(entry.enemy%10+1)*100});}
        alignDistrictDrops();
        if(autoPortal&&response.portalReady){
            Object.assign(game.hero,{x:game.portal.x,y:game.portal.y});
            game.advanceAt=performance.now()+3500;
        }else if(!freshVisit&&response.spawnDelay>0)game.spawnAt=performance.now()+Math.min(response.spawnDelay,respawnMs);
        else spawnEnemy(!freshVisit&&state?.index===game.index?state:null,testBoss||(restart&&!cleared&&game.index===stage.killGoal-1));
        if(!game.campaignEnemy?.boss&&!game.advanceAt)spawnRoomPatrols();
        if(!freshVisit&&game.campaignEnemy&&state?.index===game.index){
            const f=game.campaignEnemy,t=state.targets?.find(v=>v.area===game.area&&v.kind===(f.boss?'boss':'main'));
            if(t)Object.assign(f,{combatKey:t.key,contacts:t.hits,applied:t.applied});
        }
        if(!expandedMap)paintDistrict();
        $('boss-prize').hidden=true;updateAbilityTitles();
        game.readyTime=performance.now()*gameSpeed;
        const jump=$('stage-jump'),highest=player.highestStage??stage.number;
        jump.replaceChildren(new Option('단계 바로 이동',''));
        for(let n=1;n<=highest;n++)if(n!==stage.number)jump.add(new Option(n+'단계',String(n)));
        jump.hidden=highest<2;
        $('previous-stage').hidden=stage.number===1;
        $('previous-stage').textContent=(stage.number-1)+'단계로 이동';
        $('next-stage').hidden=stage.number===10;
        $('next-stage').textContent=(stage.number+1)+'단계로 이동'+(me.testTravel?' · 테스트':'');
        stageTravelNotice('');
        notice('battle-status',autoPortal?'선배 전사를 만나 2단계로 이동합니다.':response.portalReady?'1단계 재입장 · 대장 재도전 또는 2단계 이동 가능':game.over?'체력이 소진된 전장입니다. 시작 지점에서 다시 시작합니다.':game.spawnAt?'다음 몹이 곧 등장합니다.':
            cleared?'클리어한 전장입니다. 단계 이동 버튼을 사용할 수 있습니다.':game.district.field?'사방으로 이어진 전장 · M 지도에서 광장을 누르면 달려갑니다.':'저장된 전투를 이어서 시작했습니다.');
        if(testBoss)notice('battle-status',areaName(game.area)+' · '+stage.boss.name+' · '+stage.boss.hits+'타 적중 시 승리');
        if(prepare){
            try{localStorage.setItem('eareal.last.'+me.id,String(player.id));}catch{}
            screen('ready');renderReady();window.scrollTo(0,0);
        }
        else if(transition)await crossRift(game);
        else enterBattle(game);
        if(autoPortal&&response.portalReady)showPortal(true,portalReward);
    }catch(e){
        if(!sessionError(e)){
            notice(isBattle?'battle-status':!$('ready').hidden?'ready-status':'lobby-status',e.message);
            if(game?.clear&&game.nextStage)$('retry').hidden=false;
        }
    }
    finally{busy=false;}
}
$('start-stage').onclick=()=>start(false,true);
$('lobby-buy').onclick=async()=>{
    if(busy||!selected)return;
    await start(false,true);
    if(!$('ready').hidden&&game?.readyTime)openShop();
};
$('retry').onclick=()=>start(true);
$('back-lobby').onclick=()=>leaveGame(false);
function stageTravelNotice(message){
    notice('stage-travel-status',message);
    $('stage-travel-status').hidden=!message;
}
async function travelStage(direction){
    if(busy||!game||game.fighting||(game.over&&!me.testTravel))return;
    const target=game.stage.number+direction;
    if(target>(player.highestStage??game.stage.number)&&!me.testTravel){
        if(!game.clear){stageTravelNotice('대장방을 클리어한 후 다음 단계로 이동할 수 있습니다.');return;}
        if(game.portal){
            if(game.area){guideToCenter('2단계 포털');return;}
            if(setDestination(game.portal,'walk'))stageTravelNotice('2단계 포털로 이동 중입니다.');
            return;
        }
    }
    busy=true;
    try{
        await game.patrolPending;
        await saveProgress(true);
        const result=await api('/stage/travel',{player:player.id,stage:target});
        setPlayer(result.player);
    }catch(e){if(!sessionError(e))stageTravelNotice(e.message);return;}
    finally{busy=false;}
    await start();
}
$('stage-jump').onchange=event=>{
    const target=Number(event.target.value);
    event.target.value='';
    event.target.blur();
    if(target&&game)travelStage(target-game.stage.number);
};
$('previous-stage').onclick=()=>travelStage(-1);
$('next-stage').onclick=()=>travelStage(1);
function showPortal(automatic=false,reward=null){
    const g=game;
    g.portalVisited=true;
    g.hero.walking=false;g.target=null;g.path=[];inputs.clear();
    $('portal-outfit').src=outfitSource(player.role,2);
    const prize=reward?'2단계 전용 무기 '+items[reward].name+' 1개를 무기고에 보관했습니다. ':'';
    notice('portal-status',automatic?prize+'잠시 후 자동으로 2단계에 입장합니다.':'');
    $('portal-panel').showModal();
}
$('portal-panel').addEventListener('close',()=>{
    if(game?.stage.portal)game.advanceAt=0;
});
$('portal-enter').onclick=async()=>{
    if(busy||!game?.clear||!game.stage.portal||game.area!==0)return;
    busy=true;
    game.advanceAt=0;
    let returned;
    try{
        const result=await api('/stage/portal',{player:player.id,run:game.run,area:game.area,...storagePoint(game.hero,game.scale)});
        setPlayer(result.player);
        returned=result.returned;
        $('portal-panel').close();
    }catch(e){if(!sessionError(e))notice('portal-status',e.message);return;}
    finally{busy=false;}
    await start();
    if(game?.stage.number===2)notice('battle-status',`2단계 의상을 받았습니다. 개인 무기고로 반납한 장비 ${returned}개.`);
};
function validArea(stage,area){
    const count=stage.areaCount??DISTRICT_COUNT;
    return Number.isInteger(area)&&area>=0&&area<count?area:0;
}
// Keep saved map coordinates independent of the rendered world dimensions.
function stageWorldScale(stage){return stage.districtMaps?Math.sqrt(10)*.4:1;}
function scalePoint(point,scale){return {x:point.x*scale,y:point.y*scale};}
function storagePoint(point,scale){
    const {x,y}=scalePoint(point,1/scale);
    return {x:Number(x.toFixed(3)),y:Number(y.toFixed(3))};
}
function areaName(area){
    if(area===0&&game?.district.field&&game.hero&&game.area===0)return sector(game);
    return game?.stage.districtMaps?.[area]?.name??districtName(area);
}
function districtIllustration(stage,area){
    return stage.districtMaps?.[area];
}
function loadDistrictArtwork(path){
    if(!path)return null;
    if(!districtArtwork.has(path)){
        if(districtArtwork.size>=3){
            const stale=[...districtArtwork.keys()].find(key=>key!==game?.district.illustration?.image);
            districtArtwork.delete(stale);
        }
        const image=new Image();
        image.src=path;
        districtArtwork.set(path,image);
    }
    return districtArtwork.get(path);
}
function districtScale(stage,area){return stageWorldScale(stage)*(area===stage.boss.area?Math.SQRT2:1);}
function configureDistrict(stage,area){
    const illustration=districtIllustration(stage,area);
    const scale=districtScale(stage,area);
    const field=area===0?stage.field:null;
    stageEnemies=configureStage({...stage,field,worldScale:scale,flatGround:!illustration,
        walkAreas:illustration?.walkAreas??[],blockedAreas:illustration?.blockedAreas??[]});
    if(!area){
        const stageCamp=stage.camp??CAMP,stageShop=stage.shop??SHOP;
        camp={...stageCamp,...nearestRoad(scalePoint(stageCamp,scale))};
        shop={...stageShop,...nearestRoad(scalePoint(stageShop,scale))};
    }
    const gates=(illustration?.gates??districtExits(area)).flatMap(gate=>{
        const position=nearestRoad(scalePoint(gate,scale));
        return position?[{...gate,...position,mapOnly:!!field}]:[];
    });
    if(illustration?.arena&&!gates.some(gate=>gate.to===0)){
        gates.push({...scalePoint({x:666,y:495},scale),to:0,short:'귀환',dx:-1,dy:0});
    }
    // Keep only this map and its most recent neighbour decoded.
    if(illustration){
        for(const path of districtArtwork.keys()){
            if(path!==illustration.image&&path!==game?.district.illustration?.image)districtArtwork.delete(path);
        }
    }
    return {gates,field,image:illustration?.arena?chamber(stage):loadDistrictArtwork(illustration?.image),illustration};
}
function alignDistrictDrops(){
    for(const pickup of loot){
        if(pickup.area!==game.area)continue;
        const floor=nearestRoad(pickup);
        if(floor){pickup.x=floor.x;pickup.y=floor.y;}
    }
}
function guideToCenter(label){
    const center=DISTRICTS.indexOf(0);
    const steps=area=>{
        const index=DISTRICTS.indexOf(area);
        return Math.abs(index%5-center%5)+Math.abs(Math.floor(index/5)-Math.floor(center/5));
    };
    const gate=game.district.gates.find(exit=>exit.to===0||steps(exit.to)<steps(game.area));
    if(gate&&setDestination(gate,'walk'))notice('battle-status',label+' 방향 · '+areaName(gate.to)+'으로 이동 중입니다.');
}
function paintDistrict(){
    const image=document.createElement('canvas');
    image.width=Math.round(WORLD.width/game.scale)*2;image.height=Math.round(WORLD.height/game.scale)*2;
    const graphics=image.getContext('2d');
    graphics.scale(image.width/WORLD.width,image.height/WORLD.height);graphics.imageSmoothingQuality='high';
    drawFlatGround(graphics,game.stage.number);
    districtMap=image;
}
function crossDistrict(gate,visiting=false){
    const g=game,previous=g.area;
    if(g.potion&&!g.potion.broken)return;
    if(g.fighting||g.advanceAt||g.returnPortal)return;
    const boss=g.campaignEnemy;
    if(boss?.boss&&boss.confirmed!==boss.health-boss.hp){
        notice('battle-status','대장 타격을 저장하고 있습니다.');
        return;
    }
    if(gate.bossDoor){
        if(!g.bossUnlocked)return;
        spawnEnemy(null,true);
        notice('battle-status',areaName(g.area)+' 입장 · '+g.stage.boss.name+' 남은 타격 '+g.campaignEnemy.hp+'회');
        return;
    }
    const followBoss=!visiting&&g.target?.mode==='boss'&&gate.to===0;
    const artwork=loadDistrictArtwork(districtIllustration(g.stage,gate.to)?.image);
    if(artwork&&!artwork.complete){
        if(!g.loadingGate){
            g.loadingGate=true;
            notice('battle-status',areaName(gate.to)+' 지도 불러오는 중…');
            artwork.decode().catch(()=>{}).finally(()=>{g.loadingGate=false;});
        }
        return;
    }
    if(artwork&&!artwork.naturalWidth){
        notice('battle-status','지도 파일을 읽지 못했습니다. 새로고침 후 다시 시도하세요.');
        return;
    }
    g.roomKills=0;g.spawnAt=0;g.patrolAt=0;
    g.area=gate.to;
    g.scale=districtScale(g.stage,g.area);g.elites=[];g.district=configureDistrict(g.stage,g.area);
    alignDistrictDrops();
    const entry=g.district.gates.find(exit=>exit.to===previous);
    const offset=g.stage.number>=3?100:83;
    const side=g.stage.number>=3&&g.area?95:0;
    const inset=entry&&nearestRoad({x:entry.x-entry.dx*offset+side,y:entry.y-entry.dy*offset},85);
    const arrival=entry&&inset&&routeTo(entry,inset).length?inset:entry;
    Object.assign(g.hero,arrival??nearestRoad({x:836,y:470})??g.stage.spawn);
    cancelStep();g.companions=[];g.allies=[];g.hero.walking=false;
    g.entryGate=previous;
    g.target=null;g.path=[];g.motion=null;g.patrols=[];g.campaignEnemy=null;selectEnemy(null);
    effects.length=0;
    spawnEnemy();
    spawnRoomPatrols();
    if(visiting)return;
    followCamera(true);saveProgress(true);
    if(followBoss&&g.bossUnlocked)guideToBoss();
    else notice('battle-status',areaName(g.area)+' · 미니맵에서 타워를 선택하면 다른 구역으로 이동합니다.');
}
function enemyExclusionZones(){
    const excluded=game.area?[]:[{...camp,radius:55},{...shop,radius:52}];
    if(!game.area&&game.portal)excluded.push({...game.portal,radius:55});
    excluded.push(...game.district.gates.map(gate=>({...gate,radius:50})));
    excluded.push(...livingEnemies().map(foe=>({...foe,radius:66})));
    return excluded;
}
function attackTargets(){
    return [...livingEnemies(),...sharedEnemies(game).filter(f=>f.confirmedTarget)];
}
function livingEnemies(){
    return [game.campaignEnemy,...game.patrols,...game.elites].filter(enemy=>enemy?.hp>0);
}
function selectEnemy(enemy){
    if(game.enemy===enemy)return;
    game.enemy=enemy;game.chain=null;game.aim=0;game.pursuit=[];game.pursuitAt=0;
}
function randomSpawn(min,max){
    const g=game,excluded=enemyExclusionZones();
    const recent=g.spawnHistory.get(g.area)??[];
    const avoid=excluded.concat(recent);
    let point=nearbyEnemyPosition(g.hero,avoid,min,max);
    if(point===g.hero)point=randomEnemyPosition(g.hero,avoid,Math.random,min,420);
    if(point===g.hero)point=randomEnemyPosition(g.hero,excluded,Math.random,min,420);
    if(point!==g.hero){
        recent.push({x:point.x,y:point.y,radius:42});
        if(recent.length>6)recent.shift();
        g.spawnHistory.set(g.area,recent);
    }
    return point;
}
function nearbyEnemyPosition(origin,excluded,min,max){
    if(game.scale===1)return randomEnemyPosition(origin,excluded,Math.random,min,max);
    const inView=point=>point.y>=origin.y-82&&point.y<=origin.y+118;
    const nearby=randomEnemyPosition(origin,excluded,Math.random,min,max,inView);
    return nearby===origin?randomEnemyPosition(origin,excluded,Math.random,min,max+100):nearby;
}
function enemySlot(stage,index){
    const boss=stage.positions.length-1;
    return index===(stage.killGoal??stage.positions.length)-1?boss:index%boss;
}
function bossEntryLabel(g){
    return g.bossStarted?'대장방 복귀':g.clear?'대장 재도전':'대장방 입장';
}
function bossLocation(g){
    if(g.bossStarted)return '대장방 복귀 버튼으로 이어서 싸우세요 · 남은 타격 '+(g.stage.boss.hits-g.bossHits)+'회';
    return (g.stage.field?'D4 중앙':areaName(0))+' 동쪽 → '+areaName(g.stage.boss.area)+' · 금색 대장 입구';
}
function unlockBossDoor(g){
    g.bossUnlocked=true;
    if(!g.area&&!g.district.gates.some(gate=>gate.bossDoor)){
        const door={...scalePoint({x:1080,y:500},g.scale),to:g.stage.boss.area,bossDoor:true,short:'대장'};
        g.district.gates.push(door);
        if(distance(g.hero,door)<=35)g.entryGate=door.to;
    }
}
function guideToBoss(){
    const g=game;
    if(!g?.bossUnlocked||g.over||g.stepping||busy)return;
    if(g.bossStarted){crossDistrict({bossDoor:true});return;}
    const gate=g.district.gates.find(p=>g.area?p.to===0:p.bossDoor);
    if(!gate)return;
    if(gate.bossDoor&&distance(g.hero,gate)<=24){crossDistrict(gate);return;}
    if(gate.to===g.entryGate)g.entryGate=null;
    if(setDestination(gate,'boss'))notice('battle-status',areaName(gate.to)+' 입구로 이동 중입니다.');
}
function spawnEnemy(saved=null,enterRoom=false){
    const g=game,b=g.stage.boss,inside=g.area===b.area;
    const unlocked=g.index>=g.stage.killGoal-1;
    const bossFight=unlocked&&(enterRoom||(inside&&!g.clear));
    // Room lineups start at zero. Only the campaign counter controls the door.
    const next=bossFight?stageEnemies.at(-1):stageEnemies[g.fieldKills%(stageEnemies.length-1)];
    if(bossFight){
        g.spawnAt=0;g.roomKills=0;
        g.bossUnlocked=false;g.entryGate=null;
        if(!inside){
            g.area=b.area;g.scale=districtScale(g.stage,g.area);g.elites=[];g.district=configureDistrict(g.stage,g.area);
            Object.assign(g.hero,scalePoint({x:760,y:515},g.scale));
            alignDistrictDrops();
        }
        g.patrols=[];g.motion=null;g.path=[];g.target=null;g.aim=0;g.chain=null;
        g.companions=[];g.allies=[];g.roster=[];cancelStep();inputs.clear();effects.length=0;

        g.campaignEnemy=null;selectEnemy(null);
        const random=enterRoom?randomSpawn(145,220):g.hero;
        const position=random===g.hero?scalePoint({x:902,y:485},g.scale):random;
        const hits=Math.min(b.hits-1,g.bossHits);
        g.bossStarted=true;
        g.campaignEnemy={...next,...position,name:b.name,form:g.stage.number,color:b.color,home:position,
            health:b.hits,hp:b.hits-hits,range:enemyRange(next),slow:0,face:-1,
            attackAt:gameTime()+950,motion:null,confirmed:hits};
        selectEnemy(g.campaignEnemy);
        spawnRoomPatrols();
        followCamera(true);
        g.campaignEnemy.sync=saveProgress(true,enterRoom);
        return;
    }
    if(unlocked&&!inside)unlockBossDoor(g);
    const savedEnemy=!game.clear&&saved?.enemyHp>0?saved:null;
    const savedPoint=savedEnemy&&Number.isFinite(savedEnemy.enemyX)&&nearestRoad(scalePoint({x:savedEnemy.enemyX,y:savedEnemy.enemyY},game.scale),60*game.scale);
    const closeEnough=!savedPoint||game.scale===1||distance(game.hero,savedPoint)<=cameraWidth/2;
    let position=savedPoint&&closeEnough&&routeTo(game.hero,savedPoint).length?savedPoint:null;
    if(!position)position=randomSpawn(game.scale>1?95:85,180);
    if(position===game.hero){
        game.spawnAt=performance.now()+respawnMs;
        return;
    }
    game.campaignEnemy={...next,...position,range:enemyRange(next),hp:savedEnemy?clamp(savedEnemy.enemyHp,1,next.health):next.health,
                home:position,attackAt:gameTime()+1450,slow:0,motion:null,face:game.hero.x<position.x?-1:1};
    if(!game.enemy)selectEnemy(game.campaignEnemy);
}
const patrolLimit=5;
// Fill separate plazas first. A second pass supplies the remaining field bears.
const fieldBearLimit=50;
function elitePlazas(g){
    const r=g.district.field?.radius;
    if(!r)return null;
    const w=1672*g.scale,h=941*g.scale,tiles=[];
    const hx=Math.floor(g.hero.x/w),hy=Math.floor(g.hero.y/h);
    for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
        if((!x&&!y)||(x===hx&&y===hy))continue;
        const count=g.elites.filter(f=>Math.floor(f.x/w)===x&&Math.floor(f.y/h)===y).length;
        if(count<2)tiles.push({x:x*w,y:y*h,count});
    }
    for(let i=tiles.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [tiles[i],tiles[j]]=[tiles[j],tiles[i]];
    }
    // Replacements may move to any available plaza, not only the one just vacated.
    return g.elites.length?tiles:tiles.sort((a,b)=>b.count-a.count);
}
function fieldBearPosition(g,tiles,excluded){
    const s=g.scale;
    while(tiles.length){
        const tile=tiles.pop();
        for(let n=0;n<11;n++){
            const x=tile.x+(n>=8?[836,272,1400][n-8]:244+Math.random()*1184)*s;
            const y=tile.y+(n>=8?450:160+Math.random()*620)*s;
            const pos={x,y};
            if(!canWalk(x,y)||distance(pos,g.hero)<760*s)continue;
            if(excluded.some(p=>distance(pos,p)<Math.max(p.radius,p.elite?500*s:0)))continue;
            if(routeTo(g.hero,pos).length)return pos;
        }
    }
    return g.hero;
}
function spawnElites(g,now){
    const field=!!g.district.field?.radius;
    if(g.area===g.stage.boss.area||g.advanceAt||g.over||g.returnPortal)return;
    if(field?g.elites.length>=fieldBearLimit:(g.elites.length||g.elitePending))return;
    const types=stageEnemies.filter(f=>!f.boss);
    const base=types.reduce((a,b)=>a.health>b.health?a:b);
    const health=Math.max(...types.map(f=>f.health))*2;
    const damage=Math.ceil(Math.max(...types.map(f=>f.damage))*1.5);
    let tiles=elitePlazas(g);
    const missing=field?fieldBearLimit-g.elites.length:10-g.eliteKills%10;
    for(let i=0;i<missing;i++){
        if(field&&!tiles.length)tiles=elitePlazas(g);
        const excluded=enemyExclusionZones();
        let pos=tiles?fieldBearPosition(g,tiles,excluded):randomEnemyPosition(g.hero,excluded,Math.random,185*g.scale,670*g.scale);
        if(!tiles&&pos===g.hero)pos=randomEnemyPosition(g.hero,excluded.map(p=>({...p,radius:30})),Math.random,105,920*g.scale);
        if(!tiles&&pos===g.hero)pos=randomEnemyPosition(g.hero,[],Math.random,60,1200*g.scale);
        if(field&&pos===g.hero){
            tiles=elitePlazas(g);
            pos=fieldBearPosition(g,tiles,excluded);
        }
        if(pos===g.hero)break;
        g.elites.push({...base,...pos,elite:true,name:bearName(g.stage.number),health,hp:health,damage,
            range:enemyRange(base),home:pos,attackAt:now+1700,slow:0,motion:null,face:g.hero.x<pos.x?-1:1});
    }
    g.requestTargets=true;
}
function settleElite(g,enemy){
    if(enemy.settling)return;
    enemy.settling=true;
    const area=g.area,point={...storagePoint(enemy,g.scale),area};
    g.elitePending++;
    if(g.enemy===enemy)selectEnemy(null);
    g.patrolPending=g.patrolPending.then(async()=>{
        if(game!==g)return;
        const result=await api('/stage/elite',{player:player.id,run:g.run,count:g.eliteKills+1,
            targetKey:enemy.combatKey,contacts:enemy.contacts??0,point});
        if(game!==g)return;
        const before=g.index;
        g.index=result.progress??before;
        if(before<g.stage.killGoal-1&&g.index===g.stage.killGoal-1)unlockBossDoor(g);
        addWeaponDrop(g,result.milestone,enemy,area);
        g.eliteKills=result.eliteKills;
        g.elites=g.elites.filter(f=>f!==enemy);
        if(g.area===area&&g.district.field)spawnElites(g,gameTime());
        player.coins=result.player.coins;
        player.experience=result.player.experience;
        player.relics.eliteKills=result.player.relics.eliteKills;
        addWeaponDrop(g,result.weaponDrop,enemy,area);
        notice('battle-status','정예 곰 누적 '+g.eliteKills+'마리 처치 · +50,000 코인 · 경험치 +30 · '+items[result.weaponDrop.item].name+' 드롭');
        hud();
    }).catch(e=>{
        enemy.hp=1;enemy.settling=false;g.requestTargets=true;
        if(game===g&&!sessionError(e))notice('battle-status',e.message);
    }).finally(()=>{g.elitePending--;});
}
function spawnGuards(g,now){
    const types=stageEnemies.filter(f=>!f.boss);
    for(let i=0;i<5;i++){
        const kind=types[(types.length-1-i%types.length)];
        let pos=randomSpawn(100,250);
        if(pos===g.hero)pos=randomEnemyPosition(g.hero,[],Math.random,55,600*g.scale);
        if(pos===g.hero)pos=g.campaignEnemy.home;
        g.patrols.push({...kind,...pos,patrol:true,guard:true,name:'수호 '+kind.name,hp:kind.health,
            range:enemyRange(kind),home:pos,attackAt:now+1450,slow:0,motion:null,face:g.hero.x<pos.x?-1:1});
    }
}
function spawnRoomPatrols(respawn=false){
    const g=game,now=gameTime();
    if(g.advanceAt||g.over)return;
    g.lastEncounter={x:g.hero.x,y:g.hero.y,area:g.area};
    if(g.campaignEnemy?.boss){if(!g.patrols.length)spawnGuards(g,now);return;}
    for(let slot=g.patrols.length;slot<2;slot++)addPatrol(now,!respawn);
    g.patrolAt=now+1000*gameSpeed;
}
function updatePatrols(now){
    spawnElites(game,now);
    const g=game,h=g.hero;
    if(g.advanceAt||g.fighting||g.campaignEnemy?.boss||g.returnPortal)return;
    g.patrols=g.patrols.filter(foe=>foe.hp>0);
    if(g.enemy?.patrol&&!g.patrols.includes(g.enemy))selectEnemy(g.campaignEnemy);
    const cleared=g.clear||g.bossUnlocked;
    if(cleared&&!g.campaignEnemy&&!g.patrols.length){
        if(!g.spawnAt)g.spawnAt=performance.now()+1500;
        return;
    }
    if(g.patrols.length>=patrolLimit||now<g.patrolAt)return;
    const from=g.lastEncounter??h;
    const moved=distance(h,from)>=160*g.scale;
    const nearby=livingEnemies().filter(f=>distance(f,h)<170*g.scale).length;
    const reinforce=moved&&nearby<2;
    if(!reinforce&&(cleared||g.patrols.length>=2))return;
    g.patrolAt=now+1000*gameSpeed;
    if(addPatrol(now,false,reinforce?from:null)){
        g.lastEncounter={x:h.x,y:h.y,area:g.area};
        g.requestTargets=true;
    }
}
function addPatrol(now,entry,from=null){
    const g=game,h=g.hero;
    if(g.patrols.length>=patrolLimit)return;
    // Prefer a reachable point ahead of the player. Keep existing pursuers in place.
    let position=h;
    if(from){
        const dx=h.x-from.x,dy=h.y-from.y;
        position=randomEnemyPosition(h,enemyExclusionZones(),Math.random,85*g.scale,155*g.scale,
            p=>(p.x-h.x)*dx+(p.y-h.y)*dy>0);
    }
    if(position===h)position=randomSpawn(g.scale>1?100:75,155);
    if(position===h)return;
    const types=stageEnemies.filter(foe=>!foe.boss);
    const kind=types[Math.floor(Math.random()*types.length)];
    const health=Math.ceil(kind.health*.45);
    g.patrols.push({...kind,...position,range:enemyRange(kind),patrol:true,respawn:!entry,health,hp:health,damage:Math.max(1,Math.floor(kind.damage*.55)),
                    effect:null,home:position,attackAt:now+(entry?1450:1000),slow:0,motion:null,face:h.x<position.x?-1:1});
    return kind;
}
// A shared monster belongs to one run. Only that run can settle the kill.
function combatTargets(g,report=false){
    // Keep the existing server budget of one main, five patrols and ten elites.
    const bears=activeBears(g);
    if(report){
        for(const f of g.elites){
            if(f.hp<=0||!f.reported||bears.includes(f))continue;
            // The server retains removed targets as dead for late kill requests.
            f.reported=false;
            f.combatKey=null;
            f.applied=0;
        }
    }
    return [g.campaignEnemy,...g.patrols,...bears].filter(f=>f?.hp>0).map(f=>{
        if(report&&f.elite)f.reported=true;
        if(!f.combatKey)g.requestTargets=true;
        f.combatKey??=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
        const contact=report&&f.justHit?f.contacts:undefined;
        if(report)f.justHit=false;
        return {contact,key:f.combatKey,kind:f.boss?'boss':f.elite?'elite':f.patrol?'patrol':'main',
            focus:g.enemy===f&&!!(g.aim||g.motion||g.chain||f.contacts),face:f.face,
            turn:f.turn??0,hitTurn:f.hitTurn,swing:f.motion?{at:Math.floor(f.motion.start),paw:f.motion.paw,dx:f.motion.dx,dy:f.motion.dy}:undefined,
            slot:stageEnemies.findIndex(e=>e.art===f.art),...storagePoint(f,g.scale),
            counter:f.counter,max:f.health,hp:f.hp,hits:f.contacts??0,applied:f.applied??0};
    });
}
function activeBears(g){
    if(g.elites.length<=10)return g.elites;
    const priority=f=>f.justHit?0:f===g.enemy?1:f.motion||(f.victim&&f.victim!==player.id)?2:3;
    return g.elites.filter(f=>f.hp>0&&(priority(f)<3||distance(f,g.hero)<1250*g.scale))
        .sort((a,b)=>priority(a)-priority(b)||distance(a,g.hero)-distance(b,g.hero)).slice(0,10);
}
function showShare(g,r){
    if(!r||g.receipt===r.key)return;
    g.receipt=r.key;
    g.shareText='처치 · 경험치 +'+r.xp;
    g.shareUntil=performance.now()+5000;
    notice('battle-status',g.shareText);
}
// Positions are streamed, but only server-confirmed targets are eligible for damage.
function sharedEnemies(g){
    if(g.sharedArea!==g.area)return [];
    const now=performance.now();
    return (g.shared??[]).filter(f=>f.hp>0&&now-f.updated<5500);
}
function peerMonster(g,t,f){
    const base=stageEnemies[t.slot];
    if(!base)return null;
    if(!f)f={...base,owner:t.owner,key:t.key,seq:0,health:t.max,hp:t.hp,
        elite:t.kind==='elite',name:t.kind==='boss'?g.stage.boss.name:t.kind==='elite'?bearName(g.stage.number):base.name,face:1,range:enemyRange(base),
        attackAt:Infinity,form:g.stage.number,boss:t.kind==='boss',motion:null,slow:0};
    f.updated=performance.now();
    f.face=t.face===-1?-1:1;
    f.focus=t.focus===true;
    const swing=t.swing;
    if(swing&&Number.isSafeInteger(swing.at)&&Number.isFinite(swing.dx)&&Number.isFinite(swing.dy)&&
        Math.hypot(swing.dx,swing.dy)<=1.01&&swing.at!==f.lastSwing){
        f.lastSwing=swing.at;
        const cast=f.boss&&f.form<10&&swing.paw===-1;
        f.motion={cast,paw:swing.paw===-1?-1:1,start:gameTime(),length:cast?castLength:f.boss?475:750,dx:swing.dx,dy:swing.dy,hit:false};
    }else if(!swing)f.motion=null;
    const pos=scalePoint(t,g.scale);
    f.walking=Number.isFinite(f.x)&&distance(f,pos)>.3;
    if((f.elite||f.boss)&&f.walking)recordStep(f,pos.x-f.x,pos.y-f.y);
    Object.assign(f,pos);
    return f;
}
function streamMonsters(g,owner,rows,origin){
    if(g!==game||!g.hero||g.over)return;
    const previous=sharedEnemies(g),next=previous.filter(f=>f.owner!==owner);
    const now=performance.now();
    for(const row of rows){
        if(!row||!Number.isInteger(row.slot)||row.slot<0||row.slot>=stageEnemies.length||
           !['main','patrol','boss','elite'].includes(row.kind)||typeof row.key!=='string'||!/^[a-f0-9-]{32,36}$/.test(row.key)||
           !Number.isInteger(row.max)||row.max<1||row.max>10000||!Number.isFinite(row.hp)||row.hp<=0||row.hp>row.max||
           !Number.isFinite(row.x)||!Number.isFinite(row.y)||
           distance(scalePoint(row,g.scale),g.hero)>960*g.scale||next.length>=36)continue;
        const old=previous.find(f=>f.owner===owner&&f.key===row.key);
        const f=peerMonster(g,{...row,owner},old);
        if(!f||next.includes(f))continue;
        if(!old){f.firstSeen=now;g.requestTargets=true;}
        f.liveAt=now;
        if(!f.confirmedTarget)f.hp=row.hp;
        next.push(f);
    }
    // A partial movement packet must not cancel a server-confirmed attack.
    for(const f of previous)if(f.owner===owner&&f.confirmedTarget&&!next.includes(f))next.push(f);
    g.shared=next;g.sharedArea=g.area;
}
function confirmMonsters(g,targets){
    const previous=sharedEnemies(g),next=[],now=performance.now();
    for(const t of targets){
        const old=previous.find(f=>f.owner===t.owner&&f.key===t.key);
        if(old&&t.turn<(old.turn??0)){next.push(old);continue;}
        const f=old&&now-old.liveAt<700?old:peerMonster(g,t,old);
        if(!f)continue;
        f.updated=now;f.confirmedTarget=true;

        f.turn=t.turn;f.victim=t.victim;
        receiveCounter(g,t);
        f.seq=Math.max(f.seq,t.seq);
        f.hp=Math.min(f.hp,t.hp);
        if(f.hp>0)next.push(f);
    }
    for(const f of previous)if(!next.includes(f)&&!f.confirmedTarget&&now-f.firstSeen<2200)next.push(f);
    g.shared=next;g.sharedArea=g.area;
    if(g.enemy?.owner&&!next.includes(g.enemy))selectEnemy(null);
    const pending=g.joinTarget;
    if(pending){
        if(!next.includes(pending)||now-g.joinAt>2500)g.joinTarget=null;
        else if(pending.confirmedTarget&&!g.fighting&&!g.motion){g.joinTarget=null;queueAttack(pending);}
    }
}


function displayedHP(foe){
    let hp=foe.hp;
    for(const hit of foe.pendingHits??[])if(!hit.seq||hit.seq>foe.seq)hp-=hit.amount;
    return Math.max(0,hp);
}
function assistStrike(foe,power,twice,weapon,flame){
    const g=game,id=player.id;
    const hit={amount:(foe.boss?1:power)*(twice?2:1)};
    (foe.pendingHits??=new Set()).add(hit);
    foe.pending=(foe.pending??Promise.resolve()).then(async()=>{
        const wait=(foe.sentAt??-Infinity)+55-performance.now();
        if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait));
        if(game!==g||g.over||foe.hp<=0||!sharedEnemies(g).includes(foe))return;
        hit.seq=foe.seq+1;
        foe.sentAt=performance.now();
        const result=await api('/stage/assist',{player:id,run:g.run,owner:foe.owner,key:foe.key,seq:hit.seq,power,twice,weapon,flame});
        if(game!==g)return;
        foe.seq=Math.max(foe.seq,result.seq);
        foe.hp=Math.min(foe.hp,result.hp);
        if(result.turn>=(foe.turn??0)){
            foe.turn=result.turn;foe.victim=result.victim;
            g.hitNotice={key:foe.key,seq:result.seq,until:performance.now()+750};
            g.requestTargets=true;
        }
        if(!foe.hp&&g.enemy===foe)selectEnemy(null);

    }).catch(e=>{
        if(game===g&&!sessionError(e))notice('battle-status',e.message);
    }).finally(()=>foe.pendingHits.delete(hit));
}
function receiveCombat(g,data,result){
    const c=result.coop;
    if(!c||!result.saved||g.area!==data.snapshot.area||data.savedAt<(g.coopTime??0))return;
    g.coopTime=data.savedAt;
    if($('coop-guide'))$('coop-guide').hidden=false;
    if(c.receipt&&c.receipt.key!==g.receipt){
        player.coins=c.coins;player.experience=c.xp;
        showShare(g,c.receipt);
    }
    confirmMonsters(g,c.targets);
    for(const {key,damage,hp,victim,turn} of c.damage){
        const foe=[g.campaignEnemy,...g.patrols,...g.elites].find(f=>f?.combatKey===key);
        if(foe)setPursuit(foe,victim,turn);
        if(!foe||foe.hp<=0||g.fighting||g.over||damage<=(foe.applied??0))continue;
        const delta=damage-(foe.applied??0);
        foe.applied=damage;
        if(foe.boss){
            for(let i=0;i<delta&&foe.hp>0;i++)strikeTarget(foe,1,false,true);
        }else foe.hp=hp===0?0:foe.hp-delta;
        hitEffect(pursuitPoint(foe)??g.hero,foe,'#70ffe2');
        if(foe.hp<=0){selectEnemy(foe);defeat(foe);}
    }
}
function hasAllies(){return !!(game?.alliance&&game.allies.length&&performance.now()-game.partyAt<6000);}
function receiveField(g,data,result){
    if(!result.saved||data.snapshot.area!==g.area||data.savedAt<(g.fieldAt??0))return;
    g.fieldAt=data.savedAt;
    const old=g.alliance,previous=g.allies;
    g.partyAt=performance.now();
    g.roster=result.nearby??[];
    g.allies=result.allies??[];
    g.alliance=result.party??data.alliance;
    if(old!==g.alliance)g.companions=[];
    if(old!==g.alliance||g.allies.some(a=>!previous.some(b=>b.id===a.id))){
        chat.refreshAlliance();
        $('ally-code').value=g.alliance;
        notice('battle-status',hasAllies()?'동맹 채팅 입장 · 방어력 +20%':g.alliance?'동맹 채팅 입장':'동맹에서 나왔습니다.');
    }
    const signature=JSON.stringify([g.alliance,g.allies,g.roster.map(p=>[p.id,p.invited,p.equipped,p.armor,p.form])]);
    if($('ally-panel').open&&signature!==g.rosterKey)showAllies();
    g.rosterKey=signature;
    fieldSync.fallback(g,g.area,g.roster);
    syncFieldCoins(g,result.fieldCoins,data.savedAt);
    if(!result.fieldLoot)return;
    const live=new Set();
    for(const d of result.fieldLoot){
        if(!items[d.item])continue;
        const key=d.owner+'/'+d.enemy+'/'+d.until;
        live.add(key);
        const found=loot.find(v=>v.until===d.until&&v.enemy===d.enemy&&(v.owner??player.id)===d.owner);
        if(found){found.confirmed=true;found.expires=Math.min(found.expires,Date.now()+1000*d.ttl);continue;}
        const pos=scalePoint(d,g.scale);
        addLoot({...d,...(nearestRoad(pos)??pos),run:g.run,storedArea:g.area,area:g.area,retry:0,confirmed:true,expires:Date.now()+1000*d.ttl});
    }
    for(let i=loot.length-1;i>=0;i--){
        const d=loot[i];
        if(!d.pending&&(d.confirmed||d.until&&data.savedAt>d.created)&&d.area===g.area&&!live.has((d.owner??player.id)+'/'+d.enemy+'/'+d.until))loot.splice(i,1);
    }
}
function progressPayload(){
    if(!game||!player||game.fighting||game.returnPortal)return null;
    const now=gameTime();
    const enemy=game.campaignEnemy;
    const storedEnemy=storagePoint(enemy??game.hero,game.scale);
    const snapshot={...storagePoint(game.hero,game.scale),area:game.area,hp:game.hp*100/game.stats.hp,mana:game.mp*100/game.stats.mp,index:game.index,repeatKills:game.repeatKills,roomKills:game.roomKills,
        enemyX:storedEnemy.x,enemyY:storedEnemy.y,enemyHp:enemy?Math.max(1,enemy.hp):0,speedBoost:game.speedBoost};
    for(const kind of ['guard','speed','range','fast','resist','heal','burn','slow','shield','immune','revive','dmg','spell','special','regen','meleeFast','meleeDmg','anchor','frost','twin','spin'])
        snapshot[kind]=Math.max(0,game[kind+'Until']-now);
    for(const field of ['guardReduction','rangeBoost','fastBoost','slowResist','dmgBoost'])snapshot[field]=game[field];
    snapshot.quickCharge=game.quickCharge;
    snapshot.shieldValue=game.shield*100/game.stats.hp;
    return {lifeAck:game.lifeAck,player:player.id,run:game.run,coop:1,social:1,publicCoins:true,appearance:{face:game.face,fly:!!game.flying,form:game.formStage,shot:game.publicShot},targets:combatTargets(game,true),snapshot,revision:game.revision,alliance:game.alliance,savedAt:Date.now(),leaving:!!game.leaving};
}
async function saveProgress(force=false,enterBoss=false,partyAction){
    const now=gameTime();
    const g=game;
    if(!g)return;
    if(!force&&g.saveQueue)return;
    const changed=[g.campaignEnemy,...g.patrols].some(f=>f?.hp>0&&!f.combatKey);
    const contact=[g.campaignEnemy,...g.patrols,...g.elites].some(f=>f?.hp>0&&f.justHit);
    const interval=contact?0:g.requestTargets||changed?140:g.nearby?.length||g.shared?.length?350:g.alliance?560:1000;
    if(!force&&(g.stepping||now-lastSave<interval))return;
    const data=progressPayload();
    if(!data)return false;
    if(partyAction){data.partyAction=partyAction;g.partyError='';}
    g.requestTargets=false;
    lastSave=now;
    // Capture forced saves immediately, but send in snapshot order. Skip overlapping periodic saves.
    const prior=g.saveQueue;
    let release;
    const ticket=g.saveQueue=new Promise(resolve=>{release=resolve;});
    try{
        if(prior)await prior;
        if(g!==game)return false;
        if(enterBoss)data.enterBoss=true;
        data.periodic=!force;
        const result=await api('/stage/save',data);
        if(g!==game)return false;
        if(result.saved)receiveLife(g,result.lifePulse);
        if(result.arrival&&result.arrival.revision>g.revision){
            if(g.area!==result.arrival.area){
                g.revision=result.arrival.revision;
                return false;
            }
            arrive(g,result.arrival,true);
        }
        receiveField(g,data,result);

        receiveCombat(g,data,result);
        return result.saved;
    }
    catch(e){if(partyAction)g.partyError=e.message;else if(!sessionError(e))notice('battle-status','진행 저장에 실패했습니다. 연결을 확인하세요.');}
    finally{
        if(g.saveQueue===ticket)g.saveQueue=null;
        release();
    }
}
function saveOnHide(){
    if(!game||game.leaving)return;
    const data=progressPayload();
    if(data){data.alliance='';data.leaving=true;}
    if(data)edgeFetch('/api/stage/save',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),keepalive:true}).catch(()=>{});
}
addEventListener('pagehide',saveOnHide);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveOnHide();});
function lineEffect(a,b,color,life=320){effects.push({a:{...a},b:{...b},color,start:gameTime(),life});}
function hitEffect(a,b,color){
    effects.push({a:{...a},b:{...b},color,start:gameTime(),life:210,impact:true});
}
function walk(entity,dx,dy){
    const fromX=entity.x,fromY=entity.y;
    const x=fromX+dx,y=fromY+dy;
    if(canTravel(entity,{x,y})){entity.x=x;entity.y=y;}
    else{
        if(dx&&canTravel(entity,{x,y:entity.y}))entity.x=x;
        if(dy&&canTravel(entity,{x:entity.x,y}))entity.y=y;
    }
    recordStep(entity,entity.x-fromX,entity.y-fromY);
}
function moveToward(entity,target,d){
    const gap=distance(entity,target);
    if(gap<1)return;
    const step=Math.min(d,gap);
    walk(entity,(target.x-entity.x)*step/gap,(target.y-entity.y)*step/gap);
}
function followCamera(snap=false,now=gameTime()){
    const {camera}=game;
    const hero=game.burrow?burrowPosition(game,now):game.hero;
    if(game.burrow)snap=true;
    const x=clamp(hero.x-cameraWidth/2,WORLD.left,WORLD.left+WORLD.width-cameraWidth);
    const y=clamp(hero.y-cameraHeight/2,WORLD.top,WORLD.top+WORLD.height-cameraHeight);
    camera.x=snap?x:camera.x+(x-camera.x)*.16;
    camera.y=snap?y:camera.y+(y-camera.y)*.16;
}
function setDestination(point,mode){
    if(!game||game.over||game.stepping)return false;
    cancelStep();
    if(game.scale>1&&(mode==='walk'||mode==='run')&&!canWalk(point.x,point.y)){
        notice('battle-status','이동할 수 없는 곳입니다. 금색 경계 안의 길을 선택하세요.');
        return false;
    }
    const destination=nearestRoad(point,28);
    if(!destination)return false;
    const path=routeTo(game.hero,destination);
    if(!path.length){notice('battle-status','연결된 길을 찾을 수 없습니다.');return false;}
    if(point.bossDoor||point.mapOnly)game.entryGate=null;
    game.spaceUntil=0;inputs.delete(' ');
    game.target={...destination,mode,room:point.mapOnly?point.to:null};game.path=path;
    game.aim=0;game.chain=null;
    return true;
}
function followRoute(now,dt,speed,goal){
    if(canTravel(game.hero,goal)){
        moveToward(game.hero,goal,speed*dt);
        return;
    }
    if(now>game.pursuitAt){
        game.pursuit=routeTo(game.hero,goal);
        game.pursuitAt=now+600;
    }
    const point=game.pursuit[0];
    if(point){
        if(distance(game.hero,point)<8)game.pursuit.shift();
        else moveToward(game.hero,point,speed*dt);
    }
}
// Boss life is measured in successful contacts, regardless of attack power.
function strikeTarget(foe,power,twice=gameTime()<game.twinUntil,assisted=false,weapon=null){
    if(!(power>0)||foe.hp<=0)return;
    if(foe.owner){
        impactSound(foe.boss,twice);
        assistStrike(foe,power,twice,weapon);
        return;
    }
    if(!assisted){
        foe.justHit=true;
        foe.hitTurn=foe.turn??0;
        game.requestTargets=true;
    }
    if(foe.hp>0&&power>0)impactSound(foe.boss,twice&&(foe.boss?foe.hp>1:foe.hp>power));
    for(let i=0;i<(twice?2:1)&&foe.hp>0;i++){
        if(!assisted)foe.contacts=(foe.contacts??0)+1;
        if(i)hitEffect(game.hero,{x:foe.x+12,y:foe.y-9},'#85faff');
        if(!foe.boss){foe.hp-=power;continue;}
        foe.hp--;foe.flashUntil=gameTime()+95;
        const hit=foe.health-foe.hp,g=game,id=player.id;
        // Serialize projectile and combo contacts, including both passes of a crescent.
        foe.sync=foe.sync.then(async()=>{
            while(foe.confirmed<hit&&game===g){
                const result=await api('/stage/boss-hit',{player:id,run:g.run,hit:foe.confirmed+1});
                foe.confirmed=result.hits;
                g.bossHits=result.hits;
            }
        }).catch(error=>{
            if(game===g&&!sessionError(error))notice('battle-status',error.message);
        });
    }
}
function addLoot(drop){
    drop.created=Date.now();
    drop.expires??=drop.created+30000;
    if(drop.enemy<0)loot.unshift(drop);
    else loot.push(drop);
}
function addWeaponDrop(g,bonus,enemy,area){
    if(!bonus)return;
    addLoot({...bonus,x:enemy.x,y:enemy.y,area,storedArea:area,run:g.run,pending:false,retry:0});
    notice('battle-status',items[bonus.item].name+' 드롭 · 무기 위로 이동하면 무기고에 보관됩니다.');
}
const flightAtlas=new Image();
flightAtlas.src=new URL('./assets/serael-flight.webp',import.meta.url).href;
function drawSeraelFlight(ctx,actor,height,now,face,stage,attack){
    const beat=Math.sin(now/155),size=height*1.28;
    const row=stage>=10?3:stage>=8?2:stage>=6?1:0;
    const col=attack==null?(beat>0?0:1):(attack<.4?2:3);
    const y=actor.y-height*(1.1+.05*beat);
    ctx.save();
    ctx.translate(actor.x,y);
    ctx.scale(face<0?-1:1,1);
    ctx.rotate(attack==null?.045*beat:.12);
    ctx.drawImage(flightAtlas,224*col,224*row,224,224,-size/2,-size/2,size,size);
    ctx.restore();
    return {x:actor.x+face*height*.36,y:y-height*.12};
}
function killCount(g){
    return g.index;
}
async function recordPatrol(g,enemy,area){
    if(game!==g)return;
    const before=killCount(g);
    const result=await api('/stage/patrol',{player:player.id,run:g.run,count:g.patrolKills+1,targetKey:enemy.combatKey,contacts:enemy.contacts,
        respawn:enemy.respawn,point:{...storagePoint(enemy,g.scale),area}});
    if(game!==g)return;
    g.patrolKills=result.patrolKills;
    g.index=result.progress;
    player.experience=result.experience;
    if(result.share){player.coins=result.coins;showShare(g,result.share);}
    if(result.coin)coins.push({x:enemy.x+21,y:enemy.y+8,area,storedArea:area,enemy:result.enemy,value:result.coin});
    if(before<g.stage.killGoal-1&&g.index===g.stage.killGoal-1){
        unlockBossDoor(g);
    }else{
        notice('battle-status',enemy.name+' 순찰 몹 처치'+(killCount(g)>before&&g.stage.patrolCredit===1?' · 1마리 인정':'')+(result.coin?' · 300코인':''));
    }
    addWeaponDrop(g,result.weaponDrop,enemy,area);
    hud();
}
async function defeat(enemy){
    if(enemy.owner)return;
    if(game&&enemy.elite&&enemy.hp<=0){settleElite(game,enemy);return;}
    if(!game||game.fighting||game.enemy!==enemy)return;
    if(enemy.patrol){
        game.patrols=game.patrols.filter(foe=>foe!==enemy);
        selectEnemy(null);
        if(enemy.guard){notice('battle-status',enemy.name+' 처치');return;}
        if(game.stage.patrolCredit&&!game.clear){
            // Area attacks can defeat several patrols and the main enemy in one frame.
            const g=game,area=g.area;
            g.patrolPending=g.patrolPending.then(()=>recordPatrol(g,enemy,area)).catch(e=>{
                if(game===g&&!sessionError(e))notice('battle-status',e.message);
            });
        }else notice('battle-status',enemy.name+' 순찰 몹 처치');
        return;
    }
    const thisGame=game;thisGame.fighting=true;
    try{
        if(enemy.boss){
            await enemy.sync;
            if(game!==thisGame)return;
            if(enemy.confirmed<enemy.health)throw Error('타격 기록을 다시 확인하세요.');
        }
        await thisGame.patrolPending;
        if(game!==thisGame)return;
        const dropId=thisGame.index+thisGame.repeatKills;
        const result=await api('/stage/defeat',{player:player.id,run:thisGame.run,enemy:dropId,targetKey:enemy.combatKey,contacts:enemy.contacts,boss:Boolean(enemy.boss),point:{...storagePoint(enemy,thisGame.scale),area:thisGame.area}});
        if(game!==thisGame)return;
        addLoot({until:result.until,x:enemy.x,y:enemy.y,area:thisGame.area,storedArea:thisGame.area,item:result.drop,enemy:dropId,run:thisGame.run,pending:false,retry:0});
        if(result.share)showShare(thisGame,result.share);
        if(result.coin)coins.push({x:enemy.x+21,y:enemy.y+8,area:thisGame.area,storedArea:thisGame.area,enemy:dropId,value:result.coin});
        alignDistrictDrops();
        if(!enemy.boss){thisGame.roomKills++;thisGame.fieldKills++;}
        if(result.repeat)thisGame.repeatKills++;
        else thisGame.index=result.progress??(thisGame.index+1);
        thisGame.aim=0;thisGame.chain=null;
        setPlayer(result.player);
        thisGame.campaignEnemy=null;
        selectEnemy(null);
        if(result.repeat&&!enemy.boss){
            selectEnemy(thisGame.patrols.find(foe=>foe.hp>0)??null);
            notice('battle-status',enemy.name+' 처치 · Z키로 코인 줍기');
            return;
        }
        if(result.cleared){
            thisGame.bossStarted=false;thisGame.bossHits=0;
            if(result.bossReward)bossPrize(result.bossReward,result.nextStage);
            thisGame.patrols=[];
            thisGame.clear=true;thisGame.nextStage=result.nextStage??null;
            $('retry').hidden=false;
            if(!thisGame.nextStage)notice('battle-status','10단계 최종 클리어! 잠시 후 일반 몹과 순찰 몹이 다시 등장합니다.');
            if(thisGame.stage.portal){
                $('retry').hidden=true;
                // Reopen the central district at the existing outfit handover portal.
                notice('battle-status','대장 격파 · 2단계 포털 홀로 자동 이동합니다.');
                thisGame.portalReward=result.bossReward;
                thisGame.returnPortal=true;
            }else if(thisGame.nextStage){
                notice('battle-status',enemy.name+' 격파 · 잠시 후 '+thisGame.nextStage+'단계로 이동합니다.');
                thisGame.advanceAt=performance.now()+3500;
                $('retry').hidden=true;
            }
        } else {
            if(thisGame.index===thisGame.stage.killGoal-1){
                unlockBossDoor(thisGame);
                selectEnemy(thisGame.patrols.find(foe=>foe.hp>0)??null);
                return;
            }
            thisGame.spawnAt=performance.now()+Math.min(result.spawnDelay??respawnMs,respawnMs);
            notice('battle-status',enemy.name+' 처치 · 다음 몹은 0.5초 뒤 등장'+' · Z키로 코인 줍기');
            addWeaponDrop(thisGame,result.weaponDrop,enemy,thisGame.area);
        }
    }catch(e){
        enemy.hp=Math.max(1,enemy.hp);
        if(!sessionError(e))notice('battle-status',e.message);
    }finally{thisGame.fighting=false;if(thisGame===game&&thisGame.bossUnlocked)saveProgress(true);}
}
function canAttack(){
    return game?.enemy?.hp>0&&!game.over&&!game.fighting;
}
function attack(now){
    if(!canAttack()||game.motion||!game.chain)return;
    const {pair,step,enemy}=game.chain;
    if(enemy!==game.enemy){game.chain=null;return;}
    const index=pair[step],base=COMBO[index];
    const gap=distance(game.hero,enemy);
    if(gap>base.range*game.reachScale)return;
    const move={...base,length:base.length/attackSpeed};
    game.face=enemy.x<game.hero.x?-1:1;
    const reach=move.kick?(heroHeight+1)*heroScale*game.actorScale*.52:42;
    const lunge=Math.min(move.kick?gap:move.step+31,Math.max(0,gap-reach))/Math.max(1,gap);
    if(game.chain.single)game.kickStep=(KICKS.indexOf(index)+1)%KICKS.length;
    game.motion={view:attackView(game.hero,enemy),face:game.face,index,move,enemy,twin:now<game.twinUntil,single:game.chain.single,hitNumber:game.chain.step,start:now,hit:false,lungeX:(enemy.x-game.hero.x)*lunge,lungeY:(enemy.y-game.hero.y)*lunge};
}
function useAttackKey(jump=false){
    if(player?.equipped)return weaponAttack(gameTime(),jump);
    queueKick(game?.kickStep??0);
}
function queueKick(slot){
    if(!game||!player||player.equipped||game.over||game.motion||game.fighting||busy||menuOpen())return;
    const enemy=attackTargets().sort((a,b)=>distance(game.hero,a)-distance(game.hero,b))[0];
    if(!enemy){notice('battle-status','발차기를 사용할 대상이 없습니다.');return;}
    selectEnemy(enemy);
    game.target=null;game.path=[];game.aim=0;
    game.chain={pair:[KICKS[slot]],step:0,enemy,single:true};
    notice('battle-status',COMBO[KICKS[slot]].name);
}
function queueAttack(enemy){
    if(!enemy||game.over||enemy.hp<=0)return;
    if(enemy.owner&&(!enemy.confirmedTarget||game.fighting||game.motion&&game.enemy!==enemy)){
        game.joinTarget=enemy;game.joinAt=performance.now();game.requestTargets=true;
        return;
    }
    if(game.fighting)return;
    game.joinTarget=null;
    if(game.motion&&game.enemy!==enemy)return;
    game.pickedEnemy=enemy;
    game.spaceUntil=0;inputs.delete(' ');
    if(game.chain)game.chain.stationary=false;
    selectEnemy(enemy);
    game.target=null;
    game.path=[];
    game.aim=Math.min(COMBO.length,game.aim+1);
}
function settleAttack(now){
    const motion=game.motion;
    if(!motion)return;
    const part=(now-motion.start)/motion.move.length;
    if(motion.spin)return settleSpin(motion,part);
    if(motion.special)return settleSpecial(motion,part);
    if(motion.weapon){
        if(motion.archer&&!motion.air&&!motion.flying){
            motion.moving=game.hero.walking||!!game.target||[...inputs].some(k=>/^(w|a|s|d|arrow.+)$/.test(k));
            motion.running=game.target?.mode==='run'||(now<game.speedUntil&&game.speedBoost===1);
        }
        for(const shot of motion.echo?[motion,motion.echo]:[motion]){
            resolveWeapon(shot,now,shot===motion&&motion.twin&&!motion.echo);
        }
        if(part>=1)game.motion=null;
        return;
    }
    if(!motion.hit&&part>=motion.move.impact){
        motion.hit=true;
        if(motion.enemy===game.enemy&&canAttack()&&distance(game.hero,motion.enemy)<=(motion.move.range+19)*game.reachScale){
            strikeTarget(motion.enemy,Math.round(motion.move.damage*game.stats.attack/22),motion.twin);
            hitEffect(game.hero,motion.enemy,motion.move.color);
            if(motion.enemy.hp<=0)defeat(motion.enemy);
        }
    }
    if(part>=1){
        game.motion=null;
        if(game.chain?.enemy===motion.enemy){
            game.chain.step++;
            if(game.chain.step>=game.chain.pair.length||motion.enemy.hp<=0)game.chain=null;
        }
    }
}
function resolveWeapon(motion,now,twice){
    const part=(now-motion.start)/motion.move.length;
    const launch=motion.bow||motion.moon||motion.bolt;
    const sword=player.role==='assault'&&motion.row===1;
    const soundAt=sword ? .27 : launch ? motion.release : motion.move.impact-.21;
    if(!motion.sounded&&part>=soundAt){
        motion.sounded=true;
        if(sword)swordWind(motion.step,motion.move.length*.50/(1000*gameSpeed),motion.face);
        else weaponSound(motion,player.role);
    }
    if(!motion.origin&&(motion.bow||motion.moon||motion.bolt)){
        motion.view=attackView(game.hero,motion.enemy);
        motion.face=motion.enemy.x<game.hero.x?-1:1;
    }
    if(!motion.origin&&motion.flying)aimFlyingBow(motion,game.hero,enemyHeight(motion.enemy));
    if((motion.moon||motion.bow||motion.bolt)&&!motion.origin&&part>=motion.release){
        releaseShot(motion,game.hero,enemyHeight(motion.enemy));
        if(motion===game.motion.echo){
            motion.origin.y-=7;motion.contact.y-=7;
        }
    }
    // Process both crossings even when a slow frame spans both hit times.
    const enemy=motion.enemy;
    for(const pass of (motion.moon?['hit','returnHit']:['hit'])){
        if(motion[pass]||part<(pass==='hit'?motion.move.impact:motion.returnImpact))continue;
        motion[pass]=true;
        if(motion.closeMoon&&(distance(game.hero,enemy)>closeMoonRange(motion.height)||!canTravel(game.hero,enemy)))continue;
        if(enemy===game.enemy&&canAttack()&&onShotPath(motion,enemyHeight(enemy))){
            strikeTarget(enemy,motion.damage,twice,false,motion.id);
            if(motion.id==='w2')enemy.mark=now+3000;
            if(!enemy.owner&&motion.id==='w4'&&enemy.hp>0&&!enemy.boss){
                const gap=Math.max(1,distance(game.hero,enemy));
                walk(enemy,18*(enemy.x-game.hero.x)/gap,18*(enemy.y-game.hero.y)/gap);
            }
            hitEffect(game.hero,enemy,motion.move.color);
            if(enemy.hp<=0)defeat(enemy);
        }
    }
}
function weaponReach(id){
    const item=items[id];
    if(player.role==='control'&&weaponRow(id,item)===4)
        return closeMoonRange((heroHeight+1)*heroScale*game.actorScale);
    return weaponProfile(id,item.kind).range*game.reachScale;
}
async function weaponAttack(now,jump=false){
    if(busy||game?.aimStep||!canAttack()||!player.equipped||game.motion||now<game.skillAt)return;
    const enemy=game.enemy,tool=weaponProfile(player.equipped,items[player.equipped].kind);
    if(distance(game.hero,enemy)>weaponReach(player.equipped)||!canTravel(game.hero,enemy)){notice('battle-status','장착한 무기의 사거리 안으로 이동하세요.');return;}
    const id=player.equipped,weapon=items[id];
    const running=game.target?.mode==='run'||(now<game.speedUntil&&game.speedBoost===1);
    const moving=game.hero.walking||!!game.target||[...inputs].some(key=>/^(w|a|s|d|arrow.+)$/.test(key));
    const damage=await weaponDamage(id,weapon);
    if(damage==null||!game||game.over)return;
    const melee=id==='w4'||weapon.kind?.includes('근접');
    const charged=game.quickCharge&&(player.equipped==='w5'||weapon.kind==='중격');
    const haste=now<game.fastUntil?game.fastBoost:0;
    const delay=Math.max(haste,charged ? .30:0,melee&&now<game.meleeFastUntil ? .20:0);
    if(charged)game.quickCharge=false;
    game.skillAt=now+tool.cooldown*2*(1-delay)/weaponAttackSpeed;
    const animated=weaponMotion(game,id,weapon,enemy,gameTime(),damage,running,moving,jump,
        (heroHeight+1)*heroScale*game.actorScale,enemyHeight(enemy),player.role);
    animated.id=id;
    animated.grade=weapon.grade??1;
    animated.move.length/=weaponAttackSpeed;
    animated.twin=now<game.twinUntil;
    if(animated.twin&&!animated.closeMoon&&(animated.moon||animated.bow||animated.bolt)){
        const lag=.24;
        animated.echo={...animated,twin:false,start:animated.start+animated.move.length*lag,
            move:{...animated.move,length:animated.move.length*(1-lag),color:'#70faff'}};
    }
    game.motion=animated;game.face=animated.face;game.aim=0;game.chain=null;
    if(!animated.bow){game.target=null;game.path=[];}
}
// One use per activation, including the final attack of a worn-out weapon.
async function weaponDamage(id,weapon,spin=false){
    const now=gameTime();
    let damage=weapon.damage;
    if(weapon.category==='무기'){
        const current=game;
        busy=true;current.fighting=true;
        try{
            const aim=game.enemy?storagePoint(game.enemy,game.scale):undefined;
            const result=await api('/inventory/strike',{player:player.id,run:game.run,item:id,aim,spin,area:game.area,targets:combatTargets(game),step:game.swingWeapon===id?game.swingStep:0});
            current.strikeSeq=result.visualSeq??Date.now();
            if(current!==game)return;
            setPlayer(result.player);
            damage=result.damage;
            if(result.broken)notice('battle-status',weapon.name+' 내구도 소진 · '+(player.equipped?'다음 무기 장착':'새 무기를 장착하세요.'));
        }catch(e){
            if(!sessionError(e))notice('battle-status',e.message);
            return;
        }finally{busy=false;current.fighting=false;}
    }
    const melee=id==='w4'||weapon.kind?.includes('근접');
    const boost=Math.max(now<game.dmgUntil?game.dmgBoost:0,melee&&now<game.meleeDmgUntil ? .15:0);
    return damage*(1+boost);
}
function armorProtection(id){
    const armor=items[id];
    if(armor?.category!=='방어')return 0;
    const grade=armor.grade??1;
    if(id.endsWith('d1'))return [10,20,25,30,35][grade-1];
    if(id==='d3')return 5;
    return 5+(grade-1)*2;
}
function damageMultiplier(defense,armor){
    const base=Object.values(armor).reduce((factor,id)=>factor*(1-armorProtection(id)/100),1-defense/100);
    return hasAllies()?Math.max(0,1-(1-base)*1.2):base;
}
function totalDefense(defense){
    return Math.round(10000*(1-damageMultiplier(defense,player.armor)))/100;
}
function damage(value,now){
    if(game.flying)return;
    let taken=value*damageMultiplier(game.stats.defense,player.armor);
    if(now<game.guardUntil)taken*=1-(game.guardReduction??.10);
    if(now<game.shieldUntil&&game.shield>0){
        const absorbed=Math.min(taken,game.shield);
        game.shield-=absorbed;taken-=absorbed;
    }
    if(taken>=game.hp&&now<game.reviveUntil){
        game.reviveUntil=0;game.hp=game.stats.hp*.15;notice('battle-status','균열 심장 영약이 발동했습니다.');return;
    }
    game.hp=Math.max(0,game.hp-taken);
    if(game.hp<=0){
        game.over=true;game.restartAt=performance.now()+1200;
        inputs.clear();closeDialogs();
        notice('battle-status','체력이 소진되었습니다. 시작 지점에서 다시 시작합니다.');
        saveProgress(true);
    }
}
// The original player simulates movement. Only the server-selected victim
// applies the blow, using that player's own defenses and status effects.
function pursuitPoint(foe){
    if(!foe.victim||foe.victim===player.id)return null;
    const peer=game.roster?.find(p=>p.id===foe.victim&&p.hp>0);
    if(!peer)return null;
    const saved=scalePoint(peer,game.scale);
    const live=game.nearby?.find(p=>p.id===peer.id);
    const pos=live&&distance(live,saved)<90*game.scale?live:saved;
    return {x:pos.x,y:pos.y,fly:peer.fly};
}
function setPursuit(foe,victim,turn){
    if(!victim||turn<(foe.turn??0))return;
    const old=foe.victim??player.id;
    foe.turn=turn;
    foe.victim=victim;
    if(old===victim)return;
    foe.motion=null;foe.counter=null;foe.route=[];foe.routeAt=0;
    foe.attackAt=gameTime()+250;
    foe.walking=false;
}
function enemyBlow(foe,now){
    if(game.over||game.flying||game.motion?.triple&&game.stage.number>=2)return;
    hitEffect(foe,game.hero,'#ee776c');
    combatMusic(foe.boss);
    damage(foe.damage,now);
    if(foe.effect==='slow'&&!game.over&&now>=Math.max(game.immuneUntil,game.frostUntil,game.anchorUntil))
        game.slowUntil=now+(player.armor.arms==='d4'?2208:2400)*(now<game.resistUntil?1-game.slowResist:1);
    if(foe.effect==='burn'&&!game.over&&now>=game.immuneUntil){game.burnUntil=now+3200;game.burnAt=now+1000;}
}
function receiveCounter(g,t){
    const hit=t.counter;
    if(!hit||t.victim!==player.id||hit.turn!==t.turn||g.over)return;
    const seen=g.counterHits??=new Map(),key=t.owner+'/'+t.key;
    if((seen.get(key)??0)>=hit.at)return;
    seen.set(key,hit.at);
    if(seen.size>128)seen.delete(seen.keys().next().value);
    const base=stageEnemies[t.slot],point=scalePoint(hit,g.scale);
    if(!base||distance(g.hero,point)>enemyRange(base)+8*enemyRangeScale||!canTravel(point,g.hero))return;
    const patrol=t.kind==='patrol';
    enemyBlow({...point,boss:t.kind==='boss',damage:t.kind==='elite'?Math.ceil(Math.max(...stageEnemies.filter(e=>!e.boss).map(e=>e.damage))*1.5):patrol?Math.max(1,Math.floor(base.damage*.55)):base.damage,
        effect:patrol?null:base.effect},gameTime());
}
// Patrol short, walkable segments. Only a bear returning from pursuit needs a route.
function patrolBear(foe,now,dt){
    const s=game.scale;
    if(!foe.patrolPoint||distance(foe,foe.patrolPoint)<2||now>=foe.patrolUntil){
        const home=foe.home;
        let point=null;
        if(distance(foe,home)>170*s){
            point=routeTo(foe,home).find(p=>distance(foe,p)>2);
        }else{
            const start=Math.random()*Math.PI*2;
            for(let i=0;i<12;i++){
                const angle=start+i*Math.PI*5/6;
                const step=(i<6?85+Math.random()*65:44)*s;
                const p={x:foe.x+Math.cos(angle)*step,y:foe.y+Math.sin(angle)*step};
                if(distance(p,home)<=170*s&&canTravel(foe,p)){point=p;break;}
            }
        }
        foe.patrolPoint=point??home;
        foe.patrolUntil=now+3500+Math.random()*1500;
    }
    const target=foe.patrolPoint;
    if(Math.abs(target.x-foe.x)>1)foe.face=target.x<foe.x?-1:1;
    moveToward(foe,target,(now<foe.slow?22:52)*dt);
}
// Bear positions are at the feet. Include the head, paws and the forward attack reach.
function bearOnScreen(foe){
    const {x,y}=game.camera;
    const height=enemyHeight(foe);
    const reach=foe.motion?height*.16:0;
    const halfWidth=height*.73+reach;
    return foe.x+halfWidth>x&&foe.x-halfWidth<x+cameraWidth&&
        foe.y+reach>y&&foe.y-height*1.1-reach<y+cameraHeight;
}
function updateEnemy(foe,hero,now,dt){
    if(foe.elite){
        if(now<foe.stun||now<foe.stopUntil)return;
        const assisting=foe.victim&&foe.victim!==player.id;
        const hit=foe.hp<(foe.lastBearHp??foe.health);
        foe.lastBearHp=foe.hp;
        if(hit)foe.alertUntil=now+2400;
        const gap=distance(foe,hero);
        const detected=bearOnScreen(foe)||(foe.awake&&gap<=390*game.scale);
        if(!foe.motion&&!assisting&&!detected&&!(now<foe.alertUntil)){
            if(foe.awake){foe.awake=false;foe.route=null;foe.routeAt=0;}
            patrolBear(foe,now,dt);
            return;
        }
        foe.patrolPoint=null;
        foe.awake=true;
    }
    const other=pursuitPoint(foe);
    if(!other&&foe.victim&&foe.victim!==player.id){foe.motion=null;return;}
    if(other)hero=other;
    const targetId=other?foe.victim:player.id;
    if(foe.motion&&foe.motion.targetId!==targetId)foe.motion=null;
    const airborne=other?other.fly:game.flying;
    if(airborne)foe.motion=null;
    if(now<foe.stun||now<foe.stopUntil)return;
    const gap=distance(hero,foe);
    if(foe.motion){
        const swing=foe.motion,progress=(now-swing.start)/swing.length;
        if(!swing.hit&&progress>=enemyImpact){
            swing.hit=true;
            const facing=(hero.x-foe.x)*swing.dx+(hero.y-foe.y)*swing.dy;
            const dodging=!other&&game.motion?.triple&&game.stage.number>=2;
            const connects=swing.cast?inGuardianCast(foe,hero)&&canTravel(foe,hero):
                gap<=foe.range+8*enemyRangeScale&&(gap<20*enemyRangeScale||facing>=0);
            if(!dodging&&connects){
                if(other){
                    foe.counter={id:Date.now(),turn:foe.turn};
                    game.requestTargets=true;
                    hitEffect(foe,hero,'#ee776c');
                }else enemyBlow(foe,now);
            }
        }
        if(progress>=1)foe.motion=null;
        return;
    }
    if(Math.abs(hero.x-foe.x)>1)foe.face=hero.x<foe.x?-1:1;
    if(foe.boss&&!other&&!airborne&&foe.form<10&&now>=foe.attackAt&&canTravel(foe,hero)&&
        startGuardianCast(foe,hero,now,gap,targetId))return;
    const clear=canTravel(foe,hero);
    if(!clear||gap>foe.range-8*enemyRangeScale){
        let target=hero;
        if(!clear){
            if(!foe.route||now>=(foe.routeAt??0)){
                foe.route=routeTo(foe,hero);
                foe.routeAt=now+(gap>500?800:360);
            }
            while(foe.route.length&&distance(foe,foe.route[0])<3)foe.route.shift();
            target=foe.route[0];
        }else{
            foe.route=null;foe.routeAt=0;
        }
        // Close the gap on long runs, then return to the normal speed near melee range.
        const catchUp=Math.min(1,Math.max(0,(gap-115*game.scale)/(200*game.scale)));
        const speed=now<foe.slow?26:foe.speed+Math.max(0,245-foe.speed)*catchUp;
        if(target)moveToward(foe,target,speed*dt);
    }
    if(!airborne&&gap<=foe.range&&now>=foe.attackAt&&clear){
        const norm=Math.max(1,gap);
        if(foe.elite)foe.paw=foe.paw===1?-1:1;
        foe.motion={targetId,paw:foe.paw,start:now,length:foe.boss?475:750,hit:false,dx:(hero.x-foe.x)/norm,dy:(hero.y-foe.y)/norm};
        foe.attackAt=now+foe.interval*(foe.boss ? .5 : 1);
    }
}
async function collect(drop,now){
    if(busy||drop.pending||drop.retry>now)return;
    const thisGame=game;
    busy=true;drop.pending=true;
    try{
        if(drop.owner&&drop.owner!==player.id){
            if(!await saveProgress(true)||game!==thisGame){drop.retry=now+350;return;}
        }
        const result=await api('/stage/collect',{player:player.id,run:drop.run,owner:drop.owner,until:drop.until,enemy:drop.enemy,area:drop.storedArea});
        if(game!==thisGame)return;
        if(loot.includes(drop))loot.splice(loot.indexOf(drop),1);
        setPlayer(result.player);
        const action=gear(drop.item)?' · 무기고 보관':' · 보관함 보관';
        notice('battle-status',items[drop.item].name+' 획득'+action);
    }catch(e){if(e.status===404&&loot.includes(drop))loot.splice(loot.indexOf(drop),1);drop.retry=now+1800;if(!sessionError(e))notice('battle-status',e.message);}
    finally{busy=false;drop.pending=false;}
}
function syncFieldCoins(g,rows,stamp){
    if(!Array.isArray(rows)||stamp<(g.coinStamp??0))return;
    g.coinStamp=stamp;
    coins.length=0;
    for(const row of rows)coins.push({area:g.area,x:row.x*g.scale+21,y:row.y*g.scale+8,value:row.value});
}
async function pickupCoins(){
    if(!game||game.over||menuOpen())return;
    const current=game,area=current.area;
    if(busy||current.fighting){current.coinQueued=true;return;}
    current.coinQueued=false;
    current.coinPulse=gameTime()+430;
    busy=true;
    try{
        if(!await saveProgress(true)||game!==current||area!==current.area){
            if(game===current)notice('battle-status','위치를 확인한 뒤 다시 시도하세요.');
            return;
        }
        const result=await api('/stage/field-coins',{player:player.id,run:current.run,area});
        if(game!==current)return;
        if(area===current.area)syncFieldCoins(current,result.fieldCoins,Date.now());
        setPlayer(result.player);
        if(!result.count)return notice('battle-status','주변에 주울 코인이 없습니다.');
        coinSound(result.count);
        notice('battle-status',result.gained.toLocaleString('ko-KR')+'코인 획득 · '+result.count+'개');
    }catch(error){if(!sessionError(error))notice('battle-status',error.message);}
    finally{busy=false;}
}
function updateResources(g,now){
    // Use the same clock as cooldowns, including time spent in the inventory.
    const elapsed=Math.max(0,now-g.resourceAt);
    const healing=Math.max(0,Math.min(now,g.regenUntil)-g.resourceAt);
    g.resourceAt=Math.max(g.resourceAt,now);
    g.mp=Math.min(g.stats.mp,g.mp+elapsed*g.stats.regen/(1000*gameSpeed));
    if(healing){
        heal(g.stats.hp*.36*healing/(6000*gameSpeed),now);
        if($('inventory-panel').open)$('inventory-hp').value=g.hp;
    }
}
function update(now,dt){
    if(!game)return;
    if(game.flying&&(game.over||!canFly()||performance.now()>=game.flightUntil)){
        land(game);
        if(!game.over)notice('battle-status','비행 종료 · 자동 착지');
    }
    game.hero.walking=false;
    for(const foe of livingEnemies())foe.walking=false;
    if(game.over){
        if(game.restartAt&&performance.now()>=game.restartAt&&!busy){
            const ended=game;
            ended.restartAt=0;
            start(true).then(()=>{if(game===ended)$('retry').hidden=false;});
        }
        return;
    }
    if(me?.playUntil&&Date.now()/1000>=me.playUntil){
        sessionError(Object.assign(new Error('미성년자 이용 시간이 끝났습니다.'),{status:403}));
        return;
    }
    const g=game,h=g.hero;
    if(g.returnPortal){if(!busy)start(false,false,false);return;}
    if(g.advanceAt&&performance.now()>=g.advanceAt&&!busy){
        if(g.stage.portal&&$('portal-panel').open){$('portal-enter').click();return;}
        if(!menuOpen()){g.advanceAt=0;travelStage(1);return;}
    }
    if(g.spawnAt&&performance.now()>=g.spawnAt){
        g.spawnAt=0;
        spawnEnemy();
        if((g.clear||g.bossUnlocked)&&g.campaignEnemy&&!g.campaignEnemy.boss){
            spawnRoomPatrols(true);
            notice('battle-status','일반 몹과 순찰 몹이 다른 위치에 다시 나타났습니다.');
        }else if(g.campaignEnemy?.boss)notice('battle-status',areaName(g.area)+' · '+g.campaignEnemy.name+'에게 '+g.campaignEnemy.health+'타를 적중시키세요.');
        else if(g.campaignEnemy)notice('battle-status',g.campaignEnemy.name+' 등장 · 미니맵 또는 다음 몹 위치 버튼으로 확인하세요.');
    }
    updateResources(g,now);
    if(g.flameWave)updateFlame(g,now);
    if(g.potion)updateStopPotion(g,now);
    if(menuOpen()||g.stepping){
        // A local menu cannot pause the fight on another player's screen.
        for(const foe of livingEnemies())if(pursuitPoint(foe))updateEnemy(foe,h,now,dt);
        return;
    }
    if(g.burrow){
        if(now-g.burrow.start<burrowDuration)return;
        const target=g.burrow.target;
        g.burrow=null;
        ambushOnExit(g,target,now);
        return;
    }
    settleAttack(now);
    if(g.pendingBurrow){
        if(g.over||g.area!==g.pendingBurrow.area||performance.now()>g.pendingBurrow.until){
            g.pendingBurrow=null;
            notice('battle-status','지하 기습 예약이 취소되었습니다.');
        }else if(!g.motion&&!g.fighting&&!busy){
            burrowAttack(false);
            if(g.stepping)return;
        }
    }
    let dx=Number(inputs.has('d')||inputs.has('arrowright'))-Number(inputs.has('a')||inputs.has('arrowleft'));
    let dy=Number(inputs.has('s')||inputs.has('arrowdown'))-Number(inputs.has('w')||inputs.has('arrowup'));
    if(g.enemy?.owner&&!sharedEnemies(g).includes(g.enemy))selectEnemy(null);
    if(!dx&&!dy&&!g.motion&&(inputs.has(' ')||g.spaceUntil>=now))spaceAttack(g,now);
    const speed=180*(now<g.speedUntil ? 1+g.speedBoost : 1)*(now<g.slowUntil ? .68 : 1);
    const canMove=!g.aimStep&&(!g.motion||g.motion.bow);
    if(canMove&&(dx||dy)){
        const length=Math.hypot(dx,dy);
        if(dx)g.face=dx<0?-1:1;
        walk(h,dx*speed*dt/length,dy*speed*dt/length);g.target=null;g.path=[];g.aim=0;g.chain=null;
    }else if(!g.motion&&(g.aim||g.chain)&&canAttack()){
        if(player.equipped){
            if(distance(h,g.enemy)>weaponReach(player.equipped)||!canTravel(h,g.enemy))
                followRoute(now,dt,speed,g.enemy);
            else if(!busy&&now>=g.skillAt)weaponAttack(now);
        }else{
            if(!g.chain){
                g.chain={pair:randomAttackPair(),step:0,enemy:g.enemy};
                g.aim=Math.max(0,g.aim-1);
            }
            const range=COMBO[g.chain.pair[g.chain.step]].range;
            if(distance(h,g.enemy)>(range-(g.chain.stationary?0:9))*g.reachScale||!canTravel(h,g.enemy)){
                if(g.chain.stationary)g.chain=null;
                else followRoute(now,dt,speed,g.enemy);
            }else attack(now);
        }
    }else if(canMove&&g.target){
        const point=g.path[0];
        if(point&&distance(h,point)<9&&(!g.path[1]||g.scale===1||canTravel(h,g.path[1])))g.path.shift();
        if(g.path.length){
            const next=g.path[0];
            if(Math.abs(next.x-h.x)>4)g.face=next.x<h.x?-1:1;
            moveToward(h,next,speed*dt*(['run','boss'].includes(g.target.mode)?1.6:1));
        }else{
            const mode=g.target.mode;
            if(g.target.room==null&&(mode!=='boss'||!g.district.gates.some(gate=>distance(h,gate)<=24)))g.target=null;
            if(menuOpen())return;
        }
    }
    updatePatrols(now);
    if(g.scale>1){
        const near=g.district.gates.find(gate=>distance(h,gate)<380);
        if(near)loadDistrictArtwork(districtIllustration(g.stage,near.to).image);
    }
    const nearbyGate=g.district.gates.find(gate=>(!gate.mapOnly||g.target?.room===gate.to)&&distance(h,gate)<=24);
    if(g.entryGate!==null&&!g.district.gates.some(gate=>gate.to===g.entryGate&&distance(h,gate)<=35))g.entryGate=null;
    const passing=g.district.field&&g.target&&nearbyGate&&distance(nearbyGate,g.target)>30;
    if(!passing&&!g.motion?.spin&&!g.motion?.weapon&&!g.motion?.special&&nearbyGate&&nearbyGate.to!==g.entryGate&&!g.fighting&&!busy){crossDistrict(nearbyGate);return;}
    for(const foe of livingEnemies()){
        if(g.over)break;
        if(!g.fighting||pursuitPoint(foe))updateEnemy(foe,h,now,dt);
    }
    if(!g.area&&g.clear&&g.stage.portal){
        const portal=g.portal;
        if(distance(h,portal)>portal.radius)g.portalVisited=false;
        else if(!g.portalVisited&&!busy){
            showPortal();
            return;
        }
    }
    if(!g.advanceAt&&!g.fighting&&now<g.burnUntil&&now>=g.burnAt){
        g.burnAt=now+1000;damage(now<g.resistUntil?1.8:2,now);
    }
    if(!g.over){
        if(g.coinQueued&&!busy&&!g.fighting){pickupCoins();return;}
        const drop=loot.find(l=>l.area===g.area&&l.expires>Date.now()&&!l.pending&&l.retry<=now&&distance(l,h)<41*(now<g.rangeUntil?1+g.rangeBoost:1));
        if(drop)collect(drop,now);
    }
}
function drawImage(key,x,y,w,h){
    if(items[key]?.category==='무기'){
        const tile=weaponTexture(key,items[key]);
        if(tile)ctx.drawImage(tile,x,y,w,h);
        return;
    }
    const file=image(key);
    if(file.complete&&file.naturalWidth)ctx.drawImage(file,x,y,w,h);
}
function drawMap(x,y,w,h){
    const artwork=game.district.image;
    if(artwork?.complete&&artwork.naturalWidth)ctx.drawImage(artwork,x,y,w,h);
    else if(districtMap)ctx.drawImage(districtMap,x,y,w,h);
    else{ctx.fillStyle='#2d2435';ctx.fillRect(x,y,w,h);}
}
function sprite(key,actor,height,now,shade,visual={}){
    const file=visual.outfit??clearFloor(key,image(key));
    const sourceWidth=file.naturalWidth??file.width,sourceHeight=file.naturalHeight??file.height;
    const ratio=sourceWidth&&sourceHeight?sourceWidth/sourceHeight:.64;
    const width=height*ratio;
    const altitude=visual.rig?.altitude??0;
    const shadow=1-.36*altitude;
    ctx.save();ctx.globalAlpha*=1-.55*altitude;
    ctx.fillStyle='#120d1c78';ctx.beginPath();ctx.ellipse(actor.x,actor.y,Math.max(4,width*.33)*shadow,height*.08*shadow,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    if(shade){ctx.strokeStyle=shade;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(actor.x,actor.y,height*.33,height*.11,0,0,Math.PI*2);ctx.stroke();}
    ctx.save();
    const ground={x:actor.x+(visual.x??0),y:actor.y+(visual.y??0)};
    const feet=canTravel(actor,ground)?ground:actor;
    ctx.translate(feet.x,feet.y-(visual.lift??0));
    if(visual.role)drawRisingLight(ctx,actor,height,false);
    if(visual.role)visual.head={x:feet.x,y:feet.y-(visual.lift??0)-height};
    if(visual.gait){
        const body=()=>drawGait(ctx,actor,visual,height,visual.role?(visual.form??game.formStage):game.stage.number);
        const drawn=visual.held?drawHeld(ctx,visual.held,items[visual.held],visual,actor,height,(visual.form??game.formStage),body):body();
        if(drawn){ctx.restore();return;}
    }
    if(visual.hidden){ctx.restore();return;}
    if(visual.rig&&sourceHeight){
        ctx.save();ctx.scale(height/100,height/100);ctx.translate(0,-100);
        const drawn=drawRig(ctx,file,visual.role,(visual.form??game.formStage),visual.rig,visual.fraction,actor.stride??0);
        ctx.restore();
        if(drawn){ctx.restore();return;}
    }
    if(visual.axial&&sourceHeight){
        const m=visual.axial;
        const heading=m.view==='front'?0:4;
        const gait=m.running?'run':'walk';
        const stride=m.moving?(actor.stride??0)*100/height:0;
        const body=()=>drawGait(ctx,{heading,stride},{role:visual.role,gait},100,(visual.form??game.formStage));
        ctx.save();ctx.scale(height/100,height/100);ctx.translate(0,-100);
        drawAxialAttack(ctx,m,visual.fraction,visual.role,body);
        ctx.restore();ctx.restore();return;
    }
    if(visual.pose&&sourceHeight){
        ctx.scale(visual.face*height/100,height/100);
        ctx.translate(0,-100);
        drawCombatPose(ctx,file,visual.role,visual.pose,visual.fraction,actor.stride??0);
        ctx.restore();return;
    }
    ctx.scale(visual.face??1,1);
    const hovering=!visual.role&&[3,8,10].includes(actor.art);
    const drift=hovering&&visual.gait?height*.035*Math.sin(now*.008):0;
    if(sourceWidth&&sourceHeight){
        const body=()=>ctx.drawImage(file,-width/2,-height+drift,width,height);
        if(visual.held)drawHeld(ctx,visual.held,items[visual.held],{role:visual.role,face:1},actor,height,(visual.form??game.formStage),body);
        else body();
    }
    ctx.restore();
}
function drawBurrow(g,now){
    const point=burrowPosition(g,now),{x,y,t}=point;
    const height=heroHeight*heroScale*g.actorScale;
    const depth=t<.25?(t*4)**2:t<.75?1:((1-t)*4)**2;
    ctx.save();
    for(let i=7;i>=0;i--){
        const p=burrowPosition(g,now-i*15);
        const r=height*(.42-i*.04);
        ctx.globalAlpha=1-i*.12;
        ctx.fillStyle='#1b102b';ctx.strokeStyle=i?'#b273e2':'#f0c3ff';
        ctx.lineWidth=i?1:2;
        ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.34,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    if(depth<1){
        ctx.save();
        ctx.beginPath();ctx.rect(x-height,y-height*2,height*2,height*2);ctx.clip();
        sprite('hero-control',point,height,now,null,{role:'control',face:g.face,
            outfit:g.outfit,held:player.equipped,lift:-height*depth});
        ctx.restore();
    }
    // Shards rise from the moving fissure, then fan outward at the exit.
    for(let i=0;i<14;i++){
        const a=i*2.4,phase=t>.75?(t-.75)*4:(t*5+i*.31)%1;
        const size=height*(t>.75?.12:.06);
        const dx=Math.cos(a)*height*(.28+phase*.42);
        const dy=Math.sin(a)*height*.12-height*Math.sin(phase*Math.PI)*(t>.75?.54:.19);
        ctx.fillStyle=i%2?'#eac8ff':'#9655d5';
        ctx.beginPath();ctx.moveTo(x+dx,y+dy-size*2);
        ctx.lineTo(x+dx-size*.55,y+dy);ctx.lineTo(x+dx,y+dy+size);
        ctx.lineTo(x+dx+size*.55,y+dy);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    return {x,y:y-height*(1-depth*.65)};
}
function draw(now){
    // Limit the backing store on high-DPI phones and ultrawide screens.
    const terrain=game?.district.illustration?.terrain;
    const density=terrain?Math.max(1,window.devicePixelRatio||1):Math.max(2,window.devicePixelRatio||1);
    const resolution=Math.min(Math.sqrt((terrain?3500000:8300000)/(viewWidth*viewHeight)),
        Math.max(1,Math.min(3,field.clientWidth/viewWidth*density)));
    const width=Math.round(viewWidth*resolution),height=Math.round(viewHeight*resolution);
    if(field.width!==width||field.height!==height){field.width=width;field.height=height;}
    ctx.setTransform(width/viewWidth,0,0,height/viewHeight,0,0);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=terrain?'low':'high';
    ctx.fillStyle='#21192b';ctx.fillRect(0,0,viewWidth,viewHeight);
    if(!game||!player)return;
    const g=game;
    ctx.save();ctx.scale(cameraZoom,cameraZoom);ctx.translate(-g.camera.x,-g.camera.y);
    const visible=p=>p.elite?bearOnScreen(p):p.x>g.camera.x-90&&p.y>g.camera.y-90&&p.x<g.camera.x+cameraWidth+90&&p.y<g.camera.y+cameraHeight+100;
    const actors=[g.hero,...livingEnemies().filter(f=>!f.elite||visible(f)),...sharedEnemies(g).filter(visible)];
    if(g.nearby){
        for(const peer of g.nearby){
            const dx=peer.target.x-peer.x,dy=peer.target.y-peer.y;
            peer.walking=Math.hypot(dx,dy)>1;
            if(peer.walking){
                const t=1-Math.exp(-Math.min(100,performance.now()-(peer.frame??0))/95);
                recordStep(peer,dx*t,dy*t);peer.x+=dx*t;peer.y+=dy*t;
            }
            peer.frame=performance.now();
            if(visible(peer))actors.push(peer);
        }
    }
    actors.sort((a,b)=>a.y-b.y);
    if(g.scale>1){
        drawTerrain(ctx,g.district,g.camera,cameraWidth,cameraHeight,g.scale);
        revealMarket(ctx,g.district,actors,g.scale);
    }else drawMap(0,0,WORLD.width,WORLD.height);
    ctx.fillStyle='#15102435';ctx.fillRect(g.camera.x,g.camera.y,cameraWidth,cameraHeight);
    if(!g.area){
        groundMarker(camp,'숙영지 · 무기고','#ecd38c');
        groundMarker(shop,'매장','#97f0b9');
    }
    drawAtmosphere(ctx,g,now,cameraWidth,cameraHeight);
    if(g.flameWave)drawFlame(ctx,g.flameWave,now);
    for(const gate of g.district.gates){
        if(gate.mapOnly&&g.target?.room!==gate.to)continue;
        if(gate.x<g.camera.x-100||gate.x>g.camera.x+cameraWidth+100||
           gate.y<g.camera.y-40||gate.y>g.camera.y+cameraHeight+135)continue;
        const title=gate.bossDoor?'♛ 대장 · '+areaName(gate.to):gate.to===0?'귀환 · '+areaName(0):areaName(gate.to)+(g.stage.number===1?' 구역':'');
        if(gate.bossDoor){
            ctx.save();ctx.shadowColor='#ffb32d';ctx.shadowBlur=14;
            ctx.strokeStyle='#ffda69';ctx.lineWidth=3;
            ctx.beginPath();ctx.ellipse(gate.x,gate.y,50,16,0,0,Math.PI*2);ctx.stroke();
        }
        drawTower(ctx,gate,gate.bossDoor?3:g.stage.number,now,title);
        if(gate.bossDoor)ctx.restore();
    }
    if(!g.area&&g.clear&&g.stage.portal){
        const {x,y,radius}=g.portal;
        ctx.save();ctx.shadowColor='#ac9aff';ctx.shadowBlur=13;
        ctx.strokeStyle='#d5c3ff';ctx.lineWidth=2;ctx.fillStyle='#7658be66';
        ctx.beginPath();ctx.ellipse(x,y-15,radius*.64,radius,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.restore();nameTag('2단계 포털 홀',x,y-41,'#e2d5ff');
    }
    if(now<g.coinPulse){
        ctx.save();ctx.globalAlpha=(g.coinPulse-now)/430;ctx.lineWidth=2;ctx.strokeStyle='#f5c76c';
        ctx.beginPath();ctx.arc(g.hero.x,g.hero.y,COIN_RADIUS,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(g.target){ctx.strokeStyle='#efe49ae0';ctx.beginPath();ctx.ellipse(g.target.x,g.target.y,8,4,0,0,Math.PI*2);ctx.stroke();}
    for(const drop of loot){
        if(drop.area!==g.area||!visible(drop))continue;
        const wobble=Math.sin(now*.004+drop.x)*3;
        nameTag(items[drop.item].name,drop.x,drop.y-(drop.enemy<0?79:41)+wobble,'#ffecb5',7);
        if(drop.enemy<0){
            ctx.save();
            ctx.shadowColor='#ffc453';ctx.shadowBlur=10;
            ctx.fillStyle='#44250aeb';ctx.strokeStyle='#ffda82';ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(drop.x,drop.y-55+wobble,19,0,Math.PI*2);ctx.fill();ctx.stroke();
            ctx.shadowBlur=0;
            drawImage(drop.item,drop.x-16,drop.y-71+wobble,32,32);
            ctx.restore();
            continue;
        }
        ctx.fillStyle=items[drop.item].category==='무기'?'#fac76bd5':'#93f1cbd5';
        ctx.beginPath();ctx.ellipse(drop.x,drop.y-10+wobble,12,7,0,0,Math.PI*2);ctx.fill();
        drawImage(drop.item,drop.x-14,drop.y-35+wobble,28,28);
    }
    for(const coin of coins){
        if(coin.area!==g.area||!visible(coin))continue;
        const y=coin.y-8+Math.sin(now*.006+coin.x)*2;
        ctx.save();ctx.shadowColor='#ffcb58';ctx.shadowBlur=6;
        ctx.fillStyle='#e9a635';ctx.strokeStyle='#ffe593';ctx.lineWidth=.65;
        ctx.beginPath();ctx.ellipse(coin.x,y,2.5,3,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.shadowBlur=0;ctx.textAlign='center';ctx.fillStyle='#55301b';ctx.font='bold 4.6px system-ui';
        ctx.textBaseline='middle';ctx.fillText('C',coin.x,y+.15);
        ctx.textBaseline='alphabetic';ctx.fillStyle='#ffe5a3';ctx.font='bold 8px system-ui';
        ctx.fillText(String(coin.value),coin.x,y-9);ctx.restore();
    }
    let heroHead;
    if(g.aimStep&&player.role==='support')drawStepSeal(g,now);
    else if(g.aimStep){
        ctx.save();ctx.strokeStyle='#dfabff';
        ctx.fillStyle='#83ffcd19';ctx.lineWidth=2;ctx.setLineDash([7,5]);
        ctx.beginPath();ctx.arc(g.hero.x,g.hero.y,player.step.radius*g.scale,0,Math.PI*2);
        ctx.fill();ctx.stroke();ctx.restore();
    }
    const heroDraw=()=>{
        const motion=g.motion;
        if(g.burrow){
            heroHead=drawBurrow(g,now);
            return;
        }
        const visual={face:g.face,x:0,y:0,outfit:g.outfit};
        let key='hero-'+player.role;
        if(motion?.spin){
            const t=clamp((now-motion.start)/motion.move.length,0,1);
            const height=(heroHeight+1)*heroScale*g.actorScale;
            visual.rig=spinVisual(motion,t,spinTurns,height);
            visual.lift=visual.rig.lift;
            visual.fraction=visual.rig.drawPhase;
            if(motion.orbit)drawMoonOrbit(ctx,g.hero,motion,now,spinTurns,false);
            else drawSpinArc(ctx,g.hero,visual.rig,t,false);
        }else if(motion?.weapon){
            visual.pose=motion;
            visual.face=motion.face;
            visual.fraction=clamp((now-motion.start)/motion.move.length,0,1);
            Object.assign(visual,poseOffset(motion,visual.fraction));
        }else if(motion?.burst){
            visual.rig=motion.pose;
            visual.fraction=clamp((now-motion.start)/motion.interval,0,3)%1;
        }else if(motion?.triple){
            const t=clamp((now-motion.start)/motion.move.length,0,1)*3;
            const i=Math.min(2,Math.floor(t)),phase=t-i,index=seraelKicks[i],move=COMBO[index];
            const contact=phase<move.impact?phase/move.impact:(1-phase)/(1-move.impact);
            const approach=i===0&&phase<move.impact||i===2&&phase>move.impact;
            const travel=approach?Math.sin(contact*Math.PI/2):.90+.10*contact;
            visual.pose={...motion,index,move};visual.fraction=phase;
            visual.x=motion.lungeX*travel;visual.y=motion.lungeY*travel;
            visual.lift=motion.move.lift*(1-contact)*(approach?Math.sin(contact*Math.PI):.56);
        }else if(motion?.move.kick){
            const fraction=clamp((now-motion.start)/motion.move.length,0,1);
            const peak=motion.move.impact;
            const travel=fraction<peak?fraction/peak:(1-fraction)/(1-peak);
            const lunge=travel*travel*(3-2*travel);
            visual.pose=motion;visual.fraction=fraction;
            visual.x=motion.lungeX*lunge;visual.y=motion.lungeY*lunge;
            visual.lift=kickPose(motion.move,fraction).lift*heroScale*g.actorScale*.26;
        }else if(motion){
            const fraction=clamp((now-motion.start)/motion.move.length,0,1);
            const active=fraction>=.23&&fraction<=.85;
            const asset='combo-'+player.role+'-'+(active?motion.index+1:0);
            const travel=fraction<motion.move.impact?fraction/motion.move.impact:(1-fraction)/(1-motion.move.impact);
            const lunge=Math.sin(travel*Math.PI/2);
            const lift=Math.sin(fraction*Math.PI)*motion.move.lift;
            const file=image(asset);
            if(!motion.special&&g.formStage>1&&g.outfit){
                visual.pose=motion;visual.fraction=fraction;
            }else if(!motion.special&&file.complete&&file.naturalWidth){key=asset;visual.outfit=null;}
            visual.x=motion.lungeX*lunge;visual.y=motion.lungeY*lunge;visual.lift=lift;
        }
        const height=(heroHeight+(motion||g.flying?1:0))*heroScale*g.actorScale;
        if(!motion&&g.flying&&items[player.equipped]?.atlasRow===3){
            visual.pose=flyingIdle(items[player.equipped],height,now,g.face);
            visual.fraction=0;
            Object.assign(visual,poseOffset(visual.pose,0));
        }else if(g.flying&&!motion?.flying&&!motion?.spin){
            visual.lift=(visual.lift??0)+height*(.54+.05*Math.sin(now/110));
        }
        if(motion){
            visual.face=motion.face??g.face;
            const side=motion.view==='left'||motion.view==='right';
            if(motion.weapon&&!(motion.flying&&side)){
                visual.rig=motion;
            }else if(!motion.triple&&(motion.view==='front'||motion.view==='back')){
                visual.axial=motion;
                visual.fraction=clamp((now-motion.start)/motion.move.length,0,1);
            }
        }
        visual.role=player.role;
        if(!motion||motion.special)visual.held=player.equipped;
        if(!motion&&!g.flying&&g.hero.walking&&!menuOpen())visual.gait=['run','boss'].includes(g.target?.mode)||(now<g.speedUntil&&g.speedBoost===1)?'run':'walk';
        if(motion?.closeMoon)drawFlight(ctx,motion,now,enemyHeight(motion.enemy),false);
        if(g.flying&&player.role==='rapid'&&flightAtlas.naturalWidth){
            const phase=motion?(now-motion.start)/(motion.move?.length||450):null;
            visual.head=drawSeraelFlight(ctx,g.hero,height,now,visual.face,g.formStage,phase);
        }else sprite(key,g.hero,height,now,'#fbd899',visual);
        if(visual.head){
            ctx.save();ctx.translate(visual.head.x,visual.head.y+height);
            drawRisingLight(ctx,g.hero,height,true);ctx.restore();
        }
        if(motion?.orbit)drawMoonOrbit(ctx,g.hero,motion,now,spinTurns,true);
        else if(motion?.spin)drawSpinArc(ctx,g.hero,visual.rig,clamp((now-motion.start)/motion.move.length,0,1),true);
        heroHead=visual.head;
    };
    const foeDraw=foe=>{
        if(foe===g.enemy&&(g.aim||g.chain)){
            const r=enemyHeight(foe)*.58;
            ctx.save();ctx.strokeStyle='#fff2a6';ctx.lineWidth=1;
            ctx.beginPath();ctx.ellipse(foe.x,foe.y,r,r*.35,0,0,Math.PI*2);ctx.stroke();
            ctx.restore();
        }
        if(foe.owner&&foe.motion&&now-foe.motion.start>=foe.motion.length)foe.motion=null;
        const pose=foe.motion,stopped=now<foe.stopUntil;
        const part=pose?clamp(((stopped?foe.stopUntil:now)-pose.start)/pose.length,0,1):0;
        const strike=pose&&part>=.39&&part<=.83;
        const height=enemyHeight(foe);
        const lunge=!pose||pose.cast?0:foe.boss?guardianTravel(foe.form,part,height):Math.max(0,1-Math.abs(part-.59)/.46)*15;
        const heading=pose&&Math.abs(pose.dx)>.05?(pose.dx<0?-1:1):foe.face;
        const visual={face:heading*(strike?1:-1),
                      x:pose?pose.dx*lunge:0,y:pose?pose.dy*lunge:0};
        if(pose&&!pose.hit&&!pose.cast){
            ctx.save();ctx.strokeStyle='#ff8a75d9';ctx.lineWidth=2;
            ctx.beginPath();ctx.ellipse(foe.x+pose.dx*foe.range*.65,foe.y+pose.dy*foe.range*.65,42*enemyRangeScale,18*enemyRangeScale,0,0,Math.PI*2);
            ctx.stroke();ctx.restore();
        }
        const key=(strike?'enemy-attack-':'enemy-')+foe.art;
        if(!pose&&foe.walking&&!menuOpen())visual.gait='walk';
        const poseTime=stopped?foe.stoppedAt:now;
        if(foe.elite)visual.top=drawBear(ctx,foe,g.stage.number,height,poseTime,part,heading,!!visual.gait,stopped);
        else if(foe.boss)guardian(ctx,foe,height,poseTime,visual,part,pursuitPoint(foe)??g.hero,now);
        else sprite(key,foe,height,poseTime,stopped?'#86ebff':foe===g.enemy&&(g.aim||g.chain)?'#ff817a':now<foe.mark?'#91cfff':null,visual);
        ctx.save();
        ctx.translate(foe.x,foe.y-height+(visual.top??0));
        const labelScale=(foe.boss?1.65:1)/battleScale;
        ctx.scale(labelScale,labelScale);
        if(stopped){
            const seconds=Math.ceil((foe.stopUntil-now)/(1000*gameSpeed));
            ctx.fillStyle='#092338eb';ctx.fillRect(-17,-23,34,9);
            ctx.textAlign='center';ctx.fillStyle='#93f4ff';ctx.font='bold 6px system-ui';
            ctx.fillText('마비 '+seconds+'초',0,-16);
        }
        ctx.fillStyle='#201521cc';ctx.fillRect(-16,-6,32,3);
        ctx.fillStyle=foe.elite?'#ffbf42':'#df6e57';ctx.fillRect(-16,-6,32*displayedHP(foe)/foe.health,3);
        ctx.fillStyle='#ffede5';ctx.textAlign='center';ctx.font='600 4.5px system-ui';
        ctx.fillText(foe.name,0,-9);
        ctx.restore();
    };
    for(const actor of actors){
        if(actor===g.hero)heroDraw();
        else if(actor.role){
            const height=heroHeight*heroScale*g.actorScale,color=peerColor(actor);
            const lift=actor.fly?height*.35:0,attacking=actor.attackUntil>performance.now();
            ctx.save();
            const validWeapon=key=>typeof key==='string'&&Object.hasOwn(items,key)&&items[key].category==='무기';
            const held=actor.equipped===undefined?g.roster?.find(p=>p.id===actor.id)?.equipped:actor.equipped;
            const id=validWeapon(held)?held:null;
            if(id)weaponTexture(id,items[id]);
            const visual={role:actor.role,form:actor.form,outfit:actor.outfit,face:actor.face,lift,held:id,gait:actor.walking?'walk':null};
            if(actor.shot&&actor.seenShot!==actor.shot.seq){
                actor.seenShot=actor.shot.seq;
                const attackId=validWeapon(actor.shot.weapon)?actor.shot.weapon:id;
                if(attackId){
                    const model={hero:actor,formStage:actor.form,flying:actor.fly,swingWeapon:attackId,swingStep:actor.shot.step};
                    const m=weaponMotion(model,attackId,items[attackId],actor.shot,now,0,false,actor.walking,false,height,height,actor.role);
                    m.id=attackId;m.grade=items[attackId].grade??1;m.move.length/=weaponAttackSpeed;
                    if(actor.shot.spin){
                        const row=weaponRow(attackId,items[attackId]),volley=row===3||m.ordinary&&!m.close;
                        Object.assign(m,{spin:true,orbit:row===4,volley,shotCount:row===3?volleySize:spinTurns,range:height*1.6});
                        m.move.length=spinTurns*(volley?900:m.orbit?680:510)/weaponAttackSpeed;
                    }
                    actor.swing=m;
                }
            }
            const m=actor.swing;
            if(m){
                const t=(now-m.start)/m.move.length;
                if(t>=1)actor.swing=null;
                else if(m.spin){
                    const rig=spinVisual(m,t,spinTurns,height);
                    Object.assign(visual,{rig,fraction:rig.drawPhase,lift:rig.lift,gait:null,held:m.id});
                    if(m.orbit)drawMoonOrbit(ctx,actor,m,now,spinTurns,false);
                    else drawSpinArc(ctx,actor,rig,t,false);
                }
                else{
                    Object.assign(visual,poseOffset(m,t),{face:m.face,pose:m,rig:m,fraction:t,gait:null});
                    if((m.bow||m.bolt||m.moon)&&t>=m.release&&!m.origin)releaseShot(m,actor,height);
                    if(m.closeMoon)drawFlight(ctx,m,now,height,false);
                }
            }
            if(actor.fly&&actor.role==='rapid'&&flightAtlas.naturalWidth){
                visual.head=drawSeraelFlight(ctx,actor,height,now,visual.face,actor.form,attacking?1:null);
            }else sprite('hero-'+actor.role,actor,height,now,color,visual);
            if(actor.swing&&m.spin){
                if(m.orbit)drawMoonOrbit(ctx,actor,m,now,spinTurns,true);
                else drawSpinArc(ctx,actor,visual.rig,(now-m.start)/m.move.length,true);
            }else if(actor.swing&&(m.moon||visual.fraction<=m.move.impact))drawFlight(ctx,m,now,height);

            ctx.translate(actor.x,actor.y-lift);
            drawRisingLight(ctx,actor,height,true);
            if(attacking){
                ctx.save();ctx.scale(actor.face,1);
                const angle=(actor.attackUntil-performance.now())/350;
                ctx.beginPath();ctx.arc(0,-height*.5,height*.72,-1.6+angle*1.7,-.25+angle*1.7);
                ctx.lineWidth=2;ctx.strokeStyle='#ffda88';ctx.stroke();ctx.restore();
            }
            if(actor.hp!=null){
                ctx.fillStyle='#101b26';ctx.fillRect(-14,-height-5,28,2);
                ctx.fillStyle=color;ctx.fillRect(-14,-height-5,28*actor.hp/100,2);
            }
            const userId=g.roster?.find(p=>p.id===actor.id)?.userId;
            if(userId)nameTag(userId,0,-height-8,color,7);
            ctx.restore();
        }else foeDraw(actor);
    }
    if(g.motion?.weapon){
        drawFlight(ctx,g.motion,now,enemyHeight(g.motion.enemy));
        if(g.motion.echo)drawFlight(ctx,g.motion.echo,now,enemyHeight(g.motion.enemy));
    }
    if(g.motion?.volley||g.motion?.burst)for(const shot of g.motion.shots)drawFlight(ctx,shot,now,0);
    for(let i=effects.length-1;i>=0;i--){
        const e=effects[i],part=(now-e.start)/e.life;
        if(part<0)continue;
        if(part>=1){effects.splice(i,1);continue;}
        ctx.save();ctx.globalAlpha=1-part;ctx.strokeStyle=e.color;ctx.lineWidth=5-3*part;
        ctx.shadowColor=e.color;ctx.shadowBlur=e.impact?5:15;ctx.beginPath();
        if(e.impact){
            const x=e.b.x,y=e.b.y-42;
            for(let n=0;n<6;n++){
                const angle=n*Math.PI/3;
                ctx.moveTo(x+Math.cos(angle)*9,y+Math.sin(angle)*7);
                ctx.lineTo(x+Math.cos(angle)*(14+part*29),y+Math.sin(angle)*(10+part*21));
            }
        }else{
            ctx.moveTo(e.a.x,e.a.y-42);
            ctx.quadraticCurveTo((e.a.x+e.b.x)/2,(e.a.y+e.b.y)/2-92,e.b.x,e.b.y-43);
        }
        ctx.stroke();
        ctx.beginPath();ctx.ellipse(e.b.x,e.b.y-40,10+21*part,8+15*part,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(g.potion&&g.potion.area===g.area)drawStopPotion(ctx,g.potion,(now-g.potion.start)/gameSpeed);
    ctx.translate(heroHead.x,heroHead.y);
    ctx.scale(1/battleScale,1/battleScale);
    heroHealth();
    ctx.restore();
    drawMinimap();
    if(g.aimStep&&player.role==='support')drawStepPrompt(g);
}
function heroHealth(){
    const ratio=clamp(game.hp/game.stats.hp,0,1),y=-6;
    nameTag(me.id,0,y-2,'#ffe4a3',5);
    ctx.fillStyle='#101922';ctx.fillRect(-15,y,30,4);
    ctx.fillStyle='#49222d';ctx.fillRect(-14.5,y+.5,29,3);
    ctx.fillStyle=ratio>.5?'#65efae':ratio>.25?'#ffc85a':'#ff6262';
    ctx.fillRect(-14.5,y+.5,29*ratio,3);
    ctx.fillStyle='#ffffff66';ctx.fillRect(-14.5,y+.5,29*ratio,.65);
}
function nameTag(text,x,y,color,size=10){
    ctx.save();ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.lineWidth=size/5;
    ctx.strokeStyle='#191120';ctx.fillStyle=color;
    ctx.strokeText(text,x,y);ctx.fillText(text,x,y);ctx.restore();
}
const havens=new Image();
havens.src='./assets/havens.png';
function havenSize(){return game.actorScale>1?134:88;}
function groundMarker(point,label,color){
    const size=havenSize(),half=havens.naturalWidth/2;
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.fillStyle='#140d20a8';
    ctx.beginPath();ctx.ellipse(0,-7,size*.47,size*.12,0,0,Math.PI*2);ctx.fill();
    if(half)ctx.drawImage(havens,point===camp?half:0,0,half,havens.naturalHeight,-size/2,-size+4,size,size);
    ctx.fillStyle='#150e1cee';ctx.strokeStyle=color;ctx.lineWidth=.75;
    const width=point===camp?90:56;
    ctx.beginPath();ctx.roundRect(-width/2,9,width,18,5);ctx.fill();ctx.stroke();
    nameTag(label,0,22,color);
    ctx.restore();
}
function peerColor(peer){
    return game.allies.some(a=>a.id===peer.id)?'#85ff92':'#52f5ff';
}
function mapBears(g){
    return [...g.elites,...sharedEnemies(g).filter(f=>f.elite)].filter(f=>f.hp>0);
}
function drawBearMarkers(ctx,g,w,h){
    const small=w<=176;
    ctx.save();
    ctx.fillStyle='#ff5252';
    ctx.strokeStyle='#300c18';
    ctx.lineWidth=small ? .8 : 3;
    for(const bear of mapBears(g)){
        const x=(bear.x-WORLD.left)/WORLD.width*w;
        const y=(bear.y-WORLD.top)/WORLD.height*h;
        ctx.beginPath();
        ctx.arc(x,y,small?1.9:7,0,Math.PI*2);
        ctx.fill();ctx.stroke();
    }
    ctx.restore();
}
function drawMinimap(){
    drawZoneMap();
    const ctx=$('mini-map').getContext('2d'),peers=game.nearby??[];
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    for(const peer of peers){
        const x=(peer.x-WORLD.left)/WORLD.width*176,y=(peer.y-WORLD.top)/WORLD.height*99;
        ctx.strokeStyle='#102237';ctx.lineWidth=1.2;ctx.fillStyle=peerColor(peer);
        ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    const label=(fieldSync.connected?'실시간':'기본 연결')+' · 같은 구역 '+peers.length+'명';
    ctx.font='bold 10px system-ui';ctx.textAlign='left';ctx.textBaseline='top';
    ctx.fillStyle='#081724da';ctx.fillRect(1,100,ctx.measureText(label).width+8,13);
    ctx.fillStyle=fieldSync.connected?'#79f7ff':'#ffda88';ctx.fillText(label,5,101);
    ctx.restore();
}
function drawZoneMap(){
    const ctx=$('mini-map').getContext('2d');
    const x=0,y=0,w=176,h=99;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,w,134);
    ctx.fillStyle='#15101be8';ctx.fillRect(x-2,y-2,w+4,h+4);
    if(!game.district.preview){
        const preview=document.createElement('canvas');
        preview.width=w*2;preview.height=h*2;
        const pen=preview.getContext('2d');
        pen.imageSmoothingQuality='high';
        if(game.district.image)drawDistrictImage(pen,game.district,0,0,w*2,h*2);
        else pen.drawImage(districtMap,0,0,w*2,h*2);
        game.district.preview=preview;
    }
    ctx.drawImage(game.district.preview,x,y,w,h);
    if(!game.district.field)drawBearMarkers(ctx,game,w,h);
    if(game.district.field){
        const mx=p=>(p.x-WORLD.left)/WORLD.width*w,my=p=>(p.y-WORLD.top)/WORLD.height*h;
        ctx.fillStyle='#0c142573';ctx.fillRect(0,0,w,h);
        drawBearMarkers(ctx,game,w,h);
        ctx.strokeStyle='#fed997';ctx.lineWidth=1;
        ctx.strokeRect(mx(game.camera),my(game.camera),cameraWidth/WORLD.width*w,cameraHeight/WORLD.height*h);
        ctx.fillStyle='#ffdc8f';ctx.fillRect(w/2-2,h/2-2,4,4);
        if(game.target){ctx.fillStyle='#76e6ff';ctx.fillRect(mx(game.target)-2,my(game.target)-2,4,4);}
        ctx.fillStyle='#fff';ctx.strokeStyle='#0b534e';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(mx(game.hero),my(game.hero),3,0,Math.PI*2);ctx.fill();ctx.stroke();
        if(game.stage.number>1)fieldDirections(ctx);
        return;
    }
    const markers=[
        ...(!game.area?[[camp,'#f2c977'],[shop,'#8ff9aa']]:[]),[game.hero,'#fdf5e5'],
        ...(!game.area&&game.clear&&game.portal?[[game.portal,'#d3afff']]:[]),
        ...game.district.gates.map(gate=>[gate,'#8be5ff']),

    ];
    for(const [p,color] of markers){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+p.x/WORLD.width*w,y+p.y/WORLD.height*h,4,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle='#fff7d4';
    ctx.strokeRect(x+game.camera.x/WORLD.width*w,y+game.camera.y/WORLD.height*h,
                   cameraWidth/WORLD.width*w,cameraHeight/WORLD.height*h);
    const market=game.stage.number===1;
    const wideLabels=!market;
    {
        ctx.save();
        ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
        for(const gate of game.district.gates){
            const gx=x+gate.x/WORLD.width*w,gy=y+gate.y/WORLD.height*h;
            ctx.fillStyle=gate.bossDoor?'#71410a':'#15273e';ctx.strokeStyle=gate.bossDoor?'#ffdd66':'#8be5ff';ctx.lineWidth=1;
            const wide=wideLabels||gate.bossDoor;
            ctx.beginPath();ctx.roundRect(gx-(wide?14:8),gy-8,wide?28:16,16,8);ctx.fill();ctx.stroke();
            ctx.fillStyle=gate.bossDoor?'#ffe68c':'#dcfaff';ctx.fillText(gate.short,gx,gy);
        }
        ctx.restore();
    }
    if(wideLabels)return;
    const layout=[null,4,null,2,0,1,null,3,null];
    const columns=3;
    if(game.district.gates.length)layout.forEach((area,index)=>{
        if(area===null)return;
        const cellX=x+index%columns*12,cellY=y+h+5+Math.floor(index/columns)*10;
        ctx.fillStyle=area===game.area?'#faedab':area===0?'#8bd2d5':'#534b65';
        ctx.fillRect(cellX,cellY,10,8);
    });
}
function tick(timestamp){
    const now=timestamp*gameSpeed;
    const dt=Math.min(.045,(now-(priorFrame||now))/1000);priorFrame=now;
    if(game?.readyTime&&!$('ready').hidden&&timestamp<game.lightPreviewUntil){
        readyFigure();game.redraws=1;
    }else if(game?.readyTime&&!$('ready').hidden&&timestamp-(game.drawnAt??0)>120&&game.redraws>0){
        readyFigure();game.drawnAt=timestamp;game.redraws--;
    }
    if(isBattle&&!document.hidden){
        for(let i=loot.length-1;i>=0;i--)if(loot[i].expires<=Date.now())loot.splice(i,1);
        update(now,dt);
        if(game){
            const m=game.motion,e=m?.enemy??game.enemy??{x:game.hero.x+game.face*55,y:game.hero.y};
            if(m&&e&&game.lastMotion!==m){
                game.lastMotion=m;
                const seq=(m.weapon||m.spin)&&game.strikeSeq?game.strikeSeq:Math.round(performance.now()*1000);
                game.strikeSeq=null;
                game.publicShot={...storagePoint(e,game.scale),seq,step:m.step??0,weapon:m.id??player.equipped,spin:!!m.spin};
                game.shotEnd=performance.now()+1600;
            }else if(performance.now()>game.shotEnd)game.publicShot=null;
        }
        fieldSync.tick(game,player);
        if(game){followCamera(false,now);draw(now);hud();saveProgress();}
    }else fieldSync.stop();
    requestAnimationFrame(tick);
}
function fieldAction(event,run=false){
    if(!game||game.over||event.button!==0)return;
    const rect=field.getBoundingClientRect();
    const vx=(event.clientX-rect.left)*viewWidth/rect.width,vy=(event.clientY-rect.top)*viewHeight/rect.height;
    const point={x:vx/cameraZoom+game.camera.x,y:vy/cameraZoom+game.camera.y};
    if(game.stepping||game.burrow)return;
    if(game.aimStep){if(!run)executeStep(point);return;}
    if(game.ignoreTapUntil>performance.now())return;
    const foes=[...sharedEnemies(game),...livingEnemies()].sort((a,b)=>distance(a,point)-distance(b,point));
    const foe=foes.find(foe=>Math.abs(point.x-foe.x)<Math.max(17,enemyHeight(foe)*.65)&&point.y<=foe.y+7&&point.y>=foe.y-enemyHeight(foe)-12);
    if(foe){
        if(!run){

            queueAttack(foe);
        }
        return;
    }
    if(!game.area){
        const size=havenSize();
        const place=[camp,shop].find(p=>Math.abs(point.x-p.x)<=size*.45&&point.y>=p.y-size*.84&&point.y<=p.y+27);
        if(place){
            if(!run)(place===camp?openArmory:openShop)();
            return;
        }
    }
    if(!run){
        const gate=game.district.gates.find(gate=>!gate.mapOnly&&Math.abs(point.x-gate.x)<=55&&point.y>=gate.y-132&&point.y<=gate.y+30);
        setDestination(gate??point,'walk');
    }else{
        setDestination(point,'run');
    }
}
function bossGuide(g){
    const left=g.stage.killGoal-1-killCount(g);
    return left>0?'대장방까지 '+left+'마리':'대장방 안내';
}
function fieldDirections(ctx,click=null){
    const g=game,r=g.district.field.radius;
    const x=Math.floor(g.hero.x/g.scale/1672),y=Math.floor(g.hero.y/g.scale/941);
    const directions=[['← 서',-1,0],['↑ 북',0,-1],['↓ 남',0,1],['동 →',1,0]];
    if(ctx){ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';}
    directions.forEach(([label,dx,dy],i)=>{
        const active=Math.abs(x+dx)<=r&&Math.abs(y+dy)<=r;
        if(ctx){
            ctx.fillStyle=active?'#193351':'#171d2a';ctx.fillRect(44*i+1,114,42,19);
            ctx.fillStyle=active?'#ffe4a9':'#798395';ctx.fillText(label,44*i+22,124);
        }else if(active&&Math.floor(click/44)===i){
            runToSector((x+dx+r+.5)/(2*r+1),(y+dy+r+.5)/(2*r+1));
        }
    });
}
function runToSector(u,v){
    const r=game.district.field.radius,side=r*2+1;
    const col=clamp(Math.floor(u*side),0,side-1),row=clamp(Math.floor(v*side),0,side-1);
    const target={x:(col-r)*1672+836,y:(row-r)*941+450};
    if(setDestination(scalePoint(target,game.scale),'run'))
        notice('battle-status',String.fromCharCode(65+col)+(row+1)+' 광장으로 달려갑니다.');
}
async function enterTestBoss(){
    if(!me?.testTravel||busy||!game||game.fighting||game.stepping)return;
    const g=game;
    busy=true;
    try{await saveProgress(true);}finally{busy=false;}
    if(game===g)await start(false,false,false,true);
}
$('boss-entry').onclick=()=>{
    if(!game?.bossUnlocked)return me?.testTravel?enterTestBoss():openTravelMap();
    if(!busy&&!game.over&&!game.stepping)crossDistrict({bossDoor:true});
};
function openTravelMap(){
    if(!game||game.over||menuOpen())return;
    inputs.clear();
    const g=game,panel=$('travel-panel'),map=$('travel-view');
    const art=$('travel-canvas'),pen=art.getContext('2d');
    notice('travel-heading',g.stage.number+'단계 · '+g.stage.name+' / '+areaName(g.area));
    const b=g.stage.boss,inRoom=g.area===b.area;
    const direct=me.testTravel&&!inRoom;
    $('boss-face').src=loadGuardian(g.stage.number).src;
    notice('boss-room','대장방 · '+areaName(b.area)+'  /  '+b.name);
    notice('boss-hint',g.bossUnlocked?bossLocation(g):direct?'테스터는 진행 몹을 처치하지 않고 입장할 수 있습니다.':
        g.clear&&!g.campaignEnemy?.boss?'대장 몹을 처치했습니다.':inRoom?'현재 대장방입니다. 남은 타격 '+(g.campaignEnemy?.hp??b.hits)+'회':
        '남은 수 '+Math.max(0,g.stage.killGoal-1-killCount(g))+'마리 · '+(g.stage.field?'D4 중앙':areaName(0))+' 동쪽 입구 개방 · '+(g.stage.patrolCredit===1?'순찰 1 · 일반 1~5 · 정예 곰 10마리 인정':g.stage.patrolCredit?'순찰 몹 0.5마리 인정':'순찰 몹 제외'));
    const route=$('boss-route');
    route.hidden=!direct&&!g.bossUnlocked&&(g.clear||!g.campaignEnemy);
    route.textContent=g.bossUnlocked?(g.bossStarted?'대장방 복귀':'대장방 길찾기'):direct?'대장방 입장':inRoom?'대장 몹 위치':'진행 몹 위치';
    route.onclick=()=>{panel.close();if(g.bossUnlocked)guideToBoss();else if(direct)enterTestBoss();else $('find-enemy').click();};
    drawDistrictImage(pen,g.district,0,0,art.width,art.height);
    drawBearMarkers(pen,g,art.width,art.height);
    map.replaceChildren(art);
    const destinations=$('field-destinations');
    destinations.replaceChildren();
    destinations.hidden=!g.district.field;
    art.onclick=null;
    if(g.district.field){
        art.onclick=event=>{
            const rect=art.getBoundingClientRect();
            panel.close();runToSector((event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
        };
        const hero=node('span','나');hero.className='map-hero';
        hero.style.left=(g.hero.x-WORLD.left)/WORLD.width*100+'%';
        hero.style.top=(g.hero.y-WORLD.top)/WORLD.height*100+'%';
        map.append(hero);
        const side=g.district.field.radius*2+1;
        const here=node('span',side+'×'+side+' 연결 전장 · 현재 '+sector(g)+' · 빨간 점은 정예 곰입니다. 이동할 광장을 누르세요.');
        destinations.append(here);
        for(const gate of g.district.gates){
            const btn=node('button',gate.bossDoor?'대장방':'방 · '+areaName(gate.to));
            btn.onclick=()=>{panel.close();setDestination(gate,gate.bossDoor?'boss':'run');};
            destinations.append(btn);
        }
        panel.showModal();
        return;
    }
    const pin=(element,point)=>{
        element.style.left=clamp(point.x/WORLD.width*100,9,91)+'%';
        element.style.top=clamp(point.y/WORLD.height*100,8,87)+'%';
        map.append(element);
    };
    pen.save();pen.scale(art.width/WORLD.width,art.height/WORLD.height);
    for(const gate of g.district.gates){
        drawTower(pen,gate,gate.bossDoor?3:g.stage.number,gameTime(),'');
        const button=node('button',(gate.bossDoor?'♛ 대장 · ':gate.to===0?'↩ ':'')+areaName(gate.to));
        if(gate.bossDoor)button.className='boss-door';
        button.type='button';
        button.onclick=()=>{
            panel.close();
            if(gate.bossDoor){guideToBoss();return;}
            if(setDestination(gate,'run'))notice('battle-status',areaName(gate.to)+' 타워로 달려갑니다.');
        };
        pin(button,gate);
    }
    pen.restore();
    const hero=node('span','나');hero.className='map-hero';pin(hero,g.hero);
    if(g.campaignEnemy?.boss){
        const target=node('button','대장 몹');
        target.className='map-enemy';
        target.onclick=()=>{panel.close();$('find-enemy').click();};
        pin(target,g.campaignEnemy);
    }
    panel.showModal();
}
$('travel-map').onclick=openTravelMap;
function mapAction(event){
    if(!game||game.over||event.button!==0)return;
    const rect=$('mini-map').getBoundingClientRect();
    const x=(event.clientX-rect.left)*176/rect.width,y=(event.clientY-rect.top)*134/rect.height;
    const range=f=>Math.hypot(x-(f.x-WORLD.left)*176/WORLD.width,y-(f.y-WORLD.top)*99/WORLD.height);
    const foe=mapBears(game).filter(f=>range(f)<=5).sort((a,b)=>range(a)-range(b))[0];
    if(foe){queueAttack(foe);return;}
    if(game.scale<=1)return;
    if(game.district.field){
        if(y<=99)runToSector(x/176,y/99);
        else if(y>=114&&game.stage.number>1&&event.type==='pointerdown')fieldDirections(null,x);
        return;
    }
    const gate=game.district.gates.find(p=>Math.hypot(x-p.x/WORLD.width*176,y-p.y/WORLD.height*99)<=(game.stage.number>=2?15:11));
    if(gate&&setDestination(gate,event.type==='dblclick'?'run':'walk'))
        notice('battle-status',areaName(gate.to)+' 타워로 이동 중입니다.');
}
$('mini-map').onpointerdown=mapAction;
$('mini-map').ondblclick=mapAction;
let lastTap=null;
field.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch')return fieldAction(event);
    if(!event.isPrimary)return;
    const run=lastTap&&event.timeStamp-lastTap.time<350&&
        Math.hypot(event.clientX-lastTap.x,event.clientY-lastTap.y)<24;
    lastTap=run?null:{time:event.timeStamp,x:event.clientX,y:event.clientY};
    fieldAction(event,!!run);
});
field.addEventListener('dblclick',event=>fieldAction(event,true));
const keys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e','q','r','f','h','i','z','b','m']);
function battleKey(event){
    if(event.code==='Space')return ' ';
    if(event.code==='KeyF')return 'f';
    return (player?.role==='control'||player?.role==='rapid'||player?.role==='support')&&event.code==='KeyR'?'r':event.key.toLowerCase();
}
addEventListener('keydown',event=>{
    if(event.target.closest?.('#chat'))return;
    if(event.key==='Enter'&&(isBattle||(!$('ready').hidden&&!event.target.closest?.('button,select,input,textarea,a')))&&!menuOpen()&&!event.repeat&&!event.isComposing){
        event.preventDefault();chat.focus();return;
    }
    const key=battleKey(event);
    const digit=/^Digit([0-9])$/.exec(event.code)?.[1]??key;
    if(/^[0-9]$/.test(digit)&&game&&player&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&
       !event.isComposing&&!event.target?.closest?.('input,textarea,select,[contenteditable]')){
        const bagOpen=$('inventory-panel').open&&!$('sale-panel').open;
        if(!bagOpen&&(!isBattle||menuOpen()||game.readyTime))return;
        if(game.stepping||game.burrow||game.aimStep)return;
        event.preventDefault();
        if(event.repeat)return;
        if(event.shiftKey){
            if(!bagOpen&&!player.equipped&&/^[1-5]$/.test(digit))queueKick(Number(digit)-1);
        }else quickItem(bagKeys.indexOf(digit),bagOpen?'inventory':'battle');
        return;
    }
    if(key==='m'&&!event.repeat&&$('travel-panel').open){$('travel-panel').close();return;}
    if(game?.readyTime&&!$('ready').hidden&&!busy&&!menuOpen()&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
        if(key==='i')openInventory();
        if(key==='b')openShop();
        return;
    }
    if(!isBattle||!game||menuOpen()||event.ctrlKey||event.metaKey||event.altKey)return;
    if(game.stepping||game.burrow)return;
    if(key==='escape'&&game.pendingBurrow){
        game.pendingBurrow=null;
        notice('battle-status','지하 기습 예약을 취소했습니다.');
        return;
    }
    if(game.aimStep&&key==='h'){openAlliance();return;}
    if(game.aimStep){
        if(!event.repeat&&key==='f'&&spinName())startSpin();
        else if(!event.repeat&&key==='r'&&player.role==='control')burrowAttack(event.shiftKey);
        else if(!event.repeat&&['escape','f','r'].includes(key))cancelStep();
        return;
    }
    if(!keys.has(key))return;
    event.preventDefault();
    if(key===' '){
        if(!event.repeat){
            inputs.add(key);
            game.spaceUntil=gameTime()+650*gameSpeed;
            game.target=null;game.path=[];game.pursuit=[];game.joinTarget=null;game.aim=0;
            if(!game.motion)game.chain=null;
            else if(game.chain)game.chain.stationary=true;
        }
        return;
    }
    inputs.add(key);
    if(event.repeat)return;
    if(key==='q')cast('spell');
    if(key==='r')cast('special',event.shiftKey);
    if(key==='f'){
        if(event.shiftKey&&player.role==='rapid')toggleFlight();
        else if(spinName())startSpin();
        else if(player.role==='support')aimStep();
        else toggleFlight();
    }
    if(key==='h')openAlliance();
    if(key==='e')useAttackKey(event.shiftKey);
    if(key==='i')openInventory();
    if(key==='z')pickupCoins();
    if(key==='b')openShop();
    if(key==='m')openTravelMap();
});
addEventListener('keyup',event=>inputs.delete(battleKey(event)));
addEventListener('blur',()=>{inputs.clear();if(game){game.spaceUntil=0;game.pendingBurrow=null;}});
$('spell').onclick=()=>cast('spell');
$('special').onclick=event=>cast('special',event.shiftKey);
$('moon-orbit').onclick=startSpin;
$('skill').onclick=()=>useAttackKey();
$('pickup-coins').onclick=pickupCoins;
$('shop-button').onclick=()=>openShop();
$('find-enemy').onclick=()=>{
    if(game?.campaignEnemy?.boss)setDestination(game.campaignEnemy);
    else if(game?.bossUnlocked&&!game.clear)guideToBoss();
    else if(game?.clear&&game.stage.portal&&game.area)guideToCenter('중심 전장의 2단계 포털');
    else if(game?.clear&&game.portal&&setDestination(game.portal))notice('battle-status','2단계 포털로 이동 중입니다.');
    else if(game?.campaignEnemy&&setDestination(game.campaignEnemy))notice('battle-status','다음 몹 위치로 이동 중 · 몹을 클릭하면 공격합니다.');
    else if(game?.clear&&game.patrols.length)setDestination(game.patrols[0]);
    else if(game?.spawnAt)notice('battle-status','다음 몹이 곧 등장합니다.');
};
function setPlayer(next){
    if(game&&player?.equipped!==next.equipped){
        game.chain=null;game.aim=0;
        if(next.equipped&&game.motion?.move.kick)game.motion=null;
    }
    player=next;
    if(game?.flying&&!canFly())land(game);
    const offset=me.players.findIndex(p=>p.id===next.id);
    if(offset>=0)me.players[offset]=next;
}
function heal(n,now){game.hp=Math.min(game.stats.hp,game.hp+n*(now<game.healUntil?1.10:1));}
function foodHealing(item){return 10+5*((item.grade??1)-1);}
const stopSeconds=15;
function updateStopPotion(g,now){
    const p=g.potion;
    if(p.area!==g.area){g.potion=null;return;}
    const age=(now-p.start)/gameSpeed;
    if(!p.broken&&age>=throwDuration){
        p.broken=true;
        const targets=spinTargets(p,p.range);
        stopEnemies(targets,now);
        shatterSound();
        notice('battle-status',targets.length?'순간정지 · 몹 '+targets.length+'마리 '+stopSeconds+'초 마비':'약병이 깨지기 전에 몹이 범위를 벗어났습니다.');
    }
    if(age>=throwDuration+burstDuration)g.potion=null;
}
function stopEnemies(targets,now){
    const until=now+stopSeconds*1000*gameSpeed;
    for(const foe of targets){
        // Shift the swing and cooldown only by the newly paused interval.
        const paused=until-Math.max(now,foe.stopUntil??0);
        if(!(now<foe.stopUntil))foe.stoppedAt=now;
        foe.stopUntil=until;
        foe.walking=false;
        if(foe.motion)foe.motion.start+=paused;
        foe.attackAt+=paused;
    }
}
function consumable(id){
    const now=gameTime();
    if(items[id].category==='마법'&&id!=='m3'){
        raiseLight(game.hero,'potion');
        if(game.readyTime)game.lightPreviewUntil=performance.now()+1700;
    }
    if(items[id].category==='음식')heal(foodHealing(items[id]),now);
    if(id==='twin'){game.twinUntil=now+30000*gameSpeed;return;}
    if(id==='stepPotion')return;
    if(id==='blink'){game.speedUntil=now+20000*gameSpeed;game.speedBoost=1;return;}
    if(id==='m1')heal(game.stats.hp*.15,now);
    if(id==='m2')game.slowUntil=0;
    if(id==='m3'){
        const g=game;
        g.potion={x:g.hero.x,y:g.hero.y,area:g.area,range:spinProfile().range,start:now,
            face:g.face,height:(heroHeight+1)*heroScale*g.actorScale*(g.flying?1.2:.65)};
        return;
    }
    if(id==='m4'){game.speedUntil=now+8000*gameSpeed;game.speedBoost=.15;}
    if(id==='m5')game.burnUntil=0;
    if(id==='f1'){game.speedUntil=now+60000;game.speedBoost=.05;}
    if(id==='f2'){game.rangeUntil=now+60000;game.rangeBoost=.15;}
    if(id==='f3')game.resistUntil=now+60000;
    if(id==='f4'){game.fastUntil=now+60000;game.fastBoost=.05;}
    if(id==='f5')game.healUntil=now+60000;
    // This campaign represents lingering damage as burn and movement penalties as slow.
    switch(id){
        case 'g2m4':game.burnUntil=0;return;
        case 'g3m3':game.anchorUntil=now+8000*gameSpeed;return;
        case 'g3m4':game.meleeDmgUntil=now+12000*gameSpeed;return;
        case 'g3m5':game.quickCharge=true;return;
        case 'g4m1':updateResources(game,now);game.regenUntil=now+6000*gameSpeed;return;
        case 'g4m4':game.frostUntil=now+12000*gameSpeed;return;
        case 'g5m4':game.meleeFastUntil=now+12000*gameSpeed;return;
    }
    if((items[id]?.grade??1)>1)advancedConsumable(items[id],now);
}
function advancedConsumable(item,now){
    const text=item.description;
    const amount=Number(text.match(/([0-9]+)%/)?.[1]??0);
    const period=Number(text.match(/([0-9]+)초/)?.[1]??8)*1000;
    const until=now+period*(item.category==='마법'?gameSpeed:1);
    if(/내구도의 [0-9]+%를 .*회복/.test(text)||/내구도의 [0-9]+%를 회복/.test(text)){heal(game.stats.hp*amount/100,now);return;}
    if(text.includes('해제')){
        if(text.includes('감속')||text.includes('상태이상'))game.slowUntil=0;
        if(text.includes('화상')||text.includes('상태이상'))game.burnUntil=0;
    }
    if(text.includes('재적용')||text.includes('면역'))game.immuneUntil=until;
    if(text.includes('보호막을'))grantShield(game.stats.hp*amount/100,until);
    if(/받는 .*피해.*감소/.test(text)){game.guardUntil=until;game.guardReduction=amount/100;}
    if(text.includes('이동 속도')&&!text.includes('비행')){game.speedUntil=until;game.speedBoost=amount/100;}
    if(text.includes('타격 반경')||text.includes('획득 반경')){game.rangeUntil=until;game.rangeBoost=amount/100;}
    if(/재장전|충전 시간|공격 간격/.test(text)){game.fastUntil=until;game.fastBoost=amount/100;}
    if(text.includes('무기 피해가')){game.dmgUntil=until;game.dmgBoost=amount/100;}
    if(/상태이상 지속|감속 지속/.test(text)){game.resistUntil=until;game.slowResist=amount/100;}
    if(text.includes('한 번 버티고'))game.reviveUntil=until;
}
function relicInfo(item){
    const matched=item.affinity===player.role;
    return {matched,damage:Math.floor(item.damage*(matched?120:100)/100),durability:Math.floor(item.durability*(matched?120:100)/100)};
}
function itemIcon(id){
    if(Object.hasOwn(lifePotions,id)){
        const img=node('img');
        img.alt=items[id].name;
        img.src={"lifeBloom":"data:image/jpeg;base64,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","lifeChorus":"data:image/jpeg;base64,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"}[id];
        return img;
    }
    const item=items[id];
    if(id==='twin'){const icon=node('img');icon.src='./assets/twin.svg';icon.alt='';return icon;}
    if(item.category==='무기')return weaponIcon(id,item);
    const i=node('img');i.src='./assets/'+(id==='stepPotion'?'blink':id)+'.webp';i.alt='';return i;
}
function bossPrize(id,nextStage){
    const panel=$('boss-prize');
    const title=nextStage?nextStage+'단계 전용 무기':'최종 전장 전용 무기';
    panel.replaceChildren(itemIcon(id),node('strong','대장 첫 승리 · '+title),
        node('span',items[id].grade+'등급 '+items[id].name+' 1개 · 개인 무기고에 보관했습니다.'));
    panel.hidden=false;
    clearTimeout(panel.timer);
    panel.timer=setTimeout(()=>{panel.hidden=true;},8000);
}
let shopType='무기';
function changeShopView(){
    notice('shop-status');
    renderShop();
    $('shop-list').scrollTop=0;
}
for(const tab of $('shop-tabs').children){
    tab.onclick=()=>{
        shopType=tab.dataset.type;
        resetShopFilters();
        changeShopView();
    };
}
$('weapon-filter').onchange=$('shop-grade').onchange=changeShopView;

function mainFamily(role){
    return Object.values(items).find(item=>item.affinity===role).family;
}
function resetShopFilters(){
    $('weapon-filter').value=shopType==='무기'?mainFamily(player.role):'';
    $('shop-grade').value='';
}
function shopItem(id,quantity,valid,carried,available){
    const item=items[id],card=node('article'),info=node('div'),price=node('div');
    card.className='shop-item';
    card.dataset.item=id;
    const owned=(carried.get(id)??0)+(player.armory[id]??0);
    info.append(node('strong',item.name),node('small',item.grade+'등급 · 보유 '+owned+'개'+
        (worn(id)?' · 장착 중':'')));
    if(item.affinity){
        const {damage,durability,matched}=relicInfo(item);
        info.append(node('small',item.family+' · 공격력 '+damage+' · 내구도 '+durability));
        const bonus=node('small',roles[item.affinity].name+' 적성 +20%'+(matched?' 적용':''));
        if(matched)bonus.className='matched';
        info.append(bonus);
    }else{
        info.append(node('small',itemHelp(id)));
    }
    const {buy,total,reason}=purchaseButton(id,quantity,valid);
    price.append(node('strong',total.toLocaleString('ko-KR')+' 코인'),buy);
    if(!available){
        card.classList.add('locked');
        buy.disabled=true;
        buy.textContent=item.shopStage+'단계 개방';
        if(game.stage.number>=item.shopStage)buy.textContent='서버 재시작 필요';
    }else if(reason)price.append(node('small',reason));
    if(carried.has(id)){
        const actions=node('div');actions.className='item-actions';
        actions.append(useButton(id,'shop'),sellButton(id,carried.get(id),quantity,valid));
        info.append(actions);
    }
    card.append(itemIcon(id),info,price);
    return card;
}
function renderProducts(rows,quantity,valid,carried){
    const stock=new Set(game.stage.stock);
    const weapon=shopType==='무기',family=$('weapon-filter').value;
    const grade=Number($('shop-grade').value);
    $('weapon-filter').hidden=!weapon;
    const ids=Object.keys(prices).filter(id=>{
        const item=items[id];
        if(item.category!==shopType||grade&&item.grade!==grade)return false;
        if(Object.hasOwn(lifePotions,id)&&player.role!=='support')return false;
        if(id==='blink'&&!stock.has(id))return false;
        if(id==='stepPotion'&&!me.testTravel&&player.role!=='support')return false;
        if(!weapon||!family)return true;
        return family==='일반 무기'?!item.affinity:item.family===family;
    });
    const open=ids.filter(id=>stock.has(id)).sort((a,b)=>items[b].grade-items[a].grade);
    const locked=ids.filter(id=>!stock.has(id)).sort((a,b)=>items[a].shopStage-items[b].shopStage);
    notice('shop-count',(me.testTravel?'테스터 · ':'')+open.length+'종 개방 / 총 '+ids.length+'종');
    if(weapon&&(!family||family===mainFamily(player.role))){
        const recommended=open.find(id=>items[id].affinity===player.role&&items[id].grade===Math.max(1,game.stage.relicGrade));
        if(recommended){
            const primary=items[recommended];
            rows.append(node('h3',roles[player.role].name+' 주무기 · '+game.stage.number+'단계 추천 '+primary.family));
            const card=shopItem(recommended,quantity,valid,carried,true);
            card.classList.add('featured-bow');
            rows.append(card);
            open.splice(open.indexOf(recommended),1);
            if(player.armory[recommended])rows.append(node('p','개인 무기고에 '+primary.name+' '+player.armory[recommended]+'개 보관 중'));
        }
    }
    if(weapon||shopType==='방어')rows.append(node('p','구매한 장비는 개인 무기고에서 착용하거나 판매할 수 있습니다.'));
    if(!ids.length)rows.append(node('p','해당하는 상품이 없습니다.'));
    for(const list of [open,locked]){
        if(!list.length)continue;
        const available=list===open;
        if(!available)rows.append(node('h3','다음 단계에서 열리는 상품'));
        // Show all five families together within each grade.
        if(available&&weapon){
            list.sort((a,b)=>Number(!!items[b].affinity)-Number(!!items[a].affinity));
        }
        for(const id of list)rows.append(shopItem(id,quantity,valid,carried,available));
    }
}

function itemHelp(id){
    const item=items[id],summary=item.summary??item.description;
    if(id==='m3')return '발밑에 던져 약병이 깨질 때 F키 범위 안의 몹을 '+stopSeconds+'초간 마비시킵니다.';
    if(item.affinity){
        const {matched,damage,durability}=relicInfo(item);
        return item.grade+'등급 '+item.family+' · 공격력 '+damage+' · 내구도 '+durability+
            (matched?' · 적성 +20% 적용':' · '+roles[item.affinity].name+' 적성');
    }
    if(id==='g2m4')return summary+' 이 전장에서는 화상도 해제합니다.';
    if(id==='g3m3'||id==='g4m4')return summary+' 지속 중 감속도 방지합니다.';
    if(item.category==='음식')return '체력 '+foodHealing(item)+' 즉시 회복 · '+summary;
    if(item.category==='방어')return '장착 중 받는 피해 '+armorProtection(id)+'% 감소'+(id==='d4'?' · 감속 시간 8% 단축':'');
    if(item.category==='무기')return (item.kind??'일반 무기')+' · 공격력 '+item.damage+' · 내구도 '+item.durability;
    if(item.category==='마법')return summary.replaceAll('내구도','체력').replace('기체가 파괴될','쓰러질');
    return summary;
}
function showStorage(panel){
    const g=game;
    inputs.clear();
    if(isBattle){
        // Keep the live district and its enemies. Don't resume an old route on close.
        cancelStep();
        g.target=null;g.path=[];g.pursuit=[];g.aim=0;g.chain=null;
        g.hero.walking=false;
    }
    panel.showModal();
}
function openInventory(){
    if(!player||!game||$('inventory-panel').open)return;
    notice('inventory-status',bagHint);renderInventory();
    showStorage($('inventory-panel'));
    $('inventory-slots').scrollTop=0;
}
function ambushOnExit(g,marked,now){
    const h=g.hero;
    const foes=livingEnemies();
    const target=foes.includes(marked)?marked:foes.sort((a,b)=>distance(h,a)-distance(h,b))
        .find(foe=>canTravel(h,foe)||routeTo(h,foe).length);
    if(!target)return;
    if(marked)g.skillAt=0;
    g.pursuit=[];g.pursuitAt=0;
    if(marked===target){
        selectEnemy(target);
        hitEffect(h,target,'#e5afff');
        if(player.equipped)weaponAttack(now);
        else{
            // Bring the existing uppercut to its contact frame as the hero breaks through.
            g.chain={pair:[2,3],step:0,enemy:target};
            attack(now);
            if(g.motion){
                g.motion.start=now-g.motion.move.length*g.motion.move.impact-1;
                settleAttack(now);
            }
        }
    }else queueAttack(target);
    notice('battle-status','지하 기습 · '+target.name+' 자동 공격');
}
// Space never starts a route. Re-evaluate reach each swing, including after a kill.
function spaceAttack(g,now){
    if(busy||g.fighting||g.motion||g.over||g.aimStep||g.chain)return;
    if(player.equipped&&now<g.skillAt)return;
    const h=g.hero,weapon=player.equipped;
    const reach=attackRadius(g);
    const candidates=attackTargets().filter(f=>f.hp>0&&distance(h,f)<=reach&&canTravel(h,f));
    const enemy=candidates.includes(g.pickedEnemy)?g.pickedEnemy:
        candidates.sort((a,b)=>distance(h,a)-distance(h,b))[0];
    const pressed=g.spaceUntil>=now;
    g.spaceUntil=0;
    if(!enemy){
        if(pressed)notice('battle-status','사거리 안에 공격할 몹이 없습니다. 몹을 클릭하면 접근합니다.');
        return;
    }
    selectEnemy(enemy);
    g.target=null;g.path=[];g.aim=0;
    if(weapon){weaponAttack(now);return;}
    const gap=distance(h,enemy);
    const moves=COMBO.map((_,i)=>i).filter(i=>COMBO[i].range*g.reachScale>=gap);
    const first=moves.splice(Math.floor(Math.random()*moves.length),1)[0];
    const pair=moves.length?[first,moves[Math.floor(Math.random()*moves.length)]]:[first];
    g.chain={pair,step:0,enemy,stationary:true};
    attack(now);
}
function attackNearest(){
    if(!game||game.fighting||game.over||game.motion||game.chain)return;
    const nearest=game.enemy&&attackTargets().includes(game.enemy)&&game.enemy===game.pickedEnemy?game.enemy:attackTargets().sort((a,b)=>distance(game.hero,a)-distance(game.hero,b))[0];
    if(nearest)queueAttack(nearest);
}
$('attack').onclick=attackNearest;
$('bag').onclick=openInventory;
$('portrait').onclick=openInventory;
const bagKeys='1234567890';
const bagHint='아이템을 클릭하고 옮길 칸을 클릭하세요. 드래그로도 옮길 수 있습니다.';
let layoutKey,bagOrder=bagKeys,selectedSlot=null,dragSlot=null;
// Keep the server's stack identifiers intact when changing hotkeys.
function storageSlot(index){
    const key='eareal.bag.'+me.id+'.'+player.id;
    if(layoutKey!==key){
        layoutKey=key;bagOrder=bagKeys;
        try{
            const saved=localStorage.getItem(key);
            if(saved?.length===bagKeys.length&&[...bagKeys].every(k=>saved.includes(k)))bagOrder=saved;
        }catch{}
    }
    return bagKeys.indexOf(bagOrder[index]);
}
function selectBagSlot(index){
    selectedSlot=index;
    for(const card of $('inventory-slots').children){
        const active=Number(card.dataset.slot)===index;
        card.classList.toggle('moving',active);
        card.querySelector('.move-slot').setAttribute('aria-pressed',String(active));
    }
    notice('inventory-status',index===null?bagHint:
        bagKeys[index]+'번 선택 · 빈칸으로 이동하거나 다른 아이템과 교환하세요. 다시 클릭하면 취소됩니다.');
}
function moveBagSlot(from,to){
    if(busy||!bagEntry(from))return;
    if(from===to)return selectBagSlot(null);
    const swap=!!bagEntry(to),order=[...bagOrder];
    [order[from],order[to]]=[order[to],order[from]];
    bagOrder=order.join('');
    let message=bagKeys[from]+'번 → '+bagKeys[to]+'번 '+(swap?'교환':'이동')+' 완료';
    try{localStorage.setItem(layoutKey,bagOrder);}
    catch{message+=' · 브라우저 저장 불가로 이번 접속에만 적용됩니다.';}
    shownBag=null;
    refreshItems('inventory',message);
}
function inventoryLimit(){return bagKeys.length;}
function bagRestartMessage(){
    return '현재 서버는 '+me.inventoryLimit+'칸만 지원합니다. 운영자에게 서버 업데이트를 요청하세요.';
}
function bagEntry(index){
    const slot=storageSlot(index);
    return player.inventory.find((entry,i)=>(entry.slot??i)===slot);
}
function quickItem(index,panel='battle'){
    if(!game||!player||busy||game.stepping||game.burrow||game.aimStep)return;
    if(panel==='battle'&&(!isBattle||menuOpen()||game.over||game.readyTime))return;
    const entry=bagEntry(index);
    const status=panel+'-status';
    if(!entry)return notice(status,bagKeys[index]+'번은 빈칸입니다.');
    const {id}=entry;
    if(game.over||gear(id))return;
    return activateItem(id,panel,index);
}
let shownBag;
function renderQuickBag(){
    if(shownBag===player.inventory)return;
    shownBag=player.inventory;
    const buttons=Array.from(bagKeys,(key,index)=>{
        const entry=bagEntry(index),button=node('button');
        button.type='button';
        button.append(node('kbd',key));
        button.disabled=!entry;
        let label=key+'번 빈칸';
        if(entry){
            const {id,quantity}=entry;
            button.append(itemIcon(id),node('span',quantity));
            label=key+'번 '+items[id].name+' ×'+quantity;
            button.onclick=()=>quickItem(index);
        }
        button.title=label;button.setAttribute('aria-label',label);
        return button;
    });
    $('quick-bag').replaceChildren(...buttons);
}
function refreshItems(panel,message){
    if(panel==='inventory')renderInventory();
    else if(panel==='shop')renderShop();
    else if(panel==='armory')renderArmory();
    hud();
    notice(panel+'-status',message);
}
function useButton(id,panel,slot){
    const item=items[id],equip=gear(id),release=equip&&worn(id);
    const locked=item.category==='무기'&&!release&&player.stage<weaponStage(item);
    const label=locked?weaponStage(item)+'단계부터':release?'해제':equip?'착용':'사용';
    const button=node('button',label);
    button.type='button';button.className='use-item';
    button.setAttribute('aria-label',item.name+' '+label);
    button.disabled=locked||(game.over&&(!game.readyTime||!equip));
    button.onclick=async()=>{
        if(busy)return;
        button.disabled=true;
        try{await activateItem(id,panel,slot,release);}
        finally{button.disabled=false;}
    };
    return button;
}
function receiveLife(g,token){
    if(!token||g.lifeAck===token||g.over||g.hp<=0)return;
    g.lifeAck=token;
    g.hp=g.stats.hp;
    raiseLight(g.hero,'potion');
    notice('battle-status','루미에나의 축복 · 체력 완전 회복');
}
function selectLifeTarget(g,id){
    return new Promise(resolve=>{
        const dialog=node('dialog'),title=node('h3',items[id].name);
        dialog.id='life-panel';
        dialog.style.cssText='width:min(360px,90vw);max-height:75vh;overflow:auto;padding:20px;background:#101d29;color:#d3ffef;border:1px solid #68e1c2;border-radius:16px';
        dialog.append(title,node('p',items[id].summary));
        const option=(label,value,disabled=false)=>{
            const button=node('button',label);
            button.type='button';button.disabled=disabled;
            button.style.cssText='display:block;width:100%;padding:10px;margin-top:8px;height:auto;white-space:normal';
            button.onclick=()=>dialog.close(String(value));
            dialog.append(button);
        };
        if(id==='lifeChorus')option('동맹 전체 회복 · 1개 사용',0);
        else{
            const targets=[{id:player.id,userId:'나',role:player.role,hp:g.hp*100/g.stats.hp},...(g.roster??g.nearby??[])];
            for(const p of targets){
                const hp=Number.isFinite(p.hp)?' · '+Math.floor(p.hp)+'%':'';
                option((p.userId||'#'+p.id)+' · '+roles[p.role].name+hp,p.id,p.hp>=100||p.hp<=0);
            }
        }
        option('취소','');
        dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue===''?null:Number(dialog.returnValue));};
        document.body.append(dialog);dialog.showModal();
    });
}
async function activateItem(id,panel,slot,release=false){
    const current=game,item=items[id],equip=gear(id),life=Object.hasOwn(lifePotions,id);
    let target;
    if(life){
        if(busy||$('life-panel'))return;
        if(player.role!=='support'||!isBattle||!game||game.readyTime||game.over)return notice(panel+'-status','전장에서 루미에나만 사용할 수 있습니다.');
        target=await selectLifeTarget(current,id);
        if(target===null||game!==current||busy||current.over)return;
    }
    if(id==='m3'){
        if(!isBattle||game.readyTime||game.over)return notice(panel+'-status','전장에 입장한 뒤 사용할 수 있습니다.');
        if(game.potion&&!game.potion.broken)return notice(panel+'-status','이미 약병을 던지고 있습니다.');
        if(!spinTargets(game.hero,spinProfile().range).length)return notice(panel+'-status','F키 범위 안에 몹이 없어 약을 사용하지 않았습니다.');
    }
    busy=true;
    try{
        if(life&&(!await saveProgress(true)||game!==current||current.over))throw Error('전장 상태를 확인한 뒤 다시 사용하세요.');
        const result=await api(release?'/armory/unequip':equip?'/armory/equip':'/inventory/use',
            {player:player.id,item:id,...(life?{run:current.run,target}:{}),slot:slot===undefined?undefined:storageSlot(slot)});
        if(game!==current||player?.id!==result.player.id)return;
        const previousHp=game.hp;
        if(life)receiveLife(current,result.selfHeal);
        else if(!equip)consumable(id);
        const recovered=Math.round((game.hp-previousHp)*10)/10;
        setPlayer(result.player);
        const effect=life?' · '+result.healed+'명 완전 회복':hasFlame()&&!equip&&item.category==='마법'?' · 마력 '+flameStatus().mana+'%':id==='m3'?' · 약병 투척':
            id==='stepPotion'?' · '+stepStatus():item.category==='방어'?' · 받는 피해 '+armorProtection(id)+'% 감소':
            recovered>0?' · 체력 +'+recovered:item.category==='음식'?' · 체력이 이미 가득 찼습니다.':'';
        refreshItems(panel,item.name+(release?' 해제':equip?' 착용':' 사용 완료')+effect);
        if(id==='m3'&&panel!=='battle')$(panel+'-panel').close();
        if(!equip)await saveProgress(true);
    }catch(e){if(!sessionError(e))notice(panel+'-status',e.message);}
    finally{busy=false;}
}
function salePrice(id,quantity){
    return (Math.floor(prices[id]/2)*quantity).toLocaleString('ko-KR')+' 코인';
}
async function sellItem(id,quantity,panel){
    if(busy)return;
    busy=true;
    try{
        const result=await api(panel==='armory'?'/armory/sell':'/shop/sell',{player:player.id,item:id,quantity});
        setPlayer(result.player);
        if($('sale-panel').open)$('sale-panel').close();
        refreshItems(panel,items[id].name+' '+quantity+'개 판매 · '+result.gained.toLocaleString('ko-KR')+'코인 획득');
    }catch(e){
        if(!sessionError(e))notice($('sale-panel').open?'sale-warning':panel+'-status',e.message);
    }finally{busy=false;}
}
function sellButton(id,count,quantity,valid){
    const button=node('button',valid?'판매 · '+salePrice(id,quantity):'판매');
    button.type='button';button.disabled=!valid||quantity>count;
    button.setAttribute('aria-label',items[id].name+' 판매');
    button.onclick=()=>sellItem(id,quantity,'shop');
    return button;
}
$('sale-cancel').onclick=()=>$('sale-panel').close();
function openSale(id,panel='inventory'){
    if(busy)return;
    const count=panel==='armory'?player.armory[id]-Number(worn(id)):player.inventory.reduce((sum,entry)=>sum+(entry.id===id?entry.quantity:0),0);
    const input=$('sale-quantity'),name=items[id].name;
    notice('sale-title',panel==='armory'?'무기고 물품 판매':'보관함 물품 판매');
    $('sale-item').replaceChildren(itemIcon(id),node('strong',name+' ×'+count));
    input.max=Math.min(count,10);input.value=1;
    input.oninput=()=>{
        const qty=input.valueAsNumber,valid=Number.isInteger(qty)&&input.validity.valid;
        $('sale-confirm').disabled=!valid;
        notice('sale-total',valid?'받을 금액 · '+salePrice(id,qty):'1~'+input.max+'개까지 판매할 수 있습니다.');
        notice('sale-warning',worn(id)?'착용 중인 1개는 제외하고 여분만 판매합니다.':'');
    };
    input.oninput();
    $('sale-form').onsubmit=event=>{
        event.preventDefault();
        if(!$('sale-confirm').disabled&&input.validity.valid)sellItem(id,input.valueAsNumber,panel);
    };
    $('sale-panel').showModal();
}
function renderInventory(){
    selectedSlot=dragSlot=null;
    notice('inventory-summary',me.inventoryLimit<inventoryLimit()?bagRestartMessage():
        player.inventory.length+' / '+inventoryLimit()+'칸 · 칸당 최대 10개 · '+player.coins.toLocaleString('ko-KR')+' 코인');
    $('inventory-hp').max=game.stats.hp;$('inventory-hp').value=game.hp;
    $('inventory-shield').value=Math.max(0,(game.guardUntil-gameTime())/100);
    const slots=$('inventory-slots'),scroll=slots.scrollTop;
    const cards=document.createDocumentFragment();
    for(let i=0;i<inventoryLimit();i++){
        const entry=bagEntry(i),card=node('article');card.className='slot';
        card.dataset.slot=i;
        const move=node('button');
        move.type='button';move.className='move-slot';
        move.setAttribute('aria-label',bagKeys[i]+'번 '+(entry?items[entry.id].name:'빈칸')+' 이동 또는 교환');
        move.setAttribute('aria-pressed','false');
        move.onclick=()=>{
            if(busy)return;
            if(selectedSlot!==null)moveBagSlot(selectedSlot,i);
            else if(entry)selectBagSlot(i);
        };
        move.draggable=!!entry;
        move.ondragstart=event=>{
            if(busy||!entry){event.preventDefault();return;}
            dragSlot=i;selectBagSlot(i);
            event.dataTransfer.effectAllowed='move';
            event.dataTransfer.setData('text/plain',bagKeys[i]);
            event.dataTransfer.setDragImage(card,24,24);
        };
        move.ondragend=()=>{
            if(dragSlot!==null){dragSlot=null;selectBagSlot(null);}
            for(const slot of slots.children)slot.classList.remove('drop-target');
        };
        card.ondragover=event=>{
            if(dragSlot===null)return;
            event.preventDefault();event.dataTransfer.dropEffect='move';
            card.classList.toggle('drop-target',dragSlot!==i);
        };
        card.ondragleave=event=>{
            if(!card.contains(event.relatedTarget))card.classList.remove('drop-target');
        };
        card.ondrop=event=>{
            if(dragSlot===null)return;
            event.preventDefault();
            moveBagSlot(dragSlot,i);
        };
        if(entry){
            const {id,quantity}=entry;
            card.dataset.item=id;

            const title=node('strong',items[id].name+' ×'+quantity);
            const description=node('small',itemHelp(id));description.className='slot-help';
            const actions=node('div');actions.className='item-actions';
            const sell=node('button','매장 판매');sell.type='button';
            sell.setAttribute('aria-label',items[id].name+' 매장 판매');
            sell.onclick=()=>openSale(id);
            actions.append(useButton(id,'inventory',i),sell);
            card.append(itemIcon(id),title,description,actions);
        }else{card.classList.add('empty');card.textContent='빈칸';}
        card.append(node('kbd',bagKeys[i]),move);
        cards.append(card);
    }
    slots.replaceChildren(cards);slots.scrollTop=scroll;
}
async function visitShop(){
    const g=game;
    if(!player||!g||menuOpen()||g.over&&!g.readyTime)return false;
    if(g.readyTime)return true;
    if(busy||g.fighting||g.stepping||g.returnPortal){
        notice('battle-status','처리가 끝나면 다시 눌러 주세요.');
        return false;
    }
    busy=true;
    try{
        if(g.area){
            const artwork=loadDistrictArtwork(districtIllustration(g.stage,0)?.image);
            if(artwork&&!artwork.naturalWidth)await artwork.decode();
            if(game!==g||g.over||g.fighting||menuOpen())return false;
            if(g.campaignEnemy?.boss){
                const boss=g.campaignEnemy;
                await boss.sync;
                if(game!==g||g.over||g.fighting||boss!==g.campaignEnemy||boss.confirmed!==boss.health-boss.hp)return false;

            }
            crossDistrict({to:0},true);
            if(g.area)return false;
        }
        const place=shop;
        cancelStep();inputs.clear();
        g.motion=null;g.target=null;g.path=[];g.chain=null;g.aim=0;g.burrow=null;
        g.entryGate=g.district.gates.find(gate=>distance(place,gate)<=35)?.to??null;
        Object.assign(g.hero,{x:place.x,y:place.y,walking:false});
        followCamera(true);
        hitEffect(g.hero,g.hero,'#94ffdd');
        travelSound();
        notice('battle-status','전장 매장에 도착했습니다.');
        saveProgress(true);
        return true;
    }catch(error){
        notice('battle-status','공간 이동 실패 · '+error.message);
        return false;
    }finally{busy=false;}
}
function openArmory(){
    const g=game;
    if(!player||!g||menuOpen()||g.over&&!g.readyTime)return;
    if(busy||g.fighting||g.stepping||g.returnPortal){
        notice('battle-status','처리가 끝나면 다시 눌러 주세요.');
        return;
    }
    suppliesTab=false;
    notice('armory-status');renderArmory();showStorage($('armory-panel'));
    $('armory-panel').scrollTop=0;
}
$('armory-button').onclick=openArmory;
function renderRepairs(){
    const list=$('repair-list'),all=$('repair-all'),rate=me.repairRate;
    const coins=value=>value.toLocaleString('ko-KR')+'코인';
    list.replaceChildren();
    notice('repair-status');
    notice('repair-balance','보유 '+coins(player.coins));
    notice('repair-rate',rate?'내구도 1당 '+coins(rate):'서버 업데이트 필요');
    let total=0;
    for(const [id,copies] of Object.entries(player.relics?.vault??{})){
        const item=items[id];
        if(item?.category!=='무기'||!rate)continue;
        const max=relicInfo(item).durability;
        copies.forEach((left,index)=>{
            if(left>=max)return;
            const cost=(max-left)*rate;
            total+=cost;
            const location=id===player.equipped&&index===0?'착용 중':'무기고';
            const name=item.name+(copies.length>1?' #'+(index+1):'');
            const row=node('div'),details=node('div'),button=node('button','수리 · '+coins(cost));
            row.className='repair-row';
            details.append(node('strong',name),node('small',location+' · 내구도 '+left+' / '+max));
            button.type='button';
            button.disabled=cost>player.coins;
            button.setAttribute('aria-label',location+' '+name+' 수리 '+coins(cost));
            button.onclick=()=>repairWeapons(['vault',id,index],cost);
            row.append(itemIcon(id),details,button);
            list.append(row);
        });
    }
    all.disabled=!total||total>player.coins;
    all.textContent=total?'전체 수리 · '+coins(total):'전체 수리';
    all.onclick=()=>repairWeapons('all',total);
    if(!total&&rate)list.append(node('small','수리가 필요한 무기가 없습니다.'));
    if(total>player.coins)notice('repair-status','전체 수리에 '+coins(total-player.coins)+'이 부족합니다.');
}
async function repairWeapons(target,cost){
    if(busy||!cost)return;
    busy=true;
    try{
        const result=await api('/armory/repair',{player:player.id,target,cost});
        setPlayer(result.player);renderArmory();hud();
        notice('repair-status','무기 '+result.repaired+'개 수리 완료 · '+result.spent.toLocaleString('ko-KR')+'코인 사용');
    }catch(e){if(!sessionError(e))notice('repair-status',e.message);}
    finally{busy=false;}
}
let suppliesTab=false;
const armoryTabs=$('armory-tabs').querySelectorAll('button');
armoryTabs.forEach((button,index)=>button.onclick=()=>{
    suppliesTab=index===1;
    notice('armory-status');renderArmory();
});
async function moveSupply(id,mode,label){
    if(busy||!$('armory-quantity').reportValidity())return;
    busy=true;
    try{
        const result=await api('/armory/'+mode,{player:player.id,item:id,quantity:$('armory-quantity').valueAsNumber});
        setPlayer(result.player);refreshItems('armory',items[id].name+' '+label+' 완료');
    }catch(e){if(!sessionError(e))notice('armory-status',e.message);}
    finally{busy=false;}
}
function renderArmory(){
    renderRepairs();
    notice('armory-defense','총 방어력 '+totalDefense(game.stats.defense)+'%');
    const loadout=$('loadout');
    loadout.replaceChildren();
    for(const [label,id] of equipmentList()){
        const slot=node('div');
        slot.append(node('small',label),node('strong',items[id]?.name??'미착용'));
        slot.classList.toggle('filled',!!id);
        loadout.append(slot);
    }
    armoryTabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(suppliesTab))));
    $('armory-quantity').parentElement.hidden=!suppliesTab;
    const rows=$('armory-rows');rows.replaceChildren();
    const ids=new Set([...Object.keys(player.armory),...player.inventory.map(i=>i.id)]);
    for(const id of ids){
        if(gear(id)===suppliesTab)continue;
        const row=node('article'),info=node('div'),stored=player.armory[id]??0;
        row.dataset.item=id;
        row.classList.toggle('worn',worn(id));
        const item=items[id],carried=player.inventory.reduce((sum,e)=>sum+(e.id===id?e.quantity:0),0);
        const part=item.category==='방어'?Object.values(armorNames)[Number(id.at(-1))-1]:item.category;
        const quantity=item.category==='무기'
            ? '잔여 '+Math.max(0,stored-Number(worn(id)))+'개'
            : '무기고 '+stored+'개'+(suppliesTab?' · 보관함 '+carried+'개':'');
        info.append(node('small',part+' · '+item.grade+'등급'+(worn(id)?' · 착용 중':'')),
            node('strong',item.name),node('small',quantity),
            node('small',itemHelp(id)));
        const actions=node('div');
        if(gear(id))actions.append(useButton(id,'armory'));
        else for(const [mode,label,count] of [['deposit','보관',carried],['withdraw','꺼내기',stored]]){
            const button=node('button',label);button.type='button';button.disabled=!count;
            button.setAttribute('aria-label',item.name+' '+label);
            button.onclick=()=>moveSupply(id,mode,label);
            actions.append(button);
        }
        const sell=node('button','판매');
        sell.type='button';sell.disabled=stored<=Number(worn(id));
        sell.title=worn(id)&&sell.disabled?'해제 후 판매 가능':'개당 '+salePrice(id,1);
        sell.setAttribute('aria-label',item.name+' 판매');
        sell.onclick=()=>openSale(id,'armory');
        actions.append(sell);
        row.append(itemIcon(id),info,actions);rows.append(row);
    }
    if(!rows.children.length)rows.append(node('p','보유 중인 물품이 없습니다.'));
}
async function openShop(tab='무기'){
    if(!await visitShop())return;
    const quantity=$('shop-quantity');
    quantity.value='1';
    shopType=tab;
    resetShopFilters();
    inputs.clear();changeShopView();$('shop-panel').showModal();
}
function purchaseButton(id,quantity,valid){
    const item=items[id];
    const buy=node('button','구매');buy.type='button';
    const total=prices[id]*(valid?quantity:1);
    const room=gear(id)?30-(player.armory[id]??0):(inventoryLimit()-player.inventory.length)*10+player.inventory.reduce((space,entry)=>space+(entry.id===id?10-entry.quantity:0),0);
    const reason=!valid?'수량은 1~10개':player.coins<total?(total-player.coins).toLocaleString('ko-KR')+' 코인 부족':quantity>room?(gear(id)?'무기고 수량 초과':'보관함 공간 부족'):'';
    buy.disabled=Boolean(reason);
    buy.setAttribute('aria-label',item.name+' 구매');
    buy.onclick=async()=>{
        if(busy){notice('shop-status','처리 중인 거래가 끝나면 다시 눌러 주세요.');return;}
        if(!$('shop-quantity').reportValidity())return;
        busy=true;
        buy.disabled=true;buy.textContent='구매 중';
        notice('shop-status',item.name+' 구매 중입니다.');
        try{
            const result=await api('/shop/buy',{player:player.id,item:id,quantity});
            setPlayer(result.player);renderShop();hud();
            notice('shop-status',item.name+' '+quantity+'개 구매'+(gear(id)?' · 무기고 보관':' · 보관함 보관')+' · '+result.spent+'코인 사용');
        }catch(e){if(!sessionError(e))notice('shop-status',e.message);}
        finally{busy=false;buy.disabled=false;buy.textContent='구매';}
    };
    return {buy,total,reason};
}
function renderShop(){
    const rows=$('shop-rows');rows.replaceChildren();
    const sales=$('shop-sell-rows');sales.replaceChildren();
    const quantity=$('shop-quantity').valueAsNumber;
    const valid=Number.isInteger(quantity)&&quantity>=1&&quantity<=10;
    notice('shop-coins','보유 코인 '+player.coins.toLocaleString('ko-KR')+' · 보관함 '+player.inventory.length+'/'+inventoryLimit()+'칸');
    const carried=new Map();
    for(const entry of player.inventory)carried.set(entry.id,(carried.get(entry.id)??0)+entry.quantity);
    for(const tab of $('shop-tabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.type===shopType));
    const selling=shopType==='판매';
    $('shop-sales').hidden=!selling;
    $('shop-filter').hidden=rows.hidden=selling;
    if(!selling)return renderProducts(rows,quantity,valid,carried);
    if(!carried.size)sales.append(node('p','판매할 물품이 없습니다.'));
    for(const [id,count] of carried){
        if(!Object.hasOwn(prices,id))continue;
        const card=node('article'),info=node('div'),actions=node('div');
        card.className='shop-item';card.dataset.item=id;
        info.append(node('strong',items[id].name+' ×'+count),node('small',itemHelp(id)));
        actions.className='item-actions';
        actions.append(useButton(id,'shop'),sellButton(id,count,quantity,valid));
        card.append(itemIcon(id),info,actions);
        sales.append(card);
    }
}
$('shop-quantity').addEventListener('input',()=>{if(player&&game)renderShop();});
setInterval(async()=>{
    if(!me||busy)return;
    try{
        const now=await api('/me');
        if(now.mustChange){me=now;passwordPanel(true);}
        else if(me&&me.inventoryLimit!==now.inventoryLimit){
            me.inventoryLimit=now.inventoryLimit;
            if($('inventory-panel').open)renderInventory();
        }
    }
    catch(e){sessionError(e);}
},8000);
roleFields('signup-roles','signup-detail');
document.documentElement.classList.add('auth-ready');
requestAnimationFrame(tick);
const entry=new URLSearchParams(location.search);
if(entry.get('signup')==='1'){
    screen('auth');authMode(false);
}else if(entry.get('login')==='1'){
    screen('auth');authMode(true);
}else{
    try{await refreshAccount(true);}catch{screen('auth');authMode(loginMode);}
}
