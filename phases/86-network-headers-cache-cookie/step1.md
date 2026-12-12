# Step 1: header-user-agent-referer

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-headers`를 만들고 그 첫 개념 둘(1 HTTP 헤더, 2 User-Agent와 Referer)의 글·문항·도식을 함께 만든다.** HTTP 헤더는 최상위 개념, User-Agent와 Referer는 HTTP 헤더에 딸린 개념이다(`parentId` `http-headers.http-header`).
이 주제의 기출은 없다. 면접 Q36(`Connection: keep-alive`)이 `http-header`에 닿는다 — 면접 수정 이력 I15와 강의 수정 이력 L17을 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 0 `summary`(헤더의 뜻과 대소문자, 요청·응답·표현 헤더의 이름과 근거, `User-Agent`·`Referer`의 뜻과 본문 예, 새 L 번호)
- `src/data/network/topics.json`의 `http-messages.http-message`(헤더 줄의 꼴·`Host`·클라이언트·서버·요청·응답의 풀이 — 같은 뜻으로), `http-messages.redirection-3xx`(`Location`), `http-basics.persistent-connection`(`Connection` — I15)
- 도식 선례: `HttpMessagePartsDiagram`(메시지를 줄마다 쌓은 칸), `RedirectCodesDiagram`(브라우저와 서버 사이를 오가는 차례)과 그 테스트, `src/data/network/visuals/http-messages.json`

## 작업

### 1. 개념 — `src/data/network/topics.json`

`http-messages` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "http-headers", "title": "HTTP 헤더와 콘텐츠 협상", "importance": 0, "sourcePages": [440, 502], "concepts": [ … ] }`.
`importance`가 0(별점 없음, 출제 0/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `http-headers.http-header` | HTTP 헤더 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·HTTP 메시지(시작줄·헤더 줄·빈 줄·본문)를 짧게 푼다(`http-messages.http-message`와 뜻을 맞춘다). 헤더의 뜻과 `이름: 값`의 꼴, 이름의 대소문자, 같은 이름의 줄(근거가 있을 때), 요청 헤더·응답 헤더·본문을 설명하는 헤더로 나눠 부르는 것은 step 0 결과대로. `Host`·`Location`·`Connection`은 한 줄씩(I15 — `Connection`이 없어도 HTTP/1.1은 연결을 이어 둔다는 것까지는 쓰지 않아도 되고, 쓰면 `http-basics.persistent-connection`과 같은 뜻으로). **시작줄과 헤더**(4절). 예: 요청 `GET /docs/guide HTTP/1.1` 아래 `Host: www.example.com`, 응답 `HTTP/1.1 200 OK` 아래 `Content-Type: text/html; charset=utf-8` — 줄마다 어디가 이름이고 어디가 값인지 짚는다. `Content-Type`은 「본문이 어떤 종류의 데이터인지 알리는 줄」로 한 줄만 푼다(진행 안내 없이) |
| 2 | `http-headers.user-agent-referer` | User-Agent와 Referer | `http-headers.http-header` | guide.md 표 2행 전부. 둘 다 요청 헤더다. `User-Agent`의 뜻·쓰임·값의 예(step 0이 MDN에서 고른 것만 — 강의 p447의 문자열 금지), `Referer`의 뜻과 철자(근거대로), 강의 p444의 「바로 전에 있던 URL」의 처리는 step 0 결과대로(새 L 항목이 있으면 그대로). **User-Agent와 Referer**(4절). 예: 브라우저가 `https://www.example.com/docs/`를 보여 주던 중 사용자가 링크를 눌러 `/docs/guide`를 요청하면, 요청에 `User-Agent:` 줄과 `Referer: https://www.example.com/docs/`가 실리고, 서버는 앞의 줄로 어떤 브라우저인지, 뒤의 줄로 어느 페이지의 링크로 왔는지 안다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n445`~`n446`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n445` | `http-header` | 예/아니요 「개념 확인」 — **예** 쪽으로 세운다. 흔한 오해 「헤더 이름은 글자를 정확히 맞춰야 한다」를 겨냥한다. 예: 어떤 프로그램이 files.example.com에 보낸 요청에 Host 대신 HOST라고 대문자로 적은 헤더 줄이 있다. 서버는 이 줄을 Host 헤더로 읽나요?(예 — 필드 이름은 대소문자를 가리지 않는다, step 0 결과대로). 해설은 헤더 줄의 이름과 값, 이름의 대소문자 규칙을 가르친다(문항 글에 백틱 없이) |
| `n446` | `user-agent-referer` | 4지선다 「상황 적용」 — files.example.com의 운영자가 사람들이 어느 페이지의 링크를 눌러 /pub/readme.txt를 요청했는지 알고 싶다. 요청에 실려 오는 어느 헤더를 보면 되나?(정답 — Referer, 오답 — User-Agent(어떤 브라우저인가)·Host(어느 서버로 보낸 요청인가)·Location(응답에 실려 옮겨 간 주소를 알리는 줄) — 오답이 같은 범주(헤더 이름)이고 하나만 맞는지 step 0의 근거로 따진다. step 0이 `Referer`를 줄이거나 빼고 보낼 수 있다고 했으면 문제문이 「보내졌다면」 같은 조건으로 그것과 어긋나지 않게 한다). **정답 위치 0** |

이 step이 끝나면 예 93·아니요 92, 정답 위치 66/65/65/65다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/http-headers.json`을 만들고 `src/data/network/index.ts`에 import(`httpHeadersVisuals` — `http-basics.json` 뒤·`http-messages.json` 앞)와 `visualsByTopicId`의 `'http-headers': httpHeadersVisuals`(`'http-messages'` 바로 뒤)를 넣는다.
registry 키는 `'http-messages.server-error-5xx'` 줄 바로 뒤에 넣는다.

#### 3-1. `http-header` — `HeaderFieldLinesDiagram`, JSON 키 `header-field-lines`

- 물음형 제목 예: `헤더 줄은 메시지의 어디에 있을까?`
- 그릴 것: 그룹 박스 둘 — 「요청」(요청줄 `GET /docs/guide HTTP/1.1` → 헤더 줄 `Host: www.example.com` → 「빈 줄」)과 「응답」(상태줄 `HTTP/1.1 200 OK` → 헤더 줄 `Content-Type: text/html; charset=utf-8` → 「빈 줄」 → 「본문」). 긴 헤더 줄은 이름과 값을 노드 둘로 나눈다(guide.md 「글자 폭의 여유」). 헤더 줄 곁에 곁말 「이름: 값」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `request` | 요청의 헤더 | 요청 그룹의 노드들 | 요청줄 아래, 빈 줄 위에 요청에 덧붙이는 헤더 줄이 온다 |
  | `response` | 응답의 헤더 | 응답 그룹의 노드들 | 상태줄 아래에 응답과 본문을 설명하는 헤더 줄이 오고, 빈 줄 뒤에 본문이 온다 |

- 요점 테스트: 두 시나리오 모두 헤더 줄 노드의 y가 시작줄 노드보다 아래이고 「빈 줄」 노드보다 위다. `request`에서 응답 그룹의 노드가 흐리고, `response`에서 요청 그룹의 노드가 흐리다. 헤더 줄 노드 라벨에 `:`가 들어 있다.

#### 3-2. `user-agent-referer` — `UserAgentRefererDiagram`, JSON 키 `user-agent-referer`

- 물음형 제목 예: `서버는 요청을 보고 무엇을 알 수 있을까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 위에서 아래로 — 브라우저 곁 상태 노드 「`https://www.example.com/docs/`를 보여 줌」(길면 둘로), 「링크를 누름」, 요청 노드 `GET /docs/guide`와 그 아래 헤더 줄 노드 둘(`User-Agent:` 줄 — 값은 본문에 쓴 예 그대로, 길면 이름과 값을 나눈다, `Referer: https://www.example.com/docs/` — 길면 나눈다), 서버 곁 곁말 둘.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `user-agent` | User-Agent | 요청 노드·`User-Agent` 줄 | 서버는 `User-Agent` 줄로 요청을 보낸 브라우저가 무엇인지 안다 |
  | `referer` | Referer | 보여 주던 페이지·링크를 누름·요청 노드·`Referer` 줄 | 서버는 `Referer` 줄로 이 주소를 어느 페이지의 링크에서 얻었는지 안다 |

- 요점 테스트: `referer`에서 `Referer` 줄 노드의 라벨(값 부분)이 보여 주던 페이지 노드의 URL과 같고, `user-agent`에서는 보여 주던 페이지 노드가 흐리다. 두 시나리오 모두 요청 경로가 브라우저 기둥에서 서버 기둥으로 간다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 시나리오의 사실이 본문에 없으면 그 시나리오를 빼거나 바꾸고 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 446개, 마지막 id는 `n446`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `http-messages` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [440, 502]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 요약만 읽고 무엇인지 알 수 있는가. 이 주제로 바로 들어온 학습자가 HTTP 메시지를 몰라도 막히지 않는가. step 0 summary가 「쓰지 않는다」로 정한 것을 지켰는가.
4. n446의 보기 넷을 step 0의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 1을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~9를 만들지 마라.** 이유: step 2~5의 범위다. `Server`·`Date`·`Content-*`·`Accept-*`는 이 step에서 필요한 자리의 한 줄 풀이까지만 쓴다.
- **강의 p449처럼 요청 헤더와 응답 헤더를 한 메시지에 섞어 보이지 마라.** 이유: 어느 줄이 누구의 메시지에 실리는지 헷갈리게 한다.
- **실제 브라우저의 `User-Agent` 문자열을 지어내지 마라.** 이유: 지어낸 판 번호가 사실처럼 읽힌다. step 0이 MDN에서 고른 예만 쓴다.
