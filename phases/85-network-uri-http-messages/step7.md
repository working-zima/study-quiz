# Step 7: http-stateless

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-basics`를 만들고 그 첫 개념 둘(1 HTTP, 2 스테이트리스)의 글·문항·도식을 함께 만든다.** HTTP는 최상위 개념, 스테이트리스는 HTTP에 딸린 개념이다(`parentId` `http-basics.http`).
기출이 맞는 말로 두는 「HTTP는 응용 계층에서 동작한다」·「기본 포트 80, HTTPS 443」([기출 2025-08-24 #15]의 보기)은 HTTP 개념이 가르친다. 강의의 「비연결성」은 쓰지 않는다(L17).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 6 `summary`(HTTP의 정의·계층·요청-응답·중개자·기본 포트·미디어 타입, 스테이트리스의 근거, 쿠키 한 줄, 기출 판정)와 step 0~5 `summary`(앞 주제가 정한 URL·웹 서버의 말 — 같은 말로 쓴다)
- `src/data/network/topics.json`의 `uri-web-server` 개념 아홉(URL·경로·웹 서버의 풀이), `network-basics.client-server`, `protocols-encapsulation.tcp-ip-model`(HTTP의 계층), `ports.well-known-ports`, `app-protocols-mgmt-security.https`
- 도식 선례: `ClientServerDiagram`, `ThreeWayHandshakeDiagram`(두 기둥 사이를 오가는 차례)과 그 테스트, `src/data/network/visuals/uri-web-server.json`

## 작업

### 1. 개념 — `src/data/network/topics.json`

`uri-web-server` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "http-basics", "title": "HTTP의 특성과 버전", "importance": 0, "sourcePages": [393, 412], "concepts": [ … ] }`.
`importance`가 0(별점 없음, 출제 1/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `http-basics.http` | HTTP (Hypertext Transfer Protocol) | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 클라이언트·서버·요청·응답·프로토콜·자원·URL·TCP를 짧게 푼다(앞 주제와 같은 말로). 정의·표기·계층·요청-응답·서버끼리의 HTTP·중개자는 step 6 결과대로. 기본 포트 80과 443(HTTPS는 `app-protocols-mgmt-security.https`의 뜻 그대로 한 줄). 미디어 타입 한 줄(근거대로 — `Content-Type` 규칙은 쓰지 않는다). 「비연결성」 금지(L17). 이름 표기가 step 6 결과와 다르면 `name`은 바꾸지 말고 summary에 적는다. **요청과 응답**(4절). 예: 브라우저가 `www.example.com`에 `/docs/guide`를 요청하고 서버가 HTML 문서를 돌려준다(단계대로) |
| 2 | `http-basics.stateless` | 스테이트리스 | `http-basics.http` | guide.md 표 2행 전부. 정의와 근거는 step 6 결과대로. 기억한다면 생기는 일과 기억하지 않아 생기는 일(서버를 늘리기 쉽다 — 근거가 말하는 만큼), 대가(요청마다 다시 싣는다), 쿠키로 상태를 잇는다(한 줄 — `Set-Cookie`·속성 금지). **스테이트리스와 스테이트풀**(4절). 예: 「서버 1」·「서버 2」 두 서버 앞에서 첫 요청은 서버 1, 다음 요청은 서버 2가 받아도 요청 하나하나에 필요한 정보가 다 들어 있어 같게 처리된다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n423`~`n425`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n423` | `http` | 4지선다 「원리 이해」 — HTTP가 어떤 종류의 데이터든 실어 나를 때, 받은 쪽이 본문의 종류를 어떻게 아는지 묻는다. 예: 서버가 같은 HTTP로 웹 문서도 그림 파일도 보낸다. 브라우저는 받은 본문이 그림인지 문서인지 무엇을 보고 아나?(정답 — 메시지에 적힌 미디어 타입, 오답 — 연결한 포트 번호·URL 끝의 파일 확장자·응답의 상태 코드 — 정답이 하나뿐인지 step 6의 근거로 따진다. 확장자가 오답인 까닭을 근거로 설명할 수 없으면 다른 보기로 바꾼다). 기출의 보기 넷 묶음을 쓰지 않는다. **정답 위치 1** |
| `n424` | `stateless` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 흔한 오해 「서버는 앞 요청에서 한 일을 HTTP가 기억해 준다」를 겨냥한다. 예: 사용자가 로그인 요청을 보낸 뒤 다음 요청을 보냈다. HTTP 자체가 서버로 하여금 앞 요청의 로그인을 기억하게 해 주나요?(아니요 — HTTP는 상태를 기억하지 않고, 상태가 필요하면 쿠키 같은 장치로 잇는다). 해설은 스테이트리스의 뜻과 쿠키의 자리를 가르친다 |
| `n425` | `stateless` | 4지선다 「원인과 결과」 — 서버가 상태를 기억하지 않아서 얻는 것을 고르게 한다. 예: 서버 세 대가 같은 서비스를 맡고 있다. HTTP 서버가 요청 사이의 상태를 기억하지 않기 때문에 생기는 일로 알맞은 것은?(정답 — 요청마다 어느 서버가 받아도 같게 처리할 수 있어 서버를 늘리기 쉽다, 오답 — 요청에 실어야 할 정보가 줄어든다(거꾸로)·한 클라이언트의 요청은 늘 같은 서버로 가야 한다(스테이트풀의 결과)·연결을 맺는 횟수가 줄어든다(지속 연결과 헷갈림)). **정답 위치 2** |

이 step이 끝나면 예 87·아니요 87, 정답 위치 63/63/63/62다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/http-basics.json`을 만들고 `src/data/network/index.ts`에 import(`httpBasicsVisuals` — 경로 알파벳순, `ethernet.json` 뒤·`hub-switch-vlan.json` 앞)와 `visualsByTopicId`의 `'http-basics': httpBasicsVisuals`(`'uri-web-server'` 바로 뒤)를 넣는다.
registry 키는 `'uri-web-server.web-was-separation'` 줄 바로 뒤에 넣는다.

#### 3-1. `http` — `HttpExchangeDiagram`, JSON 키 `http-exchange`

- 물음형 제목 예: `HTTP에서는 누가 먼저 말을 걸까?`
- 그릴 것: 두 기둥 「브라우저(클라이언트)」·「서버 `www.example.com`」. 기둥 사이에 위에서 아래로 요청 노드 `/docs/guide 요청`과 응답 노드 「HTML 문서」, 그 아래 두 번째 짝 — 요청 `/images/a.png 요청`과 응답 「그림」. 응답 노드 곁에 본문의 종류를 알리는 미디어 타입 곁말(`text/html`·`image/png` — 본문에 쓴 값만). 계층 표시가 필요하면 기둥 위에 「응용 계층」 그룹 라벨(본문에 쓴 만큼).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `doc` | 문서를 받는다 | 첫 요청·문서 응답과 `text/html` 곁말 | 클라이언트가 요청하면 서버가 응답한다 — 서버가 먼저 보내지 않는다 |
  | `image` | 그림을 받는다 | 두 번째 요청·그림 응답과 `image/png` 곁말 | 같은 HTTP로 그림도 나르고, 본문이 무엇인지는 미디어 타입이 알린다 |

- 요점 테스트: 두 시나리오 모두 요청 노드가 응답 노드보다 위에 있고, 요청 경로는 브라우저에서 서버 쪽으로, 응답 경로는 서버에서 브라우저 쪽으로 향한다. 두 시나리오의 미디어 타입 곁말이 다르다.

#### 3-2. `stateless` — `StatelessServersDiagram`, JSON 키 `stateless-servers`

- 물음형 제목 예: `다음 요청을 다른 서버가 받아도 괜찮을까?`
- 그릴 것: 왼쪽 기둥 「브라우저」, 오른쪽에 「서버 1」·「서버 2」를 위아래로 둔 기둥(또는 두 기둥 — 280 폭에 맞춰). 첫 요청 노드는 서버 1로, 두 번째 요청 노드는 서버 2로 가는 경로. 요청 노드마다 「필요한 정보를 모두 담음」 곁말. 상태를 기억하는 경우를 견주는 결과 노드 「앞 요청을 모름 → 처리 못 함」은 본문이 그 견줌을 쓴 만큼만, 다른 자리에 둔다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `first` | 첫 요청 | 첫 요청·서버 1·서버 1의 응답 | 서버 1은 이 요청만 보고 처리하고, 처리한 뒤 상태를 남겨 두지 않는다 |
  | `next` | 다음 요청 | 두 번째 요청·서버 2·서버 2의 응답 | 다음 요청을 서버 2가 받아도 요청에 필요한 정보가 다 있어 같게 처리된다 |

- 요점 테스트: `first`에서 선명한 서버 노드는 서버 1뿐이고 `next`에서는 서버 2뿐이다. 두 시나리오의 요청 노드 곁말이 같은 말(필요한 정보를 모두 담음)이다.

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 425개, 마지막 id는 `n425`다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `uri-web-server` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [393, 412]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 이 주제로 바로 들어온 학습자가 클라이언트·서버·URL·TCP를 몰라도 막히지 않는가. 「비연결성」이 없는가(L17).
4. n423·n425의 보기 넷을 step 6의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 7을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~6(지속 연결·버전·HTTP/2·HTTP/3)을 만들지 마라.** 이유: step 8~10의 범위다. HTTP 개념에서는 버전을 쓰지 않거나 이름만 쓴다.
- **쿠키의 헤더(`Set-Cookie`·`Cookie`)와 속성을 쓰지 마라.** 이유: phase 86 `http-cookie`의 범위다. 이 step은 쿠키의 뜻 한 줄까지다.
