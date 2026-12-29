(function(root){
'use strict';
const source='https://raw.githubusercontent.com/openfootball/football.json/master/';
const country={'en':'GB','es':'ES','de':'DE','it':'IT','fr':'FR','nl':'NL','pt':'PT','br':'BR','us':'US','jp':'JP','kr':'KR'};
// Team city fallback only. These are cities, not exact stadium coordinates.
const cities={
 'arsenal':'London','chelsea':'London','tottenham hotspur':'London','fulham':'London','brentford':'London','crystal palace':'London','west ham united':'London','manchester united':'Manchester','manchester city':'Manchester','liverpool':'Liverpool','everton':'Liverpool','newcastle united':'Newcastle upon Tyne','nottingham forest':'Nottingham','aston villa':'Birmingham','brighton hove albion':'Brighton','bournemouth':'Bournemouth','leeds united':'Leeds','sunderland':'Sunderland','coventry city':'Coventry','hull city':'Kingston upon Hull','ipswich town':'Ipswich','burnley':'Burnley','wolverhampton wanderers':'Wolverhampton','leicester city':'Leicester','southampton':'Southampton',
 'real madrid':'Madrid','atletico madrid':'Madrid','barcelona':'Barcelona','espanyol':'Barcelona','sevilla':'Seville','real betis':'Seville','valencia':'Valencia','villarreal':'Villarreal','athletic bilbao':'Bilbao','athletic club':'Bilbao','real sociedad':'San Sebastián','celta vigo':'Vigo','girona':'Girona','getafe':'Getafe','rayo vallecano':'Madrid','osasuna':'Pamplona','mallorca':'Palma',
 'bayern munchen':'Munich','bayern munich':'Munich','borussia dortmund':'Dortmund','rb leipzig':'Leipzig','bayer lewerkusen':'Leverkusen','bayer leverkusen':'Leverkusen','eintracht frankfurt':'Frankfurt am Main','vfb stuttgart':'Stuttgart','werder bremen':'Bremen','sc freiburg':'Freiburg im Breisgau','union berlin':'Berlin','wolfsburg':'Wolfsburg','vfl wolfsburg':'Wolfsburg','borussia monchengladbach':'Mönchengladbach','hoffenheim':'Sinsheim','tsg hoffenheim':'Sinsheim','mainz 05':'Mainz','augsburg':'Augsburg','fc augsburg':'Augsburg',
 'inter':'Milan','internazionale':'Milan','inter milan':'Milan','milan':'Milan','ac milan':'Milan','juventus':'Turin','torino':'Turin','roma':'Rome','lazio':'Rome','napoli':'Naples','atalanta':'Bergamo','fiorentina':'Florence','bologna':'Bologna','genoa':'Genoa','udinese':'Udine','parma':'Parma','como':'Como','cagliari':'Cagliari','lecce':'Lecce','verona':'Verona',
 'paris saint germain':'Paris','paris sg':'Paris','psg':'Paris','marseille':'Marseille','olympique marseille':'Marseille','lyon':'Lyon','olympique lyonnais':'Lyon','monaco':'Monaco','as monaco':'Monaco','lille':'Lille','losc lille':'Lille','nice':'Nice','rennes':'Rennes','nantes':'Nantes','lens':'Lens','strasbourg':'Strasbourg','toulouse':'Toulouse','brest':'Brest','montpellier':'Montpellier',
 'ajax':'Amsterdam','psv eindhoven':'Eindhoven','psv':'Eindhoven','feyenoord':'Rotterdam','benfica':'Lisbon','sporting cp':'Lisbon','sporting lisbon':'Lisbon','porto':'Porto','sc braga':'Braga','braga':'Braga'};
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' ').replace(/\b(fc|afc|cf|ac|as|sc|ssc|sv|vfl|vfb|1)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
function city(team){return cities[norm(team)]||null}
const memo=new Map();
async function json(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
async function cached(k,fn,ttl=3600000){const v=memo.get(k);if(v&&Date.now()-v.at<ttl)return v.p;const p=Promise.resolve().then(fn).catch(()=>null);memo.set(k,{at:Date.now(),p});return p}
async function details(code,seasons){return (await Promise.all(seasons.map(s=>cached('full:'+s+code,async()=>{const r=await json(source+s+'/'+code+'-full.json');return Array.isArray(r.matches)?r.matches:[]},3600000)))).flatMap(x=>x||[])}
const same=(a,b)=>!!a&&!!b&&(a===b||!!norm(a)&&norm(a)===norm(b)||root.Korean.same(a,b));
function historical(full,m){
 full=full.map(x=>{const r=root.Korean.publicKST({league:m.league,date:x.date,time:x.time});return {...x,date:r.date,original:x.date}});
 const exact=full.find(x=>(x.date===m.date||(m.localDate&&x.original===m.localDate))&&same(x.team1,m.home)&&same(x.team2,m.away));
 const prior=full.filter(x=>x!==exact).filter(x=>typeof x.date==='string'&&x.date<m.date&&root.Model.validScore(x.score?.ft)).sort((a,b)=>a.date.localeCompare(b.date));
 const team=(t)=>{const g=prior.filter(x=>same(x.team1,t)||same(x.team2,t)),latest=g.filter(x=>Array.isArray(x.lineup?.[same(x.team1,t)?0:1]?.starter)).at(-1),home=g.filter(x=>same(x.team1,t)&&typeof x.ground==='string').at(-1);
 const recent=g.slice(-3).reverse().map(x=>({date:x.date,players:(x.lineup?.[same(x.team1,t)?0:1]?.starter||[]).map(p=>p.name).filter(Boolean)})).filter(x=>x.players.length===11);
 return {recent,ground:home?.ground||null,groundDate:home?.date||null,latestLineup:latest?{date:latest.date,players:latest.lineup[same(latest.team1,t)?0:1].starter.map(p=>p.name).filter(Boolean)}:null}};

 const ref=exact?.referees?.[0]?.name||null;
 const games=ref?prior.filter(x=>x.referees?.[0]?.name===ref&&Array.isArray(x.bookings)&&x.bookings.every(Array.isArray)):[];
 const cards=games.flatMap(x=>x.bookings.flat());
 return {home:team(m.home),away:team(m.away),ground:exact?.ground||null,ref,refStats:games.length?{n:games.length,y:cards.filter(c=>c.type==='Y').length/games.length,r:cards.filter(c=>c.type==='R'||c.type==='YR').length/games.length}:null,lineup:exact?.lineup||null,exact:!!exact};
}
async function geo(name,cc){if(!name||!cc)return null;return cached('geo:'+name+cc,async()=>{const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name,count:'5',language:'en',countryCode:cc});const r=await json(u);return (r.results||[]).find(x=>x.country_code===cc&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude))||null},86400000)}
function distance(a,b){if(!a||!b)return null;const rad=x=>x*Math.PI/180,dlat=rad(b.latitude-a.latitude),dlon=rad(b.longitude-a.longitude),t=Math.sin(dlat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dlon/2)**2;return Math.round(6371*2*Math.asin(Math.sqrt(Math.min(1,t))))}
async function weather(loc,m){
 const ms=Date.parse(m.kickoff);
 if(!loc||!Number.isFinite(ms)||ms<Date.now()||ms-Date.now()>16*86400000)return null;
 const hour=new Date(Math.floor(ms/3600000)*3600000).toISOString().slice(0,13)+':00';
 const data=await cached('hour:'+loc.latitude+','+loc.longitude,async()=>{
  const u=new URL('https://api.open-meteo.com/v1/forecast');
  u.search=new URLSearchParams({latitude:loc.latitude,longitude:loc.longitude,hourly:'temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,wind_gusts_10m',timezone:'GMT',forecast_days:'16'});
  return (await json(u)).hourly
 },1800000);
 const i=data?.time?.indexOf(hour);
 if(!(i>=0)||!Number.isFinite(data.temperature_2m?.[i]))return null;
 return {date:root.Korean.clock(hour+'Z'),time:root.Korean.clock(hour+'Z','time'),temp:data.temperature_2m[i],rain:data.precipitation_probability?.[i],wind:data.wind_speed_10m?.[i],gust:data.wind_gusts_10m?.[i],humidity:data.relative_humidity_2m?.[i]}
}
async function collect(m,seasons,today,onPartial){
 const cc=country[m.league.split('.')[0]],full=await details(m.league,seasons),hist=historical(full,m);
 const groundCity=g=>g?.includes(',')?g.split(',').at(-1).trim():null;
 const homeCity=m.venueCity||groundCity(hist.ground||hist.home.ground)||city(m.home),awayCity=groundCity(hist.away.ground)||city(m.away);
 const [h,a]=await Promise.all([geo(homeCity,cc),geo(awayCity,cc)]);
 const basic={hist,homeCity,awayCity,elevation:h?.elevation,distance:distance(h,a),weather:null};
 if(onPartial)onPartial(basic);
 return {...basic,weather:m.date>=today?await weather(h,m):null};
}
root.ContextV3={weather,collect,history:historical,norm,distance,city};
})(globalThis);
