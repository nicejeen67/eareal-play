// Short local effects. Generate buffers once, after the browser's first user gesture.
const effectsAudio={}
let muted=localStorage.getItem('pasi-muted')==='1'
const soundBtn=document.getElementById('soundBtn')
function soundLabel(){
 soundBtn.textContent=muted?'🔇 소리 켜기':'🔊 소리 켜짐'
 soundBtn.style.background=muted?'#9a3427':''
 soundBtn.setAttribute('aria-pressed',String(!muted))
}
soundLabel()
soundBtn.onclick=()=>{
 muted=!muted
 localStorage.setItem('pasi-muted',Number(muted))
 soundLabel()
 enableEffects()
}
for(const event of ['pointerdown','keydown'])addEventListener(event,()=>{
 if(window.pasiAudio?.state!=='running')enableEffects()
},{capture:true})
function enableEffects(){
 if(!window.AudioContext)return
 if(window.pasiAudio?.state==='closed'){
  for(const key of Object.keys(effectsAudio))delete effectsAudio[key]
  window.pasiAudio=null
 }
 const audio=window.pasiAudio??=new AudioContext()
 if(audio.state!=='running')audio.resume().catch(()=>{})
 if(effectsAudio.kick)return
 const master=audio.createDynamicsCompressor()
 master.threshold.value=-12
 master.ratio.value=4
 master.attack.value=.002
 master.release.value=.12
 const output=audio.createGain()
 output.gain.value=.48
 const mix=audio.createGain()
 master.connect(output).connect(mix).connect(audio.destination)
 window.pasiMeter=mix
 window.pasiOutput=master
 // Generate swings and unarmed impacts only.
 for(const kind of ['kick','punch','shinai']){
  const bamboo=kind==='shinai',kick=kind==='kick'
  for(const swing of (bamboo?[true]:[true,false])){
   const length=swing?(bamboo ? 0.27:kick ? 0.23:.17):.36
   const rate=audio.sampleRate,buf=audio.createBuffer(1,Math.ceil(rate*length),rate)
   const data=buf.getChannelData(0)
   let low=0,mid=0,high=0,peak=.001
   for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/length,n=Math.random()*2-1
    low+=.016*(n-low)
    mid+=.095*(n-mid)
    high+=.48*(n-high)
    const burst=(delay,decay)=>t<delay?0:Math.exp(-(t-delay)*decay)
    if(swing){
     const air=(mid-low)+(high-mid)*(bamboo ? 0.85:kick ? 0.22:.43)*(1.4-u)
     data[i]=Math.sin(Math.PI*u)**1.65*Math.tanh(air*3.2)
    }else{
     const slap=(high-mid)*(burst(0,82)+.46*burst(.007,64))
     data[i]=Math.tanh(2.8*(slap+(mid-low)*burst(0,32)+low*4*burst(.003,kick?16:22)))
    }
    peak=Math.max(peak,Math.abs(data[i]))
   }
   for(let i=0;i<data.length;i++)data[i]*=.95/peak
   effectsAudio[kind+(swing?'-swing':'')]=buf
  }
 }
 fetch(window.paciSprites['mitt-02.wav']||'mitt-02.wav',{cache:'no-cache'}).then(r=>{
  if(!r.ok)throw Error('mitt-02')
  return r.arrayBuffer()
 }).then(bytes=>audio.decodeAudioData(bytes)).then(buf=>effectsAudio['mitt-02']=buf)
  .catch(()=>console.warn('Impact fallback: mitt-02'))
 loadBamboo(audio)
}
// Original bamboo.mp3 (michorvath, CC0). First hit only (100-200 ms), with a 20 ms fade-out.
function loadBamboo(audio){
 const bytes=Uint8Array.from(atob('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'),c=>c.charCodeAt(0))
 const sample=audio.createBuffer(1,bytes.length/2,44100)
 const pcm=new DataView(bytes.buffer),data=sample.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=pcm.getInt16(i*2,true)/32768
 // Apply 5x gain below the soft knee, reserving headroom for the attack.
 const boost=audio.createWaveShaper()
 boost.curve=Float32Array.from({length:8193},(_,i)=>{
  const x=(i/4096-1)*5
  return Math.abs(x)<=.65?x:Math.sign(x)*(.65+.32*Math.tanh((Math.abs(x)-.65)/.32))
 })
 const impactVolume=audio.createGain()
 impactVolume.gain.value=.7
 boost.connect(impactVolume).connect(window.pasiMeter)
 effectsAudio.bamboo={buf:sample,offset:0,boost}
}
let shinaiWind
function playEffect(name,gain,rate=1){
 if(paused||muted)return
 if(window.pasiAudio?.state!=='running')enableEffects()
 const ctx=window.pasiAudio
 if(!ctx||!effectsAudio[name])return
 const clip=ctx.createBufferSource(),vol=ctx.createGain()
 const sample=effectsAudio[name]
 clip.buffer=sample.buf||sample;vol.gain.value=gain*(sample.gain||1)
 clip.playbackRate.value=rate
 if(name==='shinai-swing'){shinaiWind=vol;vol.gain.value*=.46}
 if(name==='bamboo'){
  if(shinaiWind?.context===ctx)shinaiWind.gain.setTargetAtTime(0,ctx.currentTime,.003)
  clip.connect(vol).connect(sample.boost)
 }else clip.connect(vol).connect(window.pasiOutput)
 clip.start(0,sample.offset||0)
}
function strikeSound(hero,a){
 if(hero===3)return 'shinai'
 const kicks=[[0,1,2,3,4,6,7],[2,3,4,5],[1,2,3,4]]
 return kicks[hero].includes(a)?'kick':'punch'
}
function impactSound(kind){
 if(kind!=='shinai'){
  return playEffect(effectsAudio['mitt-02']?'mitt-02':kind,1.65,1)
 }
 playEffect('bamboo',1)
}
function checkEffects(prev){
 if(!prev||!me)return
 const before=prev.players.find(p=>p.id===me.id)
 if(before&&(me.strikes||0)>(before.strikes||0))impactSound(strikeSound(me.hero,me.a))
}

