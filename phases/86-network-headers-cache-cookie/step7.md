# Step 7: caching-private-shared

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cache`를 만들고 그 첫 개념 둘(1 HTTP 캐시, 2 개인 캐시와 공유 캐시)의 글·문항·도식을 함께 만든다.** HTTP 캐시는 최상위 개념, 개인 캐시와 공유 캐시는 HTTP 캐시에 딸린 개념이다(`parentId` `http-cache.http-caching`).
이 주제의 기출은 없다. 면접 Q34(트래픽이 몰릴 때 — 정적 콘텐츠의 캐시)가 `http-caching`에 닿는다 — 로드 밸런서·오토 스케일링은 강의 범위 밖이라 쓰지 않는다(면접 Q34의 처리).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 6 `summary`(캐시의 뜻과 까닭, 놓이는 곳, 무엇을 저장하는가, 개인·공유 캐시와 공유 캐시가 저장하면 안 되는 것, 한국어 이름)
- `src/data/network/topics.json`의 `network-devices.proxy-server`(프록시와 공유 캐시의 풀이 — 같은 뜻으로), `http-messages.safe-idempotent`(캐시 가능 — 어긋나지 않게), `dns.dns-cache-ttl`(DNS 캐시 — 다른 것임을 한 줄로 가를 때 뜻을 맞춘다), `http-headers.http-header`(헤더의 풀이)
- 도식 선례: `CacheExpiryDiagram`(DNS 캐시 — 차례로), `WebWasTierDiagram`(기둥 셋), `RedirectCodesDiagram`과 그 테스트, `src/data/network/visuals/dns.json`

## 작업

### 1. 개념 — `src/data/network/topics.json`

`http-headers` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "http-cache", "title": "HTTP 캐시", "importance": 0, "sourcePages": [465, 477], "concepts": [ … ] }`.
`importance` 0과 `sourcePages`가 테스트를 통과하는지, 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `http-cache.http-caching` | HTTP 캐시 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·자원·헤더·프록시를 짧게 푼다. HTTP가 앞 요청을 기억하지 않는다는 물음에서 시작해(장면은 직접), 캐시의 뜻(저장해 둔 응답으로 서버까지 가지 않고 답한다 — `network-devices.proxy-server`와 뜻을 맞춘다), 쓰는 까닭(빠름·오가는 데이터·서버의 일 — step 6 결과대로, 면접 Q34를 한 줄), 놓이는 곳(브라우저·프록시 — 이름과 한 줄), 무엇을 저장하는가(GET 응답 — 말의 세기는 step 6 결과대로), 저장·재사용 규칙은 서버가 응답 헤더로 알린다는 것 한 줄(진행 안내 없이), DNS 캐시와 다르다는 것 한 줄. **캐시에서 받은 응답과 서버에서 받은 응답**(4절). 예: 브라우저가 `/css/site.css`를 처음 요청하면 서버까지 가서 받고 저장해 두며, 다른 페이지가 같은 파일을 필요로 할 때는 저장한 것을 꺼내 쓴다(단계대로) |
| 2 | `http-cache.private-shared-cache` | 개인 캐시와 공유 캐시 | `http-cache.http-caching` | guide.md 표 2행 전부. 개인 캐시(한 사용자 — 브라우저 안)와 공유 캐시(여러 사용자 — 프록시 안)의 뜻(이름은 step 6 결과대로 — `network-devices.proxy-server`가 쓴 「공유 캐시」와 같게), 공유 캐시가 한 사람이 받아 간 응답을 다른 사람에게 내준다는 것, 그래서 한 사용자에게만 맞는 응답은 공유 캐시가 저장하면 안 된다는 것과 서버가 그것을 알리는 지시어 `private`의 이름 한 줄(근거대로 — 지시어의 꼴은 쓰지 않는다, 진행 안내 없이). **개인 캐시와 공유 캐시**(4절). 예: 같은 회사의 「사용자 A」·「사용자 B」가 프록시를 거쳐 `/images/logo.png`를 받을 때 B는 프록시의 공유 캐시에서 받고, `/my/orders`는 각자의 브라우저 캐시에만 둔다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n455`~`n456`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n455` | `http-caching` | 예/아니요 「원리 이해」 — **아니요** 쪽으로 세운다. 흔한 오해 「캐시에 있어도 쓸 때마다 서버에 다녀와야 한다」를 겨냥한다. 예: 브라우저가 /css/print.css의 응답을 캐시에 저장해 두었고, 서버가 알려 준 다시 써도 되는 기간이 아직 남아 있다. 이 파일이 다시 필요할 때 브라우저는 서버에 요청을 보내야 하나요?(아니요 — 저장한 응답으로 서버까지 가지 않고 답한다, step 6 결과대로). 해설은 캐시의 뜻과 까닭을 가르치고, 기간이 지나면 어떻게 되는지는 한 줄로만 |
| `n456` | `private-shared-cache` | 4지선다 「상황 적용」 — 회사 직원들이 모두 같은 프록시를 거쳐 인터넷에 나간다. 다음 응답 가운데 프록시의 공유 캐시가 저장해 두었다가 다른 직원에게 내주면 안 되는 것은?(정답 — 로그인한 직원 한 사람에게만 보이는 /members/profile 페이지, 오답 — 누구에게나 같은 /help 페이지·회사 누리집의 공개 그림·공개 스타일 파일 /css/print.css — 같은 범주(응답)이고 하나만 맞는지 step 6의 근거로 따진다). **정답 위치 1** |

