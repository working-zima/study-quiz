# Step 2: server-date-representation

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-headers`의 개념 둘(3 Server와 Date, 4 표현 헤더)의 글·문항·도식을 더한다.** Server와 Date는 HTTP 헤더에 딸린 개념(`parentId` `http-headers.http-header`), 표현 헤더는 최상위 개념이다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 0~1 `summary`(`Server`·`Date`의 뜻과 말의 세기, 본문에 쓸 `Server` 값, `Date`의 꼴, 표현과 표현 헤더의 이름, `Content-Language`·`Content-Length`)
- `src/data/network/topics.json`의 `http-headers` 앞 개념 둘(헤더·요청 헤더·응답 헤더를 어떻게 풀었는지 — 같은 이름으로), `http-basics.http`(미디어 타입 한 줄)
- 도식 선례: step 1의 `HeaderFieldLinesDiagram`, `HttpMessagePartsDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-headers` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `http-headers.server-date` | Server와 Date | `http-headers.http-header` | guide.md 표 3행 전부. `Server`의 뜻과 자세히 적지 말라는 권고와 그 까닭, 본문 예의 값(step 0이 고른 짧은 꼴), `Date`의 뜻·꼴(`GMT`, 요일·일·월·년·시각)·원 서버가 넣는 조건(말의 세기는 step 0 결과대로). `Date`는 자원이 바뀐 시각이 아니라는 것 한 줄(자원이 바뀐 시각을 알리는 다른 헤더의 이름을 쓰면 한 줄로 풀고 진행 안내 없이). **Server와 User-Agent**(4절 — 앞 개념의 `User-Agent`와 짝). 예: 응답 `HTTP/1.1 200 OK` 아래 `Date: Sat, 12 Dec 2026 09:00:00 GMT`와 `Server:` 줄 — 날짜 줄의 각 칸을 짚는다 |
| 4 | `http-headers.representation-headers` | 표현 헤더 | — | guide.md 표 4행 전부. 표현의 뜻(같은 자원의 여러 표현 — 근거대로 한 줄), 표현 헤더의 이름(step 0이 정한 한국어 이름 — 다르면 `name`도 맞추고 summary에), 넷의 소개(`Content-Type`·`Content-Encoding`·`Content-Language`·`Content-Length` — 목록을 쓰면 guide.md 「글」의 목록 규칙대로. `Content-Type`·`Content-Encoding`은 한 줄씩만 — 딸린 개념이 푼다, 진행 안내 없이). `Content-Language`의 값 꼴(`ko-KR` — 근거대로), `Content-Length`의 뜻(바이트 수)과 본문이 끝나는 곳(근거가 있을 때). **헤더가 설명하는 것 — 메시지와 본문**(4절). 예: 응답 `HTTP/1.1 200 OK` 아래 `Content-Type: text/html; charset=utf-8`·`Content-Language: ko-KR`·`Content-Length: 2048`과 빈 줄, HTML 본문 — 줄마다 본문의 무엇을 알리는지 |

### 2. 문항 — `src/data/network/questions.json`에 `n447`~`n448`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n447` | `server-date` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 흔한 오해 「`Server` 헤더에는 서버 컴퓨터의 주소가 적힌다」를 겨냥한다. 예: news.example.com이 보낸 응답의 Server 헤더를 보면 그 서버 컴퓨터의 IP 주소를 알 수 있나요?(아니요 — 응답을 만든 서버 소프트웨어의 이름과 판 같은 정보를 적는다, step 0 결과대로). 해설은 `Server`가 무엇을 담는지와 자세히 적지 말라는 까닭을 가르친다. IP 주소는 해설에서 한 줄로 푼다 |
| `n448` | `representation-headers` | 4지선다 「원리 이해」 — 응답 헤더 줄 몇 개를 주고, 그 줄들이 본문에 대해 알려 주는 것으로 옳은 것을 고르게 한다. 예: news.example.com의 응답에 Content-Type: text/html; charset=utf-8, Content-Language: en, Content-Length: 512가 실려 있다. 이 줄들로 알 수 있는 것은?(정답 — 본문의 크기가 512바이트다, 오답 — 본문이 utf-8로 압축되었다(L21 혼동)·본문을 512초 동안 다시 써도 된다(캐시 지시와 혼동)·이 응답을 만든 서버가 영어권에 있다(`Content-Language`는 본문의 언어다) — 하나만 맞는지 step 0의 근거로 따진다). **정답 위치 1** |

