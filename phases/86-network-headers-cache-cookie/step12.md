# Step 12: cookie-sources

## 배경

phase 86은 네트워크 과목의 강의 주제 셋을 만든다. 전체 계획과 결정은 `phases/86-network-headers-cache-cookie/guide.md`에 있다. 주제 `http-headers`는 step 0~5, `http-cache`는 step 6~11이 만들었다.
step 13~16이 `http-cookie`의 개념 7개(쿠키, Set-Cookie와 Cookie, 쿠키의 Domain과 Path, 쿠키의 유효 기간, 세션, 쿠키 보안, Secure와 HttpOnly)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다.

강의(Ch5-9 p478–p492)가 범위와 순서를 정한다. 강의 수정 이력 L23(「HTTPOnly」·「XSS 공격 방지」)·L24(`Domain=/`)가 이미 있고,
RFC 6265(Domain·Secure·HttpOnly·속성 이름·§5.3, Set-Cookie·Cookie의 흐름, 세션 식별자)·MDN 「Set-Cookie」(HttpOnly·Domain·Secure) 항목이 `standards.md`에 이미 있다 — **있는 사실을 다시 찾지 않는다.**
**이 주제의 기출은 없다**(0/11회) — `exam-notes.md`를 고치지 않는다. 면접 Q26(쿠키의 정체와 쓰임)·Q39(쿠키의 보안)가 이 주제에 닿는다.

## 읽어야 할 파일

