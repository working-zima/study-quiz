# Step 11: http-messages-sources

## 배경

phase 85는 네트워크 과목의 강의 주제 셋을 만든다. 전체 계획과 결정은 `phases/85-network-uri-http-messages/guide.md`에 있다. 주제 `uri-web-server`는 step 0~5가, `http-basics`는 step 6~10이 만들었다.
step 12~17이 `http-messages`의 개념 10개(HTTP 메시지의 구조, HTTP 메서드, GET과 POST, PUT과 PATCH, 안전한 메서드와 멱등 메서드, HTTP 상태 코드, 2xx 성공 응답, 3xx 리다이렉션, 4xx 클라이언트 오류, 5xx 서버 오류)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다.

강의(Ch5-5 p413–p439)가 범위와 순서를 정한다. 강의 수정 이력 L19(요청줄·상태줄)·L20(POST의 캐시 가능)·L21(`Content-Encoding: UTF-8`)·L22(304와 3xx의 Location)와 면접 수정 이력 I6·I7·I12가 이미 있고,
RFC 9110·9112·6585와 MDN 「Redirections in HTTP」 항목이 `standards.md`에 이미 있다 — **있는 사실을 다시 찾지 않는다.**
기출은 하나다 — 웹 사이트에 접속했는데 접근이 거부되었다는 화면이 나온 상황의 상태 코드가 403([기출 2025-05-25 #44] — 지문의 화면 그림은 기출 텍스트에 없다. 보기 400·200·403·203). 면접 Q28(리다이렉션)·Q29(4xx와 5xx)·Q40(PUT과 PATCH)이 닿는다.

## 읽어야 할 파일

- guide.md 「출처 step(0·6·11)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 25개」의 `http-messages` 표, 「예시 값」, 「출처」
- `phases/85-network-uri-http-messages/index.json`의 step 0·6 `summary`(형식, 앞 step이 더한 E·L 번호 — 이 step은 그 다음, step 0이 「쓰일 곳」에 `http-messages.http-message`를 적은 줄이 있으면 그것)
- `docs/source/network/standards.md`의 기존 항목 — RFC 9112(§2.1·§3·§4 줄), RFC 9110(메서드·상태 코드 줄), RFC 6585, MDN 「Redirections in HTTP」, RFC 9111(L20의 근거 — 캐시 세부는 정리하지 않는다)
- `docs/source/network/lecture-outline.md`의 「Ch5-5 HTTP 메세지 개관」 절과 수정 이력 L19~L22, `docs/source/network/raw/lecture.md`의 p413–p439(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q28·Q29·Q40과 I6·I7·I12
- `docs/source/network/exam-notes.md`의 phase 85 문단(step 6이 두었다 — 이 step은 그 뒤에 잇는다)
- `src/data/network/topics.json`의 `windows-server-roles.request-filtering`(요청줄과 404의 풀이), `windows-server-roles.iis-home-directory`(404), `uri-web-server`·`http-basics`의 개념(경로·쿼리·요청·응답의 말) — 뜻을 맞춘다

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 9110(§6 메시지 추상, §7.1~§7.2 요청 대상과 `Host`, §9.1~§9.3 메서드, §9.2.1~§9.2.3 성질, §10.2.2 `Location`, §10.2.3 `Retry-After`, §11.6.1 `WWW-Authenticate`, §15 상태 코드 전체 절, §17.9 URI에 민감한 정보), RFC 9112(§2.1·§3·§3.2·§4 — 기존 줄, 빠진 것만), RFC 5789(PATCH), RFC 6585(§4 429 — 기존), RFC 9113 §8.3(HTTP/2가 요청줄을 가상 헤더로 나르는 것 — 한 줄이 필요할 때만),
IANA HTTP Method Registry·HTTP Status Code Registry(이름과 안전·멱등 열), MDN 「HTTP request methods」·「HTTP response status codes」·「Redirections in HTTP」(기존 — 빠진 줄만)·「HTTP Messages」.
**판을 적는다.** 응답이 느리면 `curl -4`로 다시 받는다. **한국어 이름**: 시작줄·요청줄·상태줄·요청 대상·이유 문구·헤더 필드·본문·메서드·안전한 메서드·멱등·캐시 가능·상태 코드·리다이렉션·영구 이동·임시 이동을 정하고 까닭을 적는다.

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `http-message` | 네 부분과 요청줄·상태줄(기존 L19 줄), 이유 문구를 생략할 수 있다는 것(기존), **요청 대상**이 보통 경로와 쿼리라는 것(RFC 9112 §3.2 origin-form — 프래그먼트가 들어가지 않는다는 것은 step 0이 적은 줄이 있으면 다시 찾지 않는다), HTTP/1.1 요청에 `Host`가 있어야 한다(RFC 9112 §3.2 — step 6이 적었으면 다시 찾지 않는다), 헤더와 본문의 경계가 빈 줄이라는 것(기존 §2.1), HTTP/2·HTTP/3이 같은 내용을 다른 꼴로 나른다는 근거(RFC 9110 §6 「메시지 추상」, RFC 9113 §8.3 — 한 줄이면 충분), L21의 처리(기존) | RFC 9112 §2.1·§3.2, RFC 9110 §6·§7.2, RFC 9113 §8.3 |
| b | `http-methods` | **메서드**의 뜻(§9.1), 표준 메서드 여덟과 한 줄 뜻(§9.3 — GET·HEAD·POST·PUT·DELETE·CONNECT·OPTIONS·TRACE), PATCH(RFC 5789 §1·§2), 메서드 이름이 대소문자를 가린다(§9.1), HEAD는 GET과 같은 응답에서 본문만 없다(§9.3.2), DELETE의 뜻(§9.3.5 — 강의 p427), 강의 p418의 메서드 목록과 설명이 표준과 맞는지(다르면 새 L 항목) | RFC 9110 §9.1·§9.3, RFC 5789, IANA HTTP Method Registry |
| c | `get-post` | **GET**(§9.3.1 — 지금 표현을 보내 달라, GET 요청 본문에 정해진 뜻이 없다는 말의 세기), **POST**(§9.3.3 — 대상 자원이 자기 방식대로 처리, 처리의 예들), POST로 새 자원을 만들면 201과 `Location`(§9.3.3·§15.3.2 — 말의 세기), 쿼리에 담은 정보가 드러날 수 있다는 근거(§17.9 등 — 있을 때만), 강의 p419–p421과 맞는지 | RFC 9110 §9.3.1·§9.3.3·§17.9 |
| d | `put-patch` | **PUT**(§9.3.4 — 대상 자원의 상태를 본문의 표현으로 만들거나 바꾼다, 새로 만들면 201·바꾸면 200이나 204), PUT 본문에 일부만 보내면 빠진 부분이 어떻게 되는지 표준이 말하는 만큼(§9.3.4 — 「보낸 표현이 새 상태가 된다」, 서버가 다르게 해석할 수 있는지), **PATCH**(RFC 5789 §1·§2 — 변경 사항의 집합을 보낸다, PUT과의 차이, 멱등이 아니라는 말의 세기), PUT과 POST의 차이(§9.3.4 끝 — 대상 URI의 뜻), 면접 Q40·강의 p422–p426과 맞는지 | RFC 9110 §9.3.4, RFC 5789 §1·§2 |
| e | `safe-idempotent` | **안전한 메서드**(§9.2.1 — GET·HEAD·OPTIONS·TRACE, 뜻), **멱등 메서드**(§9.2.2 — 안전한 넷 + PUT·DELETE, 뜻, 응답을 못 받았을 때 다시 보내도 되는 까닭), 같은 DELETE를 두 번 보내면 상태 코드는 다를 수 있다는 근거(§9.2.2의 말 — 없으면 「서버에 남는 결과가 같다」까지만), **캐시 가능**(§9.2.3 — L20 기존 줄), 강의 p428–p430의 위키백과 표(RFC 7231)를 RFC 9110·IANA 레지스트리의 열로 다시 확인 | RFC 9110 §9.2.1~§9.2.3, IANA HTTP Method Registry |
| f | `status-codes` | **상태 코드**의 뜻과 세 자리(§15), 다섯 범주와 첫 자리(§15 — 1xx 포함), 모르는 코드를 받으면 그 범주의 x00으로 다룬다(§15), 이유 문구는 클라이언트가 무시해도 된다(RFC 9112 §4 — 말의 세기), 강의 p433의 범주 설명이 표준과 맞는지 | RFC 9110 §15, RFC 9112 §4 |
| g | `success-2xx` | 200(§15.3.1 — 메서드마다 본문의 뜻), 201(§15.3.2 — `Location`), 202(§15.3.3), 204(§15.3.5), 강의의 짝(200-GET·201-POST)이 규칙이 아니라는 근거(§9.3.5의 DELETE 성공 응답 200·202·204 등 — 한 메서드에 여러 코드가 올 수 있다) | RFC 9110 §15.3 |
| h | `redirection-3xx` | L22·I6·I12의 처리를 다시 확인하고 빠진 것만 더한다 — 3xx의 뜻(§15.4 — 기존), 301·302·307·308과 `Location`(§15.4·§10.2.2 — 기존), **영구와 임시의 차이**(§15.4.2·§15.4.3·§15.4.8·§15.4.9 — 옛 주소를 앞으로 어떻게 하라는지), 307·308은 메서드를 바꾸지 않고 301·302는 POST가 GET으로 바뀔 수 있다는 근거(§15.4.2·§15.4.3의 Note 등), 쓰임(MDN 기존 — `http`를 `https`로 옮기는 것 포함), 304(기존 L22·I6) | RFC 9110 §15.4, MDN 「Redirections in HTTP」 |
| i | `client-error-4xx` | 4xx의 뜻(§15.5 — 기존 I7), 400(§15.5.1), 401(§15.5.2 — 인증 정보가 없거나 틀림, `WWW-Authenticate`를 보내야 한다는 말의 세기, 이름과 뜻의 어긋남), 403(§15.5.4 — 알아들었지만 들어주기를 거부, 인증 정보가 있어도 거부할 수 있다·다시 인증해도 소용없다는 말이 있는지), 404(§15.5.5 — 찾지 못했거나 있다는 것을 알리지 않으려 할 때, 강의 p436의 「공개된 자원이 아님」이 이 말과 맞는지), 408·429(기존 I7 줄). **기출 [기출 2025-05-25 #44]**: 「접근이 거부되었다는 화면 = 403」이 §15.5.4와 맞는지 — 지문의 화면 그림이 없어 문구를 알 수 없다는 것을 적고, 「접근 거부」라는 말이 403의 정의와 맞으면 E 항목 없음 | RFC 9110 §15.5, RFC 6585 §4, 기존 I7 |
| j | `server-error-5xx` | 5xx의 뜻(§15.6 — 기존 I7), 500(§15.6.1), 501(§15.6.2 — 기존 I7), 503(§15.6.4 — 기존 I7, `Retry-After` §10.2.3), 5xx 응답에 오류를 설명하는 내용을 담는 것이 좋다는 말(§15.6 — 있을 때만), 강의 p437과 맞는지 | RFC 9110 §15.6·§10.2.3 |

빠진 것을 읽다가 찾으면 더한다. **CONNECT·OPTIONS·TRACE의 세부, 1xx 코드 하나하나, 502·504·405 같은 강의·면접에 없는 코드, 조건부 요청 헤더와 캐시의 세부(phase 86), 콘텐츠 협상, CORS, REST는 확인하지 않는다**(guide.md 「배경」).

### 2. `docs/source/network/standards.md`·`exam-notes.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 9110·9112·6585와 MDN 「Redirections in HTTP」는 기존 항목에 「(phase 85 step 11)」 줄로 더하고, 새 항목은 둘셋에 모은다(예: 「(phase 85 step 11) RFC 5789 — PATCH Method for HTTP」, 「(phase 85 step 11) IANA — HTTP Method Registry, HTTP Status Code Registry」).
`exam-notes.md`에는 step 6이 둔 phase 85 문단 뒤에 이 step의 문단을 잇고, 이 step이 본 문항 하나의 판정을 적는다. 표준과 다른 것이 있으면 다음 E 번호로.
강의 Ch5-5의 주장 가운데 L19~L22가 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 다음 L 번호로 더하고 정리 줄에 `⚠ L…`를 붙인다.

### 3. summary — 뒤 step이 이것을 보고 쓴다

`http-messages`의 개념 1~10마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- 메시지의 네 부분, 요청줄·상태줄·요청 대상·`Host`·빈 줄의 근거, HTTP/2·3에서의 꼴 한 줄.
- 메서드 여덟과 PATCH의 한 줄 뜻과 근거, 대소문자, HEAD.
- GET·POST·PUT·PATCH의 뜻과 응답 코드, PUT에 일부만 보냈을 때의 말의 세기, PUT과 POST의 차이.
- 안전·멱등·캐시 가능의 목록과 근거, DELETE를 두 번 보낼 때의 말.
- 상태 코드의 범주·x00 처리·이유 문구, 2xx 넷, 3xx 넷과 영구/임시·메서드 바꿈, 304 한 줄, 4xx(400·401·403·404·408·429), 5xx(500·501·503·`Retry-After`) 각각의 근거 절.
- 기출 판정 줄: 403.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/85-network-uri-http-messages/index.json`의 step 11을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **헤더 하나하나의 규칙·캐시·쿠키·콘텐츠 협상(phase 86의 몫)을 정리하지 마라.** 이유: 범위가 겹친다. `Location`·`Retry-After`·`WWW-Authenticate`·`Host`는 그 상태 코드·메시지에 필요한 한 줄까지만.
- **강의가 가리킨 위키백과 표(메서드 요약·상태 코드 목록)를 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다 — 같은 사실을 RFC 9110·IANA 레지스트리에서 확인한다.