이 step이 끝나면 예 95·아니요 95, 정답 위치 67/67/66/66이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/http-cache.json`을 만들고 `src/data/network/index.ts`에 import(`httpCacheVisuals` — `http-basics.json` 뒤·`http-headers.json` 앞)와 `visualsByTopicId`의 `'http-cache': httpCacheVisuals`(`'http-headers'` 바로 뒤)를 넣는다.
registry 키는 `http-headers.*`의 마지막 줄(`'http-headers.quality-values'`) 바로 뒤에 넣는다.

#### 3-1. `http-caching` — `HttpCacheReuseDiagram`, JSON 키 `http-cache-reuse`

- 물음형 제목 예: `한 번 받은 파일을 또 받으러 가야 할까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」, 브라우저 곁에 「캐시」 노드(브라우저 안에 있다는 것을 그룹 박스나 자리로). 장면 둘을 위아래 다른 자리에 — 처음 요청(`GET /css/site.css` → 서버 → 응답 200 → 「캐시에 저장」), 다시 필요할 때(「다른 페이지가 같은 파일을 찾음」 → 「캐시가 답함」, 서버 쪽 곁말 「서버까지 가지 않음」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `first` | 처음 요청 | 처음 요청 장면의 노드들 | 처음에는 서버까지 가서 받고, 받은 응답을 캐시에 저장해 둔다 |
  | `again` | 다시 필요할 때 | 다시 필요할 때 장면의 노드들·캐시 | 같은 파일이 다시 필요하면 캐시가 저장한 응답으로 답해 서버까지 가지 않는다 |

- 요점 테스트: `first`에서는 브라우저 기둥에서 서버 기둥으로 가는 요청 경로가 보이고, `again`에서는 서버 기둥에 닿는 경로가 하나도 보이지 않는다. `again`에서 캐시 노드가 선명하다.

#### 3-2. `private-shared-cache` — `PrivateSharedCacheDiagram`, JSON 키 `private-shared-cache`

- 물음형 제목 예: `저장해 둔 응답을 누가 다시 쓸 수 있을까?`
- 그릴 것: 280 폭에서 기둥 넷을 나란히 두지 않는다 — 위에 「사용자 A의 브라우저」·「사용자 B의 브라우저」(각각 곁에 「개인 캐시」), 가운데 「프록시」(곁에 「공유 캐시」), 아래 「서버」를 층으로 쌓는다. 가로형은 같은 층을 넓게.
  장면 — 그림 `/images/logo.png`(A의 요청이 프록시를 거쳐 서버까지 가고 프록시의 공유 캐시가 저장 → B의 요청은 프록시가 답함), 개인 페이지 `/my/orders`(A의 개인 캐시에만 저장, 프록시 곁 곁말 「공유 캐시에 두지 않음」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `shared` | 공유 캐시 | 두 브라우저·프록시·공유 캐시·서버, 그림 요청 경로 | 사용자 A가 받아 간 그림을 프록시의 공유 캐시가 저장해 두었다가 사용자 B에게 내준다 |
  | `private` | 개인 캐시 | 사용자 A의 브라우저·개인 캐시·프록시·서버, 개인 페이지 경로 | 한 사람에게만 맞는 페이지는 그 사람의 브라우저 캐시에만 두고, 공유 캐시는 저장하지 않는다 |

- 요점 테스트: `shared`에서 사용자 B의 요청 경로가 프록시에서 끝나고 서버로 이어지지 않는다. `private`에서 사용자 B의 브라우저가 흐리고 공유 캐시 노드도 흐리다(곁말 「공유 캐시에 두지 않음」은 보인다).

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 456개, 마지막 id는 `n456`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `http-headers` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [465, 477]인지 본다.
3. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 이 주제로 바로 들어온 학습자가 프록시·헤더를 몰라도 막히지 않는가. `network-devices.proxy-server`의 캐시 풀이와 어긋나지 않는가.
4. n456의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 7을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~8을 만들지 마라.** 이유: step 8~11의 범위다. `Cache-Control`·신선함·검증은 이 step에서 한 줄 풀이까지만 쓴다.
- **로드 밸런서·오토 스케일링·CDN을 쓰지 마라.** 이유: 강의 범위 밖이다(면접 Q34의 처리, guide.md 「배경」).
- **「캐시 서버」를 표준 용어처럼 쓰지 마라**(step 6이 근거를 찾았으면 그대로). 이유: step 6의 판정을 따른다.
