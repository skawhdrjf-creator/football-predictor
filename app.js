const $=id=>document.getElementById(id);
const get=(k,d=[])=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let lastResult=null;
function poisson(k,lam){let p=Math.exp(-lam),s=p;for(let i=1;i<=k;i++){p*=lam/i;s+=p}return p}
function pct(x){return (x*100).toFixed(1)+'%'}
function predict(){
 const home=$('home').value.trim(),away=$('away').value.trim();
 if(!home||!away||home.toLowerCase()===away.toLowerCase()){alert('서로 다른 홈팀과 원정팀 이름을 입력하세요.');return}
 const vals=['hgf','hga','agf','aga'].map(id=>Number($(id).value));
 if(vals.some(v=>!Number.isFinite(v)||v<0||v>10)){alert('평균 득점·실점은 0~10 사이 숫자로 입력하세요.');return}
 const [hgf,hga,agf,aga]=vals;
 // 팀 공격력과 상대 수비력을 결합한 단순 포아송 기대득점 추정
 const lh=Math.max(.08,Math.min(5,(hgf+aga)/2*1.08));
 const la=Math.max(.08,Math.min(5,(agf+hga)/2*.92));
 let ph=0,pd=0,pa=0,ov=0,best=[0,0],bestP=-1;
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
   const p=poisson(i,lh)*poisson(j,la);
   if(i>j)ph+=p;else if(i===j)pd+=p;else pa+=p;
   if(i+j>=3)ov+=p;
   if(p>bestP){bestP=p;best=[i,j]}
 }
 const total=ph+pd+pa;ph/=total;pd/=total;pa/=total;
 lastResult={date:new Date().toISOString(),league:$('league').value,home,away,ph,pd,pa,over:ov,under:1-ov,score:best.join(' - '),lh,la};
 $('matchTitle').textContent=`${lastResult.league} · ${home} vs ${away}`;
 $('pHome').textContent=pct(ph);$('pDraw').textContent=pct(pd);$('pAway').textContent=pct(pa);
 $('score').textContent=lastResult.score;
 $('over').textContent=pct(ov);$('under').textContent=pct(1-ov);
 $('overBar').style.width=pct(ov);$('underBar').style.width=pct(1-ov);
 $('expected').textContent=`예상 득점: ${home} ${lh.toFixed(2)}골 / ${away} ${la.toFixed(2)}골. 포아송 분포를 이용한 기초 통계 모델이며, 부상·선발·일정·시장 배당 등은 반영하지 않습니다.`;
 $('result').classList.add('show');
}
$('predictBtn').onclick=predict;
$('savePrediction').onclick=()=>{if(!lastResult)return;const h=get('history');h.unshift(lastResult);put('history',h.slice(0,100));renderHistory();alert('예측 기록을 저장했습니다.')};
function teams(){return get('teams')}
function renderTeams(){
 const t=teams();$('teamList').innerHTML='';
 if(!t.length){$('teamList').textContent='등록된 팀이 없습니다.';return}
 t.forEach((x,i)=>{const d=document.createElement('div');d.className='history-item row';const s=document.createElement('span');s.textContent=`${x.name} · 득점 ${x.gf.toFixed(2)} / 실점 ${x.ga.toFixed(2)}`;const b=document.createElement('button');b.textContent='삭제';b.onclick=()=>{const a=teams();a.splice(i,1);put('teams',a);renderTeams()};d.append(s,b);$('teamList').append(d)})
}
$('saveTeam').onclick=()=>{const name=$('teamName').value.trim(),gf=Number($('teamGF').value),ga=Number($('teamGA').value);if(!name||gf<0||ga<0||!Number.isFinite(gf+ga)){alert('팀 이름과 올바른 평균값을 입력하세요.');return}const t=teams().filter(x=>x.name.toLowerCase()!==name.toLowerCase());t.push({name,gf,ga});put('teams',t);$('teamName').value='';renderTeams();alert('팀 데이터를 저장했습니다.')};
function loadTeam(side){const name=$(side).value.trim().toLowerCase();const x=teams().find(t=>t.name.toLowerCase()===name);if(!x){alert('해당 팀이 저장되어 있지 않습니다. 팀 데이터 탭에서 먼저 등록하세요.');return}$(side==='home'?'hgf':'agf').value=x.gf;$(side==='home'?'hga':'aga').value=x.ga}
$('loadHome').onclick=()=>loadTeam('home');$('loadAway').onclick=()=>loadTeam('away');
function renderHistory(){const h=get('history');$('historyList').innerHTML='';if(!h.length){$('historyList').textContent='저장된 기록이 없습니다.';return}h.forEach(x=>{const d=document.createElement('div');d.className='history-item';const date=new Date(x.date).toLocaleString('ko-KR');d.textContent=`${date} · ${x.league} · ${x.home} ${x.score} ${x.away} | 승 ${pct(x.ph)} / 무 ${pct(x.pd)} / 패 ${pct(x.pa)} | O2.5 ${pct(x.over)}`;$('historyList').append(d)})}
$('clearHistory').onclick=()=>{if(confirm('예측 기록을 모두 삭제할까요?')){put('history',[]);renderHistory()}};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));['predict','data','history'].forEach(id=>$(id).classList.toggle('hidden',id!==b.dataset.tab));renderTeams();renderHistory()});
$('exportData').onclick=()=>{const blob=new Blob([JSON.stringify({teams:teams(),history:get('history')},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='football-predictor-backup.json';a.click();URL.revokeObjectURL(a.href)};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.teams)||!Array.isArray(d.history))throw Error();put('teams',d.teams);put('history',d.history);renderTeams();renderHistory();alert('백업을 복원했습니다.')}catch{alert('올바른 백업 파일이 아닙니다.')}e.target.value=''};
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
renderTeams();renderHistory();
