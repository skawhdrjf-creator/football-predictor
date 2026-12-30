const assert=require('node:assert/strict'),V=require('../model-v3.js'),M=require('../model.js'),A=require('../analytics-v4.js');
assert.ok(V.drawCandidate({p:[.4075,.265,.3275]}));
assert.ok(!V.drawCandidate({p:[.408,.265,.327]}));
assert.ok(!V.drawCandidate({p:[.37,.26,.37]}));
const p=M.probabilities(1.68,1.39);
assert.equal(M.top(p.p),0);assert.equal(V.tieScore(p).score,'1 : 1');assert.ok(Math.abs(V.tieScore(p).prob-.108)<.001);
for(const h of [.1,1.68,2.8,5.8])for(const a of [.1,1.39,2.8,5.9]){
 const p=M.probabilities(h,a),tie=V.tieScore(p),ties=A.distribution(h,a).scores.filter(x=>x.h===x.a);
 assert.ok(Math.abs(tie.prob-ties[0].p)<1e-8);
 assert.ok(Math.abs(p.p[1]-ties.reduce((n,x)=>n+x.p,0))<1e-8)
}
console.log('PASS draw thresholds and correct score probabilities');
