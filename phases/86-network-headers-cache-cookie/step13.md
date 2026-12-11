# Step 13: cookie-set-cookie

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cookie`를 만들고 그 첫 개념 둘(1 쿠키, 2 Set-Cookie와 Cookie)의 글·문항·도식을 함께 만든다.** 쿠키는 최상위 개념, Set-Cookie와 Cookie는 쿠키에 딸린 개념이다(`parentId` `http-cookie.cookie`).
이 주제의 기출은 없다. 면접 Q26(쿠키의 정체와 쓰임)이 두 개념에 닿는다. 강의 수정 이력 L24(`Domain=/`)를 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 12 `summary`(RFC 6265의 상태, 쿠키의 뜻·쓰임·실리는 조건, `Set-Cookie`·`Cookie`의 꼴과 여러 쿠키, 같은 이름을 다시 받을 때, 한국어 이름, 새 L 번호)
- `docs/source/network/interview-facts.md`의 Q26
- `src/data/network/topics.json`의 `http-basics.stateless`(스테이트리스와 쿠키 한 줄 — 같은 뜻으로), `uri-web-server.was`(쿠키 한 줄), `http-headers.http-header`(헤더·요청 헤더·응답 헤더의 풀이)
- 도식 선례: `StatelessServersDiagram`, `RedirectCodesDiagram`(브라우저와 서버 사이를 오가는 차례), step 1의 `UserAgentRefererDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`

`http-cache` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "http-cookie", "title": "쿠키와 세션", "importance": 0, "sourcePages": [478, 492], "concepts": [ … ] }`.
`importance` 0과 `sourcePages`가 테스트를 통과하는지, 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `http-cookie.cookie` | 쿠키 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·헤더·도메인 이름을 짧게 푼다. 스테이트리스(한 줄 — `http-basics.stateless`와 같은 뜻)에서 시작하는 물음(장면은 직접 — 로그인 상태·「오늘은 그만 보기」), 쿠키의 뜻(`이름=값` 꼴, 서버가 맡기고 브라우저가 저장했다가 그 서버로 가는 다음 요청마다 돌려준다 — step 12 결과대로), 서버가 돌아온 쿠키로 앞의 상태를 잇는다(면접 Q26), 쓰임 셋(근거대로), 쿠키마다 보낼 곳과 유효 기간이 정해진다는 것 한 줄(진행 안내 없이), 맞지 않는 서버로는 보내지 않는다는 것. **쿠키와 쿼리**(4절 — step 12가 근거를 찾지 못했으면 강의 p480–p481의 물음으로만 쓰거나 다른 짝으로 바꾸고 summary에). 예: `www.example.com`이 `theme=dark`를 맡기면, 브라우저는 그 뒤 `www.example.com`으로 보내는 요청에 이 쿠키를 싣고 `www.example.org`로 보내는 요청에는 싣지 않는다(단계대로) |
| 2 | `http-cookie.set-cookie-header` | Set-Cookie와 Cookie | `http-cookie.cookie` | guide.md 표 2행 전부. `Set-Cookie`(응답 헤더, 쿠키 하나에 한 줄, `;` 뒤 속성 — 속성 이름은 한 줄로만, 딸린 개념들이 푼다, 진행 안내 없이)와 `Cookie`(요청 헤더, `이름=값`만 `; `로 잇고 속성은 없다)의 꼴, 한 응답에 쿠키가 둘이면 `Set-Cookie` 줄이 둘(근거대로), 같은 이름을 다시 받으면 바뀐다(근거대로 한 줄). **Set-Cookie와 Cookie**(4절). 예: 응답 `Set-Cookie: theme=dark; Path=/` → 다음 요청 `Cookie: theme=dark` — 어디가 이름·값·속성인지 짚고, 쿠키가 둘이면 `Set-Cookie` 두 줄과 `Cookie: theme=dark; lang=ko`(줄마다) |

### 2. 문항 — `src/data/network/questions.json`에 `n465`~`n466`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n465` | `cookie` | 예/아니요 「원리 이해」 — **아니요** 쪽으로 세운다. 흔한 오해 「저장된 쿠키는 어느 사이트로든 함께 간다」를 겨냥한다. 예: news.example.com이 맡긴 쿠키 cart=3을 가진 브라우저가 www.example.org에 요청을 보낸다. 이 요청에도 cart=3이 실리나요?(아니요 — 쿠키는 맡긴 서버와 맞는 곳으로 가는 요청에만 실린다, step 12 결과대로). 해설은 쿠키의 뜻과 보낼 곳이 정해진다는 것을 가르친다 |
| `n466` | `set-cookie-header` | 4지선다 「개념 비교」 — api.example.com이 브라우저에 쿠키 cart=3을 맡기고, 브라우저가 다음 요청에서 그것을 돌려준다. 두 메시지에 실리는 줄의 짝으로 알맞은 것은?(정답 — 응답에 Set-Cookie: cart=3; Path=/, 다음 요청에 Cookie: cart=3. 오답 — 응답에 Cookie: cart=3, 다음 요청에 Set-Cookie: cart=3(뒤바뀜)·응답에 Set-Cookie: cart=3; Path=/, 다음 요청에 Cookie: cart=3; Path=/(속성까지 돌려줌)·응답과 다음 요청 모두 Set-Cookie: cart=3(같은 줄) — 하나만 맞는지 step 12의 근거로 따진다). **정답 위치 3** |

