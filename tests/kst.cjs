const K=require('../korean.js'),M=require('../model.js'),assert=require('node:assert/strict');
function match(date,time,league='en.1'){
 return K.publicKST(M.parse({matches:[{date,time,team1:'A',team2:'B'}]},league)[0])
}
for(const [day,time,l,d,t] of [
 ['2026-12-27','16:30','en.1','2026-12-28','01:30'],
 ['2026-12-27','14:00','en.1','2026-12-27','23:00'],
 ['2026-12-29','19:30','en.1','2026-12-30','04:30'],
 ['2026-08-21','20:00','en.1','2026-08-22','04:00'],
 ['2026-12-31','15:00','en.1','2027-01-01','00:00'],
 ['2026-06-30','21:00','es.1','2026-07-01','04:00'],
 ['2026-12-29','19:30','kr.1','2026-12-29','19:30'],
 ['2026-12-29','19:30-0500','us.1','2026-12-30','09:30']
]){
 const m=match(day,time,l);assert.equal(m.date,d);assert.equal(m.time,t);assert.equal(K.publicKST(m),m)
}
for(const m of [match('2026-03-29','01:30'),match('2026-10-25','01:30'),match('2026-12-29',null),match('2026-12-29','17:30','us.1')])assert.equal(m.kst,false);
assert.equal(K.clock('2026-12-29T15:00:00Z'),'2026-12-30');
assert.equal(K.clock('2026-12-29T14:59:59Z'),'2026-12-29');
console.log('KST OK',process.env.TZ)
