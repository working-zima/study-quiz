# Step 8: cache-control-no-store

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cache`의 개념 둘(3 Cache-Control, 4 no-cache와 no-store)의 글·문항·도식을 더한다.** Cache-Control은 최상위 개념, no-cache와 no-store는 Cache-Control에 딸린 개념이다(`parentId` `http-cache.cache-control`).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 6~7 `summary`(`Cache-Control`과 지시어 넷의 뜻과 말의 세기, 「no-cache」 오해의 근거, 304의 처리)
- `src/data/network/topics.json`의 `http-cache` 앞 개념 둘(캐시·개인 캐시·공유 캐시를 어떻게 풀었는지 — 같은 말로), `http-messages.redirection-3xx`(304 한 줄 — 같은 뜻으로)
- 도식 선례: step 7의 `HttpCacheReuseDiagram`·`PrivateSharedCacheDiagram`, step 3의 `ContentTypeMimeDiagram`(칸 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-cache` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `http-cache.cache-control` | Cache-Control | — | guide.md 표 3행 전부. `Cache-Control`의 뜻, 지시어를 `,`로 이어 적는 꼴, 강의의 셋과 `private`(목록을 쓰면 guide.md 「글」의 목록 규칙대로 — `no-cache`·`no-store`는 한 줄씩만, 차이는 딸린 개념이 푼다, 진행 안내 없이), `max-age=초`의 뜻, 주로 서버가 응답에 싣는다는 것과 캐시가 따르는지의 말의 세기(step 6 결과대로). **Cache-Control 지시어와 다른 헤더**(4절 — step 6 결과대로 다른 짝이 낫다면 바꾸고 summary에). 예: `/css/site.css`의 응답 `Cache-Control: max-age=600` — 지시어 이름과 값을 짚고, 브라우저가 600초 동안 서버에 묻지 않고 저장한 파일을 쓴다는 것. `/my/orders`의 응답 `Cache-Control: private` — 앞 개념의 개인 캐시와 이어서(단계대로) |
| 4 | `http-cache.no-cache-no-store` | no-cache와 no-store | `http-cache.cache-control` | guide.md 표 4행 전부. `no-cache`(저장해도 되지만 다시 쓰기 전에 서버의 확인을 받는다)와 `no-store`(어떤 캐시도 저장하지 않는다)의 뜻과 말의 세기(step 6 결과대로), 이름 때문에 생기는 오해, 확인을 받는 방법(조건부 요청 — 한 줄, 진행 안내 없이)과 바뀌지 않았을 때의 304(본문 없이 — `http-messages.redirection-3xx`와 같은 뜻), 언제 무엇을 쓰는가(근거대로). **no-cache와 no-store**(4절). 예: `Cache-Control: no-cache`를 받은 `/docs/guide`를 다시 열면 브라우저가 서버에 확인하고 304를 받아 저장한 것을 쓰고, `Cache-Control: no-store`를 받은 `/my/orders`는 저장한 것이 없으니 서버에서 처음부터 다시 받는다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n457`~`n459`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n457` | `cache-control` | 4지선다 「상황 적용」 — files.example.com이 /pub/readme.txt의 응답에 Cache-Control: max-age=120을 실어 보냈다. 브라우저가 이 응답을 받은 지 1분 뒤에 같은 파일이 다시 필요해졌다. 브라우저는 어떻게 하나?(정답 — 저장한 응답을 서버에 묻지 않고 쓴다, 오답 — 서버에 아직 그대로인지 먼저 묻는다(no-cache와 혼동)·서버에서 처음부터 다시 받는다(no-store와 혼동)·120번 쓰고 나면 다시 받으므로 지금은 그대로 쓴다(값을 횟수로 읽음) — 마지막 오답이 정답과 같은 행동이 되지 않게 보기를 다듬는다, 하나만 맞는지 step 6의 근거로 따진다). **정답 위치 2** |
| `n458` | `no-cache-no-store` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 「no-cache는 저장하지 말라는 뜻」이라는 오해를 겨냥한다. 예: 브라우저가 받은 /help 페이지의 응답에 Cache-Control: no-cache가 실려 있다. 브라우저는 이 응답을 캐시에 저장하지 않나요?(아니요 — 저장은 하되 다시 쓰기 전에 서버의 확인을 받는다, 저장하지 않게 하는 지시어는 `no-store`다). 해설은 두 지시어의 차이를 가르친다 |
| `n459` | `no-cache-no-store` | 4지선다 「개념 비교」 — 어떤 누리집이 로그인한 사람의 거래 내역 페이지 /members/statement를 브라우저 캐시를 포함해 어떤 캐시에도 남기지 않으려 한다. 응답에 무엇을 싣나?(정답 — Cache-Control: no-store, 오답 — Cache-Control: no-cache(저장은 한다)·Cache-Control: private(브라우저 캐시에는 남는다)·Cache-Control: max-age=120(2분 동안 남는다) — 문제문의 조건(브라우저 캐시를 포함해)이 `private`를 막는지, 하나만 맞는지 따진다). **정답 위치 3**. n458과 다른 것을 묻는지 본다(n458은 no-cache의 뜻, n459는 상황에 맞는 지시어) |

