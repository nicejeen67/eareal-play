import {edgeFetch} from '../../client.js?v=field1';
import {allPins,applyRoll,countPins,cumulative,marks,newScore,pins,rankName,ranks,simulate,totalScore,trajectory} from './engine.mjs';

const $=id=>document.getElementById(id);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lane=$('lane'), ctx=lane.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let session=null, view='lobby', practice=null, practiceLength=3, gameId=null, cupId=null, dismissed=null;
let animation=null, sequence=0, locked=false, polling=false, generation=0, offset=0;
let power=72, lastTimer='';
const labels={ranked:'온라인 등급전',friendly:'친구 대전',cup:'토너먼트'};
const err=message=>{$('appStatus').textContent=message;};
function showArea(name){
  view=name;
  $('welcome').hidden=name!=='lobby';
  $('game').hidden=name==='lobby';
}
async function api(path,body){
  const res=await fetch('./api/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await res.json();
  if(!res.ok) throw Object.assign(Error(result.error||'서버와 연결할 수 없습니다.'),{status:res.status});
  return result;
}
function matchNow(){return session?.match?.id===gameId?session.match:null;}
function seat(match){return match.players.indexOf(session.me.id);}
function accept(result){
  session=result;
  offset=result.now-Date.now();
  if(result.cup) cupId=result.cup.id;
  if(result.match && ((!result.match.result || result.match.id!==dismissed) && (result.match.id===gameId || !result.match.result))){
    const match=result.match;
    if(gameId!==match.id){
      gameId=match.id;
      animation=null;
      sequence=0;
      showArea('online');
      window.scrollTo(0,0);
    }
    if(match.last && match.last.sequence>sequence){
      sequence=match.last.sequence;
      animateShot(match.last);
    }
    renderGame();
  }
  renderLobby();
}
async function refresh(){
  if(polling || locked) return;
  polling=true;
  const revision=generation;
  try{
    const query=new URLSearchParams();
    if(gameId && !matchNow()?.result) query.set('match',gameId);
    if(cupId) query.set('cup',cupId);
    const result=await api('state?'+query);
    if(revision===generation) accept(result);
  }catch(error){
    if(revision===generation && error.status===401 && session){
      session=null;
      practice=animation=gameId=cupId=dismissed=null;
      showArea('lobby');
      renderLobby();
    }
  }finally{polling=false;}
}
async function action(path,body={}){
  if(locked) return;
  locked=true;
  generation++;
  err('');
  try{
    const result=await api(path,body);
    if(path==='logout'){
      session=null;
      gameId=cupId=dismissed=null;
      renderLobby();
    }else accept(result);
    return result;
  }catch(error){err(error.message);}
  finally{locked=false;updateControls();}
}

function cupMarkup(cup){
  if(!cup) return '';
  const title=cup.status==='done'?'우승 · '+cup.winner:cup.status==='lobby'?'모집 '+cup.players.length+' / '+cup.size:'대진 진행 중';
  const rounds=cup.rounds.map((games,index)=>{
    const name=games.length===1?'결승':games.length===2?'준결승':'8강';
    return '<div class="round-title">'+name+'</div>'+games.map(game=>
      '<div class="pair">'+escape(game.players[0])+' · '+escape(game.players[1])+
      '<br>'+game.score.join(' : ')+(game.winner?' · '+escape(game.winner)+' 승':'')+'</div>').join('');
  }).join('');
  return '<div class="round-title">'+escape(title)+'</div>'+ (cup.status==='lobby'
    ?'<div class="waiting-list">'+cup.players.map(escape).join(' · ')+'</div>':rounds);
}
function renderLobby(){
 const me=session?.me;
 $('practicePanel').hidden=!me;
 $('auth').hidden=!!me;
 $('profile').textContent=me?me.id:'';
 $('sideTitle').textContent='내 최고점';
 $('sideNote').textContent='현재 브라우저에 계정별로 저장됩니다.';
 if(me)try{$('leader').textContent=[3,10].map(n=>n+'프레임  ·  '+(localStorage.getItem('bowling:'+me.id+':'+n)??'—')+'점').join('   /   ')}catch{$('sideNote').textContent='저장소 사용 불가'}
}
function startPractice(frames){
  if(!session?.me) return;
  practiceLength=frames;
  practice=newScore(frames);
  animation=null;
  showArea('practice');
  renderGame();
  lane.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function currentBoard(){
  if(view==='practice') return practice;
  const match=matchNow();
  return match?.boards[match.turn]??null;
}
function controlsAllowed(){
  if(locked || animation) return false;
  if(view==='practice') return !practice.finished;
  const match=matchNow();
  return !!match && !match.result && match.turn===seat(match);
}
function updateControls(){
  const can=controlsAllowed();
  $('roll').disabled=$('aim').disabled=$('curve').disabled=!can;
  $('leaveMatch').disabled=locked;
}
function scoreMarkup(score,name,onTurn){
  const values=cumulative(score);
  return '<div class="score-name">'+escape(name)+' · '+totalScore(score)+'점</div><div class="score-scroll"><div class="score-grid">'+
    values.map((value,i)=>{
      const row=marks(score.frames[i],i===score.frameCount-1).join(' ');
      const active=onTurn && !score.finished && i===score.frames.length-1?' active':'';
      return '<div class="score-cell'+active+'"><span>'+(i+1)+'</span><b>'+(row||'·')+'</b><strong>'+(value??'–')+'</strong></div>';
    }).join('')+'</div></div>';
}
function renderGame(){
  if(view==='lobby') return;
  const solo=view==='practice',match=matchNow();
  if(!solo && !match) return;
  $('gameTitle').textContent=solo?(practiceLength===10?'정식 10프레임 연습':'3프레임 연습'):labels[match.mode];
  $('gameSubtitle').textContent=solo?'조준선을 맞추고 파워 바늘이 금색에 왔을 때 던져요.':
    match.names.join('  ·  ')+(match.mode==='ranked'?'  ·  참가 '+match.stake+'P':'');
  $('scoreboard').innerHTML=solo?scoreMarkup(practice,'내 점수',true):
    match.boards.map((b,i)=>scoreMarkup(b,match.names[i],!match.result && match.turn===i)).join('');
  $('leaveMatch').hidden=solo || !!match.result;
  $('replay').hidden=!solo || !practice.finished;
  $('home').disabled=!solo && !match.result;
  $('gameBracket').hidden=solo || !match.cup || !session.cup;
  if(!$('gameBracket').hidden) $('bracket').innerHTML=cupMarkup(session.cup);
  let message='';
  if(solo && practice.finished) message='연습 완료 · '+totalScore(practice)+'점';
  if(!solo && match.result){
    const {winner,reason,deltas}=match.result;
    const win=winner===session.me.id,me=seat(match);
    const why={timeout:'시간 초과',forfeit:'기권',tiebreak:'동점 결정전'};
    message=winner?(win?'승리!':'패배')+(why[reason]?' · '+why[reason]:''):'무승부';
    if(match.mode==='ranked') message+=' · 레이팅 '+(deltas[me]>=0?'+':'')+deltas[me]+' · 잔액 '+session.me.wallet+'P';
  }
  if(!solo && match.tiebreak && !match.result){
    const final=match.tiebreak.at(-1);
    message='동점 결정전 '+match.tiebreak.length+'회 · '+final.map(n=>n??'–').join(' : ');
  }
  $('result').textContent=message;
  updateControls();
  updateStatus();
}
function updateStatus(){
  if(view==='lobby') return;
  const match=matchNow();
  let text;
  if(animation) text=animation.gutter?'거터!':animation.knocked?countPins(animation.knocked)+'핀을 쓰러뜨렸어요.':'핀을 쓰러뜨리지 못했어요.';
  else if(view==='practice') text=practice.finished?'최종 '+totalScore(practice)+'점':practice.frames.length+'프레임 · '+(practice.frames.at(-1).length+1)+'번째 공';
  else if(match?.result) text='경기가 끝났습니다.';
  else if(match){
    const seconds=Math.max(0,Math.ceil((match.deadline-Date.now()-offset)/1000));
    text=(match.turn===seat(match)?'내 차례':match.names[match.turn]+' 님 차례')+' · '+seconds+'초';
  }
  if(text && text!==lastTimer){lastTimer=text;$('shotHud').textContent=text;}
}
function animateShot(last){
  if(reduce){animation=null;return;}
  animation={...last,began:performance.now()};
}
function selectedShot(){
  return {aim:Number($('aim').value)/100,curve:Number($('curve').value)/100,power};
}
function shoot(){
  if(!controlsAllowed()) return;
  const shot=selectedShot();
  if(view==='practice'){
    const standing=practice.standing;
    const result=simulate(standing,shot);
    animateShot({...result,standing,shot});
    applyRoll(practice,result.knocked);
    if(practice.finished)try{
     const k='bowling:'+session.me.id+':'+practiceLength;
     localStorage.setItem(k,Math.max(Number(localStorage.getItem(k)),totalScore(practice)));
     renderLobby();
    }catch{err('기록을 저장할 수 없습니다.')}
    renderGame();
  }else action('shoot',{matchId:gameId,...shot});
}
function pair(x,y){
  const t=Math.max(0,Math.min(1,y/19.5));
  return [380+x*(312-154*t),592-463*t];
}
function area(c,points,color){
  c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1)) c.lineTo(...p);c.closePath();c.fill();
}
function line(c,points,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1)) c.lineTo(...p);c.stroke();
}
function oval(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function background(){
  const backdrop=ctx.createLinearGradient(0,0,0,680);
  backdrop.addColorStop(0,'#3b234c');backdrop.addColorStop(1,'#191027');
  ctx.fillStyle=backdrop;ctx.fillRect(0,0,760,680);
  for(let i=0;i<26;i++){
    const x=(i*129.55+28)%760, y=(i*31.1)%112;
    oval(ctx,x,y,2.7,2.7,i%3?'#a270b287':'#ffcd989d');
  }
  line(ctx,[[55,103],[705,103]],'#ad72dd69',3);
  area(ctx,[[13,632],[183,124],[577,124],[747,632]],'#251331');
  const wood=ctx.createLinearGradient(0,140,0,640);
  wood.addColorStop(0,'#755063');wood.addColorStop(.65,'#b98471');wood.addColorStop(1,'#dd9d72');
  area(ctx,[pair(-1.03,0),pair(-1.03,19.5),pair(1.03,19.5),pair(1.03,0)],wood);
  for(let i=0;i<=17;i++){
    const x=-1.03+i*2.06/17;
    line(ctx,[pair(x,0),pair(x,19.5)],i%4===0?'#f7c99576':'#743c5844',i%17===0?3:1.2);
  }
  line(ctx,[pair(-1.03,0),pair(1.03,0)],'#fbdb9d',4);
  for(let i=-3;i<=3;i++){
    const [x,y]=pair(i*.21,5);
    area(ctx,[[x,y-10],[x-4,y+2],[x+4,y+2]],'#6e425d');
  }
  for(const sign of [-1,1]){
    line(ctx,[[380+sign*351,623],[380+sign*191,132]],'#e591ca8c',5);
    line(ctx,[[380+sign*368,633],[380+sign*202,136]],'#6b4da68c',2);
  }
}
function drawPin(i,fraction){
  const [x,y]=pair(...pins[i]);
  const tilt=fraction?fraction*((i%2)?1:-1):0;
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.globalAlpha=1-fraction*.75;
  oval(ctx,0,4,14,5,'#321c40ab');
  area(ctx,[[-8,2],[-10,-4],[-9,-15],[-5,-23],[-5,-37],[-9,-43],[-6,-51],[5,-51],[9,-43],[5,-35],[5,-23],[9,-15],[10,-4],[8,2]],'#fff0e4');
  line(ctx,[[-5,-29],[5,-29]],'#b65785',3);
  line(ctx,[[-8,-13],[-6,-20]],'#ffffff',2);
  ctx.restore();
}
function drawBall(x,y,travel=0){
  const radius=22-11*travel;
  oval(ctx,x,y+radius*.63,radius*1.13,radius*.43,'#281738ad');
  const g=ctx.createRadialGradient(x-radius*.36,y-radius*.37,0,x,y,radius);
  g.addColorStop(0,'#ffdb9e');g.addColorStop(.42,'#f497aa');g.addColorStop(1,'#873e80');
  oval(ctx,x,y,radius,radius,g);
  const angle=travel*19;
  for(let i=0;i<3;i++) oval(ctx,x+Math.cos(angle+i)*radius*.35,y+Math.sin(angle+i)*radius*.35,radius*.095,radius*.095,'#6b365f');
}
function draw(now){
  if(view==='lobby') return;
  background();
  const board=currentBoard(),match=matchNow();
  const standing=animation?.standing??(view==='online' && match?.tiebreak?allPins:board?.standing??allPins);
  const t=animation?Math.min(1,(now-animation.began)/1050):0;
  if(!animation && controlsAllowed()){
    ctx.setLineDash([5,10]);
    const shot=selectedShot();
    line(ctx,Array.from({length:19},(_,i)=>pair(trajectory(shot,i),i)),'#fff0caa6',2);
    ctx.setLineDash([]);
  }
  for(let i=pins.length-1;i>=0;i--) if(standing&(1<<i)) drawPin(i,animation && animation.knocked&(1<<i)?Math.max(0,(t-.74)*3.84):0);
  if(t<.90){
    const distance=t/.90*18.6;
    const x=animation?trajectory(animation.shot,distance):0;
    const point=pair(Math.max(-1.16,Math.min(1.16,x)),distance);
    drawBall(point[0],point[1],t);
  }
  if(animation && t===1){animation=null;updateControls();}
}
function update(now){
  if(view!=='lobby'){
    const phase=(now%2450)/2450;
    const percent=(phase<.5?phase*2:2-phase*2)*100;
    power=Math.round(35+percent*.65);
    $('needle').style.setProperty('--needle',percent+'%');
    $('powerOut').textContent=power;
    $('aimOut').textContent=Number($('aim').value)===0?'가운데':($('aim').value<0?'왼쪽 ':'오른쪽 ')+Math.abs($('aim').value);
    $('curveOut').textContent=Number($('curve').value)===0?'직선':($('curve').value<0?'왼쪽 ':'오른쪽 ')+Math.abs($('curve').value);
    draw(now);
    updateStatus();
  }
  requestAnimationFrame(update);
}


$('queue').onclick=()=>action('queue',{stake:Number($('stake').value)});
$('room').onclick=()=>action('room');
$('joinRoom').onclick=()=>action('join-room',{code:$('roomCode').value});
$('cup4').onclick=()=>action('cup',{size:4});
$('cup8').onclick=()=>action('cup',{size:8});
$('exitDeck').onclick=()=>{
 if(window.name==='playdeck-bowling'||sessionStorage.getItem('playdeck.gameWindow')==='1')window.close();
 setTimeout(()=>location.replace('https://nicejeen67.github.io/eareal-play/games/index.html'),200);
};
$('roll').onclick=shoot;
$('practice3').onclick=()=>startPractice(3);
$('practice10').onclick=()=>startPractice(10);
$('replay').onclick=()=>startPractice(practiceLength);
$('home').onclick=()=>{
  if(view==='online' && !matchNow()?.result) return;
  if(view==='online') dismissed=gameId;
  showArea('lobby');
  animation=null;
  renderLobby();
};
$('leaveMatch').onclick=()=>{if(window.confirm('경기를 기권할까요?')) action('forfeit',{matchId:gameId});};
$('help').onclick=()=>$('instructions').showModal();
lane.tabIndex=0;
lane.addEventListener('keydown',event=>{
  if(event.code==='Space'){event.preventDefault();if(!event.repeat) shoot();}
});
const c=$('preview').getContext('2d');
const glow=c.createLinearGradient(0,0,500,260);
glow.addColorStop(0,'#543161');glow.addColorStop(1,'#2a1839');
c.fillStyle=glow;c.fillRect(0,0,500,260);
area(c,[[60,260],[270,35],[384,35],[490,260]],'#b27867');
for(let i=0;i<7;i++) line(c,[[67+i*65,260],[272+i*18,37]],'#f7c79073',2);
for(const [x,y] of [[316,61],[336,67],[356,61],[325,78],[346,76]]){
  oval(c,x,y,7,12,'#f7e6d9');oval(c,x,y-10,4,6,'#f7e6d9');line(c,[[x-4,y-5],[x+4,y-5]],'#c45f83',2);
}
oval(c,265,170,41,41,'#aa5b96');oval(c,252,156,28,28,'#d381ac');oval(c,248,147,5,5,'#61385f');oval(c,261,149,5,5,'#61385f');oval(c,254,159,5,5,'#61385f');
renderLobby();
requestAnimationFrame(update);


async function enterDeck(){
 try{
 const r=await edgeFetch('/api/me'),me=await r.json();
 if(!r.ok||!me.id||me.mustChange)throw Error();
 accept({me,now:Date.now()});
 }catch{location.replace('../index.html#login-bowling')}
}
enterDeck();