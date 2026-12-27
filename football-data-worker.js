// Cloudflare Worker (module). Deploy to your own account. Set FOOTBALL_DATA_TOKEN and APP_ACCESS_KEY as encrypted secrets.
// No secret belongs in this file, GitHub, URL parameters or browser storage.
const ORIGIN='https://skawhdrjf-creator.github.io';
const allowed=new Set(['PL','ELC','PD','BL1','SA','FL1','DED','PPL','BSA','CL','WC','EC']);
const response=(status,body,origin)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin===ORIGIN?{'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Authorization'}:{})}});
export default {async fetch(request,env){
 const origin=request.headers.get('Origin'),url=new URL(request.url);
 if(origin!==ORIGIN)return response(403,{error:'origin'},origin);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Authorization','Vary':'Origin','Cache-Control':'no-store'}});
 if(request.method!=='GET')return response(405,{error:'method'},origin);
 if(!env.FOOTBALL_DATA_TOKEN||!env.APP_ACCESS_KEY||env.APP_ACCESS_KEY.length<24)return response(503,{error:'configuration'},origin);
 if(request.headers.get('Authorization')!=='Bearer '+env.APP_ACCESS_KEY)return response(401,{error:'auth'},origin);
 const path=url.pathname;let match;
 if(path==='/v4/matches'){
  const from=url.searchParams.get('dateFrom'),to=url.searchParams.get('dateTo');
  if(!from||!to||!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||!Number.isFinite(Date.parse(from))||!Number.isFinite(Date.parse(to))||Date.parse(to)-Date.parse(from)!==172800000||[...url.searchParams.keys()].some(k=>!['dateFrom','dateTo'].includes(k)))return response(400,{error:'date-range'},origin);
 }else if((match=path.match(/^\/v4\/competitions\/([A-Z0-9]+)\/matches$/))&&allowed.has(match[1])){
  const season=url.searchParams.get('season');if(!/^20\d{2}$/.test(season||'')||[...url.searchParams.keys()].some(k=>k!=='season'))return response(400,{error:'season'},origin);
 }else return response(404,{error:'path'},origin);
 try{
 const remote=await fetch('https://api.football-data.org'+path+url.search,{headers:{'X-Auth-Token':env.FOOTBALL_DATA_TOKEN,'Accept':'application/json'},redirect:'error'});
 if(!remote.ok)return response(remote.status,{error:'upstream'},origin);
 const data=await remote.json();if(!Array.isArray(data.matches))return response(502,{error:'upstream-format'},origin);
 // Return only fixture fields needed by the app, no account information or raw upstream error data.
 const matches=data.matches.map(m=>({id:m.id,utcDate:m.utcDate,status:m.status,competition:{code:m.competition?.code,name:m.competition?.name},homeTeam:{name:m.homeTeam?.name},awayTeam:{name:m.awayTeam?.name},score:{fullTime:m.score?.fullTime,halfTime:m.score?.halfTime,duration:m.score?.duration}}));
 return response(200,{matches},origin);
 }catch{return response(502,{error:'upstream'},origin)}
}};
