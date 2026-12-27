'use strict';
const Domestic45=(()=>{
const STORE='football:v45:domestic-odds';
const canonical=n=>Korean.team(String(n||'')).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const num=v=>{const s=String(v??'').trim();return /^\d+(?:\.\d{1,3})?$/.test(s)&&Number(s)>1&&Number(s)<=1000?Number(s):null};
const odds=values=>{const a=values.map(num);return a.length===3&&a.every(x=>x!==null)?a:null};
function key(date,league,home,away){const d=new Date(date+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date&&league&&String(home||'').trim()&&String(away||'').trim()&&canonical(home)!==canonical(away)?['match',date,league,canonical(home),canonical(away)].join('|'):null}
function identity(m,item){
 if(item?.fixture?.id&&Number.isInteger(item.fixture.id)){
  const k=key(Korean.clock(item.fixture),item.league?.id,item.teams?.home?.name,item.teams?.away?.name);return {primary:'api:'+item.fixture.id,secondary:k}
 }
 if(!m)return null;const k=key(m.date,ProviderV3.ids[m.league]||m.league,m.home,m.away);
 return {primary:m.fixtureId?'api:'+m.fixtureId:k,secondary:k}
}
function records(){const x=get(STORE,{});return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}
function read(id){if(!id?.primary)return null;const x=records(),r=[x[id.primary],x[id.secondary]].filter(v=>v&&odds(v.values)&&typeof v.at==='string').sort((a,b)=>b.at.localeCompare(a.at))[0];return r||null}
function format(v){return Number(v).toFixed(2)}
function set(id,values,kind){
 const v=odds(values);if(!id?.primary||!v)return false;const all=records(),r={values:v,kind,at:new Date().toISOString()};
 all[id.primary]=r;if(id.secondary)all[id.secondary]=r;
 const keys=Object.keys(all);if(keys.length>2000)for(const k of keys.sort((a,b)=>String(all[a]?.at).localeCompare(String(all[b]?.at))).slice(0,keys.length-2000))delete all[k];
 return put(STORE,all)
}
function remove(id){const all=records();delete all[id.primary];if(id.secondary)delete all[id.secondary];return put(STORE,all)}
function refreshLists(){renderMatches();if(globalThis.Live41)Live41.redraw?.()}
function mini(m,item){
 const r=read(identity(m,item));if(!r)return null;const wrap=el('div',null,'domestic-mini');wrap.append(el('span','국내 입력','domestic-label'));for(const [i,n] of ['승','무','패'].entries()){const cell=el('span',null,'domestic-value');cell.append(el('small',n),el('b',format(r.values[i])));wrap.append(cell)}return wrap
}
function mount(box,m,item){
 const id=identity(m,item);if(!id?.primary)return;
 const section=el('section',null,'report-block domestic-section');section.append(el('h3','국내 배당 기록','report-heading'),el('p','직접 입력 또는 파일 가져오기 · 공식 실시간 연동 아님 · 축구 일반 승무패(정규시간)','section-note'));
 const controls=el('div',null,'domestic-inputs'),fields=[];
 for(const [i,n] of ['홈승','무승부','원정승'].entries()){const group=el('div');const label=el('label',n),input=el('input');input.type='number';input.min='1.01';input.max='1000';input.step='0.01';input.inputMode='decimal';input.placeholder='—';input.setAttribute('aria-label','국내 '+n);fields.push(input);group.append(label,input);controls.append(group)}
 const row=el('div',null,'domestic-actions'),save=el('button','국내 배당 저장','report-refresh'),del=el('button','삭제'),source=el('a','베트맨 공식 사이트 확인');source.href='https://www.betman.co.kr/';source.target='_blank';source.rel='noopener noreferrer';row.append(save,del,source);
 const status=el('p',null,'section-note');section.append(controls,row,status);box.append(section);
 function paint(){const r=read(id);fields.forEach((f,i)=>f.value=r?format(r.values[i]):'');status.textContent=r?'저장된 자료 · '+(r.kind==='csv'?'파일 가져오기':'직접 입력')+' · 입력 시각 '+Korean.clock(r.at)+' '+Korean.clock(r.at,'time')+' KST':'국내 배당을 입력하거나 설정에서 CSV 파일을 가져오세요.';del.disabled=!r}
 save.onclick=()=>{if(!odds(fields.map(f=>f.value))){status.textContent='승·무·패 배당을 모두 1보다 큰 숫자로 입력하세요.';return}if(!set(id,fields.map(f=>f.value),'manual')){status.textContent='저장 실패 · 브라우저 저장공간 확인';return}paint();refreshLists()};
 del.onclick=()=>{if(remove(id)){paint();refreshLists()}else status.textContent='삭제 실패'};
 paint()
}
function parseCSV(s){
 if(s.charCodeAt(0)===0xFEFF)s=s.slice(1);const out=[];let row=[],field='',quoted=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else quoted=false}else field+=c}
 else if(c==='"'&&!field)quoted=true;else if(c===','){row.push(field);field=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))out.push(row);row=[];field=''}else field+=c}
 if(quoted)throw Error('CSV 따옴표 형식 오류');row.push(field);if(row.some(x=>x.trim()))out.push(row);return out
}
function importCSV(s){
 const rows=parseCSV(s);if(rows.length<2||rows.length>501)throw Error('CSV 데이터는 최대 500경기까지 가져올 수 있습니다.');
 const headers=rows.shift().map(x=>x.trim().toLowerCase());const required=['date','league','home','away','home_odds','draw_odds','away_odds'];
 if(required.some(k=>!headers.includes(k)))throw Error('CSV 열 이름이 양식과 다릅니다.');
 const now=new Date().toISOString(),all=records(),seen=new Set();
 for(const [i,row] of rows.entries()){const f=k=>String(row[headers.indexOf(k)]??'').trim(),league=ProviderV3.ids[f('league')]||(/^\d+$/.test(f('league'))?Number(f('league')):null),k=key(f('date'),league,f('home'),f('away')),v=odds([f('home_odds'),f('draw_odds'),f('away_odds')]);
 if(!k||!v||!Number.isFinite(Date.parse(f('date')+'T00:00:00Z')))throw Error((i+2)+'행의 날짜·리그·팀·배당을 확인하세요.');
 if(seen.has(k))throw Error((i+2)+'행 중복 경기');seen.add(k);all[k]={values:v,kind:'csv',at:now};
 const id=f('fixture_id');if(id){if(!/^\d+$/.test(id)||Number(id)<=0)throw Error((i+2)+'행 경기 ID 오류');all['api:'+id]=all[k]}
 }
 if(Object.keys(all).length>2000)throw Error('저장 가능한 경기 자료 한도 초과');if(!put(STORE,all))throw Error('저장 실패');return rows.length
}
function bind(){
 const file=$('domesticCsv'),status=$('domesticCsvStatus'),download=$('domesticTemplate');if(!file||!status||!download)return;
 download.onclick=()=>{const blob=new Blob(['\ufeffdate,league,home,away,home_odds,draw_odds,away_odds,fixture_id\n'],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download='domestic-odds-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 file.onchange=async()=>{const f=file.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('파일 크기 1MB 제한');const n=importCSV(await f.text());status.textContent=n+'경기 배당 가져오기 완료 · 경기 날짜/팀/리그가 같으면 목록에 표시';refreshLists()}catch(e){status.textContent=e.message||'가져오기 실패'}finally{file.value=''}}
}
return {mount,mini,bind,importCSV,identity,read};
})();globalThis.Domestic45=Domestic45;
