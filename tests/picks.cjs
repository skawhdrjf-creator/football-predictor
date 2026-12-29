const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx={document:{},setInterval(){},ModelV3:require('../model-v3.js'),Korean:require('../korean.js')};
const rank=vm.runInNewContext(fs.readFileSync(__dirname+'/../picks.js','utf8')+'\nPicks.rank',ctx);
const now=Date.parse('2026-12-29T04:00Z'),m={kickoff:new Date(now+3600000).toISOString(),apiStatus:'NS',league:'en.1'};
const predict=(_,g)=>{
 const team={windows:[{n:g.n??5}],lastDate:g.last||'2026-12-28'};
 return {p:[g.prob??.55,.2,.25],over:.60,under:.40,context:{home:team,away:team}}
};
const run=(data,total=false)=>rank(data,()=>[],now,total,predict).list;
assert.equal(run([m])[0].label,'홈승');assert.equal(run([m],true)[0].label,'2.5 오버');
for(const opt of [{last:'2026-12-01'},{n:4},{prob:.54},{apiStatus:'1H'},{score:[1,0]},{liveScore:[0,0]},{kickoff:null},{kickoff:new Date(now).toISOString()},{kickoff:new Date(now+8*86400000).toISOString()}])assert.equal(run([{...m,...opt}]).length,0);
const best=run([.56,.70,.65,.62].map(prob=>({...m,prob})));assert.equal(best.length,3);assert.equal(best[0].prob,.70);assert.equal(best[2].prob,.62);
console.log('OK: picks filters, ranking and both markets');
const drawRank=rank([.18,.27,.25,.26].map(d=>({...m,d})),()=>[],now,'draw',(_,g)=>({...predict(_,g),p:[.5,g.d,.5-g.d]})).list;
assert.equal(drawRank.length,3);assert.equal(drawRank[0].label,'무승부');assert.equal(drawRank[0].prob,.27);assert.equal(drawRank[2].prob,.25);
assert.equal(run([{...m,last:'2026-08-01'}],'draw').length,0);
