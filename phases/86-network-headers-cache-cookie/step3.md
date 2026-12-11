# Step 3: content-type-encoding

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-headers`의 개념 둘(5 Content-Type과 MIME 타입, 6 Content-Encoding)의 글·문항·도식을 더한다.** 둘 다 표현 헤더에 딸린 개념이다(`parentId` `http-headers.representation-headers`).
강의 수정 이력 L21(`Content-Encoding: UTF-8`)을 따른다 — 글자 인코딩은 `Content-Type`의 `charset`에 적는다. step 0이 `identity`에 새 L 항목을 더했으면 그것도 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 0~2 `summary`(`Content-Type`·미디어 타입·`charset`·확장자, `Content-Encoding`의 값과 `identity`의 처리, 새 L 번호)
- `docs/source/network/lecture-outline.md`의 L21(과 step 0이 더한 L 항목)
- `src/data/network/topics.json`의 `http-headers` 앞 개념 넷, `http-basics.http`(미디어 타입 한 줄 — 같은 뜻으로)
- 도식 선례: step 2의 `RepresentationHeadersDiagram`, `TcpHeaderDiagram`(칸 줄), `HttpExchangeDiagram`(요청 하나와 응답 하나)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-headers` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 5 | `http-headers.content-type` | Content-Type과 MIME 타입 | `http-headers.representation-headers` | guide.md 표 5행 전부. `Content-Type`의 뜻, 미디어 타입의 꼴(`종류/세부 종류`)과 `;` 뒤 `charset=utf-8`, 받는 쪽이 확장자가 아니라 이 값을 본다는 것(강의 p451의 「확장자 구실」 한정 — step 0 결과대로), 요청 본문에도 실린다는 것(근거대로 한 줄), 「MIME」의 내력(근거가 있을 때 한 줄). **종류와 세부 종류**(4절). 예: `/docs/guide`의 응답 `Content-Type: text/html; charset=utf-8`과 `/api/notes`의 응답 `Content-Type: application/json` — 줄마다 어디가 종류·세부 종류·매개변수인지 짚고, 받은 브라우저가 무엇을 하는지(근거가 말하는 만큼) |
| 6 | `http-headers.content-encoding` | Content-Encoding | `http-headers.representation-headers` | guide.md 표 6행 전부. `Content-Encoding`의 뜻, 값(`gzip`·`deflate`·`br` — 근거대로), 풀어도 `Content-Type`은 그대로라는 것, 왜 압축하는가, `identity`의 처리(step 0 결과대로). L21 한 줄. **Content-Encoding과 charset**(4절). 예: 서버가 `/docs/guide`의 HTML 문서를 `gzip`으로 압축해 `Content-Type: text/html; charset=utf-8`·`Content-Encoding: gzip`과 함께 보내면, 브라우저는 먼저 압축을 풀고 그다음 HTML 문서로 그린다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n449`~`n450`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n449` | `content-type` | 4지선다 「상황 적용」 — api.example.com이 확장자 없는 경로 /members/profile로 JSON 데이터를 돌려준다. 브라우저가 이 본문을 JSON 데이터로 다루게 하려면 응답에 어느 줄을 싣나?(정답 — Content-Type: application/json, 오답 — Accept: application/json(요청에 싣는 줄과 혼동)·Content-Encoding: application/json(압축 방식을 적는 줄과 혼동)·Content-Type: text/plain; charset=utf-8(다른 종류) — 하나만 맞는지 step 0의 근거로 따진다. Accept는 이 주제의 뒤 개념이므로 해설에서 한 줄로 푼다). **정답 위치 2** |
| `n450` | `content-encoding` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. L21의 오해를 겨냥한다. 예: 응답에 Content-Encoding: utf-8이라고 적혀 있다면, 그것은 본문의 글자를 utf-8로 적었다는 뜻인가요?(아니요 — `Content-Encoding`은 압축 같은 변환을 알리고, 글자 인코딩은 `Content-Type`의 `charset`에 적는다). 해설은 두 줄이 각각 무엇을 알리는지와 `gzip`의 예를 가르친다 |

