# 무료 Football-data.org 연결 (v4.6.0)

1. https://www.football-data.org/client/register 에서 무료 계정을 만들고 키를 발급받습니다. 유료 결제는 필요하지 않습니다.
2. 앱 설정 > **무료 축구 API** > 직접 인증 시도 > 발급받은 키 입력 > 인증 및 연결. 실제 연결 성공 표시가 있어야 데이터 사용이 가능합니다.
3. 브라우저가 CORS로 차단하면 직접 인증은 불가능합니다. 아래의 본인 소유 Worker를 사용하세요.

## 무료 Cloudflare Worker (CORS 차단 시)

- https://dash.cloudflare.com/ 에서 본인 계정을 개설하고 Workers Free 플랜을 유지합니다.
- Workers & Pages에서 간단한 Worker를 만들고 코드 편집 화면에 이 저장소의 `football-data-worker.js` 전체 내용을 넣은 다음 배포합니다.
- Worker Settings > Variables and Secrets에서 두 항목을 **Secret** 유형으로 설정하고 다시 배포합니다.
  - `FOOTBALL_DATA_TOKEN` : 1번에서 받은 Football-data.org 키
  - `APP_ACCESS_KEY` : 비밀번호 관리자 등에서 새로 생성한 24자 이상의 강한 무작위 접속 비밀키 (Football-data.org 키와 별도)
- 앱 설정에서 **내 Worker 서버 연결**을 선택하고 자신의 `https://...workers.dev` 주소 및 APP_ACCESS_KEY를 입력한 다음 인증합니다.
- 구독/계정/키는 본인만 사용하세요. API 키·접속 비밀키를 채팅 또는 GitHub 파일에 넣지 마세요. Worker는 앱의 오리진에 한해서 읽기 전용 경기 조회를 허용하고 접속 비밀키를 확인합니다. API 공급원이 고객별 요청량을 제한합니다.

무료 플랜의 점수와 일정은 공급 지연이 있습니다. API-Football 유료 연결이 우선입니다. 양쪽 API 모두 사용 불가 시 공개 경기 기록으로 대체합니다. 실제 무료 데이터 범위는 공급원의 계정 권한에 따라 달라질 수 있으며, 확정 선발/배당/선수 통계 및 실시간 점수는 이 무료 연결에 포함되지 않습니다.

공급원: Football data provided by the Football-Data.org API.
공식 설정 문서: https://developers.cloudflare.com/workers/configuration/environment-variables/
