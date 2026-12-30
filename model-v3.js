(function(root){
'use strict';
const base=typeof module==='undefined'?root.Model:require('./model.js');
const days=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const past=(rows,m)=>rows.filter(x=>x.league===m.league&&x.date<m.date&&base.validScore(x.score)).sort((a,b)=>a.date.localeCompare(b.date));
const teamRows=(rs,t)=>rs.filter(x=>x.home===t||x.away===t);
function summarize(rs,t,date){
 const g=teamRows(rs,t),form=g.slice(-20),last=form.at(-1);
 const windows=[5,10,20].map(n=>{const a=form.slice(-n);let gf=0,ga=0,w=0,d=0;for(const x of a){const h=x.home===t;const [f,o]=h?x.score:[x.score[1],x.score[0]];gf+=f;ga+=o;w+=f>o;d+=f===o}return {n:a.length,gf:a.length?gf/a.length:null,ga:a.length?ga/a.length:null,w,d,l:a.length-w-d}});
 const recent=g.filter(x=>days(date,x.date)<=14).length,rest=last?days(date,last.date):null;
 // Missing recent results do not imply an unusually long rest interval.
 return {windows,rest:rest!==null&&rest<=10?rest:null,lastDate:last?.date??null,recent14:rest!==null&&rest<=10?recent:null};
}
function strength(rs,t,prior,venue){
 let gf=prior*5,ga=prior*5,w=5;
 teamRows(rs,t).slice(-20).reverse().forEach((m,i)=>{const h=m.home===t,weight=Math.pow(.93,i)*(venue===(h?'home':'away')?1.35:1);gf+=weight*m.score[h?0:1];ga+=weight*m.score[h?1:0];w+=weight});
 return {gf:gf/w,ga:ga/w};
}
function blendElo(old,rs,m){
 const ratings=new Map(),get=t=>ratings.get(t)??0;
 for(const x of rs){
  const h=get(x.home),a=get(x.away),exp=1/(1+10**((a-h-55)/400));
  const result=x.score[0]===x.score[1] ? 0.5 :x.score[0]>x.score[1]?1:0;
  const delta=22*(result-exp);
  ratings.set(x.home,h+delta);ratings.set(x.away,a-delta)
 }
 const gap=clamp(get(m.home)-get(m.away),-300,300);
 const mean=i=>rs.reduce((sum,x)=>sum+x.score[i],0)/rs.length;
 const lh=clamp(.55*old.lh+.45*mean(0)*Math.exp(gap/500),.1,6);
 const la=clamp(.55*old.la+.45*mean(1)*Math.exp(-gap/500),.1,6);
 return {...old,...base.probabilities(lh,la),version:'4.0',ratingGap:Math.round(gap),baselineV3:{p:old.p,lh:old.lh,la:old.la,over:old.over,under:old.under}}
}
function predict(rows,m){
 const old=base.predict(rows,m);if(!old)return null;
 const rs=past(rows,m).slice(-600),h=summarize(rs,m.home,m.date),a=summarize(rs,m.away,m.date);
 const avgH=Math.max(.2,rs.reduce((s,x)=>s+x.score[0],0)/rs.length),avgA=Math.max(.2,rs.reduce((s,x)=>s+x.score[1],0)/rs.length),avg=(avgH+avgA)/2;
 const hs=strength(rs,m.home,avg,'home'),as=strength(rs,m.away,avg,'away');
 const restDiff=h.rest!==null&&a.rest!==null?clamp((h.rest-a.rest)*.012,-.06,.06):0;
 const density=h.recent14!==null&&a.recent14!==null?clamp((a.recent14-h.recent14)*.012,-.04,.04):0;
 const adjust=restDiff+density;
 const lh=clamp((.65*old.lh+.35*avgH*(hs.gf/avg)*(as.ga/avg))*Math.exp(adjust),.1,6);
 const la=clamp((.65*old.la+.35*avgA*(as.gf/avg)*(hs.ga/avg))*Math.exp(-adjust),.1,6);
 const h2h=rs.filter(x=>(x.home===m.home&&x.away===m.away)||(x.home===m.away&&x.away===m.home)).slice(-5).reverse().map(x=>({date:x.date,home:x.home,away:x.away,score:x.score}));
 return blendElo({...old,...base.probabilities(lh,la),version:'3.0',baselineV2:{p:old.p,over:old.over,under:old.under,lh:old.lh,la:old.la,best:old.best},context:{home:h,away:a,h2h,restEffect:adjust}},rs,m);
}
function compare(rows,today){const list=rows.filter(m=>m.date<today&&base.validScore(m.score)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-100);const pairs=list.map(m=>({old:base.predict(rows,m),next:predict(rows,m),score:m.score})).filter(x=>x.old&&x.next);return {v2:base.metrics(pairs.map(x=>({pred:x.old,score:x.score}))),v3:base.metrics(pairs.map(x=>({pred:x.next,score:x.score})))}}
function drawCandidate(p){
 return p.p[1]>=.265&&Math.abs(p.p[0]-p.p[2])<=.080000000001
}
function tieScore(p){
 let top=0,best=0,prob=Math.exp(-p.lh-p.la);
 for(let i=0;i<=35;i++){
  if(prob>best){top=i;best=prob}
  prob*=p.lh*p.la/((i+1)*(i+1))
 }
 return {score:top+' : '+top,prob:best}
}
const api={drawCandidate,tieScore,predict,compare,summarize,days,past};
if(typeof module==='undefined')root.ModelV3=api;else module.exports=api;
})(globalThis);