이 step이 끝나면 예 93·아니요 94, 정답 위치 66/66/66/65다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `content-type` — `ContentTypeMimeDiagram`, JSON 키 `content-type-mime`

- 물음형 제목 예: `브라우저는 받은 본문이 무엇인지 어떻게 알까?`
- 그릴 것: 위에 헤더 줄을 칸으로 나눈 노드 줄 — `Content-Type:`, 종류(`text`), 세부 종류(`html`), 매개변수(`charset=utf-8`)(280 폭에 들지 않으면 두 줄로), 칸 아래 곁말 「종류」·「세부 종류」·「매개변수」. 그 아래 두 장면 — `/docs/guide`의 응답(`text/html; charset=utf-8`) → 「HTML 문서로 그린다」, `/api/notes`의 응답(`application/json`) → 「JSON 데이터로 받는다」 — 결과 노드는 다른 id를 다른 자리에.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `html` | HTML 문서 | 칸 줄 전체·`/docs/guide` 장면 | `text/html`을 받은 브라우저는 본문을 HTML 문서로 그리고, 글자는 `charset`대로 읽는다 |
  | `json` | JSON 데이터 | `/api/notes` 장면 | `application/json`을 받으면 같은 글자라도 화면에 그릴 문서가 아니라 데이터로 다룬다 |

- 요점 테스트: 두 시나리오의 선명한 결과 노드가 서로 다르고 다른 자리에 있다. 칸 줄의 노드들이 빈틈없이 이어진다(앞 노드의 x+width가 다음 노드의 x와 같다). 결과는 본문이 말하는 동작만 그린다 — 본문에 없으면 결과 노드를 「본문의 종류를 안다」 수준으로 낮추고 summary에 적는다.

#### 3-2. `content-encoding` — `ContentEncodingDiagram`, JSON 키 `content-encoding`

- 물음형 제목 예: `압축해서 보낸 본문은 어떻게 원래대로 돌아올까?`
- 그릴 것: 기둥 둘 「서버」·「브라우저」. 위에서 아래로 — 서버 곁 「HTML 문서」 → 「`gzip`으로 압축」, 응답 노드(`Content-Encoding: gzip` 줄과 `Content-Type: text/html; charset=utf-8` 줄 — 길면 나눈다), 브라우저 곁 「압축을 푼다」 → 「HTML 문서」. 압축하지 않는 장면은 다른 자리의 노드 — 서버 곁 「압축하지 않음」, 응답 노드(`Content-Type`만, `Content-Encoding` 줄 없음), 브라우저 곁 「그대로 읽는다」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `gzip` | gzip으로 압축 | 압축 장면의 노드들 | 서버가 압축한 방식을 `Content-Encoding`에 적고, 브라우저는 그 방식으로 풀어 원래 문서를 얻는다 |
  | `plain` | 압축하지 않음 | 압축하지 않는 장면의 노드들 | 압축하지 않은 본문에는 `Content-Encoding` 줄이 없고, 브라우저는 본문을 그대로 읽는다 |

- 요점 테스트: 두 시나리오 모두 `Content-Type` 줄의 라벨이 같다(풀어도 종류는 그대로). `gzip`에서만 `Content-Encoding` 줄과 「압축을 푼다」 노드가 선명하다. `plain` 장면의 응답에는 `Content-Encoding` 노드가 없다. (step 0이 `identity`를 `Content-Encoding`의 값으로 쓰지 않는다고 정했다면 `plain` 장면에 `identity`를 그리지 않는다.)

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 450개, 마지막 id는 `n450`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 헤더 줄을 글자마다 대조한다(`;`·`=`·`/`·대소문자). L21과 step 0의 새 L 항목을 지켰는가.
3. n449의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 3을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 7~9를 만들지 마라.** 이유: step 4~5의 범위다. `Accept` 계열은 이 step에서 한 줄 풀이까지만 쓴다.
- **MIME 스니핑과 `X-Content-Type-Options`, 압축 알고리즘의 원리를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **`Content-Encoding: UTF-8`이나 `identity`(step 0이 쓰지 않기로 했다면)를 예로 쓰지 마라.** 이유: L21과 step 0의 처리.
