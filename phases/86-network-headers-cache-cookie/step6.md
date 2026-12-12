# Step 6: cache-sources

## 배경

phase 86은 네트워크 과목의 강의 주제 셋을 만든다. 전체 계획과 결정은 `phases/86-network-headers-cache-cookie/guide.md`에 있다. 주제 `http-headers`는 step 0~5가 만들었다.
step 7~11이 `http-cache`의 개념 8개(HTTP 캐시, 개인 캐시와 공유 캐시, Cache-Control, no-cache와 no-store, 신선한 응답과 오래된 응답, 캐시 검증과 조건부 요청, Last-Modified와 If-Modified-Since, ETag와 If-None-Match)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다.

강의(Ch5-8 p465–p477)가 범위와 순서를 정한다. 강의 수정 이력 L22(304를 「캐시로 리다이렉트」)와 면접 수정 이력 I6(리다이렉션과 304)·I14(「Etag」 표기)가 이미 있고,
RFC 9111(§1 개인·공유 캐시, §4.3·§4.3.1 검증, §4.3.3·§4.3.4 304)·RFC 9110·MDN 「Redirections in HTTP」(304) 항목이 `standards.md`에 이미 있다 — **있는 사실을 다시 찾지 않는다.**
**이 주제의 기출은 없다**(0/11회) — `exam-notes.md`를 고치지 않는다. 면접 Q28(304)·Q34(정적 콘텐츠의 캐시)·Q35(캐시를 검증하는 두 방법)가 이 주제에 닿는다.

## 읽어야 할 파일

