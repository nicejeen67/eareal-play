import {appendMessage,setupEmotes} from './emotes.js';

export function createChat(api,inputs,openAlliance){
    const el=name=>document.getElementById('chat-'+name);
    const log=el('log'),input=el('input'),status=el('status'),form=el('form');
    let game,player,loginId,room,timer,waiting=false,channel='all';
    const legacyStarts=new Map();
    const closeEmotes=setupEmotes(input,el('picker'),el('emotes'));
    let folded=matchMedia('(max-width:1050px),(max-height:600px)').matches;
    const menu=document.querySelector('#battle .utilities');
    new ResizeObserver(()=>{
        document.getElementById('chat').style.setProperty('--menu-height',menu.offsetHeight+'px');
    }).observe(menu);

    function select(next){
        closeEmotes();
        clearTimeout(timer);
        room=null;
        channel=next;
        log.replaceChildren();
        input.value='';
        status.textContent='';
        el('body').hidden=folded;
        el('open').hidden=!folded;
        if(!game||folded)return;
        const allied=channel==='alliance';
        el('all').setAttribute('aria-pressed',!allied);
        el('alliance').setAttribute('aria-pressed',allied);
        form.hidden=allied&&!game.alliance;
        el('join').hidden=!form.hidden;
        if(form.hidden){
            status.textContent='동맹 맺기에서 동료를 선택하세요.';
            return;
        }
        input.placeholder=allied?'동맹에게만 보내기':'전체 채팅 (Enter)';
        room={channel,player,run:game.run,alliance:allied?game.alliance:'',after:0};
        const key=room.alliance||'';
        room.after=legacyStarts.get(key)??0;
        el('send').disabled=!legacyStarts.has(key);
        let polling=false;
        async function poll(){
            if(polling||document.hidden)return;
            polling=true;
            await exchange();
            polling=false;
        }
        poll();
        // Spread idle lobby reads over time, even after a simultaneous sign-in.
        const activeRoom=room;
        function schedule(){
            if(room!==activeRoom)return;
            const delay=waiting?(document.activeElement===input?2200:5000)+Math.random()*1000:1200;
            timer=setTimeout(async()=>{await poll();schedule();},delay);
        }
        schedule();
    }

    async function exchange(message){
        const current=room;
        try{
            const {messages}=await api('/chat',{...current,message});
            if(current!==room)return;
            // Older servers replay the room on the first poll and omit userId.
            const key=current.alliance||'';
            if(!legacyStarts.has(key)){
                const last=messages.at(-1);
                current.after=last&&!last.userId&&!message?last.id:0;
                legacyStarts.set(key,current.after);
                el('send').disabled=false;
            }
            if(message&&input.value.trim()===message)input.value='';
            if(message||status.dataset.kind==='poll')status.textContent='';
            const atEnd=log.scrollHeight-log.scrollTop-log.clientHeight<24;
            for(const m of messages){
                if(m.id<=current.after)continue;
                current.after=m.id;
                const row=document.createElement('p'),author=document.createElement('strong');
                const mine=m.player===player;
                if(mine)author.className='mine';
                author.textContent=((mine?loginId:null)??m.userId??'참여자')+' ';
                if(!mine&&!m.userId)status.textContent='상대방 아이디를 보려면 게임 서버를 재시작하세요.';
                row.append(author);
                appendMessage(row,m.message);
                log.append(row);
                if(log.childElementCount>60)log.firstChild.remove();
            }
            if(atEnd||message)log.scrollTop=log.scrollHeight;
        }catch(error){
            if(current!==room)return;
            status.dataset.kind=message?'send':'poll';
            status.textContent=error.status?error.message:'채팅 연결을 확인하세요.';
            if(error.status===403||error.status===401){
                log.replaceChildren();
                current.after=0;
            }
        }finally{
            if(message&&current===room)el('send').disabled=false;
        }
    }
    form.onsubmit=event=>{
        event.preventDefault();
        const message=input.value.trim();
        if(!message||!room||el('send').disabled)return;
        el('send').disabled=true;
        input.focus();
        exchange(message);
    };
    input.onfocus=()=>inputs.clear();
    input.onkeydown=event=>{
        if(event.isComposing)return;
        if(event.key==='Escape'||(event.key==='Enter'&&!input.value.trim())){
            event.preventDefault();
            input.blur();
        }
    };
    el('join').onclick=openAlliance;
    for(const name of ['all','alliance'])el(name).onclick=()=>{
        if(channel!==name)select(name);
        el(name).blur();
    };
    el('close').onclick=()=>{el('close').blur();folded=true;select(channel);};
    el('open').onclick=()=>{folded=false;select(channel);el('open').blur();};
    return {
        start(g,id,userId,inRoom=false){
            waiting=inRoom;
            if(waiting)folded=false;
            el('alliance').hidden=waiting;
            if(!userId||loginId!==userId)legacyStarts.clear();
            game=g;player=id;loginId=userId;select('all');
        },
        refreshAlliance(){if(game?.alliance&&!waiting){folded=false;select('alliance');}else if(channel==='alliance')select('all');},
        focus(){
            if(folded){folded=false;select(channel);}
            if(!form.hidden)input.focus();
        }
    };
}

