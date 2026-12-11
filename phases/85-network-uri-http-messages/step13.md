# Step 13: get-post-put-patch

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-messages`에 개념 둘(3 GET과 POST, 4 PUT과 PATCH)의 글·문항·도식을 더한다.** 둘 다 HTTP 메서드에 딸린 개념이다(`parentId` `http-messages.http-methods`).
면접 Q40(PUT과 PATCH의 차이)이 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 11·12 `summary`(GET·POST·PUT·PATCH의 뜻과 응답 코드, PUT에 일부만 보냈을 때의 말의 세기, PUT과 POST의 차이, 쿼리가 드러난다는 근거)
- `src/data/network/topics.json`의 `http-messages` 앞 개념 둘, `uri-web-server.url-path-query`(쿼리의 풀이 — 같은 뜻으로)
- `docs/source/network/interview-facts.md`의 Q40
- 도식 선례: step 12의 `HttpMessagePartsDiagram`·`HttpMethodsDiagram`, `EncapsulationDiagram`(칸 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-messages` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `http-messages.get-post` | GET과 POST | `http-messages.http-methods` | guide.md 표 3행 전부. GET(조회 — 조건은 쿼리, 본문 없이)과 POST(본문의 데이터를 처리 — 무엇을 할지는 서버가)의 뜻과 근거는 step 11 결과대로. 새 자원을 만들면 201과 `Location`(한 줄 — 상태 코드의 자세한 뜻은 쓰지 않는다), 쿼리에 실은 값이 드러날 수 있다는 것(근거가 있을 때만). **GET과 POST**(4절). 예: `GET /search?q=network`(검색어를 쿼리로)와 `POST /orders`(본문에 주문 내용 — 본문의 꼴은 예시 값이라고 밝힌다) — 요청줄과 본문의 자리를 줄마다 짚는다 |
| 4 | `http-messages.put-patch` | PUT과 PATCH | `http-messages.http-methods` | guide.md 표 4행 전부. PUT(통째로 바꾸거나 만든다 — 201/200·204)과 PATCH(바꿀 부분만)의 뜻, PUT에 일부만 보내면 빠진 부분이 남지 않는다(말의 세기는 step 11 결과대로), PUT은 멱등·PATCH는 멱등이라 할 수 없다(멱등의 뜻 한 줄 — 자세한 것은 쓰지 않는다), PUT과 POST의 차이(근거대로). **PUT과 PATCH**(4절), **PUT과 POST**(4절). 예: 자원 `/users/7`이 이름·이메일·전화번호를 갖고 있을 때 — PUT으로 이름과 이메일만 보내면 전화번호가 없는 상태가 되고, PATCH로 이메일만 보내면 이메일만 바뀐다(단계대로, 근거가 말하는 만큼) |

### 2. 문항 — `src/data/network/questions.json`에 `n434`~`n436`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n434` | `get-post` | 4지선다 「상황 적용」 — GET 요청에서 조건을 어디에 싣는지 묻는다. 예: 쇼핑몰에서 가방을 새것부터 보여 달라는 조회 요청을 GET으로 보낸다. 「가방」과 「새것부터」라는 조건은 보통 요청의 어디에 실리나?(정답 — URL의 쿼리, 오답 — 요청 본문(POST와 헷갈림)·상태줄(응답의 줄과 헷갈림)·URL의 프래그먼트(서버로 가지 않음)). **정답 위치 3** |
| `n435` | `put-patch` | 예/아니요 「원인과 결과」 — **아니요** 쪽으로 세운다(면접 Q40). 예: 자원 /users/12 에는 이름·이메일·주소가 있다. PUT 요청 본문에 이메일 하나만 담아 보내면, 이름과 주소는 바뀌지 않고 그대로 남나요?(아니요 — PUT은 보낸 것이 자원의 새 상태가 되므로 남지 않는다, 일부만 바꾸려면 PATCH. 말의 세기는 step 11 결과대로 — 「서버가 다르게 처리할 수 있다」는 단서가 근거에 있으면 문제문이나 해설에서 그 조건을 밝혀 정답이 하나로 서게 한다) |
| `n436` | `put-patch` | 4지선다 「개념 비교」 — 일부만 바꾸는 요청을 고르게 한다. 예: 자원 /users/12 의 주소 하나만 바꾸고 나머지는 그대로 두려 한다. 바꿀 주소만 본문에 담아 보내는 데 알맞은 메서드는?(정답 — PATCH, 오답 — PUT(통째로 바꿈)·POST(처리 방식을 서버가 정함 — 근거대로 오답인 까닭을 해설에)·GET(조회)). 같은 개념의 n435와 다른 것을 묻는다(n435는 PUT의 결과, n436은 메서드 고르기). **정답 위치 0** |

