# Step 0: headers-sources

## 배경

phase 86은 네트워크 과목의 강의 주제 셋 — `http-headers`(HTTP 헤더와 콘텐츠 협상)·`http-cache`(HTTP 캐시)·`http-cookie`(쿠키와 세션) — 을 만든다. 전체 계획과 결정은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
step 1~5가 `http-headers`의 개념 9개(HTTP 헤더, User-Agent와 Referer, Server와 Date, 표현 헤더, Content-Type과 MIME 타입, Content-Encoding, 콘텐츠 협상, Accept 계열 헤더, 품질 값)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다. 뒤 step은 이 step이 남긴 기록과 summary를 보고 무엇을 쓰고 무엇을 쓰지 않을지 정한다.

강의(Ch5-6 p440–p453, Ch5-10 p493–p502)가 범위와 순서를 정하고, 설명은 RFC·IANA·MDN으로 채운다. 강의 수정 이력 L17(p445 `Connection: keep-alive`)·L21(`Content-Encoding: UTF-8`)과 면접 수정 이력 I15가 이미 있고,
RFC 9110·9112, MDN 「Connection」, 「(phase 85 step 7) MDN — Media types (MIME types)」 항목이 `standards.md`에 이미 있다 — **있는 사실을 다시 찾지 않는다.**
**이 주제의 기출은 없다**(0/11회) — `exam-notes.md`를 고치지 않는다. 면접 Q36(`Connection: keep-alive`)이 `http-header`에 닿는다(I15 처리 그대로).

## 읽어야 할 파일

