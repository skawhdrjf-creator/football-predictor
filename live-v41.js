'use strict';
const Live41=(()=>{
const playing=new Set(['1H','HT','2H','ET','BT','P','LIVE','INT']),finished=new Set(['FT','AET','PEN','AWD','WO']);
const fmt=(dt,kind)=>Korean.clock(dt,kind);
let entries=[],request=0,detailRev=0,current=null,source='none',loaded='',pending=false,auto=false;
const list=$('liveList'),detail=$('liveDetail'),status=$('liveStatus');
$('liveDate').value=date();
for(const [id,n] of Object.entries(Korean.league)){const o=el('option',n);o.value=id;$('liveLeague').append(o)}
function codeById(id){return Object.keys(ProviderV3.ids).find(k=>ProviderV3.ids[k]===id)}
function fallback(day){source='public';entries=rows.filter(m=>m.date===day&&m.kst!==false&&!['api','fd'].includes(m.source)).map(m=>({public:true,m,league:{id:ProviderV3.ids[m.league],name:names[m.league]},teams:{home:{name:m.home},away:{name:m.away}},fixture:{id:Model.key(m),status:{short:Model.validScore(m.score)?'FT':m.date<date()?'UNKNOWN':'NS'}} ,goals:{home:m.score?.[0]??null,away:m.score?.[1]??null}}));}
function matchesFilter(x){const l=$('liveLeague').value,f=$('liveFilter').value,s=x.fixture.status?.short;const q=$('liveSearch').value.trim().toLowerCase(),fav=$('liveFavorites').getAttribute('aria-pressed')==='true';return(!fav||arr('football:v43:liveFavorites').includes(String(x.fixture.id)))&&(!q||[x.teams.home.name,x.teams.away.name,kt(x.teams.home.name),kt(x.teams.away.name),leagueName(x)].join(' ').toLowerCase().includes(q))&&(l==='all'||String(x.league?.id)===l)&&(f==='all'||f==='playing'&&!x.public&&playing.has(s)||f==='upcoming'&&(s==='NS'||s==='TBD')||f==='finished'&&finished.has(s))}
function scoreText(x){return Number.isInteger(x.goals?.home)&&Number.isInteger(x.goals?.away)?x.goals.home+' : '+x.goals.away:'– : –'}
function timeText(x){return x.public?Korean.matchTime(x.m):x.fixture.status?.short==='TBD'?'시간 미정':fmt(x.fixture,'time')+' KST'}
function leagueName(x){return Korean.leagueName(x.league)}
function paintDates(){const day=$('liveDate').value;const strip=$('dateStrip');strip.replaceChildren();for(let i=-2;i<=2;i++){const d=Korean.shiftDay(day,i);if(!d)continue;const b=el('button',null,'date-chip');b.append(el('small',d===date()?'오늘':'일월화수목금토'[new Date(d+'T12:00:00Z').getUTCDay()]+'요일'),el('strong',d.slice(5).replace('-','.')));b.setAttribute('aria-pressed',String(d===day));b.onclick=()=>{$('liveDate').value=d;refresh()};strip.append(b)}}
function render(){
 paintDates();list.replaceChildren();
 const sel=$('liveLeague'),old=sel.value;const all=el('option','전체 리그');all.value='all';sel.replaceChildren(all);
 const options=new Map(Object.entries(Korean.league));for(const x of entries)if(x.league?.id!=null)options.set(String(x.league.id),leagueName(x));for(const [id,n] of options){const o=el('option',n);o.value=id;sel.append(o)}sel.value=options.has(old)?old:'all';
 const filtered=entries.filter(matchesFilter).sort((a,b)=>(Korean.epoch(a.m?.kickoff||a.fixture)||0)-(Korean.epoch(b.m?.kickoff||b.fixture)||0));
 const totals=el('div',null,'list-summary');totals.append(el('strong',filtered.length+'경기'),el('small','진행 중 '+filtered.filter(x=>!x.public&&playing.has(x.fixture.status?.short)).length+' · 종료 '+filtered.filter(x=>finished.has(x.fixture.status?.short)).length));list.append(totals);
 if(!filtered.length){list.append(el('p','조회된 경기 없음 · 날짜, 검색 또는 공급 범위 확인','muted'));return}
 list.append(el('h3',$('liveDate').value+' ('+'일월화수목금토'[new Date($('liveDate').value+'T12:00:00Z').getUTCDay()]+')','date-divider'));
 const favorites=new Set(arr('football:v43:liveFavorites'));
 for(const [i,x] of filtered.slice(0,200).entries()){const key=String(x.fixture.id),wrap=el('div',null,'match-wrap'),b=el('button',null,'live-match');b.classList.toggle('is-live',!x.public&&playing.has(x.fixture.status?.short));
 const r=el('div',null,'match-meta');r.append(el('small',leagueName(x)+(x.free?' · 지연':'')),stateTag(x.fixture.status?.short,x.fixture.status?.elapsed),el('small',timeText(x)));
 b.append(r,scoreRow(x.teams.home.name,x.teams.away.name,x.teams.home.logo,x.teams.away.logo,scoreText(x)));if(globalThis.Domestic45){const domestic=Domestic45.mini(x.public?x.m:x.free?Free46.toRow(x):null,x.public||x.free?null:x);if(domestic)b.append(domestic)}
 const ht=x.score?.halftime;if(!x.public&&Number.isInteger(ht?.home)&&Number.isInteger(ht?.away))b.append(el('small','전반 '+ht.home+' : '+ht.away,'match-note'));
 b.onclick=()=>show(x);const star=el('button',favorites.has(key)?'★':'☆','star'+(favorites.has(key)?' on':''));star.setAttribute('aria-label','관심 경기 변경');star.setAttribute('aria-pressed',String(favorites.has(key)));star.onclick=()=>{favorites.has(key)?favorites.delete(key):favorites.add(key);put('football:v43:liveFavorites',[...favorites]);render()};Board.index(star,i);wrap.append(b,star);list.append(wrap)}
 if(filtered.length>200)list.append(el('p','처음 200경기만 표시 · 리그 또는 팀 검색으로 좁혀보세요.','muted'));
}
async function refresh(force=false,keep=false){
 const day=$('liveDate').value;if(!day||pending&&keep)return;const token=++request;pending=true;$('liveRefresh').disabled=true;if(!keep){$('live').classList.toggle('detail-open',false);detailRev++;current=null;detail.replaceChildren(el('h2','경기 상세'),el('p','경기를 선택하세요.','muted'))}status.textContent='경기 정보 조회 중…';
 try{
  let data=null,err=null;const free=globalThis.Free46?.active();
  if(ProviderV3.active()&&(ProviderV3.paid()||!free)){try{data=await ProviderV3.schedule(day,force);source='api'}catch(e){err=e}}
  if(token!==request)return;
  if(free&&(data===null||!data.length)){data=await Free46.schedule(day,force);source='fd'}
  if(token!==request)return;
  if(data===null)throw err||Error('API 미인증 · 설정에서 키를 인증하세요.');
  entries=data.filter(x=>fmt(x.fixture,'day')===day);loaded=day;
  if(source==='fd'){auto=false;$('liveAuto').setAttribute('aria-pressed','false');$('liveAuto').disabled=true;$('liveAuto').textContent='무료 지연 점수 · 수동 갱신';status.textContent='Football-data.org · 지연 점수 (실시간 아님) · '+entries.length+'경기'}
  else{ $('liveAuto').disabled=false;$('liveAuto').textContent=auto?'자동 갱신 켜짐 · 2분':'자동 갱신 꺼짐';if(!entries.length){fallback(day);status.textContent='API 해당 날짜 응답 없음 · 공급 범위 또는 경기 없음 · 표시 중인 리그의 공개 기록만 표시';}else status.textContent='API-Football · '+fmt(new Date().toISOString(),'time')+' KST 조회 · '+entries.length+'경기';}
 }catch(e){if(token!==request)return;fallback(day);loaded=day;status.textContent=String(e.message||'API 조회 실패')+' · 표시 중인 리그의 공개 기록으로 대체 (라이브 아님)';}
 finally{if(token===request){pending=false;$('liveRefresh').disabled=false;globalThis.Performance47?.scoreLive(entries);render();if(keep&&current){const latest=entries.find(x=>x.fixture.id===current.fixture.id);if(latest){current=latest;const label=detail.querySelector('.score-number');if(label)label.textContent=scoreText(latest);const tag=detail.querySelector('.detail-meta .state-tag');if(tag){tag.textContent=stateTag(latest.fixture.status?.short,latest.fixture.status?.elapsed).textContent;tag.className=stateTag(latest.fixture.status?.short,latest.fixture.status?.elapsed).className;}}}}}
}
function pitch(box,lineup,title){
 const team=el('div',null,'lineup-card');team.append(el('h3',title+' · '+kt(lineup.team?.name)),el('p',(lineup.formation||'포메이션 미확인')+' / 감독 '+Korean.person(lineup.coach?.name),'muted'));
 const players=(lineup.startXI||[]).map(x=>x.player).filter(x=>x&&x.name);const pitch=el('div',null,'pitch');const groups=new Map();
 for(const p of players){const grid=String(p.grid||'').match(/^(\d+):(\d+)$/);if(grid){const k=Number(grid[1]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({p,position:Number(grid[2])})}}
 if(players.length&&players.length===Array.from(groups.values()).flat().length){for(const [k,ps] of [...groups].sort((a,b)=>a[0]-b[0])){const r=el('div',null,'pitch-row');for(const {p} of ps.sort((a,b)=>a.position-b.position)){const pbox=el('div',null,'pitch-player');pbox.append(el('b',p.number==null?'–':String(p.number)),el('small',Korean.person(p.name)));r.append(pbox)}pitch.append(r)}team.append(pitch)}
 const l=el('div',null,'lineup-list');for(const p of players)l.append(el('div',((p.number??'–')+' · '+({G:'골키퍼',D:'수비',M:'미드필더',F:'공격'}[p.pos]||'포지션 미확인')+' · '+Korean.person(p.name)),'game'));team.append(l);box.append(team)
}
function show(x){
 current=x;const rev=++detailRev;detailHeader($('live'),detail,x.teams.home.name,x.teams.away.name,x.teams.home.logo,x.teams.away.logo,scoreText(x),$('liveDate').value+' · '+timeText(x)+' · '+leagueName(x),stateTag(x.fixture.status?.short,x.fixture.status?.elapsed));
 const candidates=x.public?[x.m]:rows.filter(m=>m.league===codeById(x.league?.id)&&Math.abs(ModelV3.days(m.date,fmt(x.fixture,'day')))<=1&&Korean.same(m.home,x.teams.home.name)&&Korean.same(m.away,x.teams.away.name));const m=candidates.length===1?candidates[0]:null;
 const code=codeById(x.league?.id);
 if(x.free){
  const modelRow=m||Free46.toRow(x);if(modelRow&&code&&Free46.supports(code)){const b=el('button','통계 분석 보기','primary');b.onclick=async()=>{document.querySelector('[data-tab="fixtures"]').click();if(m){showAnalysis(m);renderMatches();return}$('league').value=code;await refreshLeagueForLive();const hit=rows.find(v=>v.fdId===x.fdId);if(hit){showAnalysis(hit);renderMatches()}};detail.append(b)}
  if(globalThis.Report44)Report44.attach(detail,modelRow,m?rows:[],null,()=>rev===detailRev);
  detail.append(el('p','Football-data.org 무료 데이터 · 점수 지연 및 제공 범위 제한. 확정/예상 선발, 선수 통계, 배당은 이 공급원에서 조회하지 않습니다.','muted'));return
 }
 if(m||(!x.public&&ProviderV3.paid()&&code)){const b=el('button','통계 분석 보기','primary');b.onclick=async()=>{
  document.querySelector('[data-tab="fixtures"]').click();
  if(m){showAnalysis(m);renderMatches();return}
  $('league').value=code;await refreshLeagueForLive();
  const hit=rows.find(v=>v.fixtureId===x.fixture.id);
  if(hit){showAnalysis(hit);renderMatches()}else{$('emptyAnalysis').hidden=false;$('emptyAnalysis').textContent='선택 경기의 최신 리그 기록이 충분하지 않습니다. 공급원 조회 상태를 확인하세요.'}
 };detail.append(b)}
 if(!m&&!x.public&&!code)detail.append(el('p','이 대회는 실시간 경기 정보만 제공하며 통계 예측 모델의 지원 리그에는 아직 포함되지 않습니다.','muted'));
 if(globalThis.Report44)Report44.attach(detail,m||null,m?rows:[],x.public?null:x,()=>rev===detailRev);
 if(x.public){detail.append(el('p','리그 현지 시각을 한국 시간으로 환산했습니다. 공개 기록에는 실시간 점수·확정 선발이 없습니다.','muted'));return}
 const official=el('div',null,'lineup-wrap'),pred=el('div',null,'lineup-wrap');detail.append(el('h3','확정 선발 명단'),official,el('h3','예상 선발 명단'),pred);
 const loadOfficial=el('button','공식 선발 조회'),loadPred=el('button','직전 경기 선발 기반 예상 조회');
 official.append(el('p','공급원에서 선발 11명을 제공하는 경우 확인할 수 있습니다.','muted'),loadOfficial);
 pred.append(el('p','직전 경기 선발을 그대로 참고하는 단순 예상입니다. 이적·부상·감독 변경을 반영하지 않으며 공식 선발이 아닙니다.','muted'),loadPred);
 loadOfficial.onclick=async()=>{loadOfficial.disabled=true;official.append(el('p','공급원 확인 중…','muted'));try{const r=await ProviderV3.confirmed(x.fixture.id,true);if(rev!==detailRev)return;official.replaceChildren(loadOfficial);const valid=r.filter(y=>Array.isArray(y.startXI)&&y.startXI.length===11);if(!valid.length)official.append(el('p','확정 선발 미제공 · 경기 직전 재조회 가능','muted'));for(const y of valid)pitch(official,y,'공식 공급 선발');if(valid.length===1)official.append(el('p','한 팀만 확인됨 · 상대 선발 미제공','muted'))}catch(e){if(rev===detailRev){official.replaceChildren(loadOfficial,el('p',String(e.message||'조회 실패'),'error'))}}finally{loadOfficial.disabled=false}};
 loadPred.onclick=async()=>{loadPred.disabled=true;pred.append(el('p','직전 경기 확인 중…','muted'));try{const r=await ProviderV3.expected(x);if(rev!==detailRev)return;pred.replaceChildren(loadPred,el('p','실제 이전 경기 명단 기반 · 공식 확정 아님','muted'));if(!r.some(z=>z.lineup))pred.append(el('p','직전 선발 11명 데이터 부족 · 예상 불가','muted'));for(const y of r){if(y.lineup)pitch(pred,y.lineup,'예상 · '+fmt(y.date,'day')+' 경기 기준');else if(y.error)pred.append(el('p',(y.side==='home'?'홈':'원정')+' · '+y.error,'muted'))}}catch(e){if(rev===detailRev)pred.replaceChildren(loadPred,el('p','조회 실패','error'))}finally{loadPred.disabled=false}};
 const dataBox=el('div',null,'lineup-wrap'),loadData=el('button','경기 통계 · 주요 이벤트 · 결장자 조회');
 detail.append(el('h3','경기 세부 기록'),dataBox);dataBox.append(el('p','실제 공급원 기록만 표시합니다. 경기 전에는 통계와 이벤트가 미제공될 수 있습니다.','muted'),loadData);
 loadData.onclick=async()=>{
  loadData.disabled=true;dataBox.append(el('p','공급원 조회 중…','muted'));
  try{const result=await ProviderV3.details(x.fixture.id,true);if(rev!==detailRev)return;dataBox.replaceChildren(loadData);renderDetails(dataBox,x,result)}catch{if(rev===detailRev)dataBox.replaceChildren(loadData,el('p','세부 기록 조회 실패','error'))}finally{loadData.disabled=false}
 };
 if(innerWidth<=1050)detail.scrollIntoView({behavior:'smooth',block:'start'});
}
function renderDetails(box,x,result){
 const get=i=>result[i]?.status==='fulfilled'?result[i].value:null;
 const stats=get(0),events=get(1),injuries=get(2);
 box.append(el('h3','팀별 경기 통계'));
 const home=stats?.find(t=>t.team?.id===x.teams.home.id),away=stats?.find(t=>t.team?.id===x.teams.away.id);
 const wanted={'Ball Possession':'점유율','Total Shots':'전체 슈팅','Shots on Goal':'유효 슈팅','Corner Kicks':'코너킥','Fouls':'파울','Yellow Cards':'경고','Red Cards':'퇴장','expected_goals':'기대 득점 (xG)','Total passes':'전체 패스','Passes %':'패스 성공률'};
 const val=(team,k)=>team?.statistics?.find(s=>s.type.toLowerCase()===k.toLowerCase())?.value;
 let n=0;
 for(const [k,label] of Object.entries(wanted)){const h=val(home,k),a=val(away,k);if(h==null&&a==null)continue;n++;const row=el('div',null,'compare-row');row.append(el('strong',String(h??'—')),el('small',label),el('strong',String(a??'—')));box.append(row);
  const hn=typeof h==='number'?h:typeof h==='string'?Number(h.replace('%','')):NaN,an=typeof a==='number'?a:typeof a==='string'?Number(a.replace('%','')):NaN;if(Number.isFinite(hn)&&Number.isFinite(an)&&hn>=0&&an>=0&&hn+an>0){const strip=el('div',null,'prob-strip');const left=el('span',null,'prob-seg seg0'),right=el('span',null,'prob-seg seg2');left.style.width=pct(hn/(hn+an));right.style.width=pct(an/(hn+an));strip.append(left,right);box.append(strip)}
 }
 if(!n)box.append(el('p',stats?'공급원 통계 미제공':'통계 조회 실패','muted'));
 box.append(el('h3','주요 경기 이벤트'));
 const types={Goal:'득점',Card:'카드',subst:'교체',Var:'VAR',VAR:'VAR'};
 for(const e of (events||[]).slice(0,100)){const time=Number.isFinite(e.time?.elapsed)?e.time.elapsed+(e.time.extra?'+'+e.time.extra:'')+'분':'시각 미확인';box.append(el('p',time+' · '+(types[e.type]||e.type||'이벤트')+' · '+kt(e.team?.name)+' · '+Korean.person(e.player?.name)+(e.detail?' ('+Korean.term(e.detail)+')':''),'game'))}
 if(!events?.length)box.append(el('p',events?'이벤트 미제공':'이벤트 조회 실패','muted'));
 box.append(el('h3','부상 · 결장자'));
 for(const e of (injuries||[]).slice(0,100))box.append(el('p',kt(e.team?.name)+' · '+Korean.person(e.player?.name)+' · '+Korean.term(e.player?.reason||e.player?.type||'사유 미확인'),'game'));
 if(!injuries?.length)box.append(el('p',injuries?'공급원 등록 정보 없음 (결장자 없음으로 단정할 수 없음)':'결장자 조회 실패','muted'));
}
function formGraph(box,p,m){
 const section=el('div',null,'form-graph');section.append(el('h3','최근 경기 득점·실점 그래프'),el('p','최근 5경기 · 왼쪽부터 과거 → 최근','muted'));
 for(const [name,f] of [[m.home,p.home],[m.away,p.away]]){section.append(el('strong',kt(name)));const graph=el('div',null,'mini-chart');const games=[...f.games].reverse();const vals=games.map(g=>g.score.split(':').map(Number));const max=Math.max(1,...vals.flat());games.forEach((g,i)=>{const col=el('div',null,'mini-chart-col'),bars=el('div',null,'mini-chart-bars');vals[i].forEach((n,j)=>{const bar=el('div',String(n),'mini-bar '+(j?'conceded':'scored'));bar.style.height=(15+85*n/max)+'%';bar.title=(j?'실점 ':'득점 ')+n;bars.append(bar)});col.append(bars,el('small',g.date.slice(5)));graph.append(col)});section.append(graph)}
 const legend=el('div',null,'row');const g=el('small','● 득점');g.style.color='#56e0a4';const a=el('small','● 실점');a.style.color='#81b7fd';legend.append(g,a);section.append(legend);box.append(section)
}
function shift(n){const d=new Date($('liveDate').value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);$('liveDate').value=d.toISOString().slice(0,10);refresh()}
$('prevDay').onclick=()=>shift(-1);$('nextDay').onclick=()=>shift(1);$('todayLive').onclick=()=>{$('liveDate').value=date();refresh()};$('liveDate').onchange=()=>refresh();$('liveLeague').onchange=render;$('liveFilter').onchange=render;$('liveSearch').oninput=render;$('liveFavorites').onclick=()=>{const b=$('liveFavorites'),v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(v));b.textContent=v?'★ 관심':'☆ 관심';render()};$('liveRefresh').onclick=()=>refresh(true);
$('liveAuto').onclick=()=>{auto=!auto;$('liveAuto').setAttribute('aria-pressed',String(auto));$('liveAuto').textContent=auto?'자동 갱신 켜짐 · 2분':'자동 갱신 꺼짐';if(auto&&$('liveDate').value===date()&&ProviderV3.active())refresh(false,true)};
setInterval(()=>{if(auto&&!document.hidden&&!$('live').hidden&&$('liveDate').value===date()&&ProviderV3.active()&&entries.some(x=>!x.public&&(playing.has(x.fixture.status?.short)||x.fixture.status?.short==='NS'&&Math.abs(Korean.epoch(x.fixture)-Date.now())<30*60000)))refresh(true,true)},120000);
function reset(){$('liveAuto').disabled=false;$('liveAuto').textContent=auto?'자동 갱신 켜짐 · 2분':'자동 갱신 꺼짐';$('live').classList.toggle('detail-open',false);request++;detailRev++;loaded='';pending=false;entries=[];current=null;list.replaceChildren();detail.replaceChildren(el('h2','경기 상세'));status.textContent='날짜별 경기 조회 대기';$('liveRefresh').disabled=false}
return {syncPublic(){if(source==='public'&&loaded&&!pending){fallback(loaded);render();status.textContent='공개 기록 · '+entries.length+'경기 · 실시간 아님'}},open(){if(loaded!==$('liveDate').value)refresh();else render()},goToDate(d){$('liveDate').value=d;loaded=''},reset,formGraph,redraw:render};
})();globalThis.Live41=Live41;