이 step이 끝나면 예 95·아니요 96, 정답 위치 67/67/67/67이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `cache-control` — `CacheControlDirectivesDiagram`, JSON 키 `cache-control-directives`

- 물음형 제목 예: `Cache-Control 줄은 캐시에 무엇을 알릴까?`
- 그릴 것: 장면 둘을 다른 자리에 — 위 장면: 칸 줄 `Cache-Control:` · `max-age=600`(이름과 지시어를 칸으로) → 「브라우저 캐시」 노드 → 곁말 「600초 동안 서버에 묻지 않고 다시 쓴다」. 아래 장면: 칸 줄 `Cache-Control:` · `private` → 「공유 캐시」 노드(곁말 「저장하지 않음」)와 「브라우저 캐시」 노드(곁말 「저장함」) — 두 장면의 노드 id는 서로 다르다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `max-age` | max-age | 위 장면 | `max-age=600`은 받은 뒤 600초 동안 서버에 묻지 않고 저장한 응답을 다시 써도 된다는 지시다 |
  | `private` | private | 아래 장면 | `private`는 한 사용자의 브라우저 캐시에만 저장하고 공유 캐시는 저장하지 말라는 지시다 |

- 요점 테스트: `max-age`에서 선명한 지시어 노드 라벨이 `max-age=600`이고 아래 장면이 흐리다. `private`에서 「공유 캐시」 노드 곁 곁말 「저장하지 않음」과 「브라우저 캐시」 곁 곁말 「저장함」이 모두 보인다. 칸 줄의 노드가 빈틈없이 이어진다.

#### 3-2. `no-cache-no-store` — `NoCacheNoStoreDiagram`, JSON 키 `no-cache-no-store`

- 물음형 제목 예: `no-cache와 no-store를 받은 페이지를 다시 열면 무슨 일이 생길까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 장면 둘을 다른 자리에 — `no-cache` 장면(브라우저 곁 「캐시에 있음」 → 확인 요청 `GET /docs/guide` → 응답 `304 Not Modified` → 「저장한 것을 씀」), `no-store` 장면(브라우저 곁 「캐시에 없음」 → 요청 `GET /my/orders` → 응답 `200 OK`와 「본문 전체」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `no-cache` | no-cache | `no-cache` 장면의 노드들 | 저장해 둔 것이 있어도 서버의 확인을 받고, 바뀌지 않았다는 304를 받으면 저장한 것을 쓴다 |
  | `no-store` | no-store | `no-store` 장면의 노드들 | 저장한 것이 없으니 서버가 본문까지 처음부터 다시 보낸다 |

- 요점 테스트: 두 시나리오 모두 서버 기둥으로 가는 요청 경로가 보인다(둘 다 서버에 간다). `no-cache`의 응답 노드 라벨에 `304`가, `no-store`의 응답 노드 라벨에 `200`이 들어 있다. `no-cache`에서만 「캐시에 있음」 노드가 선명하다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 459개, 마지막 id는 `n459`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 지시어 넷의 뜻을 RFC 9111 §5.2.2.x와 하나씩 대조한다. 304가 다른 곳으로 보내는 응답처럼 읽히지 않는가(L22).
3. n457·n459의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 8을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 5~8을 만들지 마라.** 이유: step 9~11의 범위다. 신선함·조건부 요청·검증자는 이 step에서 한 줄 풀이까지만 쓴다.
- **나머지 `Cache-Control` 지시어(`s-maxage`·`must-revalidate`·`public`·`immutable` 등)를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **`Expires`를 이 step에서 쓰지 마라.** 이유: `freshness`(step 9)가 한 줄로 다룬다.
