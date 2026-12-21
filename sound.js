// Short synthesized effects share one noise buffer and a master limiter.
let audio,master,noise;
let music,duck,track,rhythm,playing=false;
const exploreLevel=.56;
let bossUntil=0;
async function loadMusic(name){
    const response=await fetch('./assets/'+name+'.ogg');
    if(!response.ok)throw Error(response.statusText);
    return audio.decodeAudioData(await response.arrayBuffer());
}
// The main theme carries the full pulse. Combat adds a synchronized second part.
export function combatMusic(boss=false){
    if(!rhythm||!playing)return;
    const now=audio.currentTime,gain=rhythm.gain;
    gain.cancelScheduledValues(now);
    // Swings and patrol hits between boss contacts should not soften the score.
    if(boss)bossUntil=now+4;
    gain.setTargetAtTime(now<bossUntil ? 1.36 : 1.12,now,.32);
    gain.setTargetAtTime(exploreLevel,now+4,1.6);
}
function calmMusic(){
    bossUntil=0;
    if(!rhythm)return;
    rhythm.gain.cancelScheduledValues(audio.currentTime);
    rhythm.gain.setTargetAtTime(exploreLevel,audio.currentTime,.55);
}
const volume=document.getElementById('effect-volume');
const musicVolume=document.getElementById('music-volume');
try{musicVolume.value=localStorage.getItem('eareal-music')??30;}catch{}
try{volume.value=localStorage.getItem('eareal-volume')??45;}catch{}
function adjust(){
    document.getElementById('effect-value').textContent=volume.value+'%';
    document.getElementById('music-value').textContent=musicVolume.value+'%';
    if(master)master.gain.setTargetAtTime(volume.value/100,audio.currentTime,.012);
    if(music){
        // Keep music below active effects, while allowing music alone when effects are muted.
        const ceiling=Number(volume.value) ? volume.value*.002 : .15;
        const level=playing ? Math.min(musicVolume.value*.0015,ceiling) : 0;
        music.gain.setTargetAtTime(level,audio.currentTime,.22);
    }
}
export function setMusicActive(active){
    if(!active)calmMusic();
    playing=active;
    adjust();
    if(!audio||!active||track||!Number(musicVolume.value))return;
    track=audio.createBufferSource();
    Promise.all([loadMusic('abyss-march'),loadMusic('abyss-charge').catch(error=>{
        console.warn('리듬 반주를 불러오지 못했습니다.',error);
        return null;
    })]).then(([buffer,part])=>{
        track.buffer=buffer;
        track.loop=true;
        track.connect(duck);
        music.gain.cancelScheduledValues(audio.currentTime);
        music.gain.setValueAtTime(0,audio.currentTime);
        adjust();
        const start=audio.currentTime+.04;
        if(part&&part.length===buffer.length){
            const backing=audio.createBufferSource();
            backing.buffer=part;
            backing.loop=true;
            backing.connect(rhythm);
            backing.start(start);
        }
        track.start(start);
    }).catch(error=>{
        track=null;
        console.warn('배경음악을 불러오지 못했습니다.',error);
    });
}
function lowerMusic(){
    if(!track?.buffer)return;
    const t=audio.currentTime,gain=duck.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(.54,t,.016);
    gain.setTargetAtTime(1,t+.18,.2);
}
adjust();
musicVolume.oninput=()=>{
    setMusicActive(playing);
    try{localStorage.setItem('eareal-music',musicVolume.value);}catch{}
};
volume.oninput=()=>{
    adjust();
    try{localStorage.setItem('eareal-volume',volume.value);}catch{}
};
function unlock(){
    if(!window.AudioContext)return;
    if(!audio){
        audio=new AudioContext();
        master=audio.createGain();
        duck=audio.createGain();
        rhythm=audio.createGain();
        rhythm.gain.value=exploreLevel;
        rhythm.connect(duck);
        music=audio.createGain();
        music.gain.value=0;
        duck.connect(music).connect(audio.destination);
        const limiter=audio.createDynamicsCompressor();
        master.connect(limiter).connect(audio.destination);
        noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        setMusicActive(playing);
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
}
for(const event of ['pointerdown','keydown','click'])addEventListener(event,unlock,true);

function note(from,to,length,level,delay=0,type='sine'){
    if(audio?.state!=='running'||!Number(volume.value))return;
    const t=audio.currentTime+delay,end=t+length,env=audio.createGain();
    let src,pitch;
    if(type==='noise'){
        src=audio.createBufferSource();
        src.buffer=noise;
        const filter=audio.createBiquadFilter();
        filter.type='bandpass';
        pitch=filter.frequency;
        src.connect(filter).connect(env);
    }else{
        src=audio.createOscillator();
        src.type=type;
        pitch=src.frequency;
        src.connect(env);
    }
    pitch.setValueAtTime(from,t);
    pitch.exponentialRampToValueAtTime(to,end);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+.005);
    env.gain.exponentialRampToValueAtTime(.0001,end);
    env.connect(master);
    src.start(t);src.stop(end);
}
// Air swells as the blade accelerates, then falls away before the hit's tail.
export function swordWind(step,duration,face){
    combatMusic();
    if(audio?.state!=='running'||!Number(volume.value))return;
    lowerMusic();
    const t=audio.currentTime,peak=t+duration*.42,end=t+duration;
    const pitch=[1,.74,1.12,1.04,1.23][step]*(.96+Math.random()*.08);
    const pan=audio.createStereoPanner();
    const direction=(step===3?-1:1)*face;
    pan.pan.setValueAtTime(-.42*direction,t);
    pan.pan.linearRampToValueAtTime(.42*direction,end);
    pan.connect(master);
    const air=audio.createBufferSource();
    air.buffer=noise;
    // Broad low rush under a narrower, higher edge.
    for(const [low,high,q,level] of [[310,1150,.8,.82],[1200,4300,2.2,.36]]){
        const band=audio.createBiquadFilter(),env=audio.createGain();
        band.type='bandpass';
        band.Q.value=q;
        band.frequency.setValueAtTime(low*pitch,t);
        band.frequency.exponentialRampToValueAtTime(high*pitch,peak);
        band.frequency.exponentialRampToValueAtTime(low*pitch*(step===4?2.4:.68),end);
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(level,peak);
        env.gain.linearRampToValueAtTime(level*.32,peak+duration*.25);
        env.gain.exponentialRampToValueAtTime(.0001,end);
        air.connect(band).connect(env).connect(pan);
    }
    air.start(t,Math.random()*.5);
    air.stop(end);
}

