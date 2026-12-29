(function(root){
'use strict';
// The key lives only in this closure for the current tab. No key is stored or put in a URL.
let key='',generation=0,verified=false,quota=null,plan='',requestTimes=[];
const ids={'en.1':39,'en.2':40,'es.1':140,'es.2':141,'de.1':78,'de.2':79,'it.1':135,'it.2':136,'fr.1':61,'fr.2':62,'nl.1':88,'pt.1':94,'br.1':71,'us.1':253,'jp.1':98,'kr.1':292};
const memory=new Map();
const day=()=>new Date().toISOString().slice(0,10);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
function disconnect(){key='';generation++;verified=false;quota=null;plan='';memory.clear()}
function active(){return !!key&&verified}
function paid(){return active()&&quota?.limit>100&&!/free/i.test(plan)}
function appLimit(){return paid()?Math.floor(quota.limit*.8):80}
function usage(){return active()?{plan,paid:paid(),limit:quota.limit,used:quota.day===day()?quota.used:null,appLimit:appLimit()}:null}
function allowRequest(){
 const now=Date.now();requestTimes=requestTimes.filter(t=>now-t<60000);
 if(requestTimes.length>=(paid()?30:10))throw Error('분당 요청 제한 도달 · 1분 후 다시 시도하세요.');
 requestTimes.push(now);
}
// Translate only known error categories. Never render raw provider messages because they may include private fields.
function describeError(errors){
 const entries=typeof errors==='string'?[['error',errors]]:Object.entries(errors||{});
 const codes=entries.map(([k])=>String(k).toLowerCase()).join(' ');
 const body=entries.map(([,v])=>typeof v==='string'?v:'').join(' ').toLowerCase();
 const text=codes+' '+body;
 if(/rate.?limit|too many|per minute|minute limit/.test(text))return '분당 요청 제한 · 1분 후 다시 조회하세요.';
 if(/quota|daily limit|requests limit|request limit|requests.*remaining|requests.*exhausted|\brequests\b/.test(codes+' '+body))return '요청 한도 제한 · 공식 대시보드의 사용량을 확인하세요.';
 if(/plan|subscription|season.*(access|available|allow)|free.*season/.test(text)){
  const years=[...new Set((body.match(/\b20[0-9]{2}\b/g)||[]))].slice(0,6);
  return '무료 플랜 또는 시즌 접근 제한'+(years.length?' · 공급원 안내 연도: '+years.join(', '):'')+' · 인증 자체와는 별개입니다.';
 }
 if(/token|key|auth|credential/.test(text))return 'API 인증 거절 · 설정에서 키를 다시 인증하세요.';
 if(/season/.test(text))return '시즌 요청 미지원 · 해당 시즌의 공급 범위를 확인하세요.';
 if(/league|fixture|parameter|date|timezone/.test(text))return '경기 조회 조건 또는 공급 범위 제한 · 다른 날짜/리그를 확인하세요.';
 return 'API 데이터 요청 거절 · 공식 대시보드에서 플랜과 요청량을 확인하세요.';
}
async function authenticate(k){
 disconnect();const stamp=generation;const candidate=String(k||'').trim();
 if(!candidate)return {ok:false,error:'API 키를 입력하세요.'};
 const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);
 try{
  allowRequest();
  const res=await fetch('https://v3.football.api-sports.io/status',{headers:{'x-apisports-key':candidate},signal:c.signal,redirect:'error',cache:'no-store'});
  if(stamp!==generation)return {cancelled:true};
  if(res.status===401||res.status===403)return {ok:false,error:'인증 거절 · API-Football 직접 발급 키인지 확인하세요.'};
  if(res.status===429)return {ok:false,error:'공급원 요청 제한 · 잠시 후 다시 시도하세요.'};
  if(!res.ok)return {ok:false,error:'공급원 HTTP '+res.status};
  const data=await res.json();
  if(stamp!==generation)return {cancelled:true};
  if(data.errors&&Object.keys(data.errors).length)return {ok:false,error:'인증 거절 · 키 또는 구독 상태를 공식 대시보드에서 확인하세요.'};
  const x=data.response;
  if(!x||Array.isArray(x)||typeof x!=='object'||typeof x.subscription?.active!=='boolean'||!x.requests)return {ok:false,error:'상태 응답 확인 불가 · 공식 대시보드에서 구독 상태 확인 필요'};
  if(!x.subscription.active)return {ok:false,error:'계정 구독이 활성 상태가 아닙니다. 구독 활성화 여부를 확인하세요.'};
  const used=Number(x.requests.current),limit=Number(x.requests.limit_day);
  quota={used:Number.isFinite(used)&&used>=0?used:null,limit:Number.isFinite(limit)&&limit>0?limit:null,day:day()};
  key=candidate;verified=true;plan=typeof x.subscription.plan==='string'?x.subscription.plan.slice(0,50):'확인 불가';
  // Return only operational fields, never account identity or credentials.
  return {ok:true,...usage()};
 }catch(e){return stamp!==generation?{cancelled:true}:{ok:false,error:e.name==='AbortError'?'인증 요청 시간 초과':e.message==='Failed to fetch'?'연결 실패 · 브라우저 네트워크 또는 CORS 확인':String(e.message).startsWith('분당 요청 제한')?e.message:'상태 확인 실패'};}
 finally{clearTimeout(t)}
}
async function call(path,params,force=false){
 const stamp=generation,cacheId=path+'?'+new URLSearchParams(params);
 if(!active())throw Error('API 미인증');
 const old=memory.get(cacheId),ttl=path==='fixtures/lineups'?60000:path==='fixtures'&&params.date?120000:900000;if(!force&&old&&Date.now()-old.at<ttl)return old.promise;
 // Cap requests made by this app; provider's actual quota may also include other devices/apps.
 const counter=load('football:v3:quota',{date:day(),count:0});if(counter.date!==day()){counter.date=day();counter.count=0}
 if(counter.count>=appLimit())throw Error('이 기기의 일일 요청 제한 도달');
 if(quota?.day===day()&&quota.used!==null&&quota.limit!==null&&quota.used>=quota.limit)throw Error('공급원 일일 요청 한도 도달');
 allowRequest();
 if(quota?.day===day()&&quota.used!==null)quota.used++;
 counter.count++;if(!save('football:v3:quota',counter))throw Error('요청 제한 저장 불가');
 const promise=(async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{
  const res=await fetch('https://v3.football.api-sports.io/'+cacheId,{headers:{'x-apisports-key':key},signal:c.signal,redirect:'error',cache:'no-store'});
  if(stamp!==generation)throw Error('연결 변경');
  if(res.status===429)throw Error('공급원 요청 한도 제한 · 잠시 후 조회하거나 대시보드 사용량 확인');
  if(res.status===401||res.status===403)throw Error('공급원 접근 거절 (HTTP '+res.status+') · 인증 또는 플랜 권한 확인');
  if(!res.ok)throw Error('공급원 HTTP '+res.status);
  const remaining=res.headers?.get?.('x-ratelimit-requests-remaining');
  if(remaining!==null&&remaining!==undefined&&remaining!==''&&Number.isFinite(Number(remaining))&&quota?.limit!==null){const actual=quota.limit-Number(remaining);if( actual>=0&&actual<=quota.limit){quota.used=actual;quota.day=day()}}
  const data=await res.json();if(data.errors&&Object.keys(data.errors).length)throw Error(describeError(data.errors));
  if(!Array.isArray(data.response))throw Error('응답 형식 오류');return data.response;
 }finally{clearTimeout(t)}})();
 memory.set(cacheId,{at:Date.now(),promise});promise.catch(()=>{if(memory.get(cacheId)?.promise===promise)memory.delete(cacheId)});return promise;
}
const normalize=s=>root.ContextV3.norm(s).replace(/\bman utd\b/g,'manchester united').replace(/\bman city\b/g,'manchester city').replace(/\bspurs\b/g,'tottenham hotspur').replace(/\bwolves\b/g,'wolverhampton wanderers').replace(/\bnottingham forest\b/g,'nottingham forest');
const matchName=(a,b)=>normalize(a)===normalize(b)||root.Korean?.same(a,b);
async function collect(m,force=false){
 const start=generation,id=ids[m.league];if(!active()||!id)return {error:'API 미연결 또는 리그 미지원'};
 const season=Number(m.date.slice(0,4))-(m.league.startsWith('en')||/^(es|de|it|fr|nl|pt)\./.test(m.league)?Number(m.date.slice(5,7))<7?1:0:0);
 try{
 const fixtures=await call('fixtures',m.fixtureId?{id:m.fixtureId}:{league:id,season,date:m.date,timezone:'Asia/Seoul'},force);
 const hit=fixtures.find(x=>matchName(x.teams?.home?.name,m.home)&&matchName(x.teams?.away?.name,m.away));
 if(!hit)return {error:'동일 경기 확인 불가 (시즌·팀 이름·공급 범위)'};
 const fixture=hit.fixture.id,home=hit.teams.home.id,away=hit.teams.away.id;
 const r=await Promise.allSettled([call('injuries',{fixture},force),call('fixtures/lineups',{fixture},force),call('odds',{fixture},force),call('fixtures',{team:home,last:10,status:'FT'}),call('fixtures',{team:away,last:10,status:'FT'})]);
 const data=i=>r[i].status==='fulfilled'?r[i].value:null;
 const injury=data(0),lineups=data(1),odds=data(2);
 const lastTeam=async(i,team)=>{const matches=data(i);if(!matches)return null;const eligible=matches.filter(x=>root.Korean.clock(x.fixture)<m.date).sort((a,b)=>b.fixture.date.localeCompare(a.fixture.date));const last=eligible[0];if(!last)return null;try{const stats=await call('fixtures/statistics',{fixture:last.fixture.id});const values=stats.find(x=>x.team?.id===team)?.statistics||[];const xg=values.find(x=>/expected.?goals|xg/i.test(x.type));return {date:root.Korean.clock(last.fixture),xg:xg&&xg.value!==null&&Number.isFinite(Number(xg.value))?Number(xg.value):null}}catch{return null}};
 const [hStats,aStats]=await Promise.all([lastTeam(3,home),lastTeam(4,away)]);
 if(start!==generation)return {error:'연결 변경'};
 // Only compare snapshots from the same bookmaker and same market; never fabricate opening odds.
 let snapshots=[];
 for(const book of odds?.[0]?.bookmakers||[]){const bet=book.bets?.find(b=>b.id===1||b.name==='Match Winner');if(!bet)continue;const prices=['Home','Draw','Away'].map(k=>Number(bet.values?.find(v=>v.value===k)?.odd));if(prices.every(v=>Number.isFinite(v)&&v>1)){snapshots.push({book:book.name,bookId:book.id,prices,at:new Date().toISOString()})}}
 const storage='football:v3:odds:'+fixture,prev=load(storage,[]),movement=snapshots.map(s=>{const p=prev.find(x=>x.bookId===s.bookId);return {...s,previous:p?.prices||null,previousAt:p?.at||null}});
 if(snapshots.length)save(storage,snapshots);
 return {fixture,ref:hit.fixture.referee||null,venue:hit.fixture.venue||null,injury,lineups,odds:movement,hStats,aStats,errors:r.filter(x=>x.status==='rejected').length};
 }catch(e){return {error:e.message==='Failed to fetch'?'연결 불가 (브라우저 CORS 또는 네트워크)':String(e.message||'조회 실패')}}
}
async function schedule(day,force=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('날짜를 확인하세요.');
 const fixtures=paid()?(await Promise.all([call('fixtures',{date:root.Korean.shiftDay(day,-1),timezone:'UTC'},force),call('fixtures',{date:day,timezone:'UTC'},force)])).flat():await call('fixtures',{date:day,timezone:'Asia/Seoul'},force);
 return [...new Map(fixtures.filter(x=>Number.isInteger(x.fixture?.id)&&x.teams?.home?.name&&x.teams?.away?.name&&root.Korean.clock(x.fixture)===day).map(x=>[x.fixture.id,x])).values()];

}
async function confirmed(id,force=false){return call('fixtures/lineups',{fixture:id},force)}
function project(frames,absent=[]){
 if(!frames.length)return null;
 const candidates=new Map(),latest=frames[0].lineup;
 const id=p=>p.id??p.name;
 for(const [i,f] of frames.entries()){
  for(const {player:p} of f.lineup.startXI){
   if(!p?.name||absent.includes(id(p)))continue;
   const key=id(p),r=candidates.get(key)||{player:p,n:0,weight:0};
   r.n++;r.weight+=[4,3,2][i];candidates.set(key,r)
  }
 }
 const ordered=[...candidates.values()].sort((a,b)=>b.weight-a.weight);
 const chosen=[],seen=new Set();
 for(const slot of latest.startXI){
  const pos=slot.player?.pos;
  if(!pos)return null;
  const r=ordered.find(c=>c.player.pos===pos&&!seen.has(id(c.player)));
  if(!r)return null;
  seen.add(id(r.player));chosen.push({player:{...r.player,grid:slot.player.grid},starts:r.n})
 }
 return {...latest,coach:null,startXI:chosen}
}
async function expected(item){
 const stamp=generation,cutoff=root.Korean.epoch(item.fixture),out=[];
 if(!Number.isFinite(cutoff))return out;
 const fixture=item.fixture.id;
 const [inj,official]=await Promise.allSettled([call('injuries',{fixture}),call('fixtures/lineups',{fixture})]);
 if(stamp!==generation)return [];
 for(const side of ['home','away']){
  const team=item.teams?.[side];if(!team?.id||stamp!==generation)continue;
  try{
   const fixtures=await call('fixtures',{team:team.id,last:10,status:'FT'});
   const prior=fixtures.filter(f=>f.fixture?.status?.short==='FT'&&root.Korean.epoch(f.fixture)<Math.min(Date.now(),cutoff)).sort((a,b)=>root.Korean.epoch(b.fixture)-root.Korean.epoch(a.fixture)).slice(0,3);
   const frames=[];
   for(const f of prior){
    if(stamp!==generation)return [];
    try{
     const lineups=await call('fixtures/lineups',{fixture:f.fixture.id,team:team.id});
     const hit=lineups.find(x=>x.team?.id===team.id&&x.startXI?.length===11);
     if(hit)frames.push({lineup:hit,date:new Date(root.Korean.epoch(f.fixture)).toISOString()})
    }catch{}
   }
   const confirmed=official.value?.find(x=>x.team?.id===team.id&&x.startXI?.length===11);
   const missing=(inj.value||[]).filter(x=>x.team?.id===team.id&&x.player?.type==='Missing Fixture');
   const usable=frames.filter(x=>cutoff-Date.parse(x.date)<=45*86400000);
   const lineup=confirmed||cutoff<=Date.now()?null:project(usable,missing.map(x=>x.player.id??x.player.name));
   out.push({side,confirmed,frames,missing,injuryKnown:inj.status==='fulfilled',lineup,n:usable.length})
  }catch(e){if(stamp===generation)out.push({side,error:String(e.message||'이전 선발 조회 실패')})}
 }
 return stamp===generation?out:[]
}
async function leagueSeason(code,season,force=false){
 const id=ids[code],year=Number(String(season).slice(0,4));if(!id||!Number.isInteger(year))throw Error('리그 또는 시즌 미지원');
 const fixtures=await call('fixtures',{league:id,season:year,timezone:'Asia/Seoul'},force);
 const out=[];
 for(const x of fixtures){const f=x.fixture,h=x.teams?.home,a=x.teams?.away,s=f?.status?.short;
  if(!Number.isInteger(f?.id)||!h?.name||!a?.name||h.name===a.name||!Number.isFinite(root.Korean.epoch(f))||['PST','CANC','ABD','AWD','WO','SUSP'].includes(s))continue;
  const d=new Date(root.Korean.epoch(f)),score=[x.goals?.home,x.goals?.away];
  out.push({league:code,date:root.Korean.clock(f),time:s==='TBD'?null:root.Korean.clock(f,'time'),kickoff:s==='TBD'?null:d.toISOString(),home:h.name,away:a.name,venueCity:f.venue?.city,homeId:h.id,awayId:a.id,apiSeason:x.league?.season??year,homeLogo:h.logo,awayLogo:a.logo,liveScore:root.Model.validScore(score)?score:null,elapsed:f.status?.elapsed,score:s==='FT'&&root.Model.validScore(score)?score:null,fixtureId:f.id,apiStatus:s,source:'api'});
 }
 return [...new Map(out.map(x=>[x.fixtureId,x])).values()];
}
async function details(id,force=false){
 return Promise.allSettled([call('fixtures/statistics',{fixture:id},force),call('fixtures/events',{fixture:id},force),call('injuries',{fixture:id},force)]);
}
async function report(item,force=false){
 const stamp=generation,fixture=item.fixture?.id,h=item.teams?.home?.id,a=item.teams?.away?.id,league=item.league?.id,season=item.league?.season;
 if(!active()||![fixture,h,a].every(Number.isInteger))throw Error('경기 ID 또는 API 연결 확인 필요');
 const tasks={lineups:()=>call('fixtures/lineups',{fixture},force),injuries:()=>call('injuries',{fixture},force),odds:()=>call('odds',{fixture},force),
  h2h:()=>call('fixtures/headtohead',{h2h:h+'-'+a,last:10},force),home:()=>call('fixtures',{team:h,last:10,status:'FT'},force),away:()=>call('fixtures',{team:a,last:10,status:'FT'},force)};
 if(Number.isInteger(league)&&Number.isInteger(season))tasks.standings=()=>call('standings',{league,season},force);
 if(['1H','HT','2H','ET','BT','P','FT','AET','PEN','LIVE'].includes(item.fixture?.status?.short))tasks.players=()=>call('fixtures/players',{fixture},force);
 const pairs=Object.entries(tasks),results=await Promise.allSettled(pairs.map(([,fn])=>fn()));
 if(stamp!==generation)throw Error('연결 변경');return Object.fromEntries(pairs.map(([k],i)=>[k,results[i]]));
}
root.ProviderV3={authenticate,disconnect,active,paid,usage,collect,schedule,confirmed,expected,leagueSeason,details,report,ids,describeError,project};
})(globalThis);