이 step이 끝나면 예 89·아니요 90, 정답 위치 65/64/64/64다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `get-post` — `GetPostDiagram`, JSON 키 `get-post`

- 물음형 제목 예: `보낼 데이터는 요청의 어디에 실릴까?`
- 그릴 것: 두 요청 메시지를 다른 그룹 박스로 — GET 박스: 요청줄을 칸으로 나눈 줄(`GET`·`/search?q=network`·`HTTP/1.1`, 쿼리 칸을 따로 둘 수 있다)·「빈 줄」·「본문 없음」 곁말, POST 박스: 요청줄(`POST`·`/orders`·`HTTP/1.1`)·「빈 줄」·「주문 내용(본문)」 노드. 데이터가 실린 칸(쿼리 칸, 본문 노드)을 곁말로 짚는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `get` | GET | GET 박스의 노드 | 조회 조건은 URL의 쿼리에 싣고 본문 없이 보낸다 |
  | `post` | POST | POST 박스의 노드 | 처리해 달라는 데이터는 빈 줄 뒤의 본문에 싣는다 |

- 요점 테스트: `get`에서 선명한 노드 가운데 라벨에 `?`가 든 것이 있고 본문 노드는 없다. `post`에서 선명한 본문 노드가 그 박스의 「빈 줄」 노드보다 아래에 있다.

#### 3-2. `put-patch` — `PutPatchDiagram`, JSON 키 `put-patch`

- 물음형 제목 예: `일부만 보내면 나머지는 어떻게 될까?`
- 그릴 것: 위에 「바꾸기 전 `/users/7`」 칸 줄(이름·이메일·전화번호 — 칸 셋). 가운데에 보낸 본문 노드(PUT: 이름·새 이메일 / PATCH: 새 이메일). 아래에 결과 칸 줄을 시나리오마다 다른 자리에 — PUT 뒤: 이름·새 이메일(전화번호 칸 없음, 곁말 「전화번호가 사라짐」), PATCH 뒤: 이름·새 이메일·전화번호.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `put` | PUT | 바꾸기 전·PUT 본문·PUT 뒤 | PUT은 보낸 것이 자원의 새 상태가 되어, 보내지 않은 전화번호는 남지 않는다 |
  | `patch` | PATCH | 바꾸기 전·PATCH 본문·PATCH 뒤 | PATCH는 보낸 부분만 바꾸고 나머지는 그대로 둔다 |

- 요점 테스트: `put`의 결과 줄에서 선명한 칸이 둘이고 `patch`의 결과 줄에서는 셋이다. 두 결과 줄의 노드 id가 서로 다르고 다른 자리에 있다.

위 도식 설계는 출발점이다. 본문(step 11 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 436개, 마지막 id는 `n436`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. PUT의 결과를 step 11이 정한 말의 세기보다 세게 쓰지 않았는가. 멱등을 처음 쓰는 자리에서 풀었는가.
3. n434·n436의 보기 넷과 n435의 주장을 step 11의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 13을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **안전·멱등·캐시 가능을 자세히 쓰지 마라.** 이유: step 14 `safe-idempotent`의 범위다. 이 step은 멱등의 뜻 한 줄까지다.
- **REST·JSON 패치 형식(JSON Patch 등)을 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 둔 것이다.
- **강의 예(`/api/data/123`·`/update/123`·`POST /api/create-user`)를 옮기지 마라.** 이유: guide.md 「예시 값」.