이 step이 끝나면 예 93·아니요 93, 정답 위치 66/66/65/65다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `server-date` — `ServerDateHeadersDiagram`, JSON 키 `server-date-headers`

- 물음형 제목 예: `응답의 Date와 Server 줄은 무엇을 알려 줄까?`
- 그릴 것: 그룹 박스 「응답」 — 상태줄 `HTTP/1.1 200 OK`, 헤더 줄 `Date: Sat, 12 Dec 2026 09:00:00 GMT`(이름과 값을 나눈다), `Server:` 줄(값은 본문에 쓴 것). 그룹 밖 오른쪽(세로형에서는 아래)에 각 줄이 알리는 것 — 「응답을 만든 시각」, 「응답을 만든 서버 소프트웨어」 — 을 곁말이나 노드로, 줄에서 그쪽으로 가는 짧은 경로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `date` | Date | `Date` 줄과 그 뜻 | `Date`는 이 응답 메시지를 만든 날짜와 시각을 그리니치 표준시로 적는다 |
  | `server` | Server | `Server` 줄과 그 뜻 | `Server`는 응답을 만든 서버 소프트웨어를 알리고, 자세히 적을수록 약점이 드러날 수 있다 |

- 요점 테스트: `date`에서 보이는 경로가 `Date` 줄에서 나가는 것 하나이고 `Server` 줄이 흐리다. `server`에서는 그 반대다. `Date` 값 노드의 라벨이 `GMT`로 끝난다.

#### 3-2. `representation-headers` — `RepresentationHeadersDiagram`, JSON 키 `representation-headers`

- 물음형 제목 예: `본문을 설명하는 헤더는 무엇을 알려 줄까?`
- 그릴 것: 그룹 박스 「응답」 — 상태줄 `HTTP/1.1 200 OK`, 그 아래 그룹 박스(또는 묶음) 「본문을 설명하는 헤더」(이름은 본문에 쓴 한국어 이름) 안에 `Content-Type: text/html; charset=utf-8`·`Content-Language: ko-KR`·`Content-Length: 2048`(길면 이름과 값을 나눈다), 「빈 줄」, 「본문」 노드. 각 헤더 줄에서 본문 노드로 가는 경로(겹치지 않게 직교로).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `type` | 종류 | `Content-Type` 줄·본문 | 본문이 HTML 문서이고 글자는 utf-8로 적혔다는 것을 알린다 |
  | `language` | 언어 | `Content-Language` 줄·본문 | 본문이 한국 한국어로 쓰였다는 것을 알린다 |
  | `length` | 크기 | `Content-Length` 줄·본문 | 본문의 크기가 2048바이트라는 것을 알린다 |

- 요점 테스트: 시나리오마다 선명한 헤더 줄이 하나이고, 보이는 경로가 그 줄에서 본문 노드로 가는 것 하나다. 상태줄 노드는 세 시나리오 모두 흐리다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 448개, 마지막 id는 `n448`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. `Date`의 꼴을 글자마다 step 0의 근거와 대조한다(요일·`GMT`). 표현 헤더 넷의 뜻이 step 0 summary와 맞는가.
3. n448의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 2를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 5~9를 만들지 마라.** 이유: step 3~5의 범위다. `Content-Type`·`Content-Encoding`의 세부(미디어 타입의 꼴·압축 값)는 이 step에서 한 줄까지만 쓴다.
- **강의 p448의 `Server` 값과 p446의 날짜를 옮기지 마라.** 이유: 자세한 판 정보를 그대로 가르치게 되고, 강의 날짜는 요일이 틀렸다(guide.md 「예시 값」).
- **`Date`로 캐시의 유효 기간을 설명하지 마라.** 이유: 캐시는 `http-cache`의 범위다. `Date`의 뜻(메시지를 만든 시각)까지만 쓴다.
