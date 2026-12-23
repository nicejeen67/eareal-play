// Public, cosmetic state only. Never use these messages for combat, rewards or alliance membership.
export function createFieldSync(url,roles,world,scalePoint,loadArt,readTargets,writeTargets){
    let owner,room,socket,joined=false,ref=0,retryAt=0,delay=1000,deadline,heartbeat,pending;
    let sentAt,last,lastShot,peers=new Map();
    function send(event,payload,topic=room){
        const id=String(++ref);
        socket.send(JSON.stringify({topic,event,payload,ref:id}));
        return id;
    }
    function publish(payload){
        send('broadcast',{type:'broadcast',event:'avatar',payload});
    }
    function disconnect(){
        const old=socket;
        socket=null;
        joined=false;
        old?.close();
    }
    function stop(){
        if(joined&&socket.readyState===1)publish({id:owner.id,left:true});
        disconnect();
        if(owner)owner.game.nearby=[];
        owner=null;
        peers.clear();
        retryAt=0;
        delay=1000;
    }
    function fail(){
        disconnect();
        retryAt=performance.now()+delay;
        delay=Math.min(15000,delay*2);
    }
    function receive(data,live){
        if(!owner||!data)return;
        const {id,role,x,y,face,attack,hp,fly}=data;
        if(!Number.isSafeInteger(id)||id<=0||id===owner.id)return;
        const now=performance.now();
        let peer=peers.get(id);
        const livePosition=!live&&peer&&now-peer.liveAt<5000;
        if(live&&data.left===true){peers.delete(id);return;}
        if(typeof role!=='string'||!Object.hasOwn(roles,role)||!Number.isFinite(x)||!Number.isFinite(y))return;
        const g=owner.game,target=scalePoint({x,y},g.scale);
        if(target.x<world.left||target.y<world.top||target.x>world.left+world.width||target.y>world.top+world.height)return;
        if(!peer){
            if(peers.size>=64)return;
            peer={id,role,...target,liveAt:-Infinity};
            peers.set(id,peer);

        }
        if(peer.role!==role)return;
        const form=data.form===10?10:g.stage.number;
        if(peer.form!==form){peer.form=form;loadArt(peer,form);}
        // Legacy movement packets omit equipment. Merge combat independently of position.
        if(typeof data.equipped==='string'||data.equipped===null)peer.equipped=data.equipped;
        let shot=data.shot;
        if(!shot&&attack===true&&!peer.attacking&&peer.equipped){
            shot={seq:-Math.round(now*1000),x:x+(face===-1?-55:55),y,weapon:peer.equipped};
        }
        if(live)peer.attacking=attack===true;
        if(shot&&Number.isSafeInteger(shot.seq)&&!peer.recentShots?.includes(shot.seq)&&
            Number.isFinite(shot.x)&&Number.isFinite(shot.y)&&Math.hypot(shot.x-x,shot.y-y)<800){
            peer.recentShots=[shot.seq,...(peer.recentShots??[]).slice(0,7)];
            peer.shot={...scalePoint(shot,g.scale),seq:shot.seq,weapon:typeof shot.weapon==='string'?shot.weapon:peer.equipped,
                spin:shot.spin===true,step:Number.isInteger(shot.step)&&shot.step>=0&&shot.step<5?shot.step:0};
            peer.attackUntil=now+450;
        }
        // A broadcast can only request a server refresh, never select a victim.
        if(live&&data.hit&&peer.hit!==data.hit&&typeof data.hit==='string'&&data.hit.length<=56&&
           [g.campaignEnemy,...g.patrols].some(f=>f?.combatKey&&data.hit.startsWith(f.combatKey+':'))){
            peer.hit=data.hit;g.requestTargets=true;
        }
        if(live&&Array.isArray(data.monsters))readTargets?.(g,id,data.monsters.slice(0,6),{x,y});
        if(livePosition)return;
        if(Math.hypot(peer.x-target.x,peer.y-target.y)>180)Object.assign(peer,target);
        peer.target=target;
        peer.seen=now;
        if(live)peer.liveAt=now;
        {
            peer.face=face===-1?-1:1;
            peer.hp=Number.isFinite(hp)?Math.max(0,Math.min(100,hp)):null;
            peer.fly=fly===true;
            if(attack===true)peer.attackUntil=now+350;
        }
    }
    function connect(now){
        deadline=now+10000;
        let ws,join;
        try{ws=socket=new WebSocket(url);}catch{fail();return;}
        ws.onopen=()=>{
            if(ws!==socket)return;
            join=send('phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:false}});
        };
        ws.onclose=ws.onerror=()=>{if(ws===socket)fail();};
        ws.onmessage=({data})=>{
            if(ws!==socket||typeof data!=='string'||data.length>4096)return;
            let msg;
            try{msg=JSON.parse(data);}catch{return;}
            if(!msg)return;
            const {topic,event,payload,ref}=msg;
            if(topic==='phoenix'&&event==='phx_reply'&&ref===pending){pending=null;return;}
            if(topic!==room)return;
            if(event==='phx_error'||event==='phx_close'||event==='system'&&payload?.status==='error')return fail();
            if(event==='phx_reply'&&ref===join){
                if(payload?.status!=='ok')return fail();
                joined=true;
                delay=1000;
                heartbeat=performance.now();
                pending=null;
                sentAt=-Infinity;
            }
            if(joined&&event==='broadcast'&&payload?.event==='avatar')receive(payload.payload,true);
        };
    }
    function tick(g,p){
        if(!g||!p||g.over||g.hp<=0||g.leaving){
            if(owner)stop();
            return;
        }
        const topic='realtime:eareal-field-v1-'+g.stage.number+'-'+g.area;
        if(owner?.game!==g||room!==topic||owner.id!==p.id){
            stop();
            owner={game:g,id:p.id};
            room=topic;
        }
        const now=performance.now();
        for(const [id,peer] of peers)if(now-peer.seen>6500)peers.delete(id);
        g.nearby=Array.from(peers.values());
        if(!url)return;
        if(!socket&&now>=retryAt)connect(now);
        if(!joined){
            if(socket&&now>deadline)fail();
            return;
        }
        if(socket.readyState!==1)return fail();
        if(now-heartbeat>=20000){
            if(pending)return fail();
            heartbeat=now;
            pending=send('heartbeat',{},'phoenix');
        }
        const newShot=g.publicShot&&g.publicShot.seq!==lastShot;
        if((!newShot&&now-sentAt<200)||socket.bufferedAmount>8192)return;
        const state={id:p.id,role:p.role,x:Math.round(g.hero.x/g.scale),y:Math.round(g.hero.y/g.scale),
            hit:g.hitNotice?.until>now?g.hitNotice.key+':'+g.hitNotice.seq:undefined,
            monsters:writeTargets?.(g),
            equipped:p.equipped??null,form:g.formStage,shot:g.publicShot,face:g.face===-1?-1:1,attack:!!g.motion,fly:!!g.flying,hp:Math.ceil(100*g.hp/g.stats.hp)};
        const key=JSON.stringify(state);
        if(key===last&&now-sentAt<2000)return;
        publish(state);
        lastShot=g.publicShot?.seq;
        last=key;
        sentAt=now;
    }
    function fallback(g,area,rows){
        if(owner?.game===g&&g.area===area&&Array.isArray(rows))for(const row of rows)receive(row,false);
    }
    return {tick,stop,fallback,get connected(){return joined;}};
}