이 step이 끝나면 예 97·아니요 97, 정답 위치 68/68/68/68이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/http-cookie.json`을 만들고 `src/data/network/index.ts`에 import(`httpCookieVisuals` — `http-cache.json` 뒤·`http-headers.json` 앞)와 `visualsByTopicId`의 `'http-cookie': httpCookieVisuals`(`'http-cache'` 바로 뒤)를 넣는다.
registry 키는 `http-cache.*`의 마지막 줄(`'http-cache.etag'`) 바로 뒤에 넣는다.

#### 3-1. `cookie` — `CookieRoundTripDiagram`, JSON 키 `cookie-round-trip`

- 물음형 제목 예: `브라우저에 저장된 쿠키는 어디로 갈까?`
- 그릴 것: 가운데 「브라우저」와 그 곁 그룹 박스 「쿠키 저장소」(안에 `theme=dark`와 곁말 「`www.example.com`이 맡김」), 오른쪽(세로형에서는 아래)에 서버 둘 「`www.example.com`」·「`www.example.org`」. 각 서버로 가는 요청 노드 — `www.example.com` 쪽 요청에는 쿠키 노드 `theme=dark`가 붙고, `www.example.org` 쪽 요청에는 붙지 않는다(곁말 「실리지 않음」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `same-server` | 맡긴 서버로 | 쿠키 저장소·`www.example.com`·그 요청·쿠키 | 쿠키를 맡긴 서버로 보내는 요청에는 브라우저가 저장해 둔 쿠키를 싣는다 |
  | `other-server` | 다른 서버로 | 쿠키 저장소·`www.example.org`·그 요청 | 맡기지 않은 다른 서버로 보내는 요청에는 그 쿠키를 싣지 않는다 |

- 요점 테스트: `same-server`에서 쿠키 노드가 선명하고 `www.example.com`으로 가는 경로가 보인다. `other-server`에서 쿠키 노드가 흐리고 곁말 「실리지 않음」이 보이며, `www.example.org`로 가는 경로에 쿠키 노드가 이어지지 않는다.

#### 3-2. `set-cookie-header` — `SetCookieHeaderDiagram`, JSON 키 `set-cookie-header`

- 물음형 제목 예: `쿠키는 어느 헤더에 실려 오가고 돌아갈까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 위에서 아래로 — 처음 요청 `GET /`, 응답 `200 OK`와 헤더 줄 `Set-Cookie: theme=dark; Path=/`(이름=값과 속성을 칸으로 나눈다), 브라우저 곁 「저장」, 다음 요청 `GET /docs/guide`와 헤더 줄 `Cookie: theme=dark`. 쿠키가 둘인 장면은 다른 자리에 — `Set-Cookie: theme=dark; Path=/`·`Set-Cookie: lang=ko; Path=/` 두 줄과 `Cookie: theme=dark; lang=ko`(본문에 그 줄을 쓴 경우에만).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `set` | 맡기기 | 처음 요청·응답·`Set-Cookie` 줄·저장 | 서버는 응답의 `Set-Cookie` 줄로 쿠키를 맡기고, 줄에는 이름과 값 뒤에 속성이 붙는다 |
  | `return` | 돌려주기 | 저장·다음 요청·`Cookie` 줄 | 브라우저는 다음 요청의 `Cookie` 줄에 이름과 값만 실어 돌려준다 |
  | `two` | 쿠키 둘 | 쿠키가 둘인 장면의 노드들 | 쿠키가 둘이면 `Set-Cookie`는 두 줄로 오고, `Cookie`는 한 줄에 둘을 이어 돌려준다 |

- 요점 테스트: `Cookie` 줄 노드의 라벨에 속성 이름(`Path`)이 들어 있지 않다. `set`에서 `Set-Cookie` 줄은 서버에서 브라우저로 가는 응답에, `return`에서 `Cookie` 줄은 브라우저에서 서버로 가는 요청에 붙어 있다. `two`에서 `Set-Cookie` 노드가 둘, `Cookie` 노드가 하나다.

위 도식 설계는 출발점이다. 본문(step 12 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 466개, 마지막 id는 `n466`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `http-cache` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [478, 492]인지 본다.
3. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 이 주제로 바로 들어온 학습자가 스테이트리스·헤더를 몰라도 막히지 않는가. `http-basics.stateless`의 쿠키 풀이와 어긋나지 않는가. 헤더 줄을 글자마다 대조한다(`;`와 `; `·`=`).
4. n466의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 13을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~7을 만들지 마라.** 이유: step 14~16의 범위다. 속성(`Domain`·`Path`·`Expires`·`Max-Age`·`Secure`·`HttpOnly`)과 세션은 이 step에서 이름과 한 줄까지만 쓴다.
- **강의 p491–p492의 연습 줄(`session_id=abcdef1234567890`, `Domain=/`)을 옮기지 마라.** 이유: L24와 guide.md 「예시 값」.
- **쿠키를 「굽는다」로 쓰지 마라.** 이유: 관용 표현 금지(guide.md 「글」).
