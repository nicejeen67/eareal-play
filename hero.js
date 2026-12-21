// Growth tracks configureStage's +11% enemy health and increasing hit damage.
const profiles={
    assault:{hp:105,attack:24,defense:6,magic:20,mp:80,regen:5,
        spell:'청뢰탄',special:'청뢰 질주',color:'#69dfff',
        q:'번개로 적을 맞히고 2초간 감속',r:'적에게 돌진해 발차기와 쌍검으로 3연타 후 복귀'},
    defense:{hp:125,attack:21,defense:15,magic:18,mp:75,regen:5,
        spell:'황동 방벽',special:'황동 포성',color:'#ffbd59',
        q:'6초 동안 마법력만큼 피해를 흡수',r:'가까운 적을 주먹으로 밀어낸 뒤 어깨포 발사'},
    control:{hp:100,attack:20,defense:8,magic:27,mp:105,regen:7,
        spell:'수정 감옥',special:'지하 기습',color:'#c49aff',
        q:'수정으로 공격하고 1.5초간 행동 봉쇄',r:'가장 먼 적 옆으로 지하 이동해 솟아오르며 공격'},
    rapid:{hp:95,attack:23,defense:5,magic:23,mp:90,regen:6,
        spell:'별빛 창',special:'비행 강습',color:'#fff1a3',
        q:'먼 적에게 별빛 창을 던져 공격',r:'19초간 비행하며 사거리 안에 적이 있으면 3연타'},
    support:{hp:100,attack:19,defense:7,magic:28,mp:115,regen:8,
        spell:'생명 인장',special:'순간이동',color:'#78ffc0',
        q:'자신의 체력을 마법력만큼 회복하고 화상·감속 해제',r:'같은 구역의 가까운 바닥을 클릭해 이동하고 체력 30% 회복 · 단계별 기본 3회'}
};
export function heroStats(role,stage){
    const p=profiles[role],tier=stage-1;
    return {...p,...(role==='rapid'&&stage<4?{special:'활 3연사',r:'활 장착 여부와 관계없이 화살을 연속 3발 발사'}:{}),
        hp:p.hp+9*tier,mp:p.mp+6*tier,defense:p.defense+tier,
        attack:Math.round(p.attack*(1+.095*tier)),magic:Math.round(p.magic*(1+.11*tier)),
        regen:p.regen+Math.floor(tier/3)};
}
export const abilities={
    spell:{cost:20,seconds:4,key:'Q',info:'q'},
    special:{cost:40,seconds:10,key:'R',info:'r'}
};
export function castRange(role,slot){
    if(role==='support'||(role==='defense'&&slot==='spell'))return 0;
    if(slot==='spell')return role==='rapid'?360:265;
    return {assault:210,defense:115,control:250,rapid:290}[role];
}
