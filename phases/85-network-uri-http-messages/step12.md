# Step 12: message-methods

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-messages`를 만들고 그 첫 개념 둘(1 HTTP 메시지의 구조, 2 HTTP 메서드)의 글·문항·도식을 함께 만든다.** 둘 다 최상위 개념이다(`parentId` 없음).
강의 수정 이력 L19(요청줄·상태줄 — 「헤더」라고 부르지 않는다)·L21(예시에 `Content-Encoding: UTF-8`을 쓰지 않는다)을 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 11 `summary`(메시지의 네 부분, 요청줄·상태줄·요청 대상·`Host`, HTTP/2·3에서의 꼴, 메서드 여덟과 PATCH, 대소문자, HEAD)와 step 0~10 `summary`(앞 두 주제가 정한 말 — 경로·쿼리·요청·응답·버전 이름)
- `src/data/network/topics.json`의 `uri-web-server.url-path-query`·`url-fragment`(요청 대상과 맞춘다), `http-basics.http`·`http-versions`(같은 말로), `windows-server-roles.request-filtering`(요청줄을 풀이한 문장 — 어긋나지 않게)
- 도식 선례: `EncapsulationDiagram`·`TcpHeaderDiagram`(칸 줄), `HttpExchangeDiagram`(step 7)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`

`http-basics` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "http-messages", "title": "HTTP 메시지·메서드·상태 코드", "importance": 0, "sourcePages": [413, 439], "concepts": [ … ] }`.
`importance`가 0(별점 없음, 출제 1/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `http-messages.http-message` | HTTP 메시지의 구조 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 HTTP·클라이언트·서버·요청·응답·자원·URL을 짧게 푼다(앞 주제와 같은 말로). 네 부분, 요청줄·상태줄(L19), 요청 대상(경로와 쿼리 — 프래그먼트는 들어가지 않는다), `Host` 한 줄, 빈 줄로 경계를 안다는 것, HTTP/2·HTTP/3의 꼴 한 줄은 step 11 결과대로. 헤더는 「`이름: 값` 꼴로 메시지에 덧붙이는 정보 줄」까지만(헤더 하나하나의 규칙 금지). L21 — `Content-Encoding: UTF-8` 금지. **요청줄과 상태줄**(4절). 예: 요청 `GET /docs/guide HTTP/1.1` / `Host: www.example.com` / 빈 줄, 응답 `HTTP/1.1 200 OK` / `Content-Type: text/html` / 빈 줄 / HTML 본문 — 줄마다 무엇인지 짚는다 |
| 2 | `http-messages.http-methods` | HTTP 메서드 | — | guide.md 표 2행 전부. 메서드의 뜻(요청줄의 첫 칸), 메서드마다 한 줄(GET·HEAD·POST·PUT·DELETE·PATCH, CONNECT·OPTIONS·TRACE는 이름과 한 줄 — step 11 결과대로). 목록으로 쓰면 ADR-046의 꼴(소개 문단 뒤 `- **GET**(…)은 …`)로 쓰고 summary에 적는다. DELETE는 이 개념이 푼다(예 `DELETE /notes/42`). 대소문자 한 줄(근거대로). 같은 경로에 메서드만 바꿔 다른 일을 시킨다. **메서드와 요청 대상**(4절). 예: `GET /notes/42`(메모를 보여 달라)와 `DELETE /notes/42`(지워 달라) |

### 2. 문항 — `src/data/network/questions.json`에 `n432`~`n433`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n432` | `http-message` | 4지선다 「원리 이해」 — 메시지에서 헤더가 끝나고 본문이 시작되는 곳을 받는 쪽이 어떻게 아는지 묻는다. 예: 서버가 보낸 HTTP/1.1 응답을 받은 브라우저는, 헤더 줄이 끝나고 본문이 시작되는 곳을 무엇으로 알아보나?(정답 — 헤더 다음의 빈 줄, 오답 — 상태줄의 상태 코드·마지막 헤더 줄의 이름·본문 첫 줄의 HTML 태그 — 같은 메시지의 부분들. 하나만 맞는지 step 11의 근거로 따진다). **정답 위치 2** |
| `n433` | `http-methods` | 예/아니요 「개념 확인」 — **예** 쪽으로 세운다. HEAD가 무엇을 받는지 묻는다(step 11의 근거대로). 예: 브라우저가 /pub/readme.txt 에 GET 대신 HEAD 요청을 보냈다. 서버의 응답에는 본문 없이 헤더만 오나요?(예 — GET과 같은 응답에서 본문만 뺀다). 해설은 HEAD를 언제 쓰는지(본문 없이 정보만 확인)를 근거가 있는 만큼 가르친다 |

