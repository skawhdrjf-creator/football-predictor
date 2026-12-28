(function(root){
'use strict';
const M=typeof module==='undefined'?root.Model:require('./model.js');
const V=typeof module==='undefined'?root.ModelV3:require('./model-v3.js');
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
const dayKST=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
const isSource=m=>['api','fd'].includes(m?.source);
const probs=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&Math.abs(p.reduce((s,v)=>s+v,0)-1)<1e-6;
const validPred=p=>p&&probs(p.p)&&Number.isFinite(p.over)&&p.over>=0&&p.over<=1&&Number.isFinite(p.lh)&&p.lh>=0&&Number.isFinite(p.la)&&p.la>=0;
const knownKickoff=m=>isSource(m)&&typeof m.kickoff==='string'&&Number.isFinite(Date.parse(m.kickoff))?Date.parse(m.kickoff):null;
function before(m,ms){
 if(!m||!dayPattern.test(m.date)||!Number.isFinite(ms))return false;
 const at=knownKickoff(m);
 // Public dates lack a verified time zone. Require at least the previous Korean calendar day.
 return at!==null?ms<at:dayKST(ms)<m.date;
}
function canSave(m,now){
 if(!m||M.validScore(m.score)||M.validScore(m.liveScore)||!before(m,now))return false;
 if(isSource(m))return m.apiStatus==='NS'&&knownKickoff(m)!==null;
 return !m.apiStatus||m.apiStatus==='NS';
}
function eligible(r){return !!(r?.match&&validPred(r.pred)&&typeof r.savedAt==='string'&&before(r.match,Date.parse(r.savedAt)));}
function sameFixture(a,b,same=(x,y)=>x===y){
 if(!a||!b||a.league!==b.league||a.date!==b.date)return false;
 if(a.fixtureId!=null&&b.fixtureId!=null)return String(a.fixtureId)===String(b.fixtureId);
 if(a.fdId!=null&&b.fdId!=null)return String(a.fdId)===String(b.fdId);
 return same(a.home,b.home)&&same(a.away,b.away);
}
function compact(p){return {p:p.p.slice(),over:p.over,under:1-p.over,lh:p.lh,la:p.la,best:Array.isArray(p.best)?p.best.slice():[0,0],version:p.version||'2.0'};}
function marketProb(values){if(!Array.isArray(values)||values.length!==3||!values.every(x=>Number.isFinite(x)&&x>1))return null;const q=values.map(x=>1/x),s=q.reduce((a,b)=>a+b,0);return q.map(x=>x/s);}
function snapshot(m,p,now,kind,market){
 if(!canSave(m,now)||!validPred(p))return null;
 const match={league:m.league,date:m.date,home:m.home,away:m.away,source:m.source||'public',time:m.time||null,kickoff:m.kickoff||null,fixtureId:m.fixtureId,fdId:m.fdId};
 const r={id:M.key(m),match,pred:compact(p),savedAt:new Date(now).toISOString(),savedDay:dayKST(now),actual:null,kind,modelVersion:p.version||'2.0'};
 if(validPred(p.baselineV2))r.baselineV2=compact(p.baselineV2);
 if(market&&before(m,Date.parse(market.at))&&Date.parse(market.at)<=now){const pr=marketProb(market.values);if(pr)r.market={p:pr,at:market.at,kind:market.kind};}
 return r;
}
function finalRow(m,now){
 if(!M.validScore(m.score))return false;
 if(isSource(m))return m.apiStatus==='FT'&&knownKickoff(m)!==null&&knownKickoff(m)<now;
 return m.date<dayKST(now);
}
function asOfRows(rows,now){return rows.filter(m=>!M.validScore(m.score)||finalRow(m,now));}
function reconcile(records,rows,now,same){
 let changed=0;const updated=records.map(r=>{
  if(!eligible(r))return r;
  const candidates=rows.filter(m=>sameFixture(r.match,m,same));
  if(candidates.length!==1)return r;const m=candidates[0];
  if(!finalRow(m,now)||!before(m,Date.parse(r.savedAt))||String(m.score)===String(r.actual))return r;
  changed++;return {...r,actual:m.score.slice(),scoredAt:new Date(now).toISOString(),resultSource:m.source||'public'};
 });
 return {records:updated,changed};
}
function labeled(records){return records.filter(r=>eligible(r)&&M.validScore(r.actual)).map(r=>({pred:r.pred,score:r.actual,match:r.match,record:r}));}
const loss=p=>-Math.log(Math.max(1e-12,p));
function summarize(items){
 let n=0,hit=0,brier=0,ll=0,base=0,ng=0,mae=0,mse=0,no=0,ou=0,ob=0,ol=0;
 for(const {pred,score} of items){if(!probs(pred?.p)||!M.validScore(score))continue;const a=M.outcome(score),o=Number(score[0]+score[1]>=3);
  n++;hit+=Number(M.top(pred.p)===a);base+=Number(a===0);brier+=pred.p.reduce((s,p,i)=>s+(p-Number(i===a))**2,0);ll+=loss(pred.p[a]);
  if(Number.isFinite(pred.over)&&pred.over>=0&&pred.over<=1){no++;ou+=Number(Number(pred.over>=.5)===o);ob+=(pred.over-o)**2;ol+=loss(o?pred.over:1-pred.over);}
  if(Number.isFinite(pred.lh)&&Number.isFinite(pred.la)){ng++;const h=pred.lh-score[0],a=pred.la-score[1];mae+=(Math.abs(h)+Math.abs(a))/2;mse+=(h*h+a*a)/2;}
 }
 const avg=(x,c)=>c?x/c:null;
 return {n,accuracy:avg(hit,n),baseline:avg(base,n),brier:avg(brier,n),logloss:avg(ll,n),ou:avg(ou,no),ouBrier:avg(ob,no),ouLogloss:avg(ol,no),goalMAE:avg(mae,ng),goalRMSE:ng?Math.sqrt(mse/ng):null,ouN:no,goalN:ng};
}
function calibration(items,mode='top',bins=10){
 const groups=Array.from({length:bins},(_,i)=>({lo:i/bins,hi:(i+1)/bins,n:0,sum:0,hits:0}));
 for(const {pred,score} of items){if(!probs(pred?.p)||!M.validScore(score))continue;let p,y;
  if(mode==='over'){p=pred.over;y=Number(score[0]+score[1]>=3);}
  else{const i=mode==='top'?M.top(pred.p):Number(mode);p=pred.p[i];y=Number(M.outcome(score)===i);}
  if(!Number.isFinite(p)||p<0||p>1)continue;const b=groups[Math.min(bins-1,Math.floor(p*bins))];b.n++;b.sum+=p;b.hits+=y;
 }
 const n=groups.reduce((s,b)=>s+b.n,0);const points=groups.map(b=>({...b,p:b.n?b.sum/b.n:null,actual:b.n?b.hits/b.n:null}));
 return {n,ece:n?points.reduce((s,b)=>s+(b.n?b.n*Math.abs(b.p-b.actual):0),0)/n:null,points};
}
function priorProb(rows,m){
 const past=rows.filter(x=>x.league===m.league&&x.date<m.date&&M.validScore(x.score)).slice(-500);
 const p=[1,1,1];for(const x of past)p[M.outcome(x.score)]++;return {p:p.map(v=>v/(past.length+3))};
}
function backtest(rows,today,limit=300){
 rows=M.merge(rows);
 const complete=rows.filter(m=>m.date<today&&M.validScore(m.score)&&(isSource(m)?m.apiStatus==='FT':true)).slice(-limit);
 const items=[];
 for(const m of complete){const p=V.predict(rows,m);if(!validPred(p)||!validPred(p.baselineV2))continue;items.push({match:m,pred:p,score:m.score,baselineV2:p.baselineV2,prior:priorProb(rows,m)});}
 return {items,candidates:complete.length,skipped:complete.length-items.length};
}
function groups(items,by){const map=new Map();for(const item of items){const k=by(item);if(!map.has(k))map.set(k,[]);map.get(k).push(item);}return [...map].map(([key,data])=>({key,...summarize(data),ece:calibration(data).ece}));}
function temperature(p,t){const v=p.map(x=>Math.pow(Math.max(1e-12,x),1/t)),z=v.reduce((a,b)=>a+b,0);return v.map(x=>x/z);}
function temperatureTrial(items){
 const ordered=items.slice().sort((a,b)=>a.match.date.localeCompare(b.match.date));if(ordered.length<200)return null;
 const cutoff=ordered[Math.floor(ordered.length*.6)].match.date,train=ordered.filter(x=>x.match.date<cutoff),test=ordered.filter(x=>x.match.date>=cutoff);
 if(train.length<100||test.length<100)return null;
 const adjust=(items,t)=>items.map(x=>({...x,pred:{...x.pred,p:temperature(x.pred.p,t)}}));
 let t=1,best=summarize(train).logloss;
 for(let i=10;i<=60;i++){const candidate=i/20,v=summarize(adjust(train,candidate)).logloss;if(v<best-1e-10){best=v;t=candidate;}}
 return {temperature:t,trainN:train.length,testN:test.length,cutoff,raw:summarize(test),calibrated:summarize(adjust(test,t)),rawECE:calibration(test).ece,calibratedECE:calibration(adjust(test,t)).ece};
}
const api={asOfRows,temperature,temperatureTrial,dayKST,before,canSave,eligible,sameFixture,validPred,snapshot,marketProb,reconcile,labeled,summarize,calibration,backtest,groups,finalRow};
if(typeof module!=='undefined')module.exports=api;else root.Evaluation47=api;
})(globalThis);
