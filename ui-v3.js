(function(root){
'use strict';
const E=(tag,t,cls)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;if(cls)x.className=cls;return x};
const missing='미확인 · 예측 미반영';
function item(box,k,v){const d=E('div',null,'context-row');d.append(E('strong',k),E('div',v||missing,'muted'));box.append(d)}
const val=x=>Number.isFinite(x)?String(x):'미확인';
const formatLineup=x=>Array.isArray(x)&&x.length?x.map(y=>(root.Korean.team(y.team?.name||'팀'))+' · '+(y.formation||'전술 미확인')+' · '+root.Korean.person(y.coach?.name)+' / '+(y.startXI||[]).map(p=>p.player?.name).filter(Boolean).map(root.Korean.person).join(', ')).join('\n'):null;
function showFactors(box,p,m){
 box.append(E('h3','전력·일정 변수'));
 const f=E('div',null,'context-grid');
 for(const [name,c] of [[m.home,p.context.home],[m.away,p.context.away]]){const x=E('div',null,'context-row');x.append(E('strong',root.Korean.team(name)));for(const w of c.windows)x.append(E('div','최근 '+w.n+'경기 · '+w.w+'승 '+w.d+'무 '+w.l+'패 · 득 '+(w.gf===null?'–':w.gf.toFixed(2))+' / 실 '+(w.ga===null?'–':w.ga.toFixed(2)),'muted'));x.append(E('div','휴식일 대용: '+(c.rest===null?'최신 결과 부족':c.rest+'일')+' · 최근 14일 리그 '+(c.recent14===null?'미확인':c.recent14+'경기'),'muted'));f.append(x)}
 box.append(f,E('p','리그 경기 기록으로만 피로도·휴식을 근사합니다. 컵대회·실제 체력은 미확인. 최근 기록이 10일 넘게 비면 일정 보정을 적용하지 않습니다.','muted'));
 item(box,'맞대결 (경기일 이전 최대 5경기)',p.context.h2h.map(g=>g.date+' '+root.Korean.team(g.home)+' '+g.score.join(':')+' '+root.Korean.team(g.away)).join('\n')||'기록 부족');
 const v2=p.baselineV2;const row=E('div',null,'context-row');row.append(E('strong','2차 → 3차 비교'),E('div',['홈승','무','원정승'].map((label,i)=>label+' '+(v2.p[i]*100).toFixed(1)+'% → '+(p.p[i]*100).toFixed(1)+'%').join(' · '),'muted'));box.append(row);
}
function renderPublic(box,c,m){
 box.replaceChildren(E('h3','공개 데이터 · 경기 환경'));
 const h=c.hist,homeGround=h.ground||h.home.ground;
 item(box,'경기장',homeGround?homeGround+(h.ground?' · 해당 경기 공급 기록':' · 과거 홈 경기장 ('+h.home.groundDate+'), 예정 경기장 미확정'):'미확인 · '+(c.homeCity?'홈 도시 추정 '+c.homeCity:'홈 도시도 미확인'));
 item(box,'원정 이동 거리',c.distance===null?missing:c.awayCity+' → '+c.homeCity+' 약 '+c.distance+'km (도시 중심 직선 거리 · 실제 이동 경로 아님)');
 const w=c.weather;item(box,'날씨 · 경기일 일별 예보',w?'최저 '+val(w.min)+'°C / 최고 '+val(w.max)+'°C · 강수 '+val(w.rain)+'mm · 최대 풍속 '+val(w.wind)+'km/h · '+w.date+' / Open-Meteo · 킥오프 시각 예보 아님':(m.score?'과거 날씨 미연동':'예보 범위 밖 또는 공급원 미확인'));
 item(box,'경기장 고도 / 잔디 / 실제 이동 / 시차',missing);
 const historical=[['홈',h.home],['원정',h.away]].map(([side,x])=>x.latestLineup?side+' '+x.latestLineup.date+' 실제 선발: '+x.latestLineup.players.map(root.Korean.person).join(', '):side+' 과거 선발 미확인').join('\n');
 item(box,'경기일 이전 마지막 확인 선발 (현재 선발 아님)',historical);
 const exact=h.lineup?.map((x,i)=>(i?'원정':'홈')+': '+(x.starter||[]).map(p=>p.name).filter(Boolean).join(', ')).join('\n');item(box,'해당 경기 기록 선발',exact||missing);
 item(box,'해당 경기 심판 / 과거 카드 통계',h.ref?h.ref+(h.refStats?' · 과거 '+h.refStats.n+'경기, 경기당 경고 '+h.refStats.y.toFixed(1)+' / 퇴장 '+h.refStats.r.toFixed(1):' · 과거 표본 부족'):missing);
 box.append(E('p','공급원: OpenFootball 상세 경기 기록, 도시 추정, Open-Meteo(비상업 테스트). 날씨/거리/심판/선발은 설명용이며 검증된 과거 자료가 없어 확률 가중치에는 넣지 않았습니다.','muted'));
}
function renderProvider(box,p){
 box.replaceChildren(E('h3','API-Football · 추가 데이터'));
 if(p.error){box.append(E('p',p.error,'error'));for(const k of ['결장자','선발·감독·전술','심판','실제 xG','배당률/변동'])item(box,k,missing);return}
 item(box,'경기장 / 심판',[p.venue?.name,p.venue?.city,p.ref].filter(Boolean).join(' · '));
 const injury=p.injury?.map(x=>(root.Korean.team(x.team?.name||''))+' '+root.Korean.person(x.player?.name)+' · '+[x.player?.type,x.player?.reason].filter(Boolean).map(root.Korean.term).join(' / ')).join('\n');
 item(box,'결장·부상 정보',injury||'공급 응답에 확인된 항목 없음 (결장자 없음으로 확정하지 않음)');
 item(box,'선발 / 감독 / 포메이션',formatLineup(p.lineups)||missing);
 item(box,'감독·심판 성향','실제 포메이션/심판 명단만 제공. 감독 전술 이력 및 심판 성향은 통계 표본이 없으면 미확인.');
 item(box,'최근 확인 실제 xG (팀별 직전 확인 경기)',[p.hStats?.xg!=null?'홈 '+p.hStats.xg+' ('+p.hStats.date+')':'홈 미확인',p.aStats?.xg!=null?'원정 '+p.aStats.xg+' ('+p.aStats.date+')':'원정 미확인'].join(' / '));
 const odds=p.odds?.slice(0,5).map(s=>s.book+' · '+s.prices.map(v=>v.toFixed(2)).join(' / ')+(s.previous?' · 직전 조회 '+s.previous.map(v=>v.toFixed(2)).join(' / ')+' ('+s.previousAt+')':' · 이전 조회 없음')).join('\n');
 item(box,'승무패 배당 · 동일 업체 직전 조회 비교',odds||missing);
 if(p.errors)box.append(E('p','일부 공급 요청 실패 또는 공급 범위 제한: '+p.errors+'건','error'));
 box.append(E('p','공급 데이터는 개인 브라우저에서만 조회됩니다. 실제 xG와 모델 예상 득점은 별개입니다. 추가 변수는 아직 확률에 미반영.','muted'));
}
function mount(box,p,m,seasons,today,isCurrent){
 showFactors(box,p,m);const publicBox=E('div',null,'context-block'),apiBox=E('div',null,'context-block');box.append(publicBox,apiBox);
 publicBox.append(E('p','공개 경기 환경 확인 중…','muted'));
 renderProvider(apiBox,{error:root.ProviderV3.active()?'추가 데이터 확인 중…':'API 키 미연결 · 설정에서 연결하면 경기 선택 시 조회합니다.'});
 root.ContextV3.collect(m,seasons,today,c=>{if(isCurrent())renderPublic(publicBox,c,m)}).then(c=>{if(isCurrent())renderPublic(publicBox,c,m)}).catch(()=>{if(isCurrent()){publicBox.replaceChildren();item(publicBox,'공개 경기 환경',missing)}});
 if(root.ProviderV3.active())root.ProviderV3.collect(m).then(x=>{if(isCurrent())renderProvider(apiBox,x)});
}
root.UIV3={mount};
})(globalThis);