- guide.md 「출처 step(0·6·12)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 24개」의 `http-cookie` 표, 「예시 값」, 「출처」
- `phases/86-network-headers-cache-cookie/index.json`의 step 0·6 `summary`(형식과 새 L 번호 — 이 step의 L은 그 다음, step 0이 적어 둔 RFC 9110 §5.3의 `Set-Cookie` 예외 줄)
- `docs/source/network/standards.md`의 기존 항목 — RFC 6265(전부 — 「(phase 85 step 4)」·「(phase 85 step 6)」 줄 포함), MDN 「Set-Cookie」, RFC 9110(§5.3 줄), 「(phase 73) 문서용 주소와 이름」(`example.org`가 RFC 2606에 있는지). **있는 사실을 다시 찾지 않는다**
- `docs/source/network/lecture-outline.md`의 「Ch5-9 쿠키」 절과 수정 이력 L23·L24, `docs/source/network/raw/lecture.md`의 p478–p492(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q26·Q39
- `src/data/network/topics.json`의 `http-basics.stateless`(스테이트리스와 쿠키 한 줄), `uri-web-server.was`(쿠키 한 줄), `app-protocols-mgmt-security.https`·`tls`(HTTPS의 풀이), `protocols-encapsulation`의 세션 계층 풀이(이름이 같은 다른 말 — 확인만), `http-headers.server-date`(`Date`의 꼴) — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 6265(**먼저 json으로 상태를 본다 — Obsoleted by가 있으면 그 RFC를 읽고 이 phase는 그것을 따른다**고 summary에 적는다. 인터넷 초안은 근거가 아니다; Abstract·§1·§3·§3.1(기존 줄 — 빠진 것만)·§4.1 Set-Cookie·§4.1.1(한 응답에 여러 줄, 접어 합치지 않는다)·§4.1.2.1 Expires·§4.1.2.2 Max-Age·§4.1.2.3 Domain(기존)·§4.1.2.4 Path·§4.1.2.5 Secure(기존)·§4.1.2.6 HttpOnly(기존)·§4.2 Cookie·§5.1.4 경로와 기본 경로·§5.2.2 Max-Age 0 이하·§5.3 저장 모델(Max-Age가 앞섬, 영속 플래그, 세션이 끝날 때 지움, 같은 이름·도메인·경로면 바꿈)·§8 보안 고려 — §8.3 평문·§8.4 세션 식별자·§8.5·§8.6),
RFC 9110 §5.3(같은 이름의 줄을 합치는 규칙과 `Set-Cookie` 예외 — step 0이 적었으면 다시 찾지 않는다), MDN 「Using HTTP cookies」(쓰임 셋, 만드는 차례, 수명 — 세션 쿠키와 영속 쿠키, 보안 — 민감한 정보·사용자가 보고 고칠 수 있음), MDN 「Cookie」, MDN 「Set-Cookie」(기존 — 빠진 것만: Expires·Max-Age·Path), MDN 용어집(Cross-site scripting (XSS)·Session hijacking — 있으면), MDN에 서버 쪽 세션을 설명한 문서가 있으면 그것.
**판을 적는다.** 응답이 느리면 `curl -4`로 다시 받는다. **한국어 이름**: 쿠키·속성·세션 쿠키·영속 쿠키·세션·세션 ID·크로스 사이트 스크립팅·세션 하이재킹을 정하고 까닭을 적는다(강의가 쓴 이름을 먼저).

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `cookie` | **쿠키**의 뜻(기존 §1·§3.1 줄 — 다시 찾지 않는다, 빠진 것: `이름=값` 꼴, 「작은 정보」라는 말의 근거), 서버가 돌아온 쿠키로 앞의 상태를 잇는다는 것(기존 Abstract·§3.1), 쓰임 셋(MDN 「Using HTTP cookies」 — 세션 관리·개인 설정·추적, 문서의 말), 쿠키마다 보낼 곳과 수명이 정해진다는 것, 브라우저가 쿠키를 맡긴 서버와 맞는 요청에만 싣는다는 것(§5.4 — Cookie 헤더를 만드는 조건, 문서의 말), 강의 p483의 「개발자 도구에서 볼 수 있다」에 허용한 출처의 근거가 있는가(MDN — 없으면 쓰지 않는다고 적는다), 「쿠키와 쿼리」 짝의 근거(요청마다 URL에 싣는 방법과 견주는 말이 MDN·RFC에 있는가 — 없으면 강의 p480–p481의 물음으로만 쓴다고 적는다) | RFC 6265 §1·§3·§5.4, MDN 「Using HTTP cookies」 |
| b | `set-cookie-header` | **`Set-Cookie`**(§4.1 — 응답 헤더, 쿠키 하나에 한 줄, `이름=값` 뒤 `;` 속성), 한 응답에 여러 쿠키(§4.1.1 — 줄을 여럿, 한 줄로 접어 합치지 않는다 — RFC 9110 §5.3 예외와 함께), **`Cookie`**(§4.2 — 요청 헤더, `이름=값`만 `; `로 잇고 속성은 싣지 않는다), 같은 이름의 쿠키를 다시 받으면 바뀐다는 것(§5.3 11단계 등 — 같은 이름·도메인·경로일 때, 말의 세기), 강의 p484의 차례가 표준과 맞는지 | RFC 6265 §4.1·§4.1.1·§4.2·§5.3, RFC 9110 §5.3, MDN 「Cookie」 |
| c | `cookie-domain-path` | 기존 Domain 줄(§4.1.2.3·§5.3 — 다시 찾지 않는다), **`Path`**(§4.1.2.4 — 그 경로와 그 아래 경로, 경로 맞춤 §5.1.4 — `/docs`가 `/docs/guide`에는 맞고 `/blog`·`/docsx`에는 어떤가), `Path`를 빼면 정해지는 기본 경로(§5.1.4 — 문서의 말), `Path`가 보안 장치가 아니라는 말(§4.1.2.4·§8.6 — 문서에 있을 때만), 본문 예 `Set-Cookie: lang=ko; Domain=example.com; Path=/docs`를 `www.example.com`이 맡겼을 때 `shop.example.com/docs/guide`에는 실리고 `www.example.com/blog`에는 실리지 않는다는 것이 규칙과 맞는지 하나씩 따진다. 강의 p485·p486의 설명이 맞는지, L24 처리(기존) | RFC 6265 §4.1.2.3·§4.1.2.4·§5.1.3·§5.1.4·§5.3·§8.6, MDN 「Set-Cookie」·「Using HTTP cookies」 |
| d | `cookie-lifetime` | **`Expires`**(§4.1.2.1 — 지울 날짜와 시각, 꼴은 HTTP-date와 같은가), **`Max-Age`**(§4.1.2.2 — 초), 둘 다 있으면 `Max-Age`(§5.3 3단계), 둘 다 없으면(§5.3 — 영속 플래그 거짓, 「사용자 에이전트가 정한」 세션이 끝날 때 지움 — 말의 세기), **세션 쿠키·영속 쿠키**라는 이름(MDN 「Using HTTP cookies」 — 한국어 이름), 지우는 법(§5.2.2 — `Max-Age`가 0 이하면 바로 만료, 지난 `Expires`), 브라우저가 세션을 이어 되살리는 기능 때문에 세션 쿠키가 남을 수 있다는 MDN의 말이 있으면 한 줄(말의 세기를 맞추는 데만). 본문 예 `Expires=Thu, 31 Dec 2026 23:59:59 GMT`가 꼴에 맞는지(요일 포함) | RFC 6265 §4.1.2.1·§4.1.2.2·§5.2.2·§5.3, MDN 「Using HTTP cookies」·「Set-Cookie」 |
| e | `session` | **세션**을 허용한 출처가 어떻게 말하는가(RFC 6265 Abstract의 「상태 있는 세션」, §3.1·§8.4의 세션 식별자 — 기존 줄, MDN 「Using HTTP cookies」의 세션 관리 — 서버가 상태를 저장하고 쿠키에는 식별자만 담는 방식의 근거), 강의 p489의 「쿠키는 클라이언트가, 세션은 서버가 저장·관리」와 맞는지, **세션 ID**가 짐작하기 어려운 값이어야 한다는 근거(§8.4 등 — 있을 때만), 그래서 세션 방식도 쿠키를 쓴다는 것의 근거, OSI 세션 계층과 다른 말이라는 한 줄을 쓸 근거가 있는지(없으면 쓰지 않는다고 적는다 — 이름이 같다는 사실만으로는 근거가 된다고 볼 수 있는지 판정해 적는다) | RFC 6265 Abstract·§3.1·§8.4, MDN 「Using HTTP cookies」 |
| f | `cookie-security` | 세션 ID가 든 쿠키를 다른 사람이 손에 넣으면 그 사용자인 척할 수 있다는 근거(§8.4·MDN — 문서의 말, 「세션 하이재킹」이라는 이름이 MDN 용어집에 있는지), 새는 길 둘 — 암호화하지 않은 연결에서 엿보임(§8.3), 끼어든 스크립트가 읽음(MDN 「Using HTTP cookies」·용어집 XSS — XSS의 뜻 한 줄의 근거), 민감한 정보를 쿠키에 담지 말라는 근거(MDN — 면접 Q39의 「중요한 개인정보는 담지 않는다」), 쿠키를 사용자가 보고 고칠 수 있다는 근거(§8.5·§8.6·MDN — 문서의 말). 강의 p488의 「보안에 민감하니 빼앗기지 않게」를 표준이 어디까지 말하는지 | RFC 6265 §8.3~§8.6, MDN 「Using HTTP cookies」·용어집 |
| g | `secure-httponly` | 기존 Secure·HttpOnly·속성 이름 줄과 L23(다시 찾지 않는다), 빠진 것 — `Secure`가 「안전한 채널」을 사용자 에이전트가 정한다는 말과 `https:`의 관계(MDN 기존 줄로 충분한지), `Secure` 쿠키를 `http`로 연 페이지가 덮어쓸 수 없다는 규칙은 근거가 있어도 쓰지 않는다고 적는다(범위 밖), 세션 ID 쿠키에 둘을 함께 붙이라는 권고의 근거(MDN 「Using HTTP cookies」의 보안 절 — 있을 때만) | RFC 6265 §4.1.2.5·§4.1.2.6·§8, MDN 「Set-Cookie」·「Using HTTP cookies」 |

빠진 것을 읽다가 찾으면 더한다. **`SameSite`·쿠키 이름 접두사·제3자 쿠키·CSRF, `document.cookie` API의 세부, 서버가 세션을 저장하는 방식과 토큰 방식(JWT), 웹 스토리지, 쿠키의 크기·개수 제한은 확인하지 않는다**(guide.md 「배경」).
헤더 일반·캐시(step 0·6의 몫)를 정리하지 않는다.

### 2. `docs/source/network/standards.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 6265·MDN 「Set-Cookie」·RFC 9110은 기존 항목에 「(phase 86 step 12)」 줄로 더하고, 새 항목은 하나둘에 모은다(예: 「(phase 86 step 12) MDN — Using HTTP cookies, Cookie, 용어집(…)」). RFC 6265를 폐기한 RFC가 있으면 그 RFC를 새 항목으로 둔다.
강의 Ch5-9의 주장 가운데 L23·L24가 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 다음 L 번호로 더하고 그 절의 정리 줄에 `⚠ L…`를 붙인다(없으면 더하지 않는다).

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 강의 p482의 「쿠키는 서버가 준 정보」 — 스크립트도 쿠키를 만들 수 있다면 한정해 쓸지(새 L 항목이 필요한지) 판정한다.
- 강의 p489의 「세션은 서버가 저장·관리」 — 허용한 출처의 세션 설명과 맞는지.

### 3. summary — 뒤 step이 이것을 보고 쓴다

`http-cookie`의 개념 1~7마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- RFC 6265의 상태(폐기 여부)와 이 phase가 따르는 문서.
- 쿠키의 뜻·쓰임·실리는 조건, `Set-Cookie`·`Cookie`의 꼴과 여러 쿠키, 같은 이름을 다시 받을 때.
- `Domain`·`Path`의 규칙과 기본값, 본문 예의 판정, `Expires`·`Max-Age`·세션 쿠키·영속 쿠키·지우는 법과 말의 세기.
- 세션·세션 ID의 근거와 말의 세기, 쿠키 보안(새는 길 둘·민감한 정보·사용자가 고칠 수 있음)의 근거, `Secure`·`HttpOnly`(L23)와 함께 붙이라는 권고의 근거.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/86-network-headers-cache-cookie/index.json`의 step 12를 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **쿠키 개정 초안(Internet-Draft)을 근거로 쓰지 마라.** 이유: RFC가 아니다(guide.md 「출처」). RFC로 나온 것이 있으면 그 RFC를 쓴다.
- **OWASP·보안 업체 문서를 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다. 보안 사실은 RFC 6265 §8과 MDN에서만.
- **L23·L24를 다시 판정하지 마라.** 이유: 이미 처리가 정해졌다(guide.md 「배경」).