let shimmer,lastCast=-Infinity;
function staffBloom(grade){
    if(audio?.state!=='running'||!Number(volume.value))return;
    if(!shimmer){
        // A short stereo reflection shared by all staff casts.
        const impulse=audio.createBuffer(2,Math.ceil(audio.sampleRate*.85),audio.sampleRate);
        for(let channel=0;channel<2;channel++){
            const data=impulse.getChannelData(channel);
            for(let i=0;i<data.length;i++){
                const age=i/audio.sampleRate;
                data[i]=(Math.random()*2-1)*Math.min(1,age/.035)*Math.exp(-6*age);
            }
        }
        shimmer=audio.createConvolver();
        shimmer.buffer=impulse;
        const wet=audio.createGain();
        wet.gain.value=.38;
        shimmer.connect(wet).connect(master);
    }
    const t=audio.currentTime,cast=audio.createGain();
    cast.gain.value=t-lastCast<.22 ? .53 : 1;
    lastCast=t;
    cast.connect(master);
    cast.connect(shimmer);
    const air=audio.createBufferSource(),mist=audio.createBiquadFilter(),swell=audio.createGain();
    air.buffer=noise;
    mist.type='bandpass';
    mist.Q.value=2.4;
    mist.frequency.setValueAtTime(540,t);
    mist.frequency.exponentialRampToValueAtTime(5100,t+.12);
    mist.frequency.exponentialRampToValueAtTime(1600,t+.31);
    swell.gain.setValueAtTime(0,t);
    swell.gain.linearRampToValueAtTime(.46,t+.055);
    swell.gain.exponentialRampToValueAtTime(.0001,t+.32);
    air.connect(mist).connect(swell).connect(cast);
    air.start(t,Math.random()*.5);
    air.stop(t+.33);

    // A soft core and slightly inharmonic glass overtones bloom together.
    const root=370*Math.pow(2,(grade-1)/24)*(.99+Math.random()*.02);
    for(const [ratio,level,delay,life,pan] of [
        [1,.22,0,.34,0],[2.003,.13,.012,.54,-.2],[3.01,.08,.025,.58,.25],
        [4.18,.05,.006,.27,.45],[5.98,.034,.085,.42,-.55],[8.04,.021,.143,.31,.6]
    ]){
        const start=t+delay,voice=audio.createOscillator(),env=audio.createGain(),space=audio.createStereoPanner();
        space.pan.value=pan;
        voice.frequency.setValueAtTime(root*ratio*(ratio===1 ? .57 : .985),start);
        voice.frequency.exponentialRampToValueAtTime(root*ratio,start+.042);
        env.gain.setValueAtTime(0,start);
        env.gain.linearRampToValueAtTime(level,start+.014);
        env.gain.exponentialRampToValueAtTime(.0001,start+life);
        voice.connect(env).connect(space).connect(cast);
        voice.start(start);voice.stop(start+life);
    }
}
export function weaponSound(m,role){
    combatMusic();
    if(Number(volume.value))lowerMusic();
    if(m.staff&&role==='support')return staffBloom(m.grade??1);
    const p=(1+(m.grade??1)*.024)*(1+Math.random()*.05);
    const tone=(a,b,d,v,t=0)=>note(a*p,b*p,d,v,t,'triangle');
    const rush=(a,b,d,v,t=0)=>note(a*p,b*p,d,v,t,'noise');
    if(m.bow){
        tone(420,128,.18,.32);rush(5200,850,.21,.37);
    }else if(m.moon){
        for(const t of [0,.13]){rush(650,5100,.16,.44,t);tone(820,1490,.19,.1,t);}
    }else if(m.staff){
        for(const [i,f] of [392,587,784,1175].entries())tone(f*.8,f,.36,.14,i*.032);
    }else if(m.row===0){
        rush(980,125,.26,.8);tone(174,50,.19,.36);
    }else if(m.row===1){
        rush(4900,720,.19,.56);tone(1680,1260,.23,.11);
    }else switch(m.id.at(-1)){
        case '1': for(const t of [0,.045,.09]){tone(520,86,.075,.28,t);rush(3000,650,.08,.38,t);}break;
        case '2': tone(1720,240,.24,.21);rush(4200,1800,.09,.34);break;
        case '3': for(const f of [260,390,520])tone(f,76,.24,.16,Math.random()*.04);
                  rush(1900,220,.32,.6);break;
        case '4': rush(2400,260,.13,.6);tone(315,94,.14,.32);break;
        case '5': tone(160,38,.43,.54);rush(850,72,.47,.9);break;
    }
}
export function impactSound(boss,double){
    combatMusic(boss);
    if(Number(volume.value))lowerMusic();
    const pitch=(boss ? .64 : 1)*(.9+Math.random()*.2);
    for(const t of double?[0,.055]:[0]){
        note(250*pitch,61*pitch,.14,.48,t);
        note(2600,270,.12,.62,t,'noise');
        note(145*pitch,78*pitch,boss ? .38 : .19,.17,t+.02,'triangle');
    }
}
export function shatterSound(){
    note(5600,1600,.13,.30,0,'noise');
    note(175,52,.36,.22);
    [1568,2637,3520,2093,3136].forEach((f,i)=>note(f*1.03,f,.24,.09,i*.019));
    [523,784,1046].forEach((f,i)=>note(f*.98,f,.85,.09,.06+i*.045));
}
export function coinSound(count){
    [988,1319,1568,1976,2637].slice(0,Math.min(5,count+2)).forEach((f,i)=>{
        note(f,f,.27,.17,i*.05);
        note(f*2.01,f*2,.12,.06,i*.05);
    });
}
export function travelSound(){
    calmMusic();
    note(350,3600,.45,.36,0,'noise');
    [330,494,659].forEach((f,i)=>note(f*.94,f,.48,.14,i*.07));
}

