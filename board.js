'use strict';
const Board=(()=>{
 let mode='승무패',limit=80,signature='';
 const cache=new WeakMap();
 function prediction(m,history){
  if(m.score||m.liveScore||m.apiStatus&&m.apiStatus!=='NS')return null;
  const prev=cache.get(m);
  if(prev&&prev.day===date()&&prev.data===rows)return prev.p;
  const p=ModelV3.predict(history,m);cache.set(m,{day:date(),data:rows,p});return p
 }
 function controls(box,items,key,history){
  if(key!==signature){signature=key;limit=80}
  const bar=el('div',null,'markets');
  for(const label of ['승무패','무승부','언더오버','최근 전적','국내 배당','간단히']){
   const b=el('button',label);b.setAttribute('aria-pressed',String(mode===label));
   b.onclick=()=>{mode=label;limit=80;renderMatches()};bar.append(b)
  }
  box.append(bar,el('small',items.length+'경기 · 왼쪽은 목록 순번'+(mode==='최근 전적'?' · 오른쪽이 최신':'') ,'board-note'));
  if(mode!=='무승부')return items.slice(0,limit);
  if($('period').value==='past'){
   box.append(el('small','종료 경기 · 무승부 결과는 점수로 표시합니다.','board-note'));
   return items.slice(0,limit)
  }
  box.append(el('small','날짜별 무승부 확률순 · 접전 표시 기준은 무 26.5% 이상, 홈·원정 승률 차이 8%p 이내입니다.','board-note'));
  let end=Math.min(limit,items.length);
  while(end<items.length&&items[end].date===items[end-1].date)end++;
  const list=items.slice(0,end).map(m=>({m,v:prediction(m,history(m.league))?.p[1]??-1}));
  return list.sort((a,b)=>a.m.date.localeCompare(b.m.date)||b.v-a.v).slice(0,limit).map(x=>x.m)
 }
 function more(box,count){
  if(count<=limit)return;
  const b=el('button','다음 '+Math.min(count-limit,80)+'경기 더 보기');b.onclick=()=>{limit+=80;renderMatches()};box.append(b)
 }
 function index(star,i){star.append(el('small',String(i+1).padStart(3,'0')))}
 function form(m,history){
  const line=el('div',null,'form48');
  for(const name of [m.home,m.away]){
   const side=el('span');const games=history.filter(g=>g.date<m.date&&Model.validScore(g.score)&&(g.home===name||g.away===name)).slice(-5);
   for(const g of games){
    const diff=(g.score[0]-g.score[1])*(g.home===name?1:-1);
    const chip=el('b',diff>0?'승':diff<0?'패':'무',diff>0?'won':diff<0?'lost':'drawn');
    chip.title=g.date+' '+kt(g.home)+' '+g.score.join(':')+' '+kt(g.away);side.append(chip)
   }
   if(!games.length)side.append(el('small','기록 없음'));line.append(side)
  }
  return line
 }
 function info(b,m,s,history){
  if(mode==='간단히')return;
  if(mode==='최근 전적'){b.append(form(m,history));return}
  const odds=Domestic45.mini(m,null);
  if(odds)b.append(odds);
  if(mode==='국내 배당'){if(!odds)b.append(el('small','미입력 · 경기 상세에서 입력','match-note'));return}
  if(m.score||s!=='NS')return;
  const p=prediction(m,history);
  if(!p){b.append(el('small','예측 자료 부족','match-note'));return}
  const candidate=ModelV3.drawCandidate(p);
  const winner=['홈승','무승부','원정승'][Model.top(p.p)];
  if(mode==='무승부'){
   const tie=ModelV3.tieScore(p),line=el('div',null,'tie51');
   line.append(el('strong','무승부 '+pct(p.p[1])),el('span',tie.score+' · '+pct(tie.prob)),el('small',winner+' 우세'));
   b.append(line,el('small',(candidate?'접전 · ':'')+'홈승 '+pct(p.p[0])+' · 원정승 '+pct(p.p[2])+' · 동점 중 최빈 점수 표시','match-note'));
   if([p.context.home,p.context.away].some(x=>!x.lastDate||ModelV3.days(m.date,x.lastDate)>14))b.append(el('small','최근 기록 공백 · 참고용','match-note'));
   return
  }
  const strip=el('div',null,'line48'),total=mode==='언더오버';
  strip.append(el('small',total?'2.5골':'예측'));
  const values=total?[p.under,p.over]:p.p;
  values.forEach((v,i)=>{
   const cell=el('span',null,v===Math.max(...values)?'fav48':!total&&i===1&&candidate?'candidate51':'');
   cell.append(el('small',(total?['언더','오버']:['승','무','패'])[i]),el('b',pct(v)));strip.append(cell)
  });b.append(strip);
  if(!total){
   const tied=p.best[0]===p.best[1];
   const info=el('div',null,'reason51');
   info.append(el('small',winner+' 우세'),el('small','최빈 점수 '+p.best.join(' : ')+(tied?' 동점':'')));
   if(candidate)info.append(el('strong','무승부 후보'));
   b.append(info)
  }
 }
 function menu(box){
  const bar=el('div',null,'jump48');box.append(bar);
  if(typeof MutationObserver==='undefined')return;
  const update=()=>{
   const targets=[...box.querySelectorAll('h3,.report-domestic:not(:empty),.form-graph,summary')];
   const links=[];
   for(const [name,re] of [['예측',/승무패 · 예상/],['배당',/국내 배당|공급 배당/],['선발',/예상 · 이전|확정 선발|이전 선발/],['날씨',/날씨 · 원정/],['전력',/전력 비교/],['순위',/리그 순위/],['맞대결',/맞대결/],['전적',/· 최근 경기/],['일정',/향후 경기/],['그래프',/득점·실점 그래프/],['통계',/경기 세부 기록/]]){
    const node=(name==='선발'&&targets.find(n=>n.textContent==='예상 · 이전 · 확정 선발'))||targets.find(n=>re.test(n.classList.contains('report-domestic')?'국내 배당':n.textContent));
    if(!node)continue;
    const link=el('button',name);link.onclick=()=>{node.scrollIntoView({block:'start'});for(const btn of bar.children)btn.setAttribute('aria-pressed',String(btn===link))};links.push(link)
   }
   bar.replaceChildren(...links)
  };
  const obs=new MutationObserver(records=>{
   if(!bar.isConnected){obs.disconnect();return}
   if(records.some(r=>!bar.contains(r.target)))update()
  });obs.observe(box,{childList:true,subtree:true});queueMicrotask(update)
 }
 return {controls,index,info,more,menu,form}
})();
