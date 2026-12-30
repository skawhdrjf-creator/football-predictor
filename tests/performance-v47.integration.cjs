process.chdir(require('node:path').join(__dirname,'..'));
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const files=fs.readFileSync('index.html','utf8'),ids=new Map(),tabs=[],storage=new Map();
const handlers=new Map();const fakeCanvas=new Proxy({}, {get:(a,k)=>a[k]??(()=>{}),set:(a,k,v)=>(a[k]=v,true)});
class N{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.attrs={};this.hidden=false;this._text='';this._value='';this.className='';this.disabled=false;this.listeners={};this.classList={toggle:(k,b)=>{let s=new Set(this.className.split(' ').filter(Boolean));if(b??!s.has(k))s.add(k);else s.delete(k);this.className=[...s].join(' ');},add:k=>{this.classList.toggle(k,true)},remove:k=>this.classList.toggle(k,false),contains:k=>this.className.split(' ').includes(k)}}
 get textContent(){return this._text+this.children.map(x=>x.textContent||'').join('')}set textContent(v){this._text=String(v??'');this.children=[]}
 get innerText(){return this.textContent}set innerText(v){this.textContent=v}
 get value(){return this._value}set value(v){this._value=String(v??'')}
 append(...args){for(const a of args){if(a==null)continue;this.children.push(typeof a==='string'?Object.assign(new N('span'),{textContent:a}):a);if(this.tagName==='SELECT'&&!this._value&&a.tagName==='OPTION')this._value=a.value}}
 replaceChildren(...a){this.children=[];this._text='';if(this.tagName==='SELECT')this._value='';this.append(...a)}
 setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]||null}
 addEventListener(k,v){(this.listeners[k]??=[]).push(v)}
 click(){this.onclick?.();for(const f of this.listeners.click||[])f()}
 querySelector(){return null} querySelectorAll(){return []}
 getBoundingClientRect(){return {width:500}}getContext(){return fakeCanvas}
 scrollIntoView(){}focus(){}
}
for(const m of files.matchAll(/<([\w-]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){
 const node=new N(m[1]);node.id=m[3];node.hidden=/\bhidden\b/.test(m[2]);const o=m[2].match(/\bvalue="([^"]*)"/);if(o)node.value=o[1];const ap=m[2].match(/aria-pressed="([^"]*)"/);if(ap)node.setAttribute('aria-pressed',ap[1]);ids.set(node.id,node);
}
for(const m of files.matchAll(/<button\b[^>]*data-tab="([^"]+)"[^>]*>/g)){const n=new N('button');n.dataset.tab=m[1];tabs.push(n);}
for(const [k,v] of Object.entries({period:'upcoming',recordFilter:'all',compareWindow:'10',liveLeague:'all',liveFilter:'all',perfLeague:'all',perfDays:'0',perfLimit:'300',perfCalibrationMode:'top',freeMode:'direct'}))ids.get(k).value=v;
const doc={hidden:false,documentElement:new N('html'),getElementById:k=>ids.get(k)||null,createElement:k=>new N(k),querySelectorAll:s=>s==='[data-tab]'?tabs:[],querySelector:s=>{const m=s.match(/data-tab=["']?([\w-]+)/);return m?tabs.find(x=>x.dataset.tab===m[1]):null}};
const today=Date.now(),day=n=>new Date(today+n*86400000+9*3600000).toISOString().slice(0,10),teams=['Arsenal FC','Chelsea FC','Liverpool FC','Manchester City FC','Tottenham Hotspur FC','Everton FC','Fulham FC','Newcastle United FC'];
const matches=Array.from({length:360},(_,i)=>{const h=i%8,a=(h+1+Math.floor(i/8)%7)%8;return {date:day(i-360),team1:teams[h],team2:teams[a],score:{ft:[i%4,(i*5+1)%3]}}});
const old=matches.at(-1),saved={id:['en.1',old.date,old.team1,old.team2].join('|'),match:{league:'en.1',date:old.date,home:old.team1,away:old.team2},pred:{p:[.55,.25,.2],over:.57,under:.43,lh:1.6,la:.9,best:[1,0],version:'3.0'},savedDay:day(-2),savedAt:new Date(today-2*86400000).toISOString(),actual:null};
storage.set('football:v2:records',JSON.stringify([saved]));
for(let i=1;i<=5;i++)matches.push({date:day(i),time:'19:00',team1:teams[i],team2:teams[(i+3)%8]});
let intervals=[];
const context=vm.createContext({console,document:doc,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{onLine:true},location:{protocol:'http:'},window:null,innerWidth:1280,devicePixelRatio:1,getComputedStyle:()=>({getPropertyValue:()=> '#777'}),requestAnimationFrame:f=>f(),setTimeout,clearTimeout,setInterval:f=>(intervals.push(f),1),clearInterval(){},AbortController,URL,URLSearchParams,Blob,fetch:async()=>({ok:true,json:async()=>({matches})}),alert(){},addEventListener(){},confirm:()=>true});
context.window=context;context.globalThis=context;
for(const script of [...files.matchAll(/<script src="([^?"]+)\?v=[^"]+"><\/script>/g)].map(x=>x[1]))vm.runInContext(fs.readFileSync(script,'utf8'),context,{filename:script});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await pause(50);
 const board=ids.get('matches');
 const league=ids.get('league');
 assert.equal(league.value,'all');assert.equal(league.children[0].textContent,'전체 리그');
 assert.equal(vm.runInContext('new Set(rows.map(m=>m.league)).size',context),16);
 assert.equal(JSON.parse(storage.get('football:v2:records')).length,81);
 assert.match(board.textContent,/프리미어리그/);assert.match(board.textContent,/라리가/);
 assert.ok(vm.runInContext("rows.every((m,i)=>!i||rows[i-1].date<=m.date&&(rows[i-1].date!==m.date||(rows[i-1].time||'99')<=(m.time||'99')))",context));
 ids.get('teamSearch').value='라리가';ids.get('teamSearch').oninput();
 assert.doesNotMatch(board.textContent,/프리미어리그/);
 board.children.find(x=>x.className==='match-wrap').children[0].click();
 assert.match(ids.get('analysis').textContent,/라리가/);assert.equal(ids.get('standingsLeague').value,'es.1');
 assert.equal(vm.runInContext("leagueRows().every(m=>m.league==='es.1')",context),true);
 ids.get('teamSearch').value='';league.value='en.1';await league.onchange();
 assert.doesNotMatch(board.textContent,/라리가/);assert.equal(ids.get('standingsLeague').hidden,true);
 const choose=label=>board.children[0].children.find(x=>x.textContent===label).click();
 choose('무승부');assert.match(board.textContent,/날짜별 무승부 확률순/);assert.match(board.textContent,/동점 중 최빈/);
 choose('승무패');assert.match(board.textContent,/최빈 점수/);
 choose('언더오버');assert.match(board.textContent,/2.5골/);
 choose('최근 전적');assert.match(board.textContent,/오른쪽이 최신/);
 choose('국내 배당');assert.match(board.textContent,/미입력/);
 choose('간단히');assert.doesNotMatch(board.textContent,/미입력/);
 choose('승무패');assert.match(board.textContent,/예측/);
 ids.get('period').value='past';ids.get('period').onchange();
 const count=board.children.length;board.children.at(-1).click();assert.ok(board.children.length>count);
 ids.get('period').value='upcoming';ids.get('period').onchange();
 let r=JSON.parse(storage.get('football:v2:records'));assert.equal(r.length,81);assert.deepEqual(r.find(x=>x.id===saved.id).actual,old.score.ft);assert.deepEqual(r.find(x=>x.id===saved.id).pred,saved.pred);
 tabs.find(x=>x.dataset.tab==='performance').click();assert.match(ids.get('perfStatus').textContent,/채점 완료 1경기/);assert.equal(ids.get('perfKPIs').children.length,10);assert.ok(ids.get('perfChart').width>200);
 ids.get('perfCalibrationMode').value='over';ids.get('perfCalibrationMode').onchange();assert.match(ids.get('perfECE').textContent,/ECE/);
 ids.get('perfHistory').click();await ids.get('perfRun').onclick();assert.match(ids.get('perfStatus').textContent,/300경기 검증/);assert.match(ids.get('perfCompare').textContent,/보정 후/);
 ids.get('perfActual').click();ids.get('perfAuto').click();assert.equal(JSON.parse(storage.get('football:v47:auto')),false);
 await vm.runInContext('refresh(true)',context);
 r=JSON.parse(storage.get('football:v2:records'));assert.equal(r.length,81);assert.deepEqual(r.find(x=>x.id===saved.id).pred,saved.pred);
 vm.runInContext('showAnalysis(rows.find(m=>!m.score))',context);await pause(10);assert.match(ids.get('analysis').textContent,/최초 예측 저장 완료/);
 tabs.find(x=>x.dataset.tab==='live').click();await pause(10);tabs.find(x=>x.dataset.tab==='records').click();assert.match(ids.get('recordList').textContent,/실제/);
 context.fetch=async url=>({ok:!url.endsWith('/es.1.json'),json:async()=>({matches})});
 for(const key of [...storage.keys()])if(key.includes('es.1:'))storage.delete(key);
 league.value='all';await vm.runInContext('refresh(true)',context);
 assert.match(ids.get('status').textContent,/15개 리그 표시/);
 assert.match(ids.get('leagueCoverage').textContent,/라리가 · 일정 미제공/);
 const stale=league.onchange();league.value='it.1';await league.onchange();await stale;
 assert.ok(vm.runInContext("rows.length>0&&rows.every(m=>m.league==='it.1')",context));
 console.log('PASS mock DOM integration: existing record retained and scored, 80 unique automatic snapshots across 16 leagues, actual and historical dashboards, calibration, chronological holdout, disabled auto tracking, existing match and live navigation');
})().catch(e=>{console.error(e);process.exit(1)});
