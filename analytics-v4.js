(function(root){
'use strict';
const M=typeof module==='undefined'?root.Model:require('./model.js');
function goals(l){if(!Number.isFinite(l)||l<0||l>6)throw Error('invalid lambda');const a=[Math.exp(-l)];for(let i=1;i<=35;i++)a.push(a[i-1]*l/i);return a}
function distribution(h,a){
 const H=goals(h),A=goals(a),scores=[],totals=Array(71).fill(0);let total=0,btts=0;
 for(let i=0;i<H.length;i++)for(let j=0;j<A.length;j++){const p=H[i]*A[j];scores.push({h:i,a:j,p});totals[i+j]+=p;total+=p;if(i&&j)btts+=p}
 scores.forEach(x=>x.p/=total);return {scores:scores.sort((a,b)=>b.p-a.p),totals:totals.map(x=>x/total),btts:btts/total,homeClean:A[0],awayClean:H[0]};
}
function table(rows,from,to){
 const map=new Map();for(const m of rows){if(!M.validScore(m.score)||m.date<from||m.date>=to)continue;
 for(const [team,gf,ga] of [[m.home,...m.score],[m.away,m.score[1],m.score[0]]]){const t=map.get(team)||{team,n:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};t.n++;t.gf+=gf;t.ga+=ga;t.w+=gf>ga;t.d+=gf===ga;t.l+=gf<ga;t.pts+=gf>ga?3:gf===ga?1:0;map.set(team,t)}}
 return [...map.values()].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.team.localeCompare(b.team));
}
function summary(rows,team,n,cutoff){
 const games=rows.filter(m=>m.date<cutoff&&M.validScore(m.score)&&(m.home===team||m.away===team)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-n);
 const a={n:games.length,w:0,d:0,l:0,gf:0,ga:0,cs:0,btts:0,form:[]};
 for(const m of games){const [g,c]=m.home===team?m.score:[m.score[1],m.score[0]];a.gf+=g;a.ga+=c;a.w+=g>c;a.d+=g===c;a.l+=g<c;a.cs+=c===0;a.btts+=g>0&&c>0;a.form.push(g>c?'승':g===c?'무':'패')}
 return a;
}
const api={distribution,table,summary};if(typeof module==='undefined')root.AnalyticsV4=api;else module.exports=api;
})(globalThis);
