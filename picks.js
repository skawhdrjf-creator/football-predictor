'use strict';
const Picks=(()=>{
 let total=false,expires=Infinity;
 function rank(matches,history,now,totals,predict=ModelV3.predict){
  const picks=[];let eligible=0,fresh=0;
  for(const m of matches){
   const t=Date.parse(m.kickoff);
   if(!Number.isFinite(t)||t<=now||t>now+7*86400000||m.score||m.liveScore||(m.apiStatus&&m.apiStatus!=='NS'))continue;
   eligible++;
   const p=predict(history(m.league),m);
   if(!p||![p.context.home,p.context.away].every(x=>x.windows[0].n>=5&&x.lastDate&&ModelV3.days(Korean.clock(new Date(now).toISOString()),x.lastDate)<=14))continue;
   fresh++;
   if(totals==='draw'){
    const prob=p.p[1];
    if(Number.isFinite(prob)&&prob>0&&prob<=1)picks.push({m,p,prob,label:'무승부',t});
    continue
   }
   const values=totals?[p.under,p.over]:p.p,prob=Math.max(...values);
   if(!Number.isFinite(prob)||prob<(totals ? 0.60 : 0.55))continue;
   const label=(totals?['2.5 언더','2.5 오버']:['홈승','무승부','원정승'])[values.indexOf(prob)];
   picks.push({m,p,prob,label,t})
  }
  picks.sort((a,b)=>b.prob-a.prob||a.t-b.t);
  return {list:picks.slice(0,3),eligible,fresh}
 }
 function draw(matches,history){
  const root=$('picks');root.replaceChildren();expires=Infinity;
  root.hidden=busy||$('period').value==='past'||!matches.length;
  if(root.hidden)return;
  const head=el('div',null,'pick-head');head.append(el('strong','추천픽'));
  for(const [i,label] of ['승무패','무승부','언더오버'].entries()){
   const mode=[false,'draw',true][i],btn=el('button',label);btn.setAttribute('aria-pressed',String(total===mode));btn.onclick=()=>{total=mode;renderMatches()};head.append(btn)
  }
  root.append(head);
  const {list,eligible,fresh}=rank(matches,history,Date.now(),total);
  if(total==='draw'&&list.length)root.append(el('p','무승부 확률순 · 가장 유력한 결과는 다를 수 있습니다.','muted'));
  if(!list.length)root.append(el('p',!eligible?'7일 이내에 시작 시각이 확인된 예정 경기가 없습니다.':!fresh?'두 팀의 최근 기록이 부족해 추천을 보류합니다.':'모델 확률이 기준을 넘는 경기가 없습니다.','muted'));
  for(const {m,p,prob,label,t} of list){
   expires=Math.min(expires,t);
   const b=el('button',null,'pick-row'),line=el('div',null,'pick-title');
   line.append(el('strong',kt(m.home)+' – '+kt(m.away)),el('b',label+' '+pct(prob)));
   b.append(el('small',Korean.dayLabel(m.date)+' '+Korean.matchTime(m)+' · '+names[m.league]),line,
    el('small',total==='draw'?'홈승 '+pct(p.p[0])+' · 원정승 '+pct(p.p[2])+' · '+(prob===Math.max(...p.p)?'무승부 최상위':p.p[0]>p.p[2]?'홈승 우세':p.p[0]<p.p[2]?'원정승 우세':'홈·원정 동률'):total?'예상 합계 '+(p.lh+p.la).toFixed(2)+'골 · 기준 2.5골':'예상 득점 '+p.lh.toFixed(2)+' : '+p.la.toFixed(2)+' · 최빈 스코어 '+p.best.join(' : ')));
   b.onclick=()=>{if(t>Date.now())showAnalysis(m);renderMatches()};root.append(b)
  }
  const note=el('details');note.append(el('summary','선정 기준 · 모델 추정치'),el('p','앞으로 7일 이내 경기 중 양 팀 모두 리그 기록 5경기 이상, 최근 14일 내 결과가 있는 경우만 비교합니다. 승무패 55% 이상, 언더오버 60% 이상입니다. 무승부는 하한 없이 무승부 확률로만 정렬합니다. 항목별 최대 3경기입니다. 임의로 정한 표시 기준이며 실제 적중률이나 수익을 보장하지 않습니다. 배당과 선발 명단은 반영하지 않습니다.','muted'));root.append(note)
 }
 const expire=()=>{if(!document.hidden&&Date.now()>=expires)renderMatches()};
 setInterval(expire,15000);document.addEventListener?.('visibilitychange',expire);
 return {rank,draw}
})();
