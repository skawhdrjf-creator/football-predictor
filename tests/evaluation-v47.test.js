'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const M=require('../model.js'),V=require('../model-v3.js'),E=require('../evaluation-v47.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' != '+b);
const t=Date.parse('2026-12-28T01:00:00Z'),match={league:'en.1',date:'2026-12-28',home:'A',away:'B',source:'api',fixtureId:3,apiStatus:'NS',kickoff:'2026-12-28T10:00:00Z'};
const p={p:[.8,.15,.05],over:.6,lh:1.7,la:.8,best:[1,0],version:'3.0'};
test('Brier, logarithmic loss, O/U, MAE and RMSE match hand calculation',()=>{
 const s=E.summarize([{pred:p,score:[2,1]}]);
 near(s.brier,.065);near(s.logloss,-Math.log(.8));near(s.ouBrier,.16);near(s.ouLogloss,-Math.log(.6));near(s.goalMAE,.25);near(s.goalRMSE,Math.sqrt((.3**2+.2**2)/2));assert.equal(s.accuracy,1);assert.equal(s.ou,1);
 assert.equal(E.summarize([]).logloss,null);
 assert.ok(E.summarize([{pred:{p:[0,.5,.5]},score:[2,1]}]).logloss>25);
});
test('ECE bins are weighted, include 100%, handle empty buckets and class-specific results',()=>{
 const a=[{pred:p,score:[2,1]},{pred:p,score:[0,1]},{pred:{...p,p:[1,0,0]},score:[1,0]}];
 const c=E.calibration(a);assert.equal(c.n,3);near(c.ece,.2);assert.equal(c.points[9].n,1);assert.equal(c.points[0].p,null);
 near(E.calibration(a,'over').ece,.6-1/3);assert.equal(E.calibration([]).ece,null);
});
test('immutable pre-kickoff snapshot; rejects after kickoff, playing, TBD, completed and uncertain same-day public',()=>{
 const r=E.snapshot(match,p,t,'auto',{values:[1.8,3.5,5],at:'2026-12-27T12:00:00Z'});
 assert.ok(r&&E.eligible(r));near(r.market.p.reduce((a,b)=>a+b),1);
 assert.equal(E.snapshot(match,p,Date.parse(match.kickoff),'auto'),null);
 for(const m of [{...match,apiStatus:'1H'},{...match,apiStatus:'TBD'},{...match,score:[1,0]},{...match,liveScore:[0,0]},{...match,source:'public'}])assert.equal(E.snapshot(m,p,t,'auto'),null);
 assert.ok(E.snapshot({...match,source:'public',date:'2026-12-29'},p,t,'auto'));
 assert.equal(E.snapshot({...match,source:'public',date:'2026-12-29'},p,t,'auto',{values:[2,3,4],at:'2026-12-30T00:00:00Z'}).market,undefined);
});
test('scoring uses only confirmed final and same date, excludes late records and preserves original probability',()=>{
 const r=E.snapshot(match,p,t,'auto'),after=Date.parse('2026-12-28T13:00:00Z'),done={...match,apiStatus:'FT',score:[2,1]};
 let v=E.reconcile([r], [{...done,apiStatus:'2H'}],after);assert.equal(v.changed,0);
 v=E.reconcile([r], [{...done,date:'2026-12-29'}],after);assert.equal(v.changed,0);
 v=E.reconcile([r], [done],after);assert.equal(v.changed,1);assert.deepEqual(v.records[0].actual,[2,1]);assert.deepEqual(v.records[0].pred,r.pred);assert.equal(r.actual,null);
 assert.equal(E.reconcile(v.records,[done],after).changed,0);
 assert.equal(E.reconcile([{...r,savedAt:'2026-12-28T11:00:00Z'}],[done],after).changed,0);
 assert.equal(E.reconcile([r],[{...done,fixtureId:5}],after).changed,0);
 assert.equal(E.labeled(v.records).length,1);
});
test('public data and time boundaries are conservative; live result cannot be trained as final',()=>{
 const pub={...match,source:'public',kickoff:null};const r=E.snapshot(pub,p,Date.parse('2026-12-27T01:00:00Z'),'manual');assert.ok(r);
 assert.equal(E.reconcile([r],[{...pub,score:[2,1]}],t).changed,0);
 assert.equal(E.reconcile([r],[{...pub,score:[2,1]}],Date.parse('2026-12-29T00:00:00Z')).changed,1);
 assert.equal(E.asOfRows([{...pub,date:'2026-12-30',score:[4,0]}],t).length,0);
 assert.equal(E.asOfRows([{...match,apiStatus:'2H',score:[1,0]}],t).length,0);
});
function fixtureRows(n){const team=['A','B','C','D','E','F','G','H'];return Array.from({length:n},(_,i)=>{const h=i%8,a=(h+1+Math.floor(i/8)%7)%8;return {league:'en.1',date:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),home:team[h],away:team[a],score:[i%4,(i*5+1)%3]};});}
test('walk-forward excludes future and insufficient training; temperature calibration has a disjoint evaluation set',()=>{
 const all=fixtureRows(350),today='2026-12-28',b=E.backtest(all,today,300);
 assert.ok(b.items.length>=250);assert.equal(b.candidates,300);
 const m=b.items[10].match,original=V.predict(all,m),altered=all.map(x=>x.date>=m.date?{...x,score:[30,30]}:x);
 assert.deepEqual(V.predict(altered,m).p,original.p);
 const c=E.temperatureTrial(b.items);assert.ok(c&&c.trainN>=100&&c.testN>=100);assert.equal(c.trainN+c.testN,b.items.length);assert.ok(c.temperature>=.5&&c.temperature<=3);
 assert.equal(c.raw.n,c.calibrated.n);
 assert.equal(E.temperatureTrial(b.items.slice(0,50)),null);
});
