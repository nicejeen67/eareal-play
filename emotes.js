// Only these fixed paths enter the SVG templates. Chat text stays in text nodes.
const faces=[
    ['😊','미소','#ffcd44','M8 16q2-5 5 0m6 0q3-5 5 0M12 20q4 5 8 0'],
    ['😆','신남','#ff9b45','M9 12l4 3-4 2m14-5-4 3 4 2M11 19h10q-5 10-10 0Z'],
    ['😉','윙크','#b6f36d','M11 13v3m8 0q2-4 5-1M13 20q4 4 8-1'],
    ['😭','눈물','#67caff','M8 15l5-2m6 0 5 2M13 22q3-4 6 0','<path stroke="#fff" stroke-width="3" d="M10 17v7m12-7v7"/>'],
    ['😡','분노','#ff6354','M7 12l6 3m6 0 6-3M11 16v1m10-1v1M12 23q4-5 8 0'],
    ['😮','놀람','#c6a1ff','M10 13v3m12-3v3M14 21a2 3 0 1 0 4 0a2 3 0 1 0-4 0'],
    ['😎','자신감','#57e5dd','M6 13h20M12 21q5 3 8-1','<path fill="#24213c" d="M7 13h8q0 10-8 4zm10 0h8l-1 4q-7 6-7-4"/>'],
    ['😴','졸림','#a1afff','M8 16q2 3 5 0m6 0q3 3 5 0M15 21h2','<path stroke="#fff" stroke-width="2" d="M20 4h6l-6 6h6"/>'],
    ['💗','사랑','#ff639d','M16 28C-12 11 9-2 16 10C23-2 44 11 16 28Z'],
    ['🔥','열정','#ff7838','M16 30Q1 28 6 11L11 15Q17 9 14 2Q30 10 26 23Q24 29 16 30Z','<path fill="#ffe770" d="M16 28Q9 26 16 16Q24 26 16 28"/>'],
    ['⭐','최고','#ffdc48','M16 2L20 11L30 12L23 19L25 29L16 24L7 29L9 19L2 12L12 11Z'],
    ['💎','보석','#55eaff','M2 13L9 5H23L30 13L16 29Z','<path stroke="#176694" stroke-width="1.5" d="M3 13h26M16 6l-6 7 6 15 6-15Z"/>']
];

const icons=new Map();
for(const [index,[symbol,name,color,path,detail='']] of faces.entries()){
    const face=index<8;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 32 32');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',name);
    svg.innerHTML=`<title>${name}</title>
        <g stroke-linejoin="round" stroke-linecap="round" fill="none">
        <path d="${face?'M3 18Q3 8 12 7L16 2L20 7Q29 8 29 18Q29 29 16 29Q3 29 3 18Z':path}" fill="${color}" stroke="#302039" stroke-width="1.7"/>
        ${face?`<path stroke="#302039" stroke-width="2.2" d="${path}"/>`:''}
        ${detail}</g>`;
    icons.set(symbol,svg);
}

export function appendMessage(row,text){
    const fragment=document.createDocumentFragment();
    for(const part of text.split(/([😊😆😉😭😡😮😎😴💗🔥⭐💎]\uFE0F?)/u)){
        if(part)fragment.append(icons.get(part.replace(/\uFE0F$/,''))?.cloneNode(true)??part);
    }
    row.append(fragment);
}

export function setupEmotes(input,toggle,panel){
    function show(open){
        panel.hidden=!open;
        toggle.setAttribute('aria-expanded',String(open));
    }
    toggle.append(icons.get('😊').cloneNode(true));
    toggle.onclick=()=>show(panel.hidden);
    for(const [symbol,icon] of icons){
        const button=document.createElement('button');
        button.type='button';
        button.title=icon.getAttribute('aria-label');
        button.setAttribute('aria-label',button.title);
        button.append(icon);
        button.onclick=()=>{
            if(input.value.length-input.selectionEnd+input.selectionStart+symbol.length<=input.maxLength){
                input.setRangeText(symbol,input.selectionStart,input.selectionEnd,'end');
            }
            show(false);
            input.focus();
        };
        panel.append(button);
    }
    document.addEventListener('pointerdown',event=>{
        if(!panel.hidden&&!panel.contains(event.target)&&!toggle.contains(event.target))show(false);
    });
    toggle.closest('#chat').addEventListener('keydown',event=>{
        if(event.key==='Escape'&&!panel.hidden){show(false);input.focus();}
    });
    return ()=>show(false);
}
