'use strict';
const Board=(()=>{
 let mode='승무패',limit=80,signature='';
 function controls(box,items,key){
  if(key!==signature){signature=key;limit=80}
  const bar=el('div',null,'markets');
  for(const label of ['승무패','언더오버','최근 전적','국내 배당','간단히']){
   const b=el('button',label);b.setAttribute('aria-pressed',String(mode===label));
   b.onclick=()=>{mode=label;renderMatches()};bar.append(b)
  }
  box.append(bar,el('small',items.length+'경기 · 왼쪽은 목록 순번'+(mode==='최근 전적'?' · 오른쪽이 최신':'') ,'board-note'));
  return items.slice(0,limit)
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
  const p=ModelV3.predict(history,m);
  if(!p){b.append(el('small','예측 자료 부족','match-note'));return}
  const strip=el('div',null,'line48'),total=mode==='언더오버';
  strip.append(el('small',total?'2.5골':'예측'));
  const values=total?[p.under,p.over]:p.p;
  values.forEach((v,i)=>{
   const cell=el('span',null,v===Math.max(...values)?'fav48':'');
   cell.append(el('small',(total?['언더','오버']:['승','무','패'])[i]),el('b',pct(v)));strip.append(cell)
  });b.append(strip)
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
