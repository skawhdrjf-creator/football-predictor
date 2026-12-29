const assert=require('node:assert/strict');
global.Model=require('../model.js');global.Korean=require('../korean.js');require('../context.js');require('../provider.js');
const frame=names=>({lineup:{startXI:names.map((name,i)=>({player:{name,id:name,pos:i===0?'G':i<5?'D':i<8?'M':'F'}}))}});
const names=Array.from({length:11},(_,i)=>'A'+i),alt=[...names];alt[4]='B4';
const frames=[frame(names),frame(alt),frame(alt)];
const pick=ProviderV3.project(frames,['A4']);
assert.equal(pick.startXI.length,11);assert.equal(pick.startXI.some(x=>x.player.name==='A4'),false);
assert.ok(pick.startXI.some(x=>x.player.name==='B4'&&x.starts===2));
assert.equal(ProviderV3.project(frames,['A0']),null);
const g={date:'2026-12-27',time:'19:00',team1:'Home',team2:'Away',score:{ft:[1,0]},lineup:[{starter:names.map(name=>({name}))}]};
const m=Korean.publicKST({...g,league:'en.1',home:'Home',away:'Away'});
const h=ContextV3.history([g,{...g,date:'2026-12-20'}],m);
assert.equal(h.exact,true);assert.equal(h.home.recent.length,1);assert.equal(h.home.recent[0].date,'2026-12-21');
Date.now=()=>Date.parse('2026-12-26T00:00Z');
global.fetch=async url=>({ok:true,json:async()=>({hourly:{time:['2026-12-27T18:00','2026-12-27T19:00'],temperature_2m:[1,5],precipitation_probability:[0,80]}})});
(async()=>{
 const w=await ContextV3.weather({latitude:51,longitude:0},m);
 assert.equal(w.date,'2026-12-28');assert.equal(w.time,'04:00');assert.equal(w.temp,5);assert.equal(w.rain,80);
 assert.equal(await ContextV3.weather(null,m),null);
 console.log('OK: prior lineups, injury replacements, KST and forecast hour');
})().catch(e=>{console.error(e);process.exitCode=1})
