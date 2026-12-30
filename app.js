'use strict';
const $=id=>document.getElementById(id);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const arr=(k)=>{const x=get(k,[]);return Array.isArray(x)?x:[]};
const el=(tag,t,cls)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;if(cls)x.className=cls;return x};
const pct=v=>Number.isFinite(v)?(v*100).toFixed(1)+'%':'–';
const num=v=>Number.isFinite(v)?v.toFixed(3):'–';
const date=()=>Korean.clock(new Date().toISOString());
function crest(url,name){const box=el('span',null,'crest');const s=String(url||'');if(/^https:\/\/(media\.api-sports\.io|media\.api-football\.com)\//i.test(s)){const im=el('img');im.src=s;im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer';im.onerror=()=>{box.replaceChildren(el('small',kt(name).slice(0,2)))};box.append(im)}else box.append(el('small',kt(name).slice(0,2)));return box}
function teamCell(name,logo,away=false){const box=el('span',null,'team-cell'+(away?' away':'') );box.append(crest(logo,name),el('strong',kt(name)));return box}
function scoreRow(home,away,hlogo,alogo,score){const row=el('div',null,'score-row');row.append(teamCell(home,hlogo),el('b',score,'score-number'),teamCell(away,alogo,true));return row}
function stateTag(s,elapsed){const live=['1H','2H','ET','HT','BT','P','LIVE','INT'].includes(s),done=['FT','AET','PEN'].includes(s);return el('span',Korean.status(s)+(live&&Number.isFinite(elapsed)&&!['HT','BT'].includes(s)?' '+elapsed+'분':''),'state-tag '+(live?'state-live':done?'state-done':'state-soon'))}
function detailHeader(section,box,home,away,homeLogo,awayLogo,score,meta,tag){const oldY=globalThis.scrollY;const back=el('button','‹ 경기 목록','detail-back');back.onclick=()=>{section.classList.toggle('detail-open',false);box.hidden=section.id==='fixtures';if(innerWidth<=700)globalThis.scrollTo?.(0,oldY);else section.querySelector('.page-heading')?.scrollIntoView({block:'start'})};const metaRow=el('div',null,'detail-meta');metaRow.append(el('small',meta),tag);const header=el('div',null,'match-hero');header.append(metaRow,scoreRow(home,away,homeLogo,awayLogo,score));box.replaceChildren(back,header);Board.menu(box);section.classList.toggle('detail-open',true);if(innerWidth<=700)box.scrollIntoView({block:'start'})}
function predictionStrip(p){const box=el('div',null,'prediction-strip');for(const [i,label] of ['홈승','무승부','원정승'].entries()){const v=el('span',null,'prediction-cell');v.append(el('small',label),el('b',pct(p.p[i])));if(p.p[i]===Math.max(...p.p))v.classList.toggle('best',true);box.append(v)}return box}
const leagues=[['en.1','잉글랜드 프리미어리그'],['es.1','스페인 라리가'],['de.1','독일 분데스리가'],['it.1','이탈리아 세리에 A'],['fr.1','프랑스 리그 1'],['en.2','잉글랜드 챔피언십'],['nl.1','네덜란드 에레디비시'],['pt.1','포르투갈 프리메이라'],['de.2','독일 2. 분데스리가'],['es.2','스페인 2부'],['it.2','이탈리아 세리에 B'],['fr.2','프랑스 리그 2'],['br.1','브라질 세리에 A (공급 확인)',true],['us.1','미국 MLS (공급 확인)',true],['jp.1','일본 J1 (공급 확인)',true],['kr.1','한국 K리그 (공급 확인)',true]];
const kt=n=>Korean.team(n);
const names=Object.fromEntries(leagues.map(([k,n])=>[k,n]));
const source='https://raw.githubusercontent.com/openfootball/football.json/master/';
const cacheKey='football:v2:';
let rows=[],seq=0,selected=null,busy=false;
function seasonPaths(code){const year=Number(date().slice(0,4)),month=Number(date().slice(5,7)),start=month>=7?year:year-1;const cal=leagues.find(x=>x[0]===code)?.[2];return cal?[year,year-1].map(String):[start,start-1].map(y=>y+'-'+String(y+1).slice(2))}
const allMode=()=>$('league').value==='all';
const scopeIds=['standingsLeague','compareLeague','testingLeague'];
let focusCode='en.1';
function scopeCode(){return allMode()?focusCode:$('league').value}
function leagueRows(code=scopeCode()){return allMode()?rows.filter(m=>m.league===code):rows}
function setScope(code){
 focusCode=code;
 for(const id of scopeIds)$(id).value=code;
 $('testLeague').textContent=names[code]||'리그 미선택';
 $('testResult').replaceChildren();$('compareResult').replaceChildren();
 if(globalThis.V4)V4.refresh()
}
function updateScopes(){
 const codes=new Set(rows.map(m=>m.league));
 for(const id of scopeIds){
  const s=$(id);s.replaceChildren();s.hidden=!allMode()||!codes.size;
  for(const [k,n] of leagues)if(codes.has(k)){const o=el('option',n);o.value=k;s.append(o)}
  s.onchange=()=>setScope(s.value)
 }
 setScope(allMode()?(codes.has(focusCode)?focusCode:leagues.find(([k])=>codes.has(k))?.[0]||'en.1'):$('league').value)
}
async function loadAll(id,force){
 const results=new Map(),pending=leagues.map(([k])=>k);
 let count=0,freeLeft=6;
 const publish=()=>{
  rows=Model.merge(leagues.flatMap(([k])=>results.get(k)?.rows||[]));
  renderMatches();globalThis.V4?.overview()
 };
 async function worker(){
  while(id===seq&&pending.length){
   const code=pending.shift(),season=seasonPaths(code)[0];
   let items=[],src='공개 기록';
   try{
    if(ProviderV3.paid()){items=await ProviderV3.leagueSeason(code,season,force);src='API-Football'}
    else if(Free46.active()&&Free46.supports(code)&&freeLeft>0){freeLeft--;items=await Free46.leagueSeason(code,season,force);src='무료 API · 지연'}
   }catch{}
   if(id!==seq)return;
   if(!items.length){
    try{
     const current=await fetchSeason(code,season,force);
     if(id!==seq)return;
     src=current.state==='stale'?'이전 저장본':'공개 기록';
     if(current.rows.length){
      const prev=await fetchSeason(code,seasonPaths(code)[1],force);
      items=Model.merge([...prev.rows,...current.rows].map(Korean.publicKST))
     }
    }catch{}
   }
   if(id!==seq)return;
   results.set(code,{rows:items,src});count++;
   $('status').textContent='전체 리그 불러오는 중 · '+count+' / '+leagues.length;
   if(count===1||count%5===0)publish()
  }
 }
 await Promise.all(Array.from({length:5},worker));
 if(id!==seq)return;
 busy=false;$('refresh').disabled=false;publish();
 let ok=0,delayed=0;
 const detail=$('leagueCoverage');detail.replaceChildren();
 for(const [key,name] of leagues){
  const {rows:list,src}=results.get(key);
  const latest=list.filter(m=>Model.validScore(m.score)).at(-1)?.date;
  const stale=list.length&&(!latest||ModelV3.days(date(),latest)>14);
  if(list.length)ok++;if(stale)delayed++;
  detail.append(el('div',name.replace(' (공급 확인)','')+' · '+(list.length?src+' · 최근 결과 '+(latest||'없음'):'일정 미제공'),!list.length||stale?'error':'muted'))
 }
 $('coverage').hidden=false;
 $('status').textContent='전체 '+leagues.length+'개 중 '+ok+'개 리그 표시 · 한국 시간 기준'+(delayed?' · '+delayed+'개 리그 최근 14일 결과 없음':'');
 $('status').className=ok?'muted':'error';updateScopes();
 if(globalThis.Performance47)Performance47.processLeague(rows);
 renderRecords();globalThis.Live41?.syncPublic?.();return rows
}
for(const [k,n] of [['all','전체 리그'],...leagues]){const o=el('option',n);o.value=k;$('league').append(o)}
const preferred=get(cacheKey+'boardLeague','all');$('league').value=names[preferred]?preferred:'all';
async function fetchSeason(code,season,force){
 const k=cacheKey+code+':'+season,old=get(k,null);
 if(!force&&old?.rows?.length&&Object.hasOwn(old.rows[0],'time')&&Date.now()-old.at<15*60*1000)return {...old,state:'cache'};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{const res=await fetch(source+season+'/'+code+'.json',{cache:'no-cache',signal:controller.signal});
 if(!res.ok)throw Error('HTTP '+res.status);
 const matches=Model.parse(await res.json(),code);if(!matches.length)throw Error('경기 없음');
 const data={rows:matches,at:Date.now()};put(k,data);return {...data,state:'online'};
 }catch(e){return old?.rows?.length?{...old,state:'stale'}:{rows:[],at:0,state:'missing'}}finally{clearTimeout(timer)}
}
async function loadLeague(code,force=false){
 const seasons=seasonPaths(code);let warning='';
 if(ProviderV3.paid()){
  const results=await Promise.allSettled(seasons.map(s=>ProviderV3.leagueSeason(code,s,force)));
  const data=results.map(x=>x.status==='fulfilled'&&x.value.length?{rows:x.value,state:'api'}:{rows:[],state:'missing'});
  if(data[0].rows.length)return {rows:Model.merge(data.flatMap(x=>x.rows)),data,seasons,api:true};
  warning=results[0].status==='rejected'?String(results[0].reason?.message||'조회 실패'):'최신 시즌 API 응답 없음';
 }
 if(globalThis.Free46&&Free46.active()&&Free46.supports(code)){
  const results=await Promise.allSettled(seasons.map(s=>Free46.leagueSeason(code,s,force)));
  const data=results.map(x=>x.status==='fulfilled'&&x.value.length?{rows:x.value,state:'fd'}:{rows:[],state:'missing'});
  if(data[0].rows.length)return {rows:Model.merge(data.flatMap(x=>x.rows)),data,seasons,fd:true,warning:warning?'API-Football 실패 후 무료 공급원 사용':undefined};
  warning=results[0].status==='rejected'?String(results[0].reason?.message||'무료 API 조회 실패'):'무료 API 최신 시즌 미제공';
 }
 const data=await Promise.all(seasons.map(s=>fetchSeason(code,s,force)));return {rows:Model.merge(data.flatMap(x=>x.rows).map(Korean.publicKST)),data,seasons,warning};
}
async function refresh(force=false){
 const id=++seq,code=$('league').value;busy=true;put(cacheKey+'boardLeague',code);$('coverage').hidden=true;$('picks').hidden=true;for(const s of scopeIds)$(s).hidden=true;$('refresh').disabled=true;$('status').textContent=(ProviderV3.paid()||globalThis.Free46?.active())?'최신 API 경기 기록 불러오는 중…':'공개 경기 기록 불러오는 중…';$('analysis').hidden=true;$('fixtures').classList.toggle('detail-open',false);selected=null;rows=[];$('emptyAnalysis').hidden=false;$('matches').replaceChildren();$('testResult').replaceChildren();$('compareResult').replaceChildren();$('testLeague').textContent=names[code];
 if(code==='all')return loadAll(id,force);
 const result=await loadLeague(code,force);
 if(id!==seq)return;
 rows=result.rows;busy=false;$('refresh').disabled=false;
 const available=result.data.filter(x=>x.rows.length),latest=rows.filter(x=>Model.validScore(x.score)&&x.date<date()).at(-1)?.date;
 $('status').textContent=available.length? (result.api?'API-Football · ':result.fd?'Football-data.org · 무료 지연 점수 · ':'공개 기록 · 리그 현지 시각을 한국 시간으로 환산 · ')+'수집 '+rows.length+'경기 · 최신 결과 '+(latest||'없음')+' · '+result.seasons.map((s,i)=>s+' '+({api:'API-Football',fd:'무료 API',online:'온라인',cache:'캐시',stale:'이전 저장본',missing:'미제공'}[result.data[i].state])).join(' / '):'공급원이 해당 리그를 제공하지 않거나 연결에 실패했습니다. 다른 리그를 선택하거나 다시 시도하세요.';
 if(result.warning)$('status').textContent+=' · '+result.warning+(result.fd?'':' · 공개 기록으로 대체');
 const gap=latest?ModelV3.days(date(),latest):null;if(gap!==null&&gap>14){$('status').textContent+=' · 주의: 최근 결과가 '+gap+'일 전입니다. 시즌 휴식 또는 데이터 지연.';} $('status').className=!available.length||gap>14||result.warning?'error':'muted';renderMatches();
 if(globalThis.Performance47)Performance47.processLeague(rows);else reconcile(code,rows);renderRecords();updateScopes();globalThis.Live41?.syncPublic?.();return rows;
}
const refreshLeagueForLive=()=>refresh();
function renderMatches(){
 const box=$('matches');box.replaceChildren();const today=date(),period=$('period').value,q=$('teamSearch').value.trim().toLowerCase(),fav=new Set(arr('football:v4:favorites')),only=$('favoritesOnly').getAttribute('aria-pressed')==='true';
 let matches=rows.filter(m=>period==='today'?m.kst!==false&&m.date===today:period==='past'?m.date<=today&&Model.validScore(m.score):m.date>=today&&!Model.validScore(m.score));
 if(period==='past')matches=matches.reverse();
 matches=matches.filter(m=>(!q||(names[m.league]+' '+m.home+' '+m.away+' '+kt(m.home)+' '+kt(m.away)).toLowerCase().includes(q))&&(!only||fav.has(Model.key(m))));
 const histories=new Map(),now=Date.now();
 const history=code=>{if(!histories.has(code))histories.set(code,Evaluation47.asOfRows(leagueRows(code),now));return histories.get(code)};
 Picks.draw(matches,history);
 if(!matches.length){box.append(el('p',busy?'데이터 확인 중…':'조건에 맞는 경기 데이터가 없습니다. 검색 또는 기간을 변경하세요.','muted'));return}
 const shown=Board.controls(box,matches,JSON.stringify([period,q,only,$('league').value]),history);let lastDay='';
 for(const [i,m] of shown.entries()){if(lastDay!==m.date+m.kst){lastDay=m.date+m.kst;box.append(el('h3',(m.kst===false?'현지 날짜 · ':'한국 시간 · ')+m.date+' ('+'일월화수목금토'[new Date(m.date+'T12:00:00Z').getUTCDay()]+')','date-divider'))}const wrap=el('div',null,'match-wrap'),b=el('button',null,'match'),k=Model.key(m);b.classList.toggle('selected',Boolean(selected?.m&&Model.key(selected.m)===k));
 const s=['api','fd'].includes(m.source)?m.apiStatus:Model.validScore(m.score)?'FT':m.date<today?'UNKNOWN':'NS';
 const head=el('div',null,'match-meta');head.append(el('small',names[m.league]),stateTag(s,m.elapsed),el('small',Korean.matchTime(m)));
 const score=m.liveScore||m.score;const row=scoreRow(m.home,m.away,m.homeLogo,m.awayLogo,Model.validScore(score)?score.join(' : '):'– : –');
 b.append(head,row);Board.info(b,m,s,history(m.league));
 b.onclick=()=>{showAnalysis(m);renderMatches()};
 const star=el('button',fav.has(k)?'★':'☆','star'+(fav.has(k)?' on':''));star.setAttribute('aria-label',m.home+' 대 '+m.away+' 관심 경기 변경');star.setAttribute('aria-pressed',String(fav.has(k)));star.onclick=()=>{fav.has(k)?fav.delete(k):fav.add(k);if(!put('football:v4:favorites',[...fav])){alert('저장 공간 부족');return}renderMatches();V4.overview()};Board.index(star,i);wrap.append(b,star);box.append(wrap)}
 Board.more(box,matches.length)
}
function probabilityCard(box,p){
 const scores=AnalyticsV4.distribution(p.lh,p.la).scores;
 const probabilities=el('div',null,'prob');
 ['홈승','무승부','원정승'].forEach((s,i)=>{const a=el('div');a.append(el('b',pct(p.p[i])),el('small',s));probabilities.append(a)});
 const strip=el('div',null,'prob-strip');p.p.forEach((v,i)=>{const f=el('span');f.className='prob-seg seg'+i;f.style.width=pct(v);f.title=['홈승','무승부','원정승'][i]+' '+pct(v);strip.append(f)});box.append(probabilities,strip,el('strong','승무패 1순위 · '+['홈승','무승부','원정승'][Model.top(p.p)]+' '+pct(Math.max(...p.p))),el('p','가장 가능성 높은 개별 스코어 · '+pct(scores.find(x=>x.h===p.best[0]&&x.a===p.best[1]).p),'muted'),el('div',p.best.join(' : '),'score'),el('p','예상 득점 '+p.lh.toFixed(2)+' : '+p.la.toFixed(2),'muted'));
 const r=el('div',null,'row');r.append(el('strong','오버 2.5 '+pct(p.over)),el('strong','언더 2.5 '+pct(p.under)));const meter=el('div',null,'meter'),fill=el('i');fill.style.width=pct(p.over);meter.append(fill);box.append(r,meter);
 const draws=scores.filter(x=>x.h===x.a).slice(0,3);
 const panel=el('div',null,'draw-panel'),cells=el('div',null,'prediction-strip');
 panel.append(el('strong','무승부 확률 '+pct(p.p[1])));
 for(const x of draws){
  const c=el('span',null,'prediction-cell');c.append(el('b',x.h+' : '+x.a),el('small',pct(x.p)));cells.append(c)
 }
 panel.append(cells,el('small','전체 경기 결과 중 각 동점 스코어의 확률 · 상위 3개'));if(ModelV3.drawCandidate(p))panel.append(el('p','무승부 후보 · 무 26.5% 이상, 홈과 원정 승률 차이 8%p 이내입니다.','muted'));
 if(p.best[0]===p.best[1]&&Model.top(p.p)!==1)panel.append(el('p','개별 점수로는 동점이 가장 흔하지만 승무패는 같은 결과의 점수를 모두 합산합니다.','muted'));
 box.append(panel);
}
function showAnalysis(m){
 if(allMode()&&focusCode!==m.league)setScope(m.league);const rows=leagueRows(m.league);
 const box=$('analysis');$('emptyAnalysis').hidden=true;box.hidden=false;detailHeader($('fixtures'),box,m.home,m.away,m.homeLogo,m.awayLogo,Model.validScore(m.liveScore||m.score)?(m.liveScore||m.score).join(' : '):'– : –',(m.kst===false?'현지 '+m.date:m.date)+' · '+Korean.matchTime(m)+' · '+names[m.league],stateTag(m.apiStatus||(m.score?'FT':'NS'),m.elapsed));
 const p=ModelV3.predict(Evaluation47.asOfRows(rows,Date.now()),m);selected={m,p};
 const isCurrent=()=>selected?.m===m;
 const item=Report44.itemFor(m);
 const factors=()=>{if(item&&ProviderV3.active())Squad.mount(box,item,isCurrent);UIV3.mount(box,p,m,seasonPaths(m.league),date(),isCurrent)};
 if(!p){box.append(el('p','과거 경기 수가 부족해 분석할 수 없습니다. 최소 리그 30경기와 팀별 3경기가 필요합니다.','error'));factors();if(globalThis.Report44)Report44.attach(box,m,rows,Report44.itemFor(m),()=>selected?.m===m);if(innerWidth<=1050)box.scrollIntoView({behavior:'smooth',block:'start'});return}
 box.append(el('small','최근 5경기 · 오른쪽이 최신'),Board.form(m,Evaluation47.asOfRows(rows,Date.now())));box.append(el('h3','승무패 · 예상 득점','detail-section-title'));probabilityCard(box,p);
 box.append(el('p','리그 '+p.training+'경기 · 최근 5·10·20경기 · 일정·상대 전력(Elo) 보정','muted'));
 const gap=Number(p.ratingGap);box.append(el('p','상대 전력 차이 · '+(gap===0?'동률':(gap>0?'홈':'원정')+' +'+Math.abs(gap))+' Elo · 리그 평균과 상대 전력 45%, 기존 득점 모델 55%','muted'));
 const stale=[p.context.home,p.context.away].some(x=>!x.lastDate||ModelV3.days(m.date,x.lastDate)>14);
 if(stale)box.append(el('p','경기일과 마지막 기록 사이에 14일 넘는 공백이 있습니다. 휴식기 또는 결과 누락을 확인하세요.','error'));
 if(globalThis.Report44)Report44.attach(box,m,rows,Report44.itemFor(m),()=>selected?.m===m);
 V4.distribution(box,p);if(globalThis.Live41)Live41.formGraph(box,p,m);
 if(m.score){box.append(el('p','실제 결과 '+m.score.join(' : ')+' · 과거 재계산 (사전 예측 아님)','ok'))}
 const existing=globalThis.Performance47?.matchRecord(m),b=el('button',existing?'최초 예측 저장 완료':'사전 예측 기록 저장','primary');b.disabled=!!existing||!Evaluation47.canSave(m,Date.now());
 b.onclick=()=>{const result=Performance47.save(m,p);b.textContent=result.ok?'최초 예측 저장 완료':result.message;if(result.ok)b.disabled=true;renderRecords()};box.append(b);
 if(existing?.pred)box.append(el('small','검증용 최초 저장 확률: '+existing.pred.p.map(pct).join(' / ')+' · '+Korean.clock(existing.savedAt)+' '+Korean.clock(existing.savedAt,'time')+' KST. 현재 화면의 재계산 예측과 다를 수 있습니다.','muted'));
 const liveLink=el('button','날짜별 실시간 경기 확인','primary');liveLink.onclick=()=>{if(globalThis.Live41)Live41.goToDate(m.date);document.querySelector('[data-tab=live]').click()};box.append(liveLink);factors();
 if(!existing&&b.disabled)box.append(el('small','경기 시작 전만 저장 가능 · 공개 기록은 시각 변경에 대비해 전날까지만 저장합니다.'));if(innerWidth<=1050)box.scrollIntoView({behavior:'smooth',block:'start'});
}
function reconcile(code,newRows){if(globalThis.Performance47)Performance47.scoreRows(newRows);else{const result=Evaluation47.reconcile(arr(cacheKey+'records'),newRows,Date.now(),(a,b)=>a===b||Korean.same(a,b));if(result.changed)put(cacheKey+'records',result.records);}}
function metricGrid(box,m){box.replaceChildren();for(const [label,value] of [['검증 경기',String(m.n)],['승무패 정확도',pct(m.accuracy)],['언더오버 정확도',pct(m.ou)],['홈승 기준 정확도',pct(m.baseline)],['Brier (승무패)',num(m.brier)],['로그 손실',num(m.logloss)],['Brier (U/O)',num(m.ouBrier)],['득점 MAE',num(m.goalMAE)]]){const d=el('div',null,'stat');d.append(el('b',value),el('small',label));box.append(d)}}
function renderRecords(){
 const list=$('recordList');list.replaceChildren();const records=arr(cacheKey+'records');metricGrid($('recordMetrics'),Evaluation47.summarize(Evaluation47.labeled(records)));
 if(!records.length)list.append(el('p','저장된 사전 예측이 없습니다. 경기 탭에서 예정 경기를 선택하세요.','muted'));
 for(const r of records){const m=r.match;if(!m||!r.pred)continue;const q=$('recordSearch').value.toLowerCase().trim(),f=$('recordFilter').value;if(q&&!(names[m.league]+' '+m.home+' '+m.away+' '+kt(m.home)+' '+kt(m.away)).toLowerCase().includes(q)||f==='pending'&&r.actual||f==='done'&&!r.actual)continue;const d=el('div',null,'record');d.append(el('strong',kt(m.home)+' 대 '+kt(m.away)),el('p',m.date+' · 예상 '+r.pred.best.join(':')+' · '+['홈승','무승부','원정승'][Model.top(r.pred.p)],'muted'),el('small',r.actual?'실제 '+r.actual.join(':')+' · '+(Model.top(r.pred.p)===Model.outcome(r.actual)?'승무패 일치':'승무패 불일치'):'실제 결과 대기'));list.append(d)}
 const legacy=arr('history');if(legacy.length){list.append(el('h2','1차 버전 기록'));for(const r of legacy)list.append(el('div',String(r.home||'')+' vs '+String(r.away||'')+' · '+String(r.score||'')+' · 수동 기록','record'))}
}
$('settle').onclick=async()=>{const b=$('settle');if(b.disabled)return;b.disabled=true;$('recordStatus').textContent='저장된 리그 결과 확인 중…';try{const codes=[...new Set(arr(cacheKey+'records').filter(Evaluation47.eligible).map(x=>x.match?.league).filter(x=>names[x]))];for(const code of codes){const data=await loadLeague(code,true);reconcile(code,data.rows)}renderRecords();$('recordStatus').textContent='조회 완료. 공급원에 없는 결과는 대기 상태로 유지됩니다.'}catch{$('recordStatus').textContent='일부 결과 조회 실패 · 다시 확인하세요.'}finally{b.disabled=false;globalThis.Performance47?.visibleRender()}};
$('backup').onclick=()=>{const blob=new Blob([JSON.stringify({records:arr(cacheKey+'records'),legacyHistory:arr('history'),legacyTeams:arr('teams')},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download='football-v4-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('runTest').onclick=()=>{if(busy||!rows.length){$('testResult').replaceChildren(el('p','먼저 경기 탭에서 리그 데이터를 불러오세요.','error'));return}const c=ModelV3.compare(leagueRows(),date());metricGrid($('testResult'),c.v3);const box=$('compareResult');box.replaceChildren(el('h3','동일 경기 2차 / 4차 비교'));for(const [label,k,fmt] of [['검증 경기','n',String],['승무패','accuracy',pct],['언더오버','ou',pct],['Brier','brier',num],['로그 손실','logloss',num]]) box.append(el('div',label+' · '+fmt(c.v2[k])+' → '+fmt(c.v3[k]),'context-row'));box.append(el('p','공개 결과만으로 검증 가능한 변수에 한한 비교입니다. 향상 또는 수익을 보장하지 않습니다.','muted'));V4.calibration(box)};
$('manualRun').onclick=()=>{const box=$('manualResult'),home=$('home').value.trim(),away=$('away').value.trim(),fields=['hgf','hga','agf','aga'].map(id=>$(id).value),v=fields.map(Number);box.replaceChildren();if(!home||!away||home===away||fields.some(x=>x.trim()==='')||v.some(x=>!Number.isFinite(x)||x<0||x>10)){box.append(el('p','팀 이름과 0~10 평균값을 확인하세요.','error'));return}const p=Model.probabilities(Math.max(.1,Math.min(6,(v[0]+v[3])/2*1.08)),Math.max(.1,Math.min(6,(v[2]+v[1])/2*.92)));box.append(el('h2',home+' vs '+away));probabilityCard(box,p);const b=el('button','수동 기록 저장','primary');b.onclick=()=>{const a=arr('history');a.unshift({home,away,date:new Date().toISOString(),score:p.best.join(' : '),ph:p.p[0],pd:p.p[1],pa:p.p[2],over:p.over});b.textContent=put('history',a.slice(0,100))?'저장 완료':'저장 실패';renderRecords()};box.append(b);V4.distribution(box,p)};
function legacyTeams(){const box=$('legacyTeams');for(const t of arr('teams')){if(typeof t.name!=='string')continue;const a=el('div',null,'record');a.append(el('strong',t.name),el('p','득점 '+t.gf+' / 실점 '+t.ga,'muted'));for(const [side,gf,ga] of [['home','hgf','hga'],['away','agf','aga']]){const b=el('button',side==='home'?'홈팀 사용':'원정팀 사용');b.onclick=()=>{$(side).value=t.name;$(gf).value=t.gf;$(ga).value=t.ga};a.append(b)}box.append(a)}if(!box.children.length)box.append(el('p','저장된 팀 없음','muted'))}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>{x.classList.toggle('active',x===b);$(x.dataset.tab).hidden=x!==b});if(b.dataset.tab==='records')renderRecords();if(b.dataset.tab==='performance')globalThis.Performance47?.render();if(globalThis.V4&&b.dataset.tab==='standings')V4.standings();if(globalThis.V4&&b.dataset.tab==='compare')V4.teamCompare();if(globalThis.Live41&&b.dataset.tab==='live')Live41.open()});
$('league').onchange=()=>refresh();$('period').onchange=renderMatches;$('refresh').onclick=()=>refresh(true);
let authAttempt=0;
$('apiConnect').onclick=async()=>{
 const k=$('apiKey').value.trim();if(!k){$('apiStatus').textContent='API 키를 입력하세요.';return}
 $('apiKey').value='';const attempt=++authAttempt,b=$('apiConnect');b.disabled=true;$('apiStatus').className='muted';$('apiStatus').textContent='공식 API 상태 확인 중…';$('apiQuota').replaceChildren();
 const result=await ProviderV3.authenticate(k);
 if(attempt!==authAttempt||result.cancelled)return;
 b.disabled=false;
 $('apiStatus').className=result.ok?'ok':'error';$('apiStatus').textContent=result.ok?'✓ 인증 성공 · 현재 탭 연결 완료':result.error;
 if(result.ok){if(globalThis.Live41)Live41.reset();const info=el('p','플랜: '+result.plan+' · 인증 시점 사용량 '+(result.used??'미확인')+' / '+(result.limit??'미확인')+'회','muted');$('apiQuota').append(info,el('p',result.paid?'유료 구독 확인 · 최신 리그 데이터 및 경기 센터 연결 활성화':'무료 또는 제한 구독 · 최신 시즌 접근 제한 가능',result.paid?'ok':'muted'),el('small','이 앱의 일일 안전 한도 '+result.appLimit+'회 · 실제 공급원 사용량은 다른 앱과 합산될 수 있습니다.'));refresh(true)}else{if(globalThis.Live41)Live41.reset();refresh()}
};
$('apiDisconnect').onclick=()=>{authAttempt++;ProviderV3.disconnect();if(globalThis.Live41)Live41.reset();$('apiStatus').className='muted';$('apiStatus').textContent='연결 해제';$('apiKey').value='';$('apiQuota').replaceChildren();$('apiConnect').disabled=false;refresh()};
legacyTeams();renderRecords();if(globalThis.Domestic45)Domestic45.bind();if(globalThis.Free46)Free46.bind();refresh();setInterval(()=>{if(navigator.onLine&&!document.hidden&&!busy){if(!selected)refresh();else globalThis.Performance47?.backgroundCurrent()}},15*60*1000);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});


// Roll over "today" in Seoul even when the tab stays open overnight.
let lastSeoulDate=date();
function syncSeoulDay(){
 const now=date();
 if(document.hidden||now===lastSeoulDate)return;
 if($('liveDate').value===lastSeoulDate&&!$('live').classList.contains('detail-open')){
  Live41.goToDate(now);if(!$('live').hidden)Live41.open()
 }
 lastSeoulDate=now;$('todayLabel').textContent=now+' · 한국 시간 기준';
 renderMatches();V4.overview()
}
setInterval(syncSeoulDay,30000);
document.addEventListener?.('visibilitychange',syncSeoulDay);
