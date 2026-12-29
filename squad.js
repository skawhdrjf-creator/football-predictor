'use strict';
const Squad=(()=>{
 function past(box,name,frames,confirmed,predicted){
  const pane=el('div',null,'squad-panel');pane.append(el('strong',kt(name)));
  if(confirmed||predicted){
   const xi=confirmed||predicted;
   pane.append(el('div',(confirmed?'확정 선발':'예상 선발')+' · '+(xi.formation||'포메이션 미확인'),'squad-tag'));
   const players=el('div',null,'squad-list');
   for(const x of xi.startXI){
    const p=x.player;players.append(el('span',({G:'골키퍼',D:'수비',M:'중원',F:'공격'}[p.pos]||'선수')+' · '+Korean.person(p.name)+(x.starts?' ('+x.starts+'회)':'')))
   }
   pane.append(players)
  }else pane.append(el('p','선발 명단 미제공 또는 추정 자료 부족','muted'));
  for(const f of frames){
   const d=el('details');d.append(el('summary',f.date+' · 이전 선발 11명'),el('p',f.players.map(Korean.person).join(' · '),'muted'));pane.append(d)
  }
  box.append(pane)
 }
 function mount(box,item,isCurrent,pitch){
  const root=el('div',null,'lineup-wrap'),load=el('button','최근 3경기 선발 비교 조회'),data=el('div');
  root.append(el('h3','예상 · 이전 · 확정 선발'),el('p','최대 10회 API 요청 · 45일 이내 선발에 최근 순으로 4·3·2점을 부여하고 직전 확인 포지션별 인원을 유지합니다. 결장 확정으로 등록된 선수는 예상에서 제외합니다. 이적 및 전술 변화는 미반영입니다.','muted'),load,data);box.append(root);
  load.onclick=async()=>{
   load.disabled=true;data.replaceChildren(el('p','선발 비교 중…'));
   try{
    const r=await ProviderV3.expected(item);if(!isCurrent())return;
    data.replaceChildren();
    if(!r.length)data.append(el('p','킥오프 시각 또는 선발 자료 미확인'));
    for(const x of r){
     const name=item.teams[x.side].name;
     if(x.error){data.append(el('p',kt(name)+' · '+x.error,'error'));continue}
     const frames=x.frames.map(f=>({date:Korean.clock(f.date),players:f.lineup.startXI.map(x=>x.player.name)}));
     past(data,name,frames,x.confirmed,x.lineup);
     if(x.lineup)data.append(el('small','최근 확인 '+x.n+'경기 · 괄호는 선발 횟수 · 공식 명단 아님'));
     if(!x.injuryKnown)data.append(el('p','결장 정보 확인 불가','muted'));
     if(x.missing.length)data.append(el('p','등록 결장 · '+x.missing.map(y=>Korean.person(y.player.name)).join(', '),'error'));
     if(pitch&&(x.confirmed||x.lineup))pitch(data,x.confirmed||x.lineup,x.confirmed?'확정':'예상')
    }
   }catch{if(isCurrent())data.replaceChildren(el('p','선발 조회 실패 · API 연결 및 한도 확인','error'))}
   finally{load.disabled=false}
  }
 }
 return {past,mount}
})();