- guide.md 「출처 step(0·6·12)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 24개」의 `http-cache` 표, 「예시 값」, 「출처」
- `phases/86-network-headers-cache-cookie/index.json`의 step 0 `summary`(형식과 새 L 번호 — 이 step의 L은 그 다음, step 0이 적어 둔 「쓰일 곳 `http-cache.*`」 줄)
- `docs/source/network/standards.md`의 기존 항목 — RFC 9111(전부), RFC 9110(§8.8·§13·§15.4.5 줄이 있는지), MDN 「Redirections in HTTP」, 「(phase 85 step 11) MDN — … 용어집(… Cacheable)」, 「(phase 79 step 5) RFC 2308」(DNS 캐시 — 다른 캐시인 것만 확인). **있는 사실을 다시 찾지 않는다**
- `docs/source/network/lecture-outline.md`의 「Ch5-8 캐시」 절과 수정 이력 L22, `docs/source/network/raw/lecture.md`의 p465–p477(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q28·Q34·Q35와 I6·I14
- `src/data/network/topics.json`의 `network-devices.proxy-server`(캐시·공유 캐시의 풀이), `http-messages.redirection-3xx`(304 한 줄), `http-messages.safe-idempotent`(캐시 가능 — L20), `dns.dns-cache-ttl`(DNS 캐시), `http-headers.server-date`(`Date`의 꼴) — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 9111(§1 — 캐시·개인·공유(기존 줄은 다시 찾지 않는다), §2 캐시 동작 개요(무엇을 저장하는가 — GET), §3 저장 조건·§3.5 `Authorization`이 있는 요청, §4 저장한 응답으로 답하기, §4.2 신선도 — §4.2.1·§4.2.2·§4.2.3(나이), §4.3 검증(기존 줄 — 빠진 것만), §5.2 `Cache-Control` — §5.2.1 요청 지시어(이름만)·§5.2.2.1 max-age·§5.2.2.4 no-cache·§5.2.2.5 no-store·§5.2.2.7 private, §5.3 `Expires`),
RFC 9110(§8.8 검증자 — §8.8.2 Last-Modified·§8.8.3 ETag, §13 조건부 요청 — §13.1.2 If-None-Match·§13.1.3 If-Modified-Since·§13.2.2 판단 차례, §15.4.5 304), IANA HTTP Cache Directive Registry, MDN 「HTTP caching」·「Conditional requests」, MDN 헤더 참조(Cache-Control·Expires·Last-Modified·If-Modified-Since·ETag·If-None-Match).
**판을 적는다.** 응답이 느리면 `curl -4`로 다시 받는다. **한국어 이름**: 캐시·개인 캐시·공유 캐시·지시어·신선한 응답·오래된 응답·나이·유효 기간(freshness lifetime)·검증·검증자·조건부 요청·엔터티 태그를 정하고 까닭을 적는다(`network-devices.proxy-server`가 쓴 「공유 캐시」와 맞춘다, MDN 한국어판의 이름도 본다).

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `http-caching` | **캐시**의 뜻과 쓰는 까닭(기존 §1 줄 — 다시 찾지 않는다, 빠진 것: 서버의 일이 준다는 말이 있는지), 캐시가 놓이는 곳(브라우저·프록시 — 기존 줄, 「캐시 서버」라는 강의 p468의 말을 표준이 어떻게 부르는지), 캐시가 주로 저장하는 응답(§2 — GET 응답, 그 밖의 메서드의 말의 세기 — `safe-idempotent`의 캐시 가능 줄과 맞는지), 저장한 응답을 언제까지·어떻게 다시 쓸지 서버가 헤더로 알린다는 말(§4·§5.2 — 문서의 말), 면접 Q34의 「정적 콘텐츠를 캐시해 둔다」를 표준·MDN이 어디까지 말하는지, DNS 캐시와 다른 것임(무엇을 저장하는가 — 기존 RFC 2308 줄과 견주기만) | RFC 9111 §1·§2·§4, MDN 「HTTP caching」 |
| b | `private-shared-cache` | 기존 §1 줄(개인·공유 — 다시 찾지 않는다), 공유 캐시가 저장하면 안 되는 응답(§3.5 `Authorization`, §5.2.2.7 `private` — 공유 캐시는 저장하지 않고 개인 캐시는 저장해도 된다), 로그인한 사람의 페이지 같은 개인 응답을 공유 캐시에 두면 생기는 일을 MDN이 어떻게 말하는지(「HTTP caching」의 개인·공유 캐시 절), CDN(MDN이 공유 캐시의 예로 드는지 — 들어도 이 phase는 쓰지 않는다고 적는다) | RFC 9111 §1·§3.5·§5.2.2.7, MDN 「HTTP caching」 |
| c | `cache-control` | **`Cache-Control`**(§5.2 — 지시를 담는 헤더, 지시어를 `,`로 여럿, 요청 지시어와 응답 지시어가 따로 있다), 캐시가 지시를 따라야 하는지의 말의 세기(§5.2 머리), **`max-age`**(§5.2.2.1 — 응답 지시어로서의 뜻, 초 단위), `private`(§5.2.2.7), IANA HTTP Cache Directive Registry(레지스트리 이름·갱신일 — 지시어가 모여 있다는 것만), 강의 p469의 셋(max-age·no-cache·no-store)의 설명이 표준과 맞는지 | RFC 9111 §5.2·§5.2.2.1·§5.2.2.7, IANA, MDN 「Cache-Control」 |
| d | `no-cache-no-store` | **`no-cache`**(§5.2.2.4 — 저장해도 되지만 원 서버에서 검증받기 전에는 다시 쓰지 않는다 — 문서의 말), **`no-store`**(§5.2.2.5 — 어떤 캐시도 저장하지 않는다, 말의 세기), 이름 때문에 생기는 오해를 MDN이 다루는지(「Cache-Control」·「HTTP caching」의 no-cache 설명), 언제 무엇을 쓰라고 하는지(MDN — 늘 최신이어야 하는 것·개인 정보), 강의 p469의 「캐시는 하되 쓸 때마다 원 서버에 검증」·「캐시하면 안 되는 자원」이 맞는지 | RFC 9111 §5.2.2.4·§5.2.2.5, MDN 「Cache-Control」·「HTTP caching」 |
| e | `freshness` | **신선함·오래됨**(§4.2 — fresh·stale의 뜻, 유효 기간(freshness lifetime)과 나이(age)를 견준다는 것 — 계산식은 쓰지 않는다), `max-age`와 `Expires`의 차례(§4.2.1 — 둘 다 있으면 `max-age`), `Expires`의 꼴(§5.3 — `Date`와 같은 HTTP-date), 유효 기간이 적혀 있지 않을 때의 어림(§4.2.2 — `Last-Modified`를 쓸 수 있다는 것, 말의 세기), 오래된 응답을 바로 버리지 않고 검증해 다시 쓸 수 있다는 것(§4.3 — 문서의 말), **강의 p470**의 「캐시한 자원에는 유효 기간이 있다. Last-Modified 헤더가 …」가 `Last-Modified`를 유효 기간으로 읽히게 하는지 원문 그림(raw/lecture.md p470)과 대조하고, 표준과 어긋나면 새 L 항목(처리: 한정해 쓴다 — 유효 기간은 `max-age`·`Expires`, `Last-Modified`는 검증에 쓰는 시각) | RFC 9111 §4.2·§4.2.1·§4.2.2·§4.3·§5.3, MDN 「HTTP caching」 |
| f | `cache-validation` | **검증**(기존 §4.3 줄), **조건부 요청**(RFC 9110 §13 — 조건이 맞을 때만 처리해 달라는 요청), **검증자**(§8.8 — 서버가 응답에 실어 주는 값, 두 가지), 304(§15.4.5 — 본문이 없다, 기존 RFC 9111 §4.3.3·§4.3.4 줄 — 다시 찾지 않는다)와 바뀌었을 때 200과 새 본문(§4.3.3 — 문서의 말), 검증으로 무엇이 줄어드는가(MDN 「Conditional requests」·「HTTP caching」), L22·I6 처리(기존 — 다시 판정하지 않는다), 면접 Q35의 두 방법이 표준과 맞는지 | RFC 9110 §8.8·§13·§15.4.5, RFC 9111 §4.3, MDN 「Conditional requests」 |
| g | `last-modified` | **`Last-Modified`**(§8.8.2 — 원 서버가 그 표현이 마지막으로 바뀌었다고 믿는 시각, 꼴은 HTTP-date), **`If-Modified-Since`**(§13.1.3 — 그 시각 뒤에 바뀌었으면 보내 달라, GET·HEAD에만 쓴다, 바뀌지 않았으면 304), 초 단위라 생기는 한계(§8.8.2·§13.1.3·MDN — 문서에 있을 때만), 강의 p471–p473의 차례가 표준과 맞는지 | RFC 9110 §8.8.2·§13.1.3, MDN 「Last-Modified」·「If-Modified-Since」 |
| h | `etag` | **`ETag`**(§8.8.3 — 엔터티 태그, 따옴표로 감싼 값, 표현이 바뀌면 값이 바뀐다, 값을 만드는 방법은 서버가 정한다 — 클라이언트에게는 뜻이 없다는 말이 있는지), **`If-None-Match`**(§13.1.2 — 가진 태그와 같으면 304), `If-None-Match`와 `If-Modified-Since`가 함께 올 때(§13.1.3·§13.2.2 — 받는 쪽은 `If-Modified-Since`를 무시한다는 말과 그 세기), 시각보다 정확한 까닭(MDN — 문서에 있을 때만), 약한 태그(`W/`)는 이름만 적고 정리하지 않는다. I14 처리(기존) | RFC 9110 §8.8.3·§13.1.2·§13.1.3·§13.2.2, MDN 「ETag」·「If-None-Match」 |

빠진 것을 읽다가 찾으면 더한다. **나머지 `Cache-Control` 지시어, `Age`·`Pragma`·`Vary`, 강한·약한 ETag의 비교 규칙, `If-Match`·`If-Unmodified-Since`·`If-Range`·412, 캐시 키의 세부, 신선도 계산식은 확인하지 않는다**(guide.md 「배경」).
헤더 일반·쿠키(step 0·12의 몫)를 정리하지 않는다.

### 2. `docs/source/network/standards.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 9111·9110·MDN 「Redirections in HTTP」는 기존 항목에 「(phase 86 step 6)」 줄로 더하고, 새 항목은 둘셋에 모은다(예: 「(phase 86 step 6) IANA — HTTP Cache Directive Registry」, 「(phase 86 step 6) MDN — HTTP caching, Conditional requests, 헤더 참조(…)」).
강의 Ch5-8의 주장 가운데 L22가 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 다음 L 번호로 더하고 그 절의 정리 줄에 `⚠ L…`를 붙인다(없으면 더하지 않는다).

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 강의 p470의 「유효 기간」과 `Last-Modified`를 함께 든 것 — `Last-Modified`가 유효 기간을 정하는 것처럼 읽히면 새 L 항목(한정해 쓴다).
- 강의 p468의 「캐시 서버」 — 표준 용어가 아니면 「프록시 안의 공유 캐시」로 맞춘다(L 항목까지는 필요 없을 수 있다 — 판정해 적는다).

### 3. summary — 뒤 step이 이것을 보고 쓴다

`http-cache`의 개념 1~8마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- 캐시의 뜻과 까닭, 놓이는 곳, 무엇을 저장하는가, 면접 Q34를 어디까지 쓰는가, 개인·공유 캐시와 공유 캐시가 저장하면 안 되는 것.
- `Cache-Control`과 지시어 넷(`max-age`·`no-cache`·`no-store`·`private`)의 뜻과 말의 세기, 「no-cache」 오해의 근거.
- 신선함·오래됨·나이·유효 기간의 이름과 뜻, `Expires`와의 차례, 어림(§4.2.2)을 쓸지, 강의 p470의 처리(새 L 번호가 있으면).
- 검증·조건부 요청·검증자, 304와 200, `Last-Modified`·`If-Modified-Since`·`ETag`·`If-None-Match`의 뜻과 차례, 둘이 함께 올 때.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/86-network-headers-cache-cookie/index.json`의 step 6을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **헤더 일반·쿠키(step 0·12의 몫)를 정리하지 마라.** 이유: 범위가 겹치면 뒤 step이 무엇을 근거로 쓸지 흐려진다.
- **L22·I6·I14를 다시 판정하지 마라.** 이유: 이미 처리가 정해졌다(guide.md 「배경」).
- **CDN 업체·브라우저 업체의 캐시 안내서를 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다(guide.md 「출처」).
