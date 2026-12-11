# Step 4: negotiation-accept

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-headers`의 개념 둘(7 콘텐츠 협상, 8 Accept 계열 헤더)의 글·문항·도식을 더한다.** 콘텐츠 협상은 최상위 개념, Accept 계열 헤더는 콘텐츠 협상에 딸린 개념이다(`parentId` `http-headers.content-negotiation`).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 0~3 `summary`(콘텐츠 협상·서버 쪽 협상·406, Accept 계열 셋과 응답 헤더의 짝, 서버가 따르지 않아도 되는지의 말의 세기, 한국어 이름)
- `src/data/network/topics.json`의 `http-headers` 앞 개념 여섯(표현·표현 헤더·`Content-Type`·`Content-Encoding`·`Content-Language`를 어떻게 풀었는지 — 같은 말로), `http-messages.client-error-4xx`(4xx의 풀이 — 406을 쓰면 뜻을 맞춘다)
- 도식 선례: `StatelessServersDiagram`(같은 요청을 다른 곳이 받는 견줌), `HttpExchangeDiagram`, step 2의 `RepresentationHeadersDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-headers` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 7 | `http-headers.content-negotiation` | 콘텐츠 협상 | — | guide.md 표 7행 전부. 같은 URL의 여러 표현, 콘텐츠 협상의 뜻과 이름(step 0이 정한 표기 — 강의 「컨텐츠」), 서버 쪽 협상의 차례(클라이언트가 원하는 것을 적어 보낸다 → 서버가 가진 표현 가운데 고른다 → 고른 결과를 응답의 표현 헤더로 알린다), 원하는 것이 없을 때(다른 표현 · 406 — 근거대로 한 줄, 406의 이름을 쓰면 4xx의 뜻 한 줄). `Accept` 계열은 이름과 한 줄만(진행 안내 없이). **콘텐츠 협상과 다른 URL**(4절 — step 0이 근거를 찾지 못했으면 다른 짝으로 바꾸고 summary에). 예: 같은 `/docs/guide`에 한국어 문서와 영어 문서가 있을 때, 한국어를 원한다고 적은 요청에는 한국어 문서가, 영어를 원한다고 적은 요청에는 영어 문서가 간다(단계대로) |
| 8 | `http-headers.accept-headers` | Accept 계열 헤더 | `http-headers.content-negotiation` | guide.md 표 8행 전부. `Accept`·`Accept-Encoding`·`Accept-Language`의 뜻(목록을 쓰면 guide.md 「글」의 목록 규칙대로), `,`로 여럿·`*`, 응답 헤더 셋과의 짝(step 0이 정한 말의 세기로), 브라우저가 언어 설정으로 채운다는 것(근거가 있을 때), 서버가 따르지 않아도 된다는 것(말의 세기는 step 0 결과대로). 품질 값 `q`는 이름과 한 줄만(진행 안내 없이). **Accept와 Content-Type**(4절). 예: 요청 `Accept: text/html`·`Accept-Encoding: gzip, br`·`Accept-Language: ko-KR` → 응답 `Content-Type: text/html; charset=utf-8`·`Content-Encoding: gzip`·`Content-Language: ko-KR` — 줄마다 짝을 짚는다 |

### 2. 문항 — `src/data/network/questions.json`에 `n451`~`n452`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n451` | `content-negotiation` | 4지선다 「상황 적용」 — news.example.com의 /help 페이지는 한국어판과 영어판이 있고 주소는 하나다. 같은 브라우저를 쓰는 두 사람이 브라우저의 언어 설정만 다르게 해 두고 같은 주소를 열었더니 서로 다른 언어의 페이지를 받았다. 서버가 어느 언어를 보낼지 고를 때 본 것은?(정답 — 요청의 Accept-Language, 오답 — 응답의 Content-Language(고른 결과를 알리는 줄)·URL의 쿼리(주소가 같다)·요청의 User-Agent(같은 브라우저라 같다) — 문제문의 조건이 오답 셋을 막는지, 하나만 맞는지 step 0의 근거로 따진다). **정답 위치 3** |
| `n452` | `accept-headers` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 흔한 오해 「`Accept-Language`를 보내면 서버는 그 언어로만 답해야 한다」를 겨냥한다. 예: 브라우저가 files.example.com에 Accept-Language: fr을 보냈는데, 서버에는 /pub/readme.txt의 프랑스어판이 없고 영어판만 있다. 서버가 영어판을 보내 줄 수도 있나요?(예 — 서버는 원하는 것을 참고해 고르며, 맞는 것이 없으면 다른 표현을 보내거나 406으로 거절할 수 있다, step 0 결과대로). 해설은 `Accept-Language`가 무엇을 알리는지와 서버의 두 가지 길을 가르친다 |

