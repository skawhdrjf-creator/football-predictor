'use strict';
const Free46=(()=>{
const base='https://api.football-data.org/v4';
const codes={'en.1':'PL','en.2':'ELC','es.1':'PD','de.1':'BL1','it.1':'SA','fr.1':'FL1','nl.1':'DED','pt.1':'PPL','br.1':'BSA'};
const leagueIds={PL:39,ELC:40,PD:140,BL1:78,SA:135,FL1:61,DED:88,PPL:94,BSA:71,CL:2,WC:1,EC:4};
const states={SCHEDULED:'TBD',TIMED:'NS',IN_PLAY:'LIVE',PAUSED:'HT',FINISHED:'FT',SUSPENDED:'SUSP',POSTPONED:'PST',CANCELLED:'CANC',AWARDED:'AWD'};
let auth=null,generation=0,verified=false,times=[];const cache=new Map();
const active=()=>verified&&!!auth;
const supports=code=>Object.hasOwn(codes,code);
function disconnect(){auth=null;verified=false;generation++;cache.clear()}
function config(mode,key,url){
 const secret=String(key||'').trim();
 if(!secret||secret.length>256)throw Error('키를 확인하세요.');
 if(mode==='worker'){
  let u;try{u=new URL(url)}catch{throw Error('Worker 주소를 확인하세요.')}
  if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('본인 Worker의 https://…workers.dev 주소만 입력하세요.');
  return {url:u.origin+'/v4',headers:{Authorization:'Bearer '+secret}};
 }
 return {url:base,headers:{'X-Auth-Token':secret}};
}
async function raw(conf,path,params,force=false){
 const stamp=generation,query=new URLSearchParams(params),id=path+'?'+query;
 const hit=cache.get(id);if(!force&&hit&&Date.now()-hit.at<180000)return hit.promise;
 const now=Date.now();times=times.filter(t=>now-t<60000);if(times.length>=8)throw Error('무료 API 앱 요청 한도 · 1분 후 다시 시도');times.push(now);
 const promise=(async()=>{const c=new AbortController(),timer=setTimeout(()=>c.abort(),10000);
 try{const res=await fetch(conf.url+id,{method:'GET',redirect:'error',headers:conf.headers,signal:c.signal,cache:'no-store'});
 if(stamp!==generation)throw Error('연결 변경');
 if(res.status===401||res.status===403)throw Error('인증 또는 공급 범위 제한 · 키와 무료 플랜을 확인하세요.');
 if(res.status===429)throw Error('공급원 요청 한도 · 잠시 후 다시 시도');
 if(!res.ok)throw Error('무료 API 연결 오류 (HTTP '+res.status+')');
 const data=await res.json();if(!Array.isArray(data.matches))throw Error('무료 API 응답 형식 불일치');return data.matches;
 }catch(e){if(e.name==='TypeError')throw Error('브라우저 교차 출처(CORS) 또는 네트워크 차단 · 본인 Worker 연결을 사용하세요.');if(e.name==='AbortError')throw Error('무료 API 연결 시간 초과');throw e}
 finally{clearTimeout(timer)}})();
 cache.set(id,{at:now,promise});promise.catch(()=>{if(cache.get(id)?.promise===promise)cache.delete(id)});return promise
}
async function authenticate(mode,key,url){
 disconnect();const stamp=generation;
 try{const conf=config(mode,key,url),day=Korean.clock(new Date().toISOString());await raw(conf,'/matches',{dateFrom:Korean.shiftDay(day,-1),dateTo:Korean.shiftDay(day,1)},true);
 if(stamp!==generation)return {cancelled:true};auth=conf;verified=true;return {ok:true};
 }catch(e){return stamp===generation?{ok:false,error:String(e.message||'인증 실패')}:{cancelled:true}}
}
function fixture(x){
 const dt=x.utcDate,st=states[x.status]||'UNKNOWN',id=Number(x.id),league=x.competition?.code;
 if(!Number.isInteger(id)||!Number.isFinite(Korean.epoch(dt))||!x.homeTeam?.name||!x.awayTeam?.name||!league)return null;
 const sc=[x.score?.fullTime?.home,x.score?.fullTime?.away],ht=x.score?.halfTime;
 const usable=Model.validScore(sc),regular=st==='FT'&&usable&&(!x.score?.duration||x.score.duration==='REGULAR');
 return {free:true,fdId:id,fixture:{id:'fd:'+id,date:dt,status:{short:st}},league:{id:leagueIds[league]||'fd:'+league,name:x.competition.name},teams:{home:{name:x.homeTeam.name},away:{name:x.awayTeam.name}},goals:{home:usable?sc[0]:null,away:usable?sc[1]:null},score:{halftime:ht},regular,code:Object.keys(codes).find(k=>codes[k]===league)}
}
function toRow(f,code=f.code){
 if(!code)return null;const s=f.fixture.status.short,score=[f.goals.home,f.goals.away];
 return {league:code,date:Korean.clock(f.fixture),time:s==='TBD'?null:Korean.clock(f.fixture,'time'),kickoff:s==='TBD'?null:f.fixture.date,home:f.teams.home.name,away:f.teams.away.name,liveScore:Model.validScore(score)?score:null,score:f.regular?score:null,fdId:f.fdId,apiStatus:s,source:'fd'};
}
async function schedule(day,force=false){
 if(!active())throw Error('무료 API 미연결');
 const d=await raw(auth,'/matches',{dateFrom:Korean.shiftDay(day,-1),dateTo:Korean.shiftDay(day,1)},force);
 return [...new Map(d.map(fixture).filter(x=>x&&Korean.clock(x.fixture)===day).map(x=>[x.fixture.id,x])).values()];
}
async function leagueSeason(code,season,force=false){
 if(!active()||!supports(code))throw Error('무료 API 미지원 리그');
 const y=Number(String(season).slice(0,4));
 const d=await raw(auth,'/competitions/'+codes[code]+'/matches',{season:y},force);
 return d.map(fixture).filter(Boolean).map(x=>toRow(x,code)).filter(Boolean)
}
function bind(){
 const b=$('freeConnect'),s=$('freeStatus');if(!b)return;
 let attempt=0;
 const updateMode=()=>{$('freeWorkerFields').hidden=$('freeMode').value!=='worker';$('freeKeyLabel').textContent=$('freeMode').value==='worker'?'Worker 접속용 비밀키':'Football-data.org API 키'};
 $('freeMode').onchange=()=>{$('freeKey').value='';updateMode()};updateMode();
 b.onclick=async()=>{const k=$('freeKey').value,mode=$('freeMode').value,url=$('freeWorkerUrl').value;const a=++attempt;b.disabled=true;$('freeKey').value='';s.textContent='무료 API 확인 중…';const result=await authenticate(mode,k,url);if(a!==attempt||result.cancelled)return;b.disabled=false;s.className=result.ok?'ok':'error';s.textContent=result.ok?'✓ 무료 API 인증 완료 · 일정 및 지연 점수 제공':result.error;if(globalThis.Live41)Live41.reset();refresh(true)};
 $('freeDisconnect').onclick=()=>{attempt++;disconnect();b.disabled=false;$('freeKey').value='';s.className='muted';s.textContent='연결 해제';if(globalThis.Live41)Live41.reset();refresh()};
}
return {active,supports,authenticate,disconnect,schedule,leagueSeason,toRow,bind};
})();globalThis.Free46=Free46;
