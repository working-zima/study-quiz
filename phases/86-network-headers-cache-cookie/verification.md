# phase 86 검증 — HTTP 헤더와 콘텐츠 협상, HTTP 캐시, 쿠키와 세션

확인한 날 2026-12-12. 실행은 2026-12-12 03:04 ~ 07:52(step 0~11), 09:32 ~ 11:46(step 12~16). 둘 다 감독 무인 실행, `--agent claude`.

## 만든 것

| 주제 | 자리 | 개념 | 문항 | 도식 |
|---|---|---|---|---|
| `http-headers` HTTP 헤더와 콘텐츠 협상 | `http-messages` 뒤 | 9 | n445~n454 (10) | 9 |
| `http-cache` HTTP 캐시 | `http-headers` 뒤 | 8 | n455~n464 (10) | 8 |
| `http-cookie` 쿠키와 세션 | `http-cache` 뒤·`network-devices` 앞 | 7 | n465~n474 (10) | 7 |

합계 개념 24·문항 30·도식 24. 기출이 없는 주제라 E 항목 없음(다음 E58), 새 수정 이력 L61~L66(다음 L67).

## 실행 중 있었던 일

- 07:52 사용량 감시(5시간 한도 90% 기준)가 83%·증가 속도로 보아 곧 90%를 넘는다고 보고 감독을 껐다. 그때 step 12는 막 시작해 `index.json`의 `started_at` 한 줄만 바뀌어 있어 stash에 넣었다(복구하지 않음 — step 12는 처음부터 다시 돌았다).
  09:32(5시간 창 재설정 뒤) 감시가 감독을 다시 띄웠다. feat 커밋이 끊긴 자리는 없다.
- 사용량 한도·API 오류로 실패한 step은 없었다. 사용자 확인으로 올라온 것도 없었다.

## 출처 step(step 0·6·12)의 판정이 지켜졌는지

- **L61**(Referer는 「직전 URL」이 아니라 요청 대상 주소를 얻은 자원): `user-agent-referer`가 링크가 있던 페이지·그림을 쓰는 페이지로 쓰고, 브라우저가 줄이거나 빼고 보낼 수 있다고 쓴다(n446).
- **L62**(`*`는 Accept 계열에서만): `content-type` 문단 4가 `Content-Type`에는 실제 본문의 미디어 타입 하나만 적고 `text/*` 꼴은 요청 헤더 `Accept`의 것이라고 밝히며, `accept-headers`가 `*/*`·`text/*`를 푼다.
- **L63**(`identity`는 Content-Encoding의 값이 아님): `content-encoding`이 압축하지 않은 본문에는 그 줄이 없다고 쓰고, 도식 `ContentEncodingDiagram`의 압축하지 않은 장면에 `Content-Encoding` 노드가 없다.
- **L64**(Content-Language는 겨냥한 독자의 언어): `representation-headers`·`content-negotiation`이 「독자를 위한」으로 쓴다(n448 오답 풀이).
- **L65**(유효 기간은 `max-age`·`Expires`, `Last-Modified`는 검증용 시각): `freshness`·`last-modified`가 그렇게 쓰고, 「받은 뒤 N초」는 원 서버에서 바로 받은 경우로 한정한다(n457).
- **L66**(쿠키는 서버만 만드는 것이 아님, 모두 닫으면 사라지는 것도 아님): `cookie` 문단 3이 스크립트도 만들 수 있다고 쓰고, `cookie-lifetime`이 세션 쿠키·영속 쿠키를 가른다.
- **L17·L21·L22·L23·L24, I6·I14·I15** 그대로 — `Connection` 한 줄(http-header), `charset`과 `Content-Encoding`(n450), 304는 다른 주소로 보내지 않음(cache-validation 문단 4·n461), `HttpOnly`는 XSS 피해를 줄임(n474), `Domain`은 도메인으로만(n467), 표기 `ETag`.
- 이름: step 0이 권한 「서버 주도 협상」·「문자 인코딩」, step 6의 「프록시 안의 공유 캐시」(「캐시 서버」 대신), step 14의 「서브 도메인」(강의 p485·`dns.domain-hierarchy`와 같게, 처음에 「하위 도메인이라고도」)이 주제 안에서 하나로 쓰인다.

## 통독(step 5·11·16)의 「앞 개념에 고칠 것」 처리

고쳤다(사실·정답 논리는 그대로):

