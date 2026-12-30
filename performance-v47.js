'use strict';
const Performance47=(()=>{
 const E=Evaluation47, STORE='football:v2:records', AUTO='football:v47:auto';
 let mode='actual',historical=null,chartData=null,lastMessage='',working=false,backgroundBusy=false,lastOtherPoll=0;
 const attempted=new Map();
 const read=()=>arr(STORE), auto=()=>get(AUTO,true)!==false;
 const same=(a,b)=>a===b||Korean.same(a,b);
 const matchRecord=(m,rs=read())=>rs.find(r=>E.sameFixture(r.match,m,same));
 const sourceName=s=>s==='api'?'API-Football':s==='fd'?'Football-data.org':'공개 경기 기록';
 const recordMarket=m=>globalThis.Domestic45?.read(Domestic45.identity(m,null));
 function persist(records){const ok=put(STORE,records);if(!ok)lastMessage='기기 저장 공간이 부족합니다. 기록 백업 후 저장 공간을 확인하세요. 이전 기록은 그대로 유지됩니다.';return ok;}
 function scoreRows(newRows){
  if(!newRows?.length)return 0;
  const result=E.reconcile(read(),newRows,Date.now(),same);
  if(result.changed&&persist(result.records)){lastMessage='종료 결과 '+result.changed+'경기 자동 채점 완료';return result.changed;}
  return 0;
 }
 function processLeague(newRows){
  if(!newRows?.length){visibleRender();return;}
  const scored=scoreRows(newRows);
  if(auto()){
   const now=Date.now(),last=E.dayKST(now+7*86400000),records=read(),training=new Map();for(const g of E.asOfRows(newRows,now)){if(!training.has(g.league))training.set(g.league,[]);training.get(g.league).push(g)}let added=0;
   for(const m of newRows){
    if(m.date>last||!E.canSave(m,now)||matchRecord(m,records))continue;
    const pred=ModelV3.predict(training.get(m.league)||[],m),r=E.snapshot(m,pred,now,'auto',recordMarket(m));
    if(r){records.unshift(r);added++;}
   }
   if(added&&persist(records))lastMessage='사전 예측 '+added+'경기 자동 저장'+(scored?' · '+scored+'경기 채점 완료':'');
  }
  visibleRender();
  if(!allMode())void backgroundPending(newRows[0]?.league);
 }
 async function backgroundPending(exclude){
  const now=Date.now();if(backgroundBusy||working||document.hidden||!navigator.onLine||$('settle').disabled||now-lastOtherPoll<30*60000)return;
  const cutoff=E.dayKST(now-30*86400000);
  const due=read().filter(r=>E.eligible(r)&&!Model.validScore(r.actual)&&r.match.date>=cutoff&&r.match.league!==exclude&&names[r.match.league]&&(r.match.date<date()||(r.match.kickoff&&Date.parse(r.match.kickoff)<now-120*60000)));
  const codes=[...new Set(due.map(r=>r.match.league))].sort((a,b)=>(attempted.get(a)||0)-(attempted.get(b)||0));if(!codes.length)return;
  const code=codes[0];lastOtherPoll=now;attempted.set(code,now);backgroundBusy=true;
  try{const data=await loadLeague(code);if(scoreRows(data.rows)){renderRecords();visibleRender();}}catch{}finally{backgroundBusy=false;}
 }
 async function backgroundCurrent(){
  if(backgroundBusy||$('settle').disabled)return;const code=scopeCode();backgroundBusy=true;
  try{const data=await loadLeague(code);if(scopeCode()===code){processLeague(data.rows);renderRecords();}}catch{}finally{backgroundBusy=false;}
  void backgroundPending(code);
 }
 function save(m,p){
  const now=Date.now(),records=read(),existing=matchRecord(m,records);
  if(existing)return {ok:true,existing:true,record:existing};
  const r=E.snapshot(m,p,now,'manual',recordMarket(m));
  if(!r)return {ok:false,message:'경기 시작 전의 유효한 예측만 저장할 수 있습니다.'};
  if(!persist([r,...records]))return {ok:false,message:'저장 공간 부족'};
  lastMessage='사전 예측 저장 완료';visibleRender();return {ok:true,record:r};
 }
 function scoreLive(entries){
  const values=[];
  for(const x of entries||[]){
   if(x.public){if(x.m)values.push(x.m);continue;}
   if(x.free){const m=Free46.toRow(x);if(m)values.push(m);continue;}
   const code=Object.keys(ProviderV3.ids).find(k=>ProviderV3.ids[k]===x.league?.id),ms=Korean.epoch(x.fixture),score=[x.goals?.home,x.goals?.away];
   if(!code||!Number.isFinite(ms)||!Model.validScore(score)||x.fixture?.status?.short!=='FT')continue;
   values.push({league:code,date:E.dayKST(ms),home:x.teams?.home?.name,away:x.teams?.away?.name,fixtureId:x.fixture.id,source:'api',apiStatus:'FT',kickoff:new Date(ms).toISOString(),score});
  }
  if(scoreRows(values)){renderRecords();visibleRender();}
 }
 function textMetric(label,value,hint){const d=el('div',null,'perf-kpi');d.append(el('small',label),el('strong',value),el('small',hint,'muted'));return d;}
 const fmt=v=>Number.isFinite(v)?v.toFixed(3):'—';
 function table(headers,data,empty='표시할 검증 데이터가 없습니다.'){
  const wrap=el('div',null,'table-scroll');if(!data.length){wrap.append(el('p',empty,'muted'));return wrap;}
  const t=el('table'),head=el('thead'),hr=el('tr'),body=el('tbody');
  for(const h of headers)hr.append(el('th',h));head.append(hr);t.append(head);
  for(const line of data){const r=el('tr');for(const v of line)r.append(el('td',String(v??'—')));body.append(r);}t.append(body);wrap.append(t);return wrap;
 }
 function actualSelection(){
  const all=read().filter(E.eligible),league=$('perfLeague').value,days=Number($('perfDays').value),today=date(),cutoff=days?Korean.shiftDay(today,-days):null;
  const scoped=all.filter(r=>(league==='all'||r.match.league===league)&&(!cutoff||r.match.date>=cutoff));
  return {scoped,items:E.labeled(scoped),pending:scoped.filter(r=>!Model.validScore(r.actual)).length,all};
 }
 function visibleRender(){if($('performance')&&!$('performance').hidden)render();}
 function comparison(items,history){
  const box=$('perfCompare');box.replaceChildren();
  const row=(label,s)=>[label,s.n,pct(s.accuracy),fmt(s.brier),fmt(s.logloss),pct(s.ou),fmt(s.goalMAE)];
  if(history){
   const rows=[row('현재 모델 v4 · Elo',E.summarize(items)),row('이전 모델 v3',E.summarize(items.map(x=>({...x,pred:x.pred.baselineV3})))),row('기존 모델 v2',E.summarize(items.map(x=>({...x,pred:x.baselineV2})))),row('리그 과거 결과 비율',E.summarize(items.map(x=>({...x,pred:x.prior})))),row('균등 확률 (33.3%)',E.summarize(items.map(x=>({...x,pred:{p:[1/3,1/3,1/3]}}))))];
   box.append(table(['모델','경기','적중률','Brier','로그 손실','O/U 적중률','득점 MAE'],items.length?rows:[]),el('p','동일 과거 경기로 비교합니다. 리그 비율 기준은 경기일 이전의 결과에만 기반하며 O/U 또는 득점을 예측하지 않습니다.','muted'));
   const trial=E.temperatureTrial(items);
   box.append(el('h3','확률 보정 실험 · Temperature Scaling'));
   if(!trial){box.append(el('p','시간순 보정 학습 및 별도 테스트에 각각 100경기 이상이 필요합니다. 더 많은 과거 경기로 실행하세요.','muted'));return;}
   box.append(el('p','보정 학습 '+trial.trainN+'경기 / '+trial.cutoff+' 이후 테스트 '+trial.testN+'경기 · T = '+trial.temperature.toFixed(2),'muted'),table(['모델','Brier','로그 손실','ECE'],[['보정 전',fmt(trial.raw.brier),fmt(trial.raw.logloss),pct(trial.rawECE)],['보정 후',fmt(trial.calibrated.brier),fmt(trial.calibrated.logloss),pct(trial.calibratedECE)]]),el('p','승무패 확률만 실험합니다. 별도 테스트에서 비교하며 현재 운영 모델에 자동 적용하지 않습니다.','muted'));
  }else{
   const pairs=items.filter(x=>E.validPred(x.record?.baselineV2));
   box.append(table(['모델','경기','적중률','Brier','로그 손실','O/U 적중률','득점 MAE'],pairs.length?[row('저장 당시 모델',E.summarize(pairs)),row('동시에 저장된 v2',E.summarize(pairs.map(x=>({...x,pred:x.record.baselineV2}))))]:[],'동시에 저장된 v2/v3 종료 경기 쌍이 쌓이면 비교합니다.'));
   box.append(el('h3','국내 입력 배당 기준 비교'));
   const market=items.filter(x=>Array.isArray(x.record?.market?.p));
   box.append(table(['모델','경기','적중률','Brier','로그 손실'],market.length?[row('저장 당시 모델',E.summarize(market)).slice(0,5),row('입력 배당 마진 제거',E.summarize(market.map(x=>({...x,pred:x.record.market})))).slice(0,5)]:[],'사전 예측 저장 시 이미 입력되어 있던 국내 배당이 있는 종료 경기만 비교합니다.'),el('p','개인 입력값 기준이며 공식 마감 배당이 아닙니다. 실제 거래 및 마감 배당 데이터가 없어 ROI·CLV는 집계하지 않습니다.','muted'));
  }
 }
 function drawChart(){
  const c=$('perfChart');if(!c||!chartData||$('performance').hidden)return;
  const w=Math.max(240,Math.floor(c.getBoundingClientRect().width)),h=285,dpr=Math.min(2,window.devicePixelRatio||1);
  c.width=w*dpr;c.height=h*dpr;
  const ctx=c.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);
  const st=getComputedStyle(document.documentElement),color=k=>st.getPropertyValue(k).trim(),muted=color('--muted'),border=color('--border'),accent=color('--accent'),blue=color('--blue');
  const L=45,R=w-15,T=15,B=h-44,X=p=>L+(R-L)*p,Y=p=>B-(B-T)*p;
  ctx.font='12px system-ui';ctx.lineWidth=1;ctx.strokeStyle=border;ctx.fillStyle=muted;
  for(let i=0;i<=5;i++){const p=i/5;ctx.beginPath();ctx.moveTo(X(p),T);ctx.lineTo(X(p),B);ctx.moveTo(L,Y(p));ctx.lineTo(R,Y(p));ctx.stroke();ctx.textAlign='center';ctx.fillText(i*20+'%',X(p),B+16);ctx.textAlign='right';ctx.fillText(i*20+'%',L-5,Y(p)+4);}
  ctx.strokeStyle=muted;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(X(0),Y(0));ctx.lineTo(X(1),Y(1));ctx.stroke();ctx.setLineDash([]);
  const points=chartData.points.filter(p=>p.n);
  ctx.strokeStyle=blue;ctx.lineWidth=2;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(X(p.p),Y(p.actual)):ctx.moveTo(X(p.p),Y(p.actual)));ctx.stroke();
  for(const p of points){ctx.fillStyle=p.n<10?muted:accent;ctx.beginPath();ctx.arc(X(p.p),Y(p.actual),Math.min(9,4+Math.sqrt(p.n)/3),0,2*Math.PI);ctx.fill();}
  ctx.fillStyle=muted;ctx.textAlign='center';ctx.fillText('평균 예측 확률', (L+R)/2,h-7);
  ctx.save();ctx.translate(12,(T+B)/2);ctx.rotate(-Math.PI/2);ctx.fillText('실제 발생 비율',0,0);ctx.restore();
 }
 function paintCalibration(items){
  chartData=E.calibration(items,$('perfCalibrationMode').value);
  $('perfECE').textContent=chartData.n?'ECE '+pct(chartData.ece)+'p · '+chartData.n+'경기':'데이터 없음';
  $('perfCalibrationTable').replaceChildren(table(['확률 구간','경기수','평균 예측','실제 비율','차이'],chartData.points.map(p=>[Math.round(p.lo*100)+'–'+Math.round(p.hi*100)+'%',p.n,pct(p.p),pct(p.actual),p.n?(Math.abs(p.p-p.actual)*100).toFixed(1)+'%p':'—'])));
  requestAnimationFrame(drawChart);
 }
 function paintGroups(items){
  const leagueRows=E.groups(items,x=>x.match.league).sort((a,b)=>b.n-a.n);
  $('perfLeagueTable').replaceChildren(table(['리그','경기','적중률','Brier','로그 손실','ECE'],leagueRows.map(x=>[names[x.key]||x.key,x.n,pct(x.accuracy),fmt(x.brier),fmt(x.logloss),pct(x.ece)])));
  const monthly=E.groups(items,x=>x.match.date.slice(0,7)).sort((a,b)=>a.key.localeCompare(b.key)).slice(-12),box=$('perfTrend');box.replaceChildren();
  if(!monthly.length){box.append(el('p','월별 종료 데이터가 쌓이면 그래프가 표시됩니다.','muted'));return;}
  const chart=el('div',null,'perf-trend');
  for(const x of monthly){const r=el('div',null,'perf-trend-row'),track=el('div',null,'perf-track'),bar=el('span');bar.style.width=pct(x.accuracy);track.append(bar);r.append(el('span',x.key),track,el('b',pct(x.accuracy)),el('small',x.n+'경기'));chart.append(r);}
  box.append(chart,table(['월','경기','Brier','로그 손실','O/U 적중률','득점 MAE'],monthly.map(x=>[x.key,x.n,fmt(x.brier),fmt(x.logloss),pct(x.ou),fmt(x.goalMAE)])));
 }
 function render(){
  const h=mode==='history',a=actualSelection(),items=h?(historical?.items||[]):a.items,m=E.summarize(items),ece=E.calibration(items).ece;
  $('perfActualControls').hidden=h;$('perfHistoryControls').hidden=!h;$('perfActual').setAttribute('aria-pressed',String(!h));$('perfHistory').setAttribute('aria-pressed',String(h));
  $('perfAuto').textContent='자동 저장 '+(auto()?'켜짐':'꺼짐');$('perfAuto').setAttribute('aria-pressed',String(auto()));
  $('perfStatus').textContent=h?(historical?names[historical.code]+' · '+historical.candidates+'개 후보 중 '+m.n+'경기 검증 · '+historical.skipped+'경기 학습 부족 제외 · 사후 재계산': '리그와 표본 범위를 선택하고 백테스트를 실행하세요.'):('현재 기기 · 사전 저장 '+a.scoped.length+'경기 · 채점 완료 '+m.n+'경기 · 대기 '+a.pending+'경기'+(lastMessage?' · '+lastMessage:''));
  $('perfScope').textContent=h?'과거 경기 재계산':'실제 사전 저장';
  $('perfSample').textContent=m.n<100?'표본 '+m.n+'경기 · 100경기 미만은 해석에 주의':'표본 '+m.n+'경기';
  $('perfKPIs').replaceChildren(...[
   ['검증 완료',String(m.n),'실제 점수 있는 경기'],['승무패 적중률',pct(m.accuracy),'높을수록 좋음'],['Brier 점수',fmt(m.brier),'승무패 · 0~2'],['로그 손실',fmt(m.logloss),'승무패 · 낮을수록 좋음'],['확률 보정 오차',ece===null?'—':(ece*100).toFixed(1)+'%p','최고 확률 ECE · 낮을수록'],['언더/오버 적중률',pct(m.ou),'2.5골 기준'],['O/U Brier',fmt(m.ouBrier),'2.5골 기준 · 0~1'],['O/U 로그 손실',fmt(m.ouLogloss),'2.5골 기준'],['득점 MAE',m.goalMAE===null?'—':m.goalMAE.toFixed(2)+'골','팀당 평균 절대 오차'],['득점 RMSE',m.goalRMSE===null?'—':m.goalRMSE.toFixed(2)+'골','큰 오차에 더 큰 벌점']
  ].map(v=>textMetric(...v)));
  paintCalibration(items);paintGroups(items);comparison(items,h);
  const candidates=items.filter(x=>ModelV3.drawCandidate(x.pred)),hits=candidates.filter(x=>x.score[0]===x.score[1]).length;
  const draws=items.filter(x=>x.score[0]===x.score[1]).length;
  $('perfCompare').append(el('h3','무승부 후보 검증'),el('p','무 26.5% 이상 · 홈승과 원정승 차이 8%p 이내 · 선택한 기록에 동일 기준으로 재계산','muted'),
   table(['구분','경기','실제 무','무승부 비율'],[['전체',items.length,draws,items.length?pct(draws/items.length):'—'],['접전 후보',candidates.length,hits,candidates.length?pct(hits/candidates.length):'—']]));

  if(!h){const versions=E.groups(items,x=>x.record.modelVersion||x.pred.version||'기존 기록');$('perfVersion').replaceChildren(table(['저장 모델','경기','적중률','Brier','로그 손실'],versions.map(x=>[x.key,x.n,pct(x.accuracy),fmt(x.brier),fmt(x.logloss)])));}else $('perfVersion').replaceChildren();
  $('perfVersionCard').hidden=h;
 }
 async function runHistory(){
  if(working)return;working=true;const button=$('perfRun'),code=$('perfHistoryLeague').value,limit=Number($('perfLimit').value);button.disabled=true;historical=null;$('perfStatus').textContent='시간순 검증 데이터 수집 중…';
  try{let data=!busy&&leagueRows(code).length&&scopeCode()===code?leagueRows(code):null;if(!data)data=(await loadLeague(code)).rows;
   $('perfStatus').textContent='과거 경기에서 사전 정보만 이용해 계산 중…';
   await new Promise(r=>setTimeout(r,30));
   historical={...E.backtest(data,date(),limit),code};render();
   if(!data.length)$('perfStatus').textContent='조회할 수 있는 경기 기록이 없습니다. 공급원 연결을 확인하세요.';
  }catch(e){$('perfStatus').textContent='검증 실패 · 데이터 연결을 확인하고 다시 시도하세요.';}
  finally{working=false;button.disabled=false;}
 }
 function bind(){
  for(const [code,name] of leagues){for(const id of ['perfLeague','perfHistoryLeague']){const o=el('option',name);o.value=code;$(id).append(o);}}
  $('perfHistoryLeague').value=scopeCode();
  $('perfActual').onclick=()=>{mode='actual';render();};$('perfHistory').onclick=()=>{mode='history';$('perfHistoryLeague').value=scopeCode();render();};
  $('perfAuto').onclick=()=>{if(!put(AUTO,!auto()))lastMessage='설정 저장 실패';else if(auto())processLeague(rows);renderRecords();render();};
  $('perfLeague').onchange=render;$('perfDays').onchange=render;$('perfCalibrationMode').onchange=render;
  $('perfRun').onclick=runHistory;
  $('perfSettle').onclick=async()=>{const b=$('perfSettle');if(b.disabled||$('settle').disabled)return;b.disabled=true;try{await $('settle').onclick();lastMessage=$('recordStatus').textContent;}finally{b.disabled=false;render();}};
  $('perfRecords').onclick=()=>document.querySelector('[data-tab="records"]').click();
  window.addEventListener('resize',drawChart);$('themeToggle').addEventListener('click',()=>requestAnimationFrame(drawChart));
  window.addEventListener('storage',e=>{if(e.key===STORE||e.key===AUTO)visibleRender();});
 }
 return {bind,render,visibleRender,processLeague,backgroundCurrent,scoreRows,scoreLive,save,matchRecord,canSave:m=>E.canSave(m,Date.now())};
})();
globalThis.Performance47=Performance47;
Performance47.bind();
if(rows.length){Performance47.processLeague(rows);renderRecords();}
