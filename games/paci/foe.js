const gangArt=new Image()
gangArt.src='gang.png'
const suitFallback=new Image()
suitFallback.src='enemy.png'
function drawFoe(p,u,t){
 let d=p.d??(p.x<me.x?2:6)
 const attack=p.time>0,sec=attack?enemyTimes[p.a]-p.time:0
 const stride=p.gait!=null?p.gait*2:t/260+Math.abs(p.home)*.13
 let col=p.moving?[0,2][Math.floor(stride)%2]:1
 let shift=0
 if(attack){
  const impact=strikeBeats[p.a]
  const delta=sec-impact.reduce((a,b)=>Math.abs(sec-b)<Math.abs(sec-a)?b:a)
  col=delta>=-.075&&delta<.23?(p.a===0?3:4):1
  // Plant, strike and recover around the server's hit frame.
  if(delta>-.25&&delta<.34){
   shift=delta<-.075?-.065*Math.sin(Math.PI*(delta+.25)/.175):
    (p.a===0?.16:.09)*Math.sin(Math.PI*(delta+.075)/.415)
  }
  if(p.a===2&&sec<.44)d=(d+Math.floor(sec*8/.44))%8
 }
 const row=d>4?8-d:d
 const h=u*1.94
 g.save()
 const angle=d*Math.PI/4
 g.translate(Math.sin(angle)*shift*u,Math.cos(angle)*shift*u*.45)
 if(p.moving)g.translate(0,-Math.abs(Math.sin(stride*Math.PI))*u*.055)
 if(p.flash>0)g.filter='brightness(1.75)'
 if(d>4)g.scale(-1,1)
 if(gangArt.naturalWidth){
  const center=[151,389,625,860,1106][col],top=[4,255,505,755,1003][row]
  const left=[61,290,521,755,1000][col],right=[240,486,728,980,1230][col]
  const k=h/241,reach=col===4?[0,25,38,36,0][row]:col===3?[0,15,21,19,0][row]:0
  g.drawImage(gangArt,left,top,right-left,248,(left-center+reach)*k,-245*k,(right-left)*k,248*k)
 }else if(suitFallback.naturalWidth)g.drawImage(suitFallback,240,100,290,910,-h*.16,-h,h*.32,h)
 g.restore()
 if(attack||p.rank||p.flash>0||state.mobs.length<40)
  if(innerHeight>540 && !(attack && p.slot>=3))label(attack?['주먹 연타','앞차기','돌려차기'][p.a]:(p.title||'골목 조직원'),-u*2.34,attack?'#ffb66b':'#ff8882')
}



