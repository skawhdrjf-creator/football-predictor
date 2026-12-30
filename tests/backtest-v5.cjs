// Run with node tests/backtest-v5.cjs /path/to/openfootball/football.json
// Data: https://github.com/openfootball/football.json/tree/d2e7f3a19cc33c927bc094a6206e6251475cfa20
// One previous and one target season, only earlier dates are used for every prediction.
// Rows v3, v4. Columns 1X2 accuracy, log loss, Brier and over 2.5 Brier.
const K=require(__dirname+'/../korean.js');
const V=require(__dirname+'/../model-v3.js'),M=require(__dirname+'/../model.js');
for(const y of [2024,2025]){
 const metrics=data=>[0,1].map(i=>{const s=data.reduce((s,[v3,v4,a])=>{
 const p=i?v4:v3,k=M.outcome(a);
 return [s[0]+(k===M.top(p.p)),s[1]-Math.log(p.p[k]),s[2]+p.p.reduce((v,r,j)=>v+(r-(j===k))**2,0),s[3]+(p.over-(a[0]+a[1]>2))**2]},[0,0,0,0]);return s.map(n=>+(n/data.length).toFixed(5))});
 const all=[];
 for(const l of ['en','es','de','it','fr']){
 const games=year=>{
   const file=require('node:path').resolve(process.argv[2],year+'-'+(year-1999),l+'.1.json');
   return M.parse(require(file),l+'.1').filter(m=>M.validScore(m.score)).map(K.publicKST)
 };
 const test=games(y),rows=M.merge([...games(y-1),...test]);let data=[];
 for(const m of test){const p=V.predict(rows,m);if(p)data.push([p.baselineV3,p,m.score])}all.push(...data);console.log(l,data.length,metrics(data))}
 console.log(y,all.length,metrics(all))
 const draws=list=>list.filter(([,p,s])=>s[0]===s[1]).length;
 const close=all.filter(([,p])=>V.drawCandidate(p));
 console.log('draw candidates, actual draws, original hits',close.length,draws(close),close.filter(([,p,s])=>M.top(p.p)===M.outcome(s)).length);
 const high=all.filter(([,p])=>p.p[1]>=0.30);
 console.log('draws overall, n, draws >=30%, n',draws(all),all.length,draws(high),high.length)
}
