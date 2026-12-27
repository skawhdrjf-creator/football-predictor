'use strict';
const Report44=(()=>{
const same=(a,b)=>a===b||Korean.same(a,b);
const valid=x=>Model.validScore(x);
const pteam=x=>Korean.person(x);
const txt=x=>x===null||x===undefined||x===''?'—':String(x);
const result=(gf,ga)=>gf>ga?'승':gf===ga?'무':'패';
const label=(n)=>n==='승'?'win':n==='무'?'draw':n==='패'?'loss':'';
function table(head,items,opts={}){
 const wrap=el('div',null,'report-table-wrap'),t=el('table',null,'report-table'),thead=el('thead'),tr=el('tr');
 for(const h of head)tr.append(el('th',h));thead.append(tr);t.append(thead);const body=el('tbody');
 for(const [i,item] of items.entries()){const row=el('tr');if(opts.highlight?.(item,i))row.className='report-highlight';for(const x of item){const td=el('td',txt(typeof x==='object'&&x!==null?x.text:x));if(typeof x==='object'&&x!==null&&x.cls)td.className=x.cls;row.append(td)}body.append(row)}
 t.append(body);wrap.append(t);return wrap;
}
function block(root,name,note){const section=el('section',null,'report-block');section.append(el('h3',name,'report-heading'));if(note)section.append(el('p',note,'section-note'));root.append(section);return section}
function empty(box,t='확인된 데이터가 없습니다.'){box.append(el('p',t,'report-empty'))}
function recentRows(history,team,cutoff){return history.filter(m=>m.date<cutoff&&valid(m.score)&&(same(m.home,team)||same(m.away,team))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10)}
function outcomeTable(box,games,team){if(!games.length){empty(box);return}
 box.append(table(['날짜','구분','상대','득:실','결과'],games.map(m=>{const h=same(m.home,team),g=h?m.score[0]:m.score[1],a=h?m.score[1]:m.score[0],r=result(g,a);return [m.date.slice(2),h?'홈':'원정',kt(h?m.away:m.home),g+':'+a,{text:r,cls:'result-chip '+label(r)}]})))
}
function standingsTable(box,lines,m){if(!lines.length){empty(box);return}box.append(table(['순위','팀','경','승','무','패','득','실','차','점'],lines.map((r,i)=>[r.rank??(i+1),kt(r.team),r.n,r.w,r.d,r.l,r.gf,r.ga,r.gf==null||r.ga==null?'—':r.gf-r.ga,r.pts]),{highlight:r=>r[1]===kt(m.home)||r[1]===kt(m.away)}))}
function headTable(box,games,m){if(!games.length){empty(box);return}box.append(table(['날짜','홈팀','스코어','원정팀'],games.map(g=>[g.date.slice(2),kt(g.home),g.score.join(':'),kt(g.away)])));
 let w=0,d=0,l=0;for(const g of games){const h=same(g.home,m.home),s=h?g.score:[g.score[1],g.score[0]];w+=s[0]>s[1];d+=s[0]===s[1];l+=s[0]<s[1]}box.append(el('p',kt(m.home)+' 기준 '+w+'승 '+d+'무 '+l+'패','report-summary'))
}
function upcoming(box,history,m){const a=history.filter(g=>g.date>=date()&&g.date>=m.date&&!valid(g.score)&&!(g.date===m.date&&same(g.home,m.home)&&same(g.away,m.away))&&(same(g.home,m.home)||same(g.away,m.home)||same(g.home,m.away)||same(g.away,m.away))).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10);if(!a.length){empty(box);return}box.append(table(['날짜','시간','홈팀','원정팀'],a.map(g=>[g.date.slice(2),['api','fd'].includes(g.source)&&g.time?g.time:'—',kt(g.home),kt(g.away)])))}
function mountHistory(root,m,history){
 const local=history.filter(r=>r.league===m.league),cutoff=m.date<date()?m.date:date();
 const localPrior=local.filter(r=>r.date<cutoff&&valid(r.score));
 const summary=block(root,'팀 전력 비교','동일 리그 종료 기록 · 경기일 이전 최대 10경기');
 const h=recentRows(local,m.home,cutoff),a=recentRows(local,m.away,cutoff);
 const sum=(g,team)=>{let w=0,d=0,l=0,gf=0,ga=0;for(const x of g){const s=same(x.home,team)?x.score:[x.score[1],x.score[0]];w+=s[0]>s[1];d+=s[0]===s[1];l+=s[0]<s[1];gf+=s[0];ga+=s[1]}return {n:g.length,w,d,l,gf,ga}};
 const H=sum(h,m.home),A=sum(a,m.away),avg=(x,k)=>x.n?(x[k]/x.n).toFixed(2):'—';
 if(h.length||a.length)summary.append(table([kt(m.home),'비교 항목',kt(m.away)],[[H.n,'경기수',A.n],[H.w+'승 '+H.d+'무 '+H.l+'패','최근 성적',A.w+'승 '+A.d+'무 '+A.l+'패'],[avg(H,'gf'),'경기당 득점',avg(A,'gf')],[avg(H,'ga'),'경기당 실점',avg(A,'ga')],[H.n?pct(H.w/H.n):'—','승률',A.n?pct(A.w/A.n):'—']]));
 else empty(summary,'선택 리그의 과거 경기 기록 부족');
 const rank=block(root,'리그 순위','경기 전 기준 재계산 · 공식 승점 차감 및 타이브레이커 미반영');
 const y=Number(m.date.slice(0,4)),cal=/^(br|us|jp|kr)\./.test(m.league),month=Number(m.date.slice(5,7)),start=(cal?y:month>=7?y:y-1)+(cal?'-01-01':'-07-01');
 standingsTable(rank,AnalyticsV4.table(local,start,cutoff),m);
 const versus=block(root,'최근 맞대결','동일 리그 · 경기일 이전 최대 10경기');headTable(versus,localPrior.filter(x=>(same(x.home,m.home)&&same(x.away,m.away))||(same(x.away,m.home)&&same(x.home,m.away))).sort((x,y)=>y.date.localeCompare(x.date)).slice(0,10),m);
 const hr=block(root,kt(m.home)+' · 최근 경기');outcomeTable(hr,h,m.home);
 const ar=block(root,kt(m.away)+' · 최근 경기');outcomeTable(ar,a,m.away);
 const next=block(root,'향후 경기 일정','한국 시간 확인된 경기만 시간 표시');upcoming(next,local,m);
 return [summary,rank,versus,hr,ar,next];
}
function apiRows(fixtures,cutoff){return (fixtures||[]).filter(f=>['FT','AET','PEN'].includes(f.fixture?.status?.short)&&Number.isFinite(Korean.epoch(f.fixture))&&Korean.epoch(f.fixture)<cutoff&&Korean.epoch(f.fixture)<Date.now()).map(f=>({date:Korean.clock(f.fixture),home:f.teams?.home?.name,away:f.teams?.away?.name,score:[f.score?.fulltime?.home??f.goals?.home,f.score?.fulltime?.away??f.goals?.away]})).filter(f=>valid(f.score)&&f.home&&f.away).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10)}
function apiSections(root,item,bundle,historySections){
 const m={home:item.teams?.home?.name,away:item.teams?.away?.name},get=k=>bundle[k]?.status==='fulfilled'?bundle[k].value:null;
 const lineups=get('lineups'),lineup=block(root,'확정 선발 · 포메이션','공급원 제공 시 확정 선발 11명만 표시');
 const getXI=id=>lineups?.find(x=>x.team?.id===id&&x.startXI?.length===11);
 const h=getXI(item.teams.home.id),a=getXI(item.teams.away.id);
 if(h||a){const pos={G:'GK',D:'DF',M:'MF',F:'FW'},player=p=>p?.name?[(p.number??'—'),pos[p.pos]||'—',pteam(p.name)].join(' · '):'—';
 const rows=Array.from({length:11},(_,i)=>[player(h?.startXI[i]?.player),player(a?.startXI[i]?.player)]);
 lineup.append(table([kt(m.home)+' '+(h?.formation||''),kt(m.away)+' '+(a?.formation||'')],rows));
 lineup.append(el('p','감독: '+pteam(h?.coach?.name)+' / '+pteam(a?.coach?.name),'section-note'))}else empty(lineup,lineups?'확정 선발 미제공 · 경기 직전 다시 조회':'선발 조회 실패');
 const predictor=el('button','예상 선발 조회 (직전 경기 기준)','report-refresh'),pred=el('div',null,'report-expected');lineup.append(predictor,pred);
 predictor.onclick=async()=>{predictor.disabled=true;pred.replaceChildren(el('p','직전 경기 실제 명단 확인 중…','section-note'));try{const list=await ProviderV3.expected(item);pred.replaceChildren();const home=list.find(x=>x.side==='home'&&x.lineup),away=list.find(x=>x.side==='away'&&x.lineup);
 if(!home&&!away){empty(pred,'이전 선발 기록 부족 · 예상 불가');return}
 const name=(x,i)=>{const p=x?.lineup?.startXI?.[i]?.player;return p?.name?(p.number??'—')+' · '+pteam(p.name):'—'};
 pred.append(el('p','공식 확정 명단이 아닙니다. 이적·부상·선발 변경 미반영.','section-note'),table([kt(m.home)+' '+(home?Korean.clock(home.date):'미확인'),kt(m.away)+' '+(away?Korean.clock(away.date):'미확인')],Array.from({length:11},(_,i)=>[name(home,i),name(away,i)])));
 }catch{pred.replaceChildren(el('p','예상 선발 조회 실패','error'))}finally{predictor.disabled=false}};
 const injury=block(root,'부상·결장 명단','등록된 자료만 표시 · 미제공이 결장자 없음이라는 의미는 아닙니다.');const inj=get('injuries');
 if(inj?.length)injury.append(table(['팀','선수','상태 / 사유'],inj.slice(0,60).map(x=>[kt(x.team?.name),pteam(x.player?.name),Korean.term(x.player?.reason||x.player?.type)])));else empty(injury,inj?'등록된 정보 없음':'결장자 조회 실패');
 const odds=block(root,'공급 배당 비교','공급원 업체별 승무패 시점 자료 · 국내 공식 배당과 구분');
 const books=(get('odds')||[]).flatMap(x=>x.bookmakers||[]),prices=[];
 for(const b of books){const bet=b.bets?.find(x=>x.id===1||x.name==='Match Winner');if(!bet)continue;const p=['Home','Draw','Away'].map(k=>bet.values?.find(x=>x.value===k)?.odd);if(p.every(x=>x!==undefined&&x!==null))prices.push([b.name,...p])}
 if(prices.length)odds.append(table(['업체','홈승','무승부','원정승'],prices.slice(0,10)));else empty(odds,'경기별 배당 미제공 또는 조회 제한');
 const cutoff=Korean.epoch(item.fixture);
 const h2h=apiRows(get('h2h'),cutoff),home=apiRows(get('home'),cutoff),away=apiRows(get('away'),cutoff);
 if(h2h.length){const b=block(root,'공급원 맞대결','전체 대회 · 경기일 이전 최대 10경기');headTable(b,h2h,m)}
 if(home.length){const b=block(root,kt(m.home)+' · 전체 대회 최근 경기');outcomeTable(b,home,m.home)}
 if(away.length){const b=block(root,kt(m.away)+' · 전체 대회 최근 경기');outcomeTable(b,away,m.away)}
 if(!historySections&&(!h2h.length||!home.length||!away.length))root.append(el('p','일부 과거 경기 기록이 미제공되었거나 조회에 실패했습니다.','section-note'));
 const ranks=get('standings')?.flatMap(x=>x.league?.standings||[])||[];
 if(ranks.length){const b=block(root,'공식 리그 순위','현재 공급원 기준 · 경기 당시 순위가 아님');for(const group of ranks){if(!Array.isArray(group))continue;standingsTable(b,group.map(r=>({rank:r.rank,team:r.team?.name,n:r.all?.played,w:r.all?.win,d:r.all?.draw,l:r.all?.lose,gf:r.all?.goals?.for,ga:r.all?.goals?.against,pts:r.points})),m)}}
 const players=get('players');
 if(players?.length){const b=block(root,'실제 선수 경기 기록','해당 경기에서 공급된 기록만 표시');for(const team of players){b.append(el('h4',kt(team.team?.name)));const rr=(team.players||[]).map(p=>{const s=p.statistics?.[0]||{};return [pteam(p.player?.name),s.games?.minutes,s.goals?.total,s.goals?.assists,s.shots?.total,s.games?.rating]});if(rr.length)b.append(table(['선수','분','골','도움','슈팅','평점'],rr));else empty(b)}}
}
function attach(root,m,history,item,isCurrent){
 const section=el('div',null,'report-root');root.append(section);
 const nav=el('div',null,'report-toolbar');section.append(nav);
 const historic=el('div',null,'report-historical'),external=el('div',null,'report-api'),domestic=el('div',null,'report-domestic');section.append(domestic,external,historic);
 const historySections=m&&history?.length?mountHistory(historic,m,history):null;
 if(!historySections)empty(historic,'선택 리그의 기록이 없으면 API 공급 기록만 조회할 수 있습니다.');
 const jump=(label,target)=>{const b=el('button',label);b.onclick=()=>target.scrollIntoView({block:'start',behavior:'smooth'});nav.append(b)};
 jump('선발·세부',external);if(historySections){jump('리그 순위',historySections[1]);jump('맞대결',historySections[2]);jump('최근 경기',historySections[3]);jump('향후 일정',historySections[5])}
 if(globalThis.Domestic45)Domestic45.mount(domestic,m,item);
 const remote=!!item?.fixture?.id&&Number.isInteger(item?.teams?.home?.id)&&Number.isInteger(item?.teams?.away?.id)&&ProviderV3.active();
 if(!remote){external.append(el('p','API 연결 또는 공급원 경기 ID가 없는 경우 상세 선발·결장·배당 데이터가 제한됩니다.','section-note'));return}
 const load=el('button','상세 API 자료 새로고침','report-refresh');
 const run=async(force=false)=>{load.disabled=true;external.replaceChildren(load,el('p','선발·결장·최근 경기 자료 조회 중…','muted'));try{const bundle=await ProviderV3.report(item,force);if(!isCurrent())return;external.replaceChildren(load);apiSections(external,item,bundle,historySections)}catch{if(isCurrent())external.replaceChildren(load,el('p','상세 데이터 요청 실패 · 공급원 및 요청량 확인','error'))}finally{load.disabled=false}};
 load.onclick=()=>run(true);external.append(load);
 if(ProviderV3.paid())run();else external.append(el('p','무료 플랜의 최신 시즌 조회는 제한될 수 있습니다.','section-note'));
}
function itemFor(m){if(!m.fixtureId||!m.homeId||!m.awayId)return null;return {fixture:{id:m.fixtureId,date:m.kickoff,status:{short:m.apiStatus}},teams:{home:{id:m.homeId,name:m.home},away:{id:m.awayId,name:m.away}},league:{id:ProviderV3.ids[m.league],season:m.apiSeason}}}
return {attach,itemFor};
})();globalThis.Report44=Report44;
