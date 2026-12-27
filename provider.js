(function(root){
'use strict';
// The key lives only in this closure for the current tab. No key is stored or put in a URL.
let key='',generation=0;
const ids={'en.1':39,'en.2':40,'es.1':140,'es.2':141,'de.1':78,'de.2':79,'it.1':135,'it.2':136,'fr.1':61,'fr.2':62,'nl.1':88,'pt.1':94,'br.1':71,'us.1':253,'jp.1':98,'kr.1':292};
const memory=new Map();
const day=()=>new Date().toISOString().slice(0,10);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
function connect(k){key=String(k).trim();generation++;memory.clear();return !!key}
function disconnect(){key='';generation++;memory.clear()}
function active(){return !!key}
async function call(path,params,force=false){
 const stamp=generation,cacheId=path+'?'+new URLSearchParams(params);
 if(!key)throw Error('API 미연결');
 const old=memory.get(cacheId);if(!force&&old&&Date.now()-old.at<900000)return old.promise;
 // Cap requests made by this app; provider's actual quota may also include other devices/apps.
 const counter=load('football:v3:quota',{date:day(),count:0});if(counter.date!==day()){counter.date=day();counter.count=0}
 if(counter.count>=80)throw Error('이 기기의 일일 요청 제한 도달');
 counter.count++;if(!save('football:v3:quota',counter))throw Error('요청 제한 저장 불가');
 const promise=(async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{
  const res=await fetch('https://v3.football.api-sports.io/'+cacheId,{headers:{'x-apisports-key':key},signal:c.signal,cache:'no-store'});
  if(stamp!==generation)throw Error('연결 변경');
  if(!res.ok)throw Error('공급원 HTTP '+res.status);
  const data=await res.json();if(data.errors&&Object.keys(data.errors).length)throw Error('공급원 거절: 시즌·무료 플랜·요청 한도 확인');
  if(!Array.isArray(data.response))throw Error('응답 형식 오류');return data.response;
 }finally{clearTimeout(t)}})();
 memory.set(cacheId,{at:Date.now(),promise});return promise;
}
const normalize=s=>root.ContextV3.norm(s).replace(/\bman utd\b/g,'manchester united').replace(/\bman city\b/g,'manchester city').replace(/\bspurs\b/g,'tottenham hotspur').replace(/\bwolves\b/g,'wolverhampton wanderers').replace(/\bnottingham forest\b/g,'nottingham forest');
const matchName=(a,b)=>normalize(a)===normalize(b);
async function collect(m,force=false){
 const start=generation,id=ids[m.league];if(!key||!id)return {error:'API 미연결 또는 리그 미지원'};
 const season=Number(m.date.slice(0,4))-(m.league.startsWith('en')||/^(es|de|it|fr|nl|pt)\./.test(m.league)?Number(m.date.slice(5,7))<7?1:0:0);
 try{
 const fixtures=await call('fixtures',{league:id,season,date:m.date},force);
 const hit=fixtures.find(x=>matchName(x.teams?.home?.name,m.home)&&matchName(x.teams?.away?.name,m.away));
 if(!hit)return {error:'동일 경기 확인 불가 (시즌·팀 이름·공급 범위)'};
 const fixture=hit.fixture.id,home=hit.teams.home.id,away=hit.teams.away.id;
 const r=await Promise.allSettled([call('injuries',{fixture},force),call('fixtures/lineups',{fixture},force),call('odds',{fixture},force),call('fixtures',{team:home,last:5,status:'FT'}),call('fixtures',{team:away,last:5,status:'FT'})]);
 const data=i=>r[i].status==='fulfilled'?r[i].value:null;
 const injury=data(0),lineups=data(1),odds=data(2);
 const lastTeam=async(i,team)=>{const matches=data(i);if(!matches)return null;const eligible=matches.filter(x=>x.fixture?.date?.slice(0,10)<m.date).sort((a,b)=>b.fixture.date.localeCompare(a.fixture.date));const last=eligible[0];if(!last)return null;try{const stats=await call('fixtures/statistics',{fixture:last.fixture.id});const values=stats.find(x=>x.team?.id===team)?.statistics||[];const xg=values.find(x=>/expected.?goals|xg/i.test(x.type));return {date:last.fixture.date.slice(0,10),xg:xg&&xg.value!==null&&Number.isFinite(Number(xg.value))?Number(xg.value):null}}catch{return null}};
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
root.ProviderV3={connect,disconnect,active,collect};
})(globalThis);
