'use strict';
const V4=(()=>{
 const stat=(label,value)=>{const d=el('div',null,'stat');d.append(el('small',label),el('b',value));return d};
 function overview(){
  const d=date(),completed=rows.filter(x=>x.date<d&&Model.validScore(x.score)),upcoming=rows.filter(x=>x.date>=d&&!Model.validScore(x.score));
  $('overview').replaceChildren(stat(allMode()?'전체 리그 일정':'선택 리그 일정',String(rows.length)),stat('예정 경기',String(upcoming.length)),stat('종료 경기',String(completed.length)),stat('관심 경기',String(arr('football:v4:favorites').length)));
 }
 function distribution(box,p){
  const d=AnalyticsV4.distribution(p.lh,p.la),section=el('details');section.open=true;section.append(el('summary','득점 분포 · 상세 확률'));
  const metrics=el('div',null,'metrics');metrics.append(stat('양팀 득점',pct(d.btts)),stat('홈 무실점',pct(d.homeClean)),stat('원정 무실점',pct(d.awayClean)),stat('예상 총득점',(p.lh+p.la).toFixed(2)));section.append(metrics);
  section.append(el('h3','총득점 확률'),el('p','독립 포아송 모델 추정 · 실제 결과가 아닙니다.','muted'));
  const bars=el('div',null,'bars');for(let i=0;i<=6;i++){const v=i===6?d.totals.slice(6).reduce((a,b)=>a+b,0):d.totals[i],row=el('div',null,'bar-row'),track=el('div',null,'track'),fill=el('i');fill.style.width=pct(v);track.append(fill);row.append(el('span',i===6?'6+골':i+'골'),track,el('strong',pct(v)));bars.append(row)}section.append(bars);
  section.append(el('h3','스코어 확률 지도'),el('p','세로 홈 득점 · 가로 원정 득점 (0~5골) · 범위 밖도 계산됨','muted'));
  const heat=el('div',null,'heatmap'),map=new Map(d.scores.map(x=>[x.h+':'+x.a,x.p]));heat.append(el('span','홈 / 원정'));for(let j=0;j<=5;j++)heat.append(el('span',String(j)));
  for(let i=0;i<=5;i++){heat.append(el('span',String(i)));for(let j=0;j<=5;j++){const v=map.get(i+':'+j),cell=el('span',(v*100).toFixed(1));cell.style.background='rgba(52,202,142,'+(0.04+0.7*v/d.scores[0].p)+')';cell.title=i+':'+j+' '+pct(v);heat.append(cell)}}section.append(heat,el('p','상위 스코어: '+d.scores.slice(0,5).map(x=>x.h+':'+x.a+' '+pct(x.p)).join(' · '),'muted'));box.append(section);
 }
 function activeSeason(){
  const sel=$('tableSeason'),old=sel.value,seasons=seasonPaths(scopeCode());sel.replaceChildren();for(const s of seasons){const o=el('option',s);o.value=s;sel.append(o)}if(seasons.includes(old))sel.value=old;
 }
 function standings(){const rows=leagueRows();
  const s=$('tableSeason').value||seasonPaths(scopeCode())[0],y=Number(s.slice(0,4)),cal=s.length===4,from=y+(cal?'-01-01':'-07-01'),to=(y+1)+(cal?'-01-01':'-07-01'),d=date(),box=$('standingsTable'),table=AnalyticsV4.table(rows,from,to<d?to:d);
  $('standingsTitle').textContent=names[scopeCode()]+' '+s;box.replaceChildren();if(!table.length){box.append(el('p','확인된 종료 경기 없음','muted'));return}
  const t=el('table'),thead=el('thead'),tr=el('tr');for(const h of ['순위','팀','경기','승','무','패','득','실','차','승점'])tr.append(el('th',h));thead.append(tr);t.append(thead);const body=el('tbody');table.forEach((r,i)=>{const tr=el('tr');for(const v of [i+1,kt(r.team),r.n,r.w,r.d,r.l,r.gf,r.ga,r.gf-r.ga,r.pts])tr.append(el('td',String(v)));body.append(tr)});t.append(body);box.append(t,el('p','공급 경기 기록 기반 재계산 · 승점 차감·공식 타이브레이커·누락 경기 미반영.','muted'))
 }
 function teamOptions(){const rows=leagueRows();
  const teams=[...new Set(rows.flatMap(m=>[m.home,m.away]))].sort((a,b)=>a.localeCompare(b));for(const id of ['teamA','teamB']){const s=$(id),old=s.value;s.replaceChildren();for(const t of teams){const o=el('option',kt(t));o.value=t;s.append(o)}if(teams.includes(old))s.value=old;else if(id==='teamB'&&teams.length>1)s.selectedIndex=1}
 }
 function teamCompare(){const rows=leagueRows();
  const a=$('teamA').value,b=$('teamB').value,n=Number($('compareWindow').value),box=$('teamCompare');box.replaceChildren();if(!a||!b||a===b){box.append(el('p','서로 다른 두 팀을 선택하세요.','muted'));return}
  const A=AnalyticsV4.summary(rows,a,n,date()),B=AnalyticsV4.summary(rows,b,n,date());const header=el('div',null,'compare-row');header.append(el('strong',kt(a)),el('small','비교'),el('strong',kt(b)));box.append(header);
  const avg=(r,k)=>r.n?(r[k]/r.n).toFixed(2):'—';for(const [label,va,vb] of [['경기수',A.n,B.n],['폼',A.form.join(' '),B.form.join(' ')],['승률',A.n?pct(A.w/A.n):'—',B.n?pct(B.w/B.n):'—'],['경기당 득점',avg(A,'gf'),avg(B,'gf')],['경기당 실점',avg(A,'ga'),avg(B,'ga')],['무실점 경기',A.cs,B.cs],['양팀 득점',A.n?pct(A.btts/A.n):'—',B.n?pct(B.btts/B.n):'—']]){const r=el('div',null,'compare-row');r.append(el('strong',String(va)),el('small',label),el('strong',String(vb)));box.append(r)}
  box.append(el('h3','최근 맞대결'));const h=rows.filter(m=>m.date<date()&&Model.validScore(m.score)&&((m.home===a&&m.away===b)||(m.home===b&&m.away===a))).slice(-5).reverse();for(const m of h)box.append(el('p',m.date+' · '+kt(m.home)+' '+m.score.join(':')+' '+kt(m.away),'game'));if(!h.length)box.append(el('p','확인된 맞대결 없음','muted'));
 }
 function calibration(box){const rows=leagueRows();
  const completed=rows.filter(m=>m.date<date()&&Model.validScore(m.score)).slice(-100);const buckets=[{min:0,max:.4},{min:.4,max:.5},{min:.5,max:.6},{min:.6,max:.7},{min:.7,max:1.01}].map(b=>({...b,n:0,sum:0,hit:0}));
  for(const m of completed){const p=ModelV3.predict(rows,m);if(!p)continue;const v=Math.max(...p.p),b=buckets.find(b=>v>=b.min&&v<b.max);if(!b)continue;b.n++;b.sum+=v;b.hit+=Model.top(p.p)===Model.outcome(m.score)}
  box.append(el('h3','확률 보정 점검'),el('p','동일 과거 표본의 최고 예측 확률과 실제 적중 비율 비교 · 표본 부족 구간은 해석 주의','muted'));
  const wrap=el('div',null,'table-scroll'),t=el('table'),header=el('tr');for(const s of ['확률 구간','경기수','평균 확률','실제 일치율'])header.append(el('th',s));t.append(header);for(const b of buckets){const tr=el('tr');for(const v of [Math.round(b.min*100)+'–'+Math.min(100,Math.round(b.max*100))+'%',b.n,b.n?pct(b.sum/b.n):'–',b.n?pct(b.hit/b.n):'–'])tr.append(el('td',String(v)));t.append(tr)}wrap.append(t);box.append(wrap);
 }
 function refresh(){overview();activeSeason();teamOptions();standings();teamCompare()}
 return {overview,distribution,refresh,standings,teamCompare,calibration};
})();globalThis.V4=V4;
$('todayLabel').textContent=date()+' · 한국 시간 기준';
$('teamSearch').oninput=renderMatches;$('favoritesOnly').onclick=()=>{const b=$('favoritesOnly'),v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(v));b.textContent=v?'★ 관심':'☆ 관심';renderMatches()};
$('tableSeason').onchange=V4.standings;for(const id of ['teamA','teamB','compareWindow'])$(id).onchange=V4.teamCompare;
$('recordSearch').oninput=renderRecords;$('recordFilter').onchange=renderRecords;
$('csvExport').onclick=()=>{const cell=x=>{let s=String(x??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const data=[['날짜','리그','홈','원정','홈승','무','원정승','예상 득점 홈','예상 득점 원정','실제 스코어','저장 시각']];for(const r of arr('football:v2:records'))if(r.match&&r.pred)data.push([r.match.date,r.match.league,r.match.home,r.match.away,...r.pred.p,r.pred.lh,r.pred.la,r.actual?.join(':'),r.savedAt]);const u=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=u;a.download='football-records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
const theme=get('football:v4:theme','light');document.documentElement.dataset.theme=theme==='light'?'light':'dark';$('themeToggle').onclick=()=>{const t=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=t;put('football:v4:theme',t)};
function net(){ $('networkStatus').textContent=navigator.onLine?'● 온라인':'○ 오프라인';$('settingsInfo').textContent='연결 상태: '+(navigator.onLine?'온라인':'오프라인')+' · 기기 내부 저장 방식 · 소스 버전 5.1.0'}window.addEventListener('online',net);window.addEventListener('offline',net);net();
let promptEvent;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;$('installApp').hidden=false});$('installApp').onclick=async()=>{if(!promptEvent)return;await promptEvent.prompt();promptEvent=null;$('installApp').hidden=true};
V4.refresh();