1. 헤더 주제의 「요청줄」 두 곳(`user-agent-referer` 문단 6·`content-negotiation` 문단 4) → 이 주제가 푼 「시작줄」. 도식 테스트의 본문 문구 상수 하나도 함께.
2. 바이트 풀이 세 곳 → `http-header` 문단 8의 풀이 하나로(`representation-headers` 목록·`content-type` 문단 3은 낱말만).
3. L21 설명 되풀이 → `content-type` 문단 6을 한 문장으로(4절 짝은 `content-encoding`).
4. 캐시 주제의 「사본」·「저장 응답」 → 「저장한(해 둔) 응답」(`http-caching` 3·`cache-validation` 4·`cache-control` 9·도식 `cache-validation` 물음·문항 n460·n461).
5. 「확인 요청」 → 「조건부 요청」(`no-cache-no-store` 6·`etag` 6, 도식 `last-modified-validation`·`etag-validation`의 그룹 라벨·캡션·범례·figure 이름과 그 테스트 상수).
6. 304·조건부 요청 풀이 되풀이 → `no-cache-no-store` 문단 3·`freshness` 문단 5를 줄이고, 「304는 다른 주소로 보내지 않는다」는 `cache-validation` 문단 4 한 곳에.
7. `cache-control` 문단 9의 「강제 새로 고침」에 무엇을 하는 조작인지 한 구절.
8. 1초 한계의 되풀이 → `etag` 문단 3을 줄임(`last-modified` 문단 4가 자세히).
9. 쿠키 주제 `set-cookie-header` 문단 1의 「암호화」에 한 구절 풀이, 문단 5의 `HTTP/1.1 200 OK`에 「요청을 잘 처리했다는 상태 코드 200」(도식 테스트 상수도 함께).
10. `cookie-security` 문단 4(뒤 개념이 푸는 두 속성을 미리 말하던 문단)를 한 문장으로, `session` 문단 4 끝의 세션 ID 도용 되풀이를 줄임.
11. `session` 예가 `HttpOnly`만 붙여 `secure-httponly`의 「함께 붙인다」와 어긋나 보이던 것 → 문단 6에 「실제로는 `Secure`도 함께 붙이지만 이 예는 차례를 보이려고 `HttpOnly` 하나만 적었다」 한 줄(RFC 6265·MDN 근거는 step 12 항목). 도식은 그대로.

고치지 않았다(뜻이 맞고 어긋남이 없음):

- 304로 답하는 말의 세기가 곳마다 다름 — 일반 서술은 단정, `last-modified`는 SHOULD(If-Modified-Since), `etag`는 MUST(If-None-Match). 표준이 실제로 그렇게 갈린다.
- Content-Type의 뜻을 `http-header`·`representation-headers`·`content-type`이 차례로 되짚음, 「맞는 쿠키만 골라 싣는다」의 `cookie`·`cookie-domain-path` 겹침 — 개념마다 따로 읽히는 화면이고 뜻이 같다.

## 문항 30 검산

메인 세션과 따로 문항 검산 에이전트가 RFC 9110·9111·6265와 `standards.md`로 30문항을 하나씩 따졌다 — 정답이 틀린 문항·정답이 둘인 문항 없음. 특히 n448(Content-Length로 본문 끝을 안다 — 압축해도 압축한 뒤의 크기), n451(같은 주소·같은 브라우저라 경로·User-Agent로 갈리지 않음), n457(받은 지 60초 < 120초), n459(no-store만 브라우저 캐시까지 막음), n461(「표준이 권하는 대로」가 SHOULD·MUST를 덮어 200 보기를 막음), n467(`/membership`은 `/members` 경로와 맞지 않음 — RFC 6265 §5.1.4), n469(Max-Age가 앞섬), n473(Max-Age=0은 쿠키를 지움)을 확인했다.
다듬은 것: n461 조건을 「내용이 똑같다」에서 「그 뒤로 바뀌지 않았다」로(검증자는 내용이 아니라 판·시각을 본다), n472 해설의 XSS 정의(쿠키를 읽는 일 자체가 아니라 끼어든 스크립트), n451 「같은 판의 똑같은 브라우저」, n465 「위 단계의 이름」. 해설 길이 모두 187자 이상(가장 짧은 것 338자), 백틱 0, 날짜 요일 모두 맞음.

## AC

통독·검산 수정을 넣은 뒤 돌렸다.

| 명령 | 결과 |
|---|---|
| `npm run build` | 통과 |
| `npm run lint` | 통과(경고 0) |
| `npm test` | 597파일·12708개 통과 |
| `check-path-crossings.mjs` | 교차 없음 — 세로·가로 노드 3619개·경로 2394개(시작 3363·2315) |
| `check-verbatim.mjs --subject network` | 전사 이상 없음 — 원본 2개, 단위 4482개 |
| 문항 균형 | 474문항, 예 99·아니요 99, 정답 위치 69/69/69/69 |

바뀌지 않아야 하는 것: develop(1e381da9) 대비 기존 주제 39개의 객체·차례와 기존 문항 444개가 통째로 같다. 새 주제는 `http-messages` > `http-headers` > `http-cache` > `http-cookie` > `network-devices` 자리다.

## 화면 실측

개발 서버 + headless Chrome(CDP)으로 세 폭(320·390·1180)에서 세 주제 화면을 열고, 도식마다 「전체」와 모든 시나리오(헤더 29·캐시 24·쿠키 23 상태)를 눌러 보이는 글자를 화면 픽셀로 쟀다.
노드 라벨이 상자를 넘는 것, 곁말·그룹 라벨이 도식 밖이나 다른 글자에 걸치는 것, 가로 넘침 — 3폭 × 76상태 모두 문제 0. 도식 폭은 320에서 320, 390에서 380, 1180에서 638/621(가로형).
콘솔은 Vite 연결·React DevTools 안내·React Router future flag 경고뿐이다.