// Follow the opening, fall and final approach in the rift animation.
export function riftSound(stage,seconds){
    calmMusic();
    if(audio?.state!=='running'||!Number(volume.value))return;
    const t=audio.currentTime,at=part=>t+seconds*part;
    const portal=audio.createGain(),sources=[];
    portal.connect(master);
    const bed=duck.gain;
    bed.cancelScheduledValues(t);
    bed.setTargetAtTime(.22,t,.14);
    const root=[73.42,65.41,55,82.41,61.74][(stage-1)%5];
    function layer(src,output,level,pan,begin,crest,end){
        const amp=audio.createGain(),space=audio.createStereoPanner();
        space.pan.setValueAtTime(pan*.16,at(begin));
        space.pan.linearRampToValueAtTime(pan,at(crest));
        amp.gain.setValueAtTime(0,at(begin));
        amp.gain.linearRampToValueAtTime(level,at(crest));
        amp.gain.exponentialRampToValueAtTime(.0001,at(end));
        output.connect(amp).connect(space).connect(portal);
        src.start(at(begin));src.stop(at(end));
        sources.push(src);
    }
    // A distant, detuned fifth slowly opens into a wider chord.
    for(const [ratio,drift,level,pan,begin,crest] of [
        [1,.75,.29,0,0,.36],[2.01,.94,.12,-.56,.04,.54],
        [3,.87,.094,.62,.12,.7],[4.02,1.06,.052,-.8,.26,.83],
        [1,.48,.34,0,.77,.92]
    ]){
        const wave=audio.createOscillator();
        wave.frequency.setValueAtTime(root*ratio*drift,at(begin));
        wave.frequency.exponentialRampToValueAtTime(root*ratio,at(crest));
        wave.frequency.exponentialRampToValueAtTime(root*ratio*.78,at(1.18));
        layer(wave,wave,level,pan,begin,crest,1.22);
    }
    for(const side of [-1,1]){
        const wind=audio.createBufferSource(),cavity=audio.createBiquadFilter();
        wind.buffer=noise;
        wind.playbackRate.value=side<0 ? .24 : .31;
        cavity.type='bandpass';
        cavity.Q.value=.85;
        cavity.frequency.setValueAtTime(95,t);
        cavity.frequency.exponentialRampToValueAtTime(350,at(.55));
        cavity.frequency.exponentialRampToValueAtTime(1150+side*170,at(.86));
        cavity.frequency.exponentialRampToValueAtTime(125,at(1.08));
        wind.connect(cavity);
        layer(wind,cavity,.46,side*.88,0,.86,1.09);
    }
    return ()=>{
        const now=audio.currentTime;
        bed.setTargetAtTime(1,now,.42);
        // Skip immediately fades the whole scene, including voices yet to start.
        if(now<at(.98)){
            portal.gain.setTargetAtTime(0,now,.022);
            for(const src of sources)src.stop(now+.15);
        }
    };
}