이 step이 끝나면 예 94·아니요 94, 정답 위치 66/66/66/66이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `content-negotiation` — `ContentNegotiationDiagram`, JSON 키 `content-negotiation`

- 물음형 제목 예: `같은 주소를 요청했는데 왜 다른 언어의 문서가 올까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 서버 곁에 그룹 박스 「`/docs/guide`의 표현」 — 「한국어 문서」·「영어 문서」. 장면 둘을 다른 자리에 — 한국어 장면(요청 `GET /docs/guide` + `Accept-Language: ko-KR` → 서버가 한국어 문서를 고른다 → 응답 `Content-Language: ko-KR`), 영어 장면(`Accept-Language: en` → 영어 문서 → `Content-Language: en`). 「고른다」는 서버 곁 곁말이나 경로(그룹 안의 문서에서 응답으로).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `ko` | 한국어를 원함 | 한국어 장면의 요청·응답·한국어 문서 | 요청에 적힌 언어를 보고 서버가 한국어 문서를 골라 보내고, 고른 언어를 응답에 적는다 |
  | `en` | 영어를 원함 | 영어 장면의 요청·응답·영어 문서 | 같은 주소라도 영어를 원한다고 적은 요청에는 서버가 영어 문서를 골라 보낸다 |

- 요점 테스트: 두 시나리오의 요청 노드 라벨에 같은 경로 `/docs/guide`가 들어 있고, 선명한 문서 노드가 서로 다르다. 각 시나리오에서 응답의 `Content-Language` 값이 요청의 `Accept-Language` 값과 같은 언어다.

#### 3-2. `accept-headers` — `AcceptHeadersDiagram`, JSON 키 `accept-headers`

- 물음형 제목 예: `요청의 Accept 줄은 응답의 어느 줄과 짝이 될까?`
- 그릴 것: 그룹 박스 둘 — 「요청」(`Accept: text/html`, `Accept-Encoding: gzip, br`, `Accept-Language: ko-KR`)과 「응답」(`Content-Type: text/html; charset=utf-8`, `Content-Encoding: gzip`, `Content-Language: ko-KR`). 세로형은 요청 그룹 위·응답 그룹 아래, 가로형은 왼쪽·오른쪽. 짝마다 직교 경로(서로 겹치지 않게 — 세로형에서는 그룹 옆으로 돌아가는 길을 짝마다 다르게).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `type` | 형식 | `Accept` 줄·`Content-Type` 줄 | 받고 싶은 미디어 타입을 적으면 서버가 보낸 본문의 종류가 `Content-Type`에 적혀 온다 |
  | `encoding` | 압축 | `Accept-Encoding` 줄·`Content-Encoding` 줄 | 풀 수 있는 압축 방식 가운데 서버가 고른 방식이 `Content-Encoding`에 적혀 온다 |
  | `language` | 언어 | `Accept-Language` 줄·`Content-Language` 줄 | 원하는 언어를 적으면 서버가 고른 본문의 언어가 `Content-Language`에 적혀 온다 |

- 요점 테스트: 시나리오마다 선명한 노드가 요청 줄 하나와 응답 줄 하나이고, 보이는 경로가 그 둘을 잇는 것 하나다. `encoding`에서 응답 값(`gzip`)이 요청 값(`gzip, br`)에 들어 있는 것 가운데 하나다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 짝짓기를 step 0이 단정하지 않게 했다면 캡션도 그 말의 세기에 맞춘다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 452개, 마지막 id는 `n452`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 서버 쪽 협상의 차례가 RFC 9110 §12.1과 맞는가. 「서버가 따라야 한다」로 말을 세게 쓰지 않았는가.
3. n451의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다(특히 User-Agent를 문제문의 조건이 막는지).
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 4를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **품질 값의 규칙(개념 9)을 미리 쓰지 마라.** 이유: step 5의 범위다. `q`는 이름과 한 줄까지만.
- **반응형 협상·`Vary`·`Accept-Charset`을 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **강의 p495·p502의 위키백과 화면을 옮기지 마라.** 이유: 허용한 출처가 아니고, 예는 guide.md 「예시 값」을 쓴다.