이 step이 끝나면 예 89·아니요 89, 정답 위치 64/64/64/63이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/http-messages.json`을 만들고 `src/data/network/index.ts`에 import(`httpMessagesVisuals` — 경로 알파벳순, `http-basics.json` 뒤·`hub-switch-vlan.json` 앞)와 `visualsByTopicId`의 `'http-messages': httpMessagesVisuals`(`'http-basics'` 바로 뒤)를 넣는다.
registry 키는 `'http-basics.http3'` 줄 바로 뒤에 넣는다.

#### 3-1. `http-message` — `HttpMessagePartsDiagram`, JSON 키 `http-message-parts`

- 물음형 제목 예: `HTTP 메시지는 어떤 줄로 이루어질까?`
- 그릴 것: 요청과 응답을 다른 그룹 박스로(280 폭에서는 위아래로, 440 폭에서는 나란히). 각 박스 안에 위에서 아래로 줄 노드 — 요청: `GET /docs/guide HTTP/1.1`(요청줄)·`Host: www.example.com`(헤더)·「빈 줄」, 응답: `HTTP/1.1 200 OK`(상태줄)·`Content-Type: text/html`(헤더)·「빈 줄」·「HTML 본문」. 긴 줄이 280 폭에 들지 않으면 요청줄을 세 칸(메서드·요청 대상·버전)으로 나눈 노드 줄로 둔다. 줄 노드 곁에 부분 이름 곁말(「시작줄」·「헤더」·「빈 줄」·「본문」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `request` | 요청 메시지 | 요청 박스의 줄들 | 요청의 첫 줄은 요청줄 — 메서드·요청 대상·버전 차례다 |
  | `response` | 응답 메시지 | 응답 박스의 줄들 | 응답의 첫 줄은 상태줄 — 버전·상태 코드·이유 문구 차례이고, 빈 줄 뒤에 본문이 온다 |

- 요점 테스트: 두 그룹 박스에서 「빈 줄」 노드가 각각 하나씩이고, 응답 박스에서 「HTML 본문」 노드가 「빈 줄」 노드보다 아래에 있다. 요청 박스의 첫 노드(들) 라벨이 `GET`으로 시작하고 응답 박스의 첫 노드 라벨이 `HTTP/1.1`로 시작한다.

#### 3-2. `http-methods` — `HttpMethodsDiagram`, JSON 키 `http-methods`

- 물음형 제목 예: `같은 주소에 메서드만 바꾸면 무엇이 달라질까?`
- 그릴 것: 가운데에 자원 노드 「`/notes/42`」. 그 둘레(280 폭에서는 위아래)에 메서드 노드 — GET·HEAD·DELETE(·PUT·PATCH·POST는 본문이 같은 자원으로 예를 들었을 때만). 각 메서드 노드에서 자원 노드로 가는 경로와, 결과 노드(「메모 내용을 돌려준다」·「헤더만 돌려준다」·「메모를 지운다」)를 다른 자리에.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `get` | GET | GET·자원·「내용을 돌려준다」 | 같은 주소에 GET을 보내면 자원의 내용을 달라는 뜻이다 |
  | `head` | HEAD | HEAD·자원·「헤더만 돌려준다」 | HEAD는 GET과 같은 응답에서 본문만 빼고 받는다 |
  | `delete` | DELETE | DELETE·자원·「지운다」 | 같은 주소에 DELETE를 보내면 그 자원을 지워 달라는 뜻이다 |

- 요점 테스트: 세 시나리오 모두 자원 노드가 선명하고, 선명한 메서드 노드와 결과 노드가 시나리오마다 하나씩이며 서로 겹치지 않는다.

위 도식 설계는 출발점이다. 본문(step 11 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 433개, 마지막 id는 `n433`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `http-basics` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [413, 439]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 메시지 예의 줄이 글자 하나까지 맞는가. 「요청 헤더」·「응답 헤더」로 시작줄을 부르지 않았는가(L19).
4. n432의 보기 넷을 step 11의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 12를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~10을 만들지 마라.** 이유: step 13~17의 범위다. GET·POST·PUT·PATCH는 이 step에서 한 줄 뜻까지, 상태 코드는 상태줄의 칸 이름까지만 쓴다.
- **헤더 하나하나(`Content-Type`·`Content-Length` 등)의 규칙을 쓰지 마라.** 이유: phase 86 `http-headers`의 범위다.