- guide.md 「출처 step(0·6·12)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 24개」의 `http-headers` 표, 「예시 값」, 「출처」
- `docs/source/network/standards.md`의 기존 항목 — RFC 9110(§5·§6·§8·§10·§12 줄이 있는지), RFC 9112, MDN 「Connection」, 「(phase 85 step 7) MDN — Media types (MIME types)」, 「(phase 85 step 6) MDN — Evolution of HTTP, HTTP messages」, 「(phase 73) 문서용 주소와 이름」. **있는 사실을 다시 찾지 않는다**
- `docs/source/network/lecture-outline.md`의 「Ch5-6 HTTP 헤더」·「Ch5-10 컨텐츠 협상」 절과 수정 이력 L17·L21, `docs/source/network/raw/lecture.md`의 p440–p453·p493–p502(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q36과 I15
- `src/data/network/topics.json`의 `http-messages.http-message`(헤더 줄의 꼴·`Host`), `http-messages.redirection-3xx`(`Location`), `http-basics.http`(미디어 타입 한 줄), `http-basics.persistent-connection`(`Connection`) — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 9110(§5 Fields — §5.1 이름의 대소문자·§5.2·§5.3 같은 이름의 줄, §6.3 헤더 영역, §6.6.1 Date, §3.2 표현, §8 표현 데이터와 메타데이터 — §8.3·§8.3.1·§8.3.2·§8.4·§8.4.1·§8.5·§8.6, §10.1.3 Referer, §10.1.5 User-Agent, §10.2.4 Server, §12 콘텐츠 협상 — §12.1·§12.4.2·§12.5.1·§12.5.3·§12.5.4, §15.5.7 406, §17 보안 고려 가운데 서버·사용자 에이전트 정보를 다룬 절),
IANA HTTP Field Name Registry·HTTP Content Coding Registry, MDN 「HTTP headers」(개요)·「Content negotiation」, MDN 헤더 참조(User-Agent·Referer·Server·Date·Content-Type·Content-Encoding·Content-Language·Content-Length·Accept·Accept-Encoding·Accept-Language), MDN 용어집(Request header·Response header·Representation header·Quality values).
**판을 적는다** — RFC는 번호·상태·Updated by·Obsoleted by, MDN은 문서 제목과 확인한 날, IANA는 마지막 갱신일. 응답이 느리면 `curl -4`로 다시 받는다.
**한국어 이름**: 헤더(필드)·요청 헤더·응답 헤더·표현·표현 헤더·미디어 타입·매개변수·콘텐츠 협상·서버 쪽 협상·품질 값을 정하고 고른 까닭을 적는다 — 강의가 쓴 이름을 먼저 보고, 외래어 표기는 표준 표기로(강의 「컨텐츠」).

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `http-header` | **헤더**의 뜻(메시지에 덧붙이는 이름-값 정보 — §5·§6.3, 문서의 말), 필드 이름의 대소문자(§5.1), 같은 이름의 줄이 여럿일 때(§5.2·§5.3 — `,`로 합칠 수 있는가, 예외 `Set-Cookie`는 step 12의 몫이니 줄만 적고 「쓰일 곳」에 `http-cookie.set-cookie-header`), 헤더를 **요청 헤더·응답 헤더·표현 헤더**로 나눠 부르는 근거(RFC 9110의 §10.1 「Request Context Fields」·§10.2 「Response Context Fields」·§8의 표현 메타데이터, MDN 용어집 — 어느 이름이 어디에 있는지), `Connection`이 HTTP/2·HTTP/3에서 쓰이지 않는다는 기존 줄(MDN 「Connection」 — 다시 찾지 않는다). 강의 p449가 요청 헤더와 응답 헤더를 한 메시지에 섞은 것은 연습용이라 L 항목까지는 필요 없는지 판정한다 | RFC 9110 §5·§6.3·§8·§10, MDN 용어집·「HTTP headers」 |
| b | `user-agent-referer` | **`User-Agent`**(§10.1.5 — 무엇을 담는가, 서버가 무엇에 쓰는가, 지나치게 자세한 정보를 넣지 말라는 권고의 말의 세기), 값의 꼴과 **본문에 쓸 예 하나**(MDN 「User-Agent」의 문법과 예 — 강의 p447의 Chrome 문자열은 쓰지 않는다, 예를 고른 까닭을 적는다), `Mozilla/5.0`이 무엇인지(MDN — 근거가 있을 때). **`Referer`**(§10.1.3 — 무엇을 가리키는가, 「바로 전 페이지」와 같은가: 페이지가 불러오는 그림 요청에도 붙는지, 보내지 않거나 줄여 보낼 수 있는지 — `Referrer-Policy`는 이름과 한 줄만, 값 하나하나는 정리하지 않는다), 이름의 철자 내력(RFC 9110이나 MDN에 「referrer」의 잘못된 철자라는 말이 있는지). 강의 p444의 「바로 전에 있던 URL」이 표준과 다르면 **새 L 항목**(처리: 한정해 쓴다) | RFC 9110 §10.1.3·§10.1.5·§17, MDN 「User-Agent」·「Referer」 |
| c | `server-date` | **`Server`**(§10.2.4 — 무엇을 담는가, 자세히 적지 말라는 권고와 그 까닭 — 공격자에게 약점을 알려 줄 수 있다는 말이 문서에 있는가), 본문에 쓸 **짧은 값의 예**(RFC 9110이나 MDN의 예 가운데 — 고른 까닭), 강의 p448의 자세한 예를 옮기지 않는 까닭이 위 권고와 맞는지. **`Date`**(§6.6.1 — 메시지를 만든 시각, 원 서버가 응답에 넣어야 하는 조건과 말의 세기, 클라이언트는 언제 보내는가), 날짜의 꼴(§5.6.7 HTTP-date·IMF-fixdate — 요일·일·월·년·시각·`GMT`), 본문 예 `Sat, 12 Dec 2026 09:00:00 GMT`가 그 꼴과 맞는지(요일 포함). 강의 p446의 날짜 요일 오류는 이미 정리돼 있다 — L 항목을 더할지 판정만(예를 옮기지 않으므로 필요 없으면 더하지 않는다) | RFC 9110 §5.6.7·§6.6.1·§10.2.4·§17, MDN 「Server」·「Date」 |
| d | `representation-headers` | **표현**(representation — §3.2, 같은 자원이 여러 표현을 가질 수 있다는 말), 표현을 설명하는 헤더들의 이름(§8 「Representation Data and Metadata」, MDN 용어집 「Representation header」 — 한국어 이름을 정한다), **`Content-Language`**(§8.5 — 본문이 누구를 위한 언어인가, 값의 꼴 `ko-KR`·`en-US` — RFC 5646은 꼴 한 줄이 필요할 때만), **`Content-Length`**(§8.6 — 본문의 크기를 바이트 수로, 받는 쪽이 본문이 끝나는 곳을 아는 데 쓰는지 — RFC 9112 §6.3이 기존 항목에 있으면 그 줄을 쓴다) | RFC 9110 §3.2·§8·§8.5·§8.6, RFC 9112 §6, MDN 용어집·「Content-Language」·「Content-Length」 |
| e | `content-type` | **`Content-Type`**(§8.3 — 본문의 미디어 타입을 알린다, 받는 쪽이 이것으로 본문을 어떻게 다룰지 정한다), 미디어 타입의 꼴(§8.3.1 — `type/subtype`과 `;` 매개변수, 대소문자), `charset` 매개변수(§8.3.2), 기존 「(phase 85 step 7) MDN — Media types」의 줄(다시 찾지 않는다 — 빠진 것만: 브라우저가 확장자가 아니라 MIME 타입을 본다는 줄, `application/json`·`image/png`·`text/plain`), 「MIME」이라는 이름의 내력(MDN — 근거가 있을 때만), 요청 본문에도 `Content-Type`이 실린다는 근거(MDN 「Content-Type」). 강의 p451의 「확장자 구실」을 어떻게 한정할지 | RFC 9110 §8.3, 기존 MDN 「Media types」, MDN 「Content-Type」 |
| f | `content-encoding` | **`Content-Encoding`**(§8.4 — 본문에 한 변환을 알려 되돌리게 한다, 미디어 타입은 바뀌지 않는다), 값(§8.4.1 — `gzip`·`deflate`·`compress`, IANA HTTP Content Coding Registry의 `br` — 레지스트리 갱신일), 왜 압축하는가(MDN 「Content-Encoding」), **`identity`**: 강의 p452의 「`identity`(압축 안 함)」가 `Content-Encoding`의 값으로 맞는가(§8.4.1·§12.5.3, IANA 레지스트리의 `identity` 줄, MDN — 표준이 `Accept-Encoding`에서만 쓰는 말로 두면 **새 L 항목**, 처리: `Content-Encoding`의 값으로 쓰지 않는다). L21 줄(기존)과 이 개념의 「Content-Encoding과 charset」이 맞는지 | RFC 9110 §8.4·§8.4.1·§12.5.3, IANA HTTP Content Coding Registry, MDN 「Content-Encoding」 |
| g | `content-negotiation` | **콘텐츠 협상**(§12 — 같은 자원의 여러 표현 가운데 고르기), 서버 쪽 협상(proactive — §12.1: 클라이언트가 원하는 것을 요청 헤더로 알리고 서버가 고른다)과 그 밖의 방식이 있다는 것(반응형 협상 — 이름만, 정리하지 않는다), 서버가 원하는 표현을 갖지 못했을 때 할 수 있는 일(다른 표현을 보낸다 · 406으로 거절한다 — §12.1·§15.5.7, 말의 세기), 고른 결과를 응답에서 어떻게 알 수 있는가(`Content-Language` 등 — 근거대로), 같은 자원을 언어마다 다른 URL로 두는 방법과 견주는 근거가 MDN에 있는가(없으면 그 짝은 쓰지 않는다고 적는다). 한국어 이름(강의 「컨텐츠 협상」 → 표준 표기) | RFC 9110 §12·§12.1·§15.5.7, MDN 「Content negotiation」 |
| h | `accept-headers` | **`Accept`**(§12.5.1 — 받고 싶은 미디어 타입, `*/*`·`text/*`), **`Accept-Encoding`**(§12.5.3 — 풀 수 있는 압축 방식, `identity`의 자리), **`Accept-Language`**(§12.5.4 — 원하는 언어, 브라우저가 사용자 설정으로 채운다는 근거 — MDN), 값을 `,`로 여럿 적는다는 것, 서버가 이것을 따르지 않아도 되는지(말의 세기 — §12.1·§12.5.x), 세 요청 헤더와 응답 헤더(`Content-Type`·`Content-Encoding`·`Content-Language`)의 짝을 문서가 어떻게 말하는지(짝짓기를 단정해도 되는지) | RFC 9110 §12.5.1·§12.5.3·§12.5.4, MDN 「Accept」·「Accept-Encoding」·「Accept-Language」 |
| i | `quality-values` | **품질 값**(§12.4.2 — `;q=`, 0~1, 소수점 아래 세 자리까지, 적지 않으면 1, `q=0`은 받지 않겠다는 뜻), 순위는 숫자로 정하는가 적은 차례로 정하는가(문서의 말), 서버가 가장 높은 것을 고르는지의 말의 세기, MDN 용어집 「Quality values」(강의 p498의 「0 ≤ q ≤ 1, 클수록 우선」과 맞는지). 본문 예 `Accept-Language: ko-KR, ko;q=0.9, en;q=0.8`이 문법에 맞는지 | RFC 9110 §12.4.2, MDN 용어집 「Quality values」 |

빠진 것을 읽다가 찾으면 더한다. **헤더 필드 문법 전체, hop-by-hop 헤더, HTTP/2·HTTP/3의 헤더 표현, User-Agent Client Hints, `Referrer-Policy`의 값 하나하나, MIME 스니핑, `Transfer-Encoding`, 압축 알고리즘의 원리, 반응형 협상·`Vary`·`Accept-Charset`, 언어 태그 문법 전체는 확인하지 않는다**(guide.md 「배경」).
캐시·쿠키(step 6·12의 몫)를 정리하지 않는다 — 단, 읽다가 step 6·12가 쓸 줄(§5.3의 `Set-Cookie` 예외, §8.8 검증자 같은 것)을 보면 그 줄은 적어 두고 「쓰일 곳」에 그 개념 id를 적는다.

### 2. `docs/source/network/standards.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 9110·9112·MDN 「Media types」는 기존 항목에 「(phase 86 step 0)」 줄로 더하고, 새 항목은 둘셋에 모은다(예: 「(phase 86 step 0) IANA — HTTP Field Name Registry, HTTP Content Coding Registry」, 「(phase 86 step 0) MDN — HTTP headers, Content negotiation, 헤더 참조(…), 용어집(…)」).
강의 Ch5-6·Ch5-10의 주장 가운데 L17·L21이 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 **L61**부터 더하고 그 절의 정리 줄에 `⚠ L…`를 붙인다(없으면 더하지 않는다).

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 강의 p444의 `Referer` 「바로 전에 있던 URL」 — 표준이 「요청 대상 URI를 얻은 자원」으로 정의하고 그림 요청에도 붙거나 줄여 보낼 수 있다면 새 L 항목(한정해 쓴다).
- 강의 p452의 `Content-Encoding` 값 「`identity`(압축 안 함)」 — 표준이 `identity`를 `Accept-Encoding`에서만 쓰는 말로 두면 새 L 항목(쓰지 않는다).

### 3. summary — 뒤 step이 이것을 보고 쓴다

`http-headers`의 개념 1~9마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- 헤더의 뜻, 필드 이름의 대소문자, 같은 이름의 줄, 요청 헤더·응답 헤더·표현 헤더의 이름과 근거.
- `User-Agent`·`Referer`·`Server`·`Date`의 뜻과 말의 세기, 본문에 쓸 `User-Agent`·`Server` 예(근거 문서), `Date`의 꼴, `Referer`의 처리(새 L 번호가 있으면).
- 표현의 뜻과 표현 헤더 넷, `Content-Type`·미디어 타입·`charset`, `Content-Encoding`의 값과 `identity`의 처리, `Content-Language`·`Content-Length`.
- 콘텐츠 협상·서버 쪽 협상·406, Accept 계열 셋과 응답 헤더의 짝, 품질 값의 규칙.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/86-network-headers-cache-cookie/index.json`의 step 0을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **캐시·검증자·쿠키(step 6·12의 몫)를 정리하지 마라.** 이유: 범위가 겹치면 뒤 step이 무엇을 근거로 쓸지 흐려진다.
- **위키백과의 헤더 목록·User-Agent 설명을 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다(guide.md 「출처」). 같은 사실을 RFC 9110·IANA·MDN에서 확인한다.
- **실제 브라우저의 `User-Agent` 문자열을 지어내지 마라.** 이유: 지어낸 판 번호가 사실처럼 읽힌다. MDN이 보이는 예만 쓴다.
