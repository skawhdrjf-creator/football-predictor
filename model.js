(function(root){
"use strict";
const validScore = x => Array.isArray(x)&&x.length===2&&x.every(n=>Number.isInteger(n)&&n>=0&&n<=30);
const key = m => [m.league,m.date,m.home,m.away].join('|');
function parse(data,league){
 if(!data || !Array.isArray(data.matches))throw Error('경기 파일 형식 오류');
 return data.matches.filter(m=>m&&typeof m.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.date)&&typeof m.team1==='string'&&typeof m.team2==='string'&&m.team1!==m.team2).map(m=>({league,date:m.date,time:typeof m.time==='string'&&/^\d{1,2}:\d{2}(?:\s*(?:Z|[+-]\d{2}:?\d{2}))?$/.test(m.time)?m.time:null,home:m.team1,away:m.team2,score:validScore(m.score?.ft)?m.score.ft:null}));
}
function merge(arr){const map=new Map();for(const m of arr)map.set(key(m),m);return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99'))}
function teamForm(rows,team,prior,venue){
 const games=rows.filter(m=>m.home===team||m.away===team).slice(-10).reverse();
 let gf=prior*4,ga=prior*4,w=4;
 for(let i=0;i<games.length;i++){const m=games[i],h=m.home===team,weight=Math.pow(.88,i)*(venue===(h?'home':'away')?1.3:1);gf+=weight*m.score[h?0:1];ga+=weight*m.score[h?1:0];w+=weight}
 return {gf:gf/w,ga:ga/w,count:games.length,games:games.slice(0,5).map(m=>{const h=m.home===team,g=m.score[h?0:1],a=m.score[h?1:0];return {date:m.date,opponent:h?m.away:m.home,score:g+':'+a,result:g>a?'승':g===a?'무':'패',venue:h?'홈':'원정'}})};
}
function distribution(lambda){let p=Math.exp(-lambda),r=[p];for(let i=1;i<=35;i++){p*=lambda/i;r.push(p)}return r}
function probabilities(lh,la){if(!Number.isFinite(lh)||!Number.isFinite(la)||lh<0||la<0)throw Error('득점 추정 오류');const h=distribution(lh),a=distribution(la);let p=[0,0,0],best=[0,0],max=-1,over=0,total=0;
 for(let i=0;i<h.length;i++)for(let j=0;j<a.length;j++){const v=h[i]*a[j];total+=v;p[i>j?0:i===j?1:2]+=v;if(i+j>=3)over+=v;if(v>max){max=v;best=[i,j]}}
 return {p:p.map(v=>v/total),over:over/total,under:1-over/total,lh,la,best};
}
function predict(rows,m){
 const past=rows.filter(x=>x.date<m.date&&x.league===m.league&&validScore(x.score)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-500);
 if(past.length<30)return null;
 const avgH=Math.max(.2,past.reduce((s,x)=>s+x.score[0],0)/past.length),avgA=Math.max(.2,past.reduce((s,x)=>s+x.score[1],0)/past.length),avg=(avgH+avgA)/2;
 const home=teamForm(past,m.home,avg,'home'),away=teamForm(past,m.away,avg,'away');
 if(home.count<3||away.count<3)return null;
 const clamp=x=>Math.max(.1,Math.min(6,x));
 return {...probabilities(clamp(avgH*(home.gf/avg)*(away.ga/avg)),clamp(avgA*(away.gf/avg)*(home.ga/avg))),home,away,training:past.length,baseline:avgH>avgA?0:2};
}
const outcome=s=>s[0]>s[1]?0:s[0]===s[1]?1:2;
const top=p=>p.indexOf(Math.max(...p));
function metrics(items){
 let n=0,hit=0,ou=0,brier=0,logloss=0,ouBrier=0,base=0,goalErr=0;
 for(const {pred,score} of items){if(!pred||!validScore(score))continue;let a=outcome(score),o=score[0]+score[1]>=3?1:0;n++;hit+=top(pred.p)===a;ou+=(pred.over>=.5?1:0)===o;brier+=pred.p.reduce((s,p,i)=>s+(p-(i===a?1:0))**2,0);logloss-=Math.log(Math.max(1e-12,pred.p[a]));ouBrier+=(pred.over-o)**2;base+=a===0;goalErr+=(Math.abs(pred.lh-score[0])+Math.abs(pred.la-score[1]))/2}
 return {n,accuracy:n?hit/n:null,ou:n?ou/n:null,brier:n?brier/n:null,logloss:n?logloss/n:null,ouBrier:n?ouBrier/n:null,baseline:n?base/n:null,goalMAE:n?goalErr/n:null};
}
function backtest(rows,today){const completed=rows.filter(m=>m.date<today&&validScore(m.score)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-100);return metrics(completed.map(m=>({pred:predict(rows,m),score:m.score})))}
const api={parse,merge,key,validScore,probabilities,predict,metrics,backtest,outcome,top};
if(typeof module!=='undefined')module.exports=api;else root.Model=api;
})(globalThis);
