# phase 86 공통 안내 — HTTP 헤더와 콘텐츠 협상, HTTP 캐시, 쿠키와 세션

이 phase의 **모든 step이 먼저 읽는 문서**다. step 문서는 자기 개념의 세부만 적고, 세 주제의 전체 개념 표와 글·문항·도식·파일 형식의 공통 규칙은 여기에 둔다.
step 문서와 이 문서가 다르면 step 문서를 따르고 그 차이를 summary에 적는다.

## 배경 — 다시 묻지 말 결정

- 네트워크 과목의 목표 자격증은 네트워크관리사 2급이고, 범위는 강의와 그 시험의 출제 범위가 정한다(ADR-059). 주제 지도와 별점은 `docs/source/network/topic-map.md`가 갖는다.
  이 phase는 그 지도의 **25번 `http-headers`(HTTP 헤더와 콘텐츠 협상, 별점 없음, 출제 0/11회), 26번 `http-cache`(HTTP 캐시, 별점 없음, 0/11회), 27번 `http-cookie`(쿠키와 세션, 별점 없음, 0/11회)** 를 만든다.
  셋 다 **강의 주제**다(강의 Ch5-6 p440–p453와 Ch5-10 p493–p502, Ch5-8 p465–p477, Ch5-9 p478–p492). 지도의 「phase 계획」은 HTTP 계열 여섯 주제를 「85~」로 두었고, phase 85가 앞의 셋을 만들었다.
  2026-12-12 사용자가 이 phase의 설계 초안(개념 24·문항 30·step 17)을 승인하고 끝까지 맡겼다. Ch5-7(curl 실습, p454–p464)은 주제가 없다 — 옮기지 않는다.
- **기출이 없다**(세 주제 모두 0/11회). 그래서 **범위는 강의가 정하고**, 면접 **Q26**(쿠키의 정체와 쓰임)·**Q28**(리다이렉션 — 304)·**Q34**(트래픽이 몰릴 때 — 캐시)·**Q35**(HTTP 캐시를 검증하는 방법)·**Q36**(`Connection: keep-alive`)·**Q39**(쿠키의 보안)가 묻는 것을 이 phase의 개념이 함께 가르친다.
  기출이 없으므로 출처 step은 `exam-notes.md`를 고치지 않는다(E 항목이 생길 일이 없다).
  표준 문서에 있다는 이유만으로 강의·면접이 묻지 않는 것 — 헤더 필드 문법(ABNF·줄 접기)과 헤더 전체 목록, hop-by-hop 헤더, HTTP/2·HTTP/3의 헤더 표현, User-Agent Client Hints, `Referrer-Policy`의 값 하나하나, 미디어 타입의 매개변수 전체와 MIME 스니핑, `Transfer-Encoding`, 압축 알고리즘의 원리,
  반응형 협상(300)·`Vary`·`Accept-Charset`·언어 태그 문법(BCP 47) 전체, `s-maxage`·`must-revalidate`·`immutable`·`stale-while-revalidate` 같은 나머지 `Cache-Control` 지시어, `Age`·`Pragma`, 약한 ETag와 강한 ETag의 비교 규칙, `If-Match`·`If-Unmodified-Since`·`If-Range`·412, 캐시 키의 세부,
  `SameSite`·쿠키 이름 접두사(`__Host-`·`__Secure-`)·제3자 쿠키·CSRF, `document.cookie` API의 세부, 서버가 세션을 저장하는 방식(메모리·데이터베이스)과 토큰 방식(JWT), 웹 스토리지 — 를 끌어오지 않는다. 아래 표의 「다룰 것」이 범위다.
- **강의·면접을 고쳐 쓴 기록이 이미 있다** — 강의 수정 이력 **L17**(「비연결성」과 `Connection: keep-alive`, p445), **L21**(`Content-Encoding: UTF-8`), **L22**(304를 「캐시로 리다이렉트」), **L23**(「HTTPOnly」와 「XSS 공격 방지」), **L24**(`Domain=/`),
  면접 수정 이력 **I6**(리다이렉션의 정의와 304), **I14**(「Etag」 표기), **I15**(`Connection: keep-alive`). 이 처리를 그대로 따른다 — 다시 판정하지 않는다. 새로 찾은 차이는 출처 step이 **L61**부터 더한다.
  강의 그림 속 날짜는 요일이 달력과 맞지 않는다(p446·p473·p487·p491 — `lecture-outline.md`가 이미 적었다). 날짜 예는 이 문서의 「예시 값」을 쓰고, 강의의 날짜를 옮기지 않는다.
- **주제의 자리와 학습자가 이미 아는 것** — 세 주제는 지도 25~27번이라 `http-messages` 바로 뒤·`network-devices` 앞에 들어간다. 학습자는 지도 순서로 `ports`·`tcp-connection`·`dns`(DNS 캐시와 TTL)·`app-protocols-mgmt-security`(TLS·HTTPS)·`uri-web-server`(URL의 부분·웹 서버)·`http-basics`(스테이트리스·지속 연결)·`http-messages`(메시지의 구조·메서드·상태 코드)까지 보았다.
  그래도 **학습자는 주제 목록에서 아무 주제로나 들어오므로** 이 낱말들은 이 주제 화면에서 한 줄로 다시 푼다(「글」).
- 앞 phase가 만든 주제는 고치지 않는다. 이미 다른 주제에 있는 것 — HTTP 메시지의 네 부분과 헤더 줄의 꼴 `이름: 값`·`Host` 헤더(`http-messages.http-message`), `Location`과 304 한 줄(`http-messages.redirection-3xx`), `WWW-Authenticate`(`http-messages.client-error-4xx`), `Retry-After`(`http-messages.server-error-5xx`),
  캐시 가능한 메서드 한 줄(`http-messages.safe-idempotent` — L20), 미디어 타입 한 줄(`http-basics.http`), 쿠키 한 줄(`http-basics.stateless`·`uri-web-server.was`), `Connection`과 지속 연결(`http-basics.persistent-connection` — I15), 호스트와 포트(`uri-web-server.url-authority`),
  프록시의 공유 캐시 한 줄(`network-devices.proxy-server`), DNS 캐시와 TTL(`dns.dns-cache-ttl` — HTTP 캐시와 다른 캐시다), TLS·HTTPS(`app-protocols-mgmt-security.tls`·`https`) — 은 이 phase의 개념으로 다시 만들지 않는다.
  이 phase의 개념은 그것을 **쓰는 쪽**을 다루고, 필요한 바탕은 이 주제 화면에서 한 줄로 다시 푼다. 앞 주제와 뜻·값이 어긋나지 않게 그 개념을 먼저 읽는다. 특히 304(`http-messages.redirection-3xx`)·공유 캐시(`network-devices.proxy-server`)·쿠키(`http-basics.stateless`)는 이미 풀이가 있다 — 같은 뜻으로 쓴다.
- 사실은 강의·표준·공식 문서·면접으로 확인한 것만 쓴다. **step 0·6·12는 그 주제가 쓸 사실을 확인하는 출처 step이다**(데이터·코드를 고치지 않는다). 출처 step 하나가 확인할 개념은 10개 이하다(phase 76 step 0이 개념 15개로 제한 시간을 넘겼다).
  이 phase에 필요한 표준 대부분(RFC 9110·9111·6265, MDN 「Set-Cookie」·「Connection」·「Media types」)은 이미 `standards.md`에 있다 — **있는 사실을 다시 찾지 않고 빠진 절만 더한다.**
- 네트워크 개념은 **개념마다 도식이 하나 이상**이다(ADR-056). 그것을 `src/components/diagrams/networkDiagramCoverage.test.ts`가 지키므로, 개념을 `topics.json`에 넣는 step은
  **그 개념의 글·문항·도식을 한 step에서 함께** 만든다. 글만 먼저 넣으면 도식이 붙을 때까지 테스트가 실패하고, 저장소의 Stop 훅(`scripts/hooks/codex-verify-gate.sh`)이
  실패한 상태로는 step을 끝내지 못하게 한다. 그래서 개념 step은 **개념 2개씩**(주제의 끝 step은 개념 하나와 통독) 글 → 문항 → 도식 순서로 만든다.
- **step 하나는 제한 시간 안에 끝나야 한다.** 개념 2개 step이 phase 77~85에서 20~50분이었다(Stop 훅의 lint·build·test가 5~11분 더 든다).
  그래서 이 phase의 step은 **브라우저 화면 실측(개발 서버·headless Chrome·CDP)을 하지 않는다** — phase가 끝난 뒤 메인 세션이 모든 도식을 한꺼번에 실측한다.
  시간을 아끼려고 검증 명령을 건너뛰지는 마라 — 아래 공통 AC는 모두 돌린다.
- **끊긴 실행을 이어받을 수 있다.** 이 phase는 무인으로 실행되고, 사용량 한도나 일시적인 API 오류로 step이 끊기면 실행기 밖의 감독이 그 step을 pending으로 되돌려 다시 실행한다.
  그래서 step을 시작하면 먼저 `git log --oneline -8`과 `git status`를 보고, **이 step 이름의 `feat(86-…): step N` 커밋이 이미 있으면**(앞 실행이 끊기며 남긴 반쯤 된 작업이다)
  그 커밋이 바꾼 파일을 읽고 **이어서 하거나 고친다** — 개념·문항·도식을 처음부터 다시 만들어 겹치게 하지 마라. 그 커밋이 깨뜨린 것(테스트 실패, 반쯤 쓴 JSON)이 있으면 바로잡고, 이어받은 사실과 무엇을 고쳤는지 summary에 적는다.
- **진행 안내 문장을 쓰지 않는다.** 「바로 다음 개념에서 다룬다」, 「이 주제의 뒤쪽에서 자세히 다룬다」, 「쿠키는 다른 주제에서 다룬다」처럼 글의 진행만 알리는 말은
  `src/data/network/data.test.ts`의 「요약과 문단에 「다음 개념에서 다룬다」 같은 진행 안내가 없다」 테스트가 막는다(WRITING_GUIDE 「본문 작성 원칙」).
  뒤 개념이 자세히 다룰 낱말이 지금 필요하면 그 자리에서 한 줄로 풀고 넘어간다. 「앞 개념에서 본 것처럼」 같은 되짚기는 써도 된다.

## 세 주제와 개념 24개

주제 객체를 `topics.json`에 이렇게 끼운다 — `http-headers`는 **`http-messages` 주제 객체 바로 뒤**, `http-cache`는 **`http-headers` 바로 뒤**, `http-cookie`는 **`http-cache` 바로 뒤**(= `network-devices` 바로 앞).

```json
{ "id": "http-headers", "title": "HTTP 헤더와 콘텐츠 협상", "importance": 0, "sourcePages": [440, 502], "concepts": [ … ] }
{ "id": "http-cache", "title": "HTTP 캐시", "importance": 0, "sourcePages": [465, 477], "concepts": [ … ] }
{ "id": "http-cookie", "title": "쿠키와 세션", "importance": 0, "sourcePages": [478, 492], "concepts": [ … ] }
```

`importance` 0은 별점 없음이다(`data.test.ts`의 주제 지도 표가 세 주제의 회차 0을 이미 갖고 있다 — 고칠 일이 없다). `http-headers`의 `sourcePages`는 지도대로 [440, 502]다(Ch5-6과 Ch5-10을 한 범위로 — 사이의 캐시·쿠키 쪽은 다른 주제의 것이다).
개념 id는 `<주제 id>.<슬러그>`다. 표의 순서·슬러그·`name`·`parentId`를 바꾸지 않는다(바꿔야 할 이유가 있으면 바꾸지 말고 summary에 적는다 — 한국어 이름은 출처 step이 정한 대로 `name`을 맞춰도 되고, 그때는 summary에 적는다).
`parentId` 열의 값은 같은 주제의 슬러그다 — JSON에는 `http-headers.http-header`처럼 전체 id로 쓴다. 딸린 개념은 부모 바로 뒤에 이어 둔다(ADR-041 — 두 단까지만).
「다룰 것」은 범위다. 문장은 직접 쓰고, 사실은 아래 「출처」대로 가져온다. 「step N 결과」라고 적힌 사실은 그 출처 step의 summary와 출처 문서에 적힌 처리를 따른다 —
확인되지 않았으면 쓰지 않는다. 굵게 적은 「**A와 B**(4절)」는 WRITING_GUIDE 4절대로 무엇이 다르고 왜 나눠 부르는지 말할 짝이다.

### `http-headers` — HTTP 헤더와 콘텐츠 협상 (강의 Ch5-6 p440–p453, Ch5-10 p493–p502, 기출 0)

| # | 슬러그 | name | parentId | 강의 | step | 다룰 것 |
|---|---|---|---|---|---|---|
| 1 | `http-header` | HTTP 헤더 | — | p442–p445 + 면접 Q36 | 1 | 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·HTTP 메시지(시작줄·헤더 줄·빈 줄·본문 — `http-messages.http-message`와 뜻을 맞춘다)를 짧게 푼다. **헤더**(메시지에 덧붙이는 정보를 `필드 이름: 필드 값` 꼴로 한 줄에 하나씩 적은 것 — RFC 9110 §5·§6.3, 근거는 step 0 결과대로). 필드 이름은 대소문자를 가리지 않는다(§5.1 — 근거대로). 같은 이름의 줄이 여럿이면 어떻게 되는지는 근거가 있을 때 한 줄. 헤더는 무엇을 설명하는지에 따라 나눠 부른다 — 요청을 설명하는 것(요청 헤더 — `Host`·`User-Agent`·`Referer`), 응답을 설명하는 것(응답 헤더 — `Server`·`Location`), 본문을 설명하는 것(`Content-Type` 같은 것)(근거는 step 0 결과대로 — RFC 9110 §10.1·§10.2·§8, MDN 용어집의 요청 헤더·응답 헤더). 강의 p449처럼 요청 헤더와 응답 헤더를 한 메시지에 섞어 보이지 않는다. `Host`(요청이 향하는 서버의 이름과 포트 — `http-messages.http-message`와 같은 뜻 한 줄), `Location`(옮겨 간 주소 — `redirection-3xx`와 같은 뜻 한 줄), `Connection`(그 연결을 어떻게 다룰지 알리는 줄 — I15 처리대로 한 줄, HTTP/2·HTTP/3에서는 쓰지 않는다). **시작줄과 헤더**(4절 — 무엇을 해 달라는지·어떻게 처리했는지와, 그것에 덧붙이는 정보). 예: 요청 `GET /docs/guide HTTP/1.1` 아래 `Host: www.example.com`, 응답 `HTTP/1.1 200 OK` 아래 `Content-Type: text/html; charset=utf-8`(「예시 값」 — 줄마다) |
| 2 | `user-agent-referer` | User-Agent와 Referer | `http-header` | p444, p446–p447 | 1 | 둘 다 요청 헤더다. **`User-Agent`**(요청을 보낸 클라이언트 프로그램 — 브라우저 — 의 이름과 판 같은 정보, RFC 9110 §10.1.5·MDN, 근거는 step 0 결과대로). 서버가 이것을 보고 무엇을 하는지(근거대로 — 예: 클라이언트에 맞춘 응답, 기록). 값의 꼴은 step 0이 허용한 출처(MDN)에서 고른 예 하나로 보인다 — 강의 p447의 Chrome 문자열은 옮기지 않는다. 맨 앞의 `Mozilla/5.0`이 무엇인지는 근거가 있을 때 한 줄. 지나치게 자세한 정보를 넣지 말라는 표준의 권고는 근거가 있을 때 한 줄. **`Referer`**(지금 요청하는 자원의 주소를 어디서 얻었는지 — 그 링크가 있던 페이지의 주소 — 를 알리는 줄, §10.1.3, 근거대로). 이름의 철자는 표준이 처음부터 틀린 철자(referrer가 아니라 referer)로 정해 그대로 쓴다는 것(근거가 있을 때 한 줄). 강의 p444의 「바로 전에 있던 URL」이 표준과 다른지(페이지가 불러오는 그림 요청에도 붙는지, 브라우저가 줄이거나 빼고 보낼 수 있는지)는 step 0 결과대로 — 다르면 새 L 항목. **User-Agent와 Referer**(4절 — 누가 요청하는가, 어디서 왔는가). 예: 브라우저가 `https://www.example.com/docs/`의 링크를 눌러 `/docs/guide`를 요청하면 `Referer: https://www.example.com/docs/`가 실린다(「예시 값」 — 단계대로) |
| 3 | `server-date` | Server와 Date | `http-header` | p444, p446, p448 | 2 | **`Server`**(응답을 만든 서버 소프트웨어의 이름과 판 같은 정보 — RFC 9110 §10.2.4, 근거는 step 0 결과대로). 지나치게 자세히 적으면 알려진 약점이 있는 판을 공격자에게 알려 줄 수 있어 표준이 자세히 적지 말라고 한다는 것(근거대로 — 강의 p448의 `Apache/2.4.38 (Unix) OpenSSL/1.1.1d PHP/7.3.6`은 옮기지 않는다). **`Date`**(그 메시지를 만든 날짜와 시각 — §6.6.1). 시각은 그리니치 표준시(`GMT`)로 적고 꼴이 정해져 있다(근거대로 — 요일·일·월·년·시각 차례). 시계가 있는 원 서버는 응답에 `Date`를 넣어야 한다는 것(근거대로 — 말의 세기). `Date`는 자원이 바뀐 시각이 아니다(한 줄 — 자원이 바뀐 시각을 알리는 다른 헤더가 있다는 것까지만, 이름 없이 또는 이름 한 줄). **Server와 User-Agent**(4절 — 응답을 만든 쪽의 소프트웨어인가, 요청을 보낸 쪽의 소프트웨어인가). 예: 응답 `HTTP/1.1 200 OK` 아래 `Date: Sat, 12 Dec 2026 09:00:00 GMT`와 `Server:` 줄(값은 step 0이 근거로 고른 짧은 꼴)(「예시 값」 — 줄마다) |
| 4 | `representation-headers` | 표현 헤더 | — | p450–p453 | 2 | 본문으로 실어 보내는 자원의 모습 — 표현(representation) — 을 설명하는 헤더들(이름은 step 0 결과대로 — RFC 9110 §3.2·§8, MDN 용어집 「Representation header」). 같은 자원도 형식·언어·압축이 다른 여러 표현으로 보낼 수 있다는 것(근거대로 한 줄). 넷을 소개한다 — `Content-Type`(본문의 종류), `Content-Encoding`(본문을 압축한 방식), `Content-Language`(본문의 언어 — 강의 p453의 `ko`·`ko-KR`·`en`·`en-US`, 언어와 지역을 `-`로 잇는다는 것 한 줄, 근거대로), `Content-Length`(본문의 크기 — 바이트 수, §8.6). `Content-Length`로 받는 쪽이 본문이 어디서 끝나는지 안다는 것은 근거가 있을 때 한 줄. 목록을 쓰면 「글」의 목록 규칙대로. **헤더가 설명하는 것 — 메시지와 본문**(4절 — `Date`·`Server`처럼 메시지나 서버를 설명하는 줄과, 본문의 모습을 설명하는 줄). 예: 응답 `HTTP/1.1 200 OK` 아래 `Content-Type: text/html; charset=utf-8`·`Content-Language: ko-KR`·`Content-Length: 2048`과 빈 줄, HTML 본문(「예시 값」 — 줄마다) |
| 5 | `content-type` | Content-Type과 MIME 타입 | `representation-headers` | p450–p451 | 3 | **`Content-Type`**(본문이 어떤 종류의 데이터인지 미디어 타입으로 알리는 헤더 — RFC 9110 §8.3, 근거는 step 0 결과대로). **미디어 타입**(MIME 타입 — `종류/세부 종류` 꼴, 예 `text/html`·`application/json`·`image/png`, §8.3.1·기존 「(phase 85 step 7) MDN — Media types」 항목, `http-basics.http`와 뜻을 맞춘다). 이름의 「MIME」이 본디 전자 우편에서 온 말이라는 것은 근거가 있을 때 한 줄. 뒤에 `;`로 매개변수를 붙일 수 있다 — 글자 인코딩을 알리는 `charset=utf-8`(§8.3.2 — 근거대로). 받는 쪽은 파일 이름의 확장자가 아니라 이 값을 보고 본문을 어떻게 다룰지 정한다(근거대로 — MDN, 강의 p451의 「확장자 구실」은 이 뜻으로 한정해 쓴다). 요청에도 본문이 있으면 실린다(예: `POST`로 JSON을 보낼 때 — 근거대로 한 줄). L21 — 글자 인코딩은 `Content-Encoding`이 아니라 `Content-Type`의 `charset`에 적는다(한 줄). **종류와 세부 종류**(4절 — `text`와 `html`). 예: 같은 `/docs/guide`라도 `text/html; charset=utf-8`이면 브라우저가 문서로 그리고, `application/json`인 `/api/notes`는 데이터로 받는다(「예시 값」 — 단계대로) |
| 6 | `content-encoding` | Content-Encoding | `representation-headers` | p452 | 3 | **`Content-Encoding`**(본문에 어떤 압축 같은 변환을 했는지 알려, 받는 쪽이 되돌려 원래 데이터를 얻게 하는 헤더 — RFC 9110 §8.4, 근거는 step 0 결과대로). 값 — `gzip`(가장 흔하다 — 근거대로), `deflate`, `br`(Brotli — IANA HTTP Content Coding Registry, 근거대로). 압축을 풀어도 본문의 종류(`Content-Type`)는 그대로라는 것(근거대로). 강의 p452의 「`identity`(압축 안 함)」가 `Content-Encoding`의 값으로 맞는지는 step 0 결과대로 — 표준이 `Accept-Encoding`에서만 쓰는 말로 두면 새 L 항목(처리: `Content-Encoding`의 값으로 쓰지 않는다, 압축하지 않은 본문에는 이 헤더가 없다). 왜 압축하는가 — 보낼 바이트가 줄어 빨리 받는다(근거대로). L21 — `Content-Encoding: UTF-8`처럼 글자 인코딩을 적는 줄이 아니다. **Content-Encoding과 charset**(4절 — 본문을 압축한 방식인가, 글자를 바이트로 바꾼 방식인가). 예: 서버가 HTML 문서를 `gzip`으로 압축해 `Content-Encoding: gzip`과 함께 보내고, 브라우저가 풀어 `text/html` 문서를 얻는다(「예시 값」 — 단계대로) |
| 7 | `content-negotiation` | 콘텐츠 협상 | — | p495–p497 | 4 | 같은 URL의 자원을 여러 표현(언어·형식·압축이 다른 것)으로 가지고 있을 때 어느 것을 보낼지 고르는 일 — **콘텐츠 협상**(content negotiation — RFC 9110 §12, MDN 「Content negotiation」, 이름은 step 0 결과대로 — 강의는 「컨텐츠 협상」). 클라이언트가 요청에 원하는 것을 적어 보내면 서버가 그것을 보고 고른다 — 서버 쪽 협상(proactive negotiation — §12.1, 근거대로). 서버가 고른 결과는 응답의 표현 헤더(`Content-Language` 등)로 알린다. 원하는 것이 없으면 서버가 다른 표현을 보내거나 406으로 거절할 수 있다는 것(§12.1·§15.5.7 — 근거대로 한 줄). 반응형 협상·`Vary`는 쓰지 않는다. 강의 p495의 위키백과 화면은 옮기지 않는다. **콘텐츠 협상과 다른 URL**(4절 — 같은 URL에서 표현을 고르는가, 언어마다 주소가 다른가 — 근거대로). 예: 같은 `/docs/guide`를 한국어를 원하는 브라우저와 영어를 원하는 브라우저가 요청해 서로 다른 언어의 문서를 받는다(「예시 값」 — 단계대로) |
| 8 | `accept-headers` | Accept 계열 헤더 | `content-negotiation` | p496–p497, p501 | 4 | 클라이언트가 원하는 표현을 알리는 요청 헤더 셋 — **`Accept`**(받고 싶은 미디어 타입 — §12.5.1), **`Accept-Encoding`**(풀 수 있는 압축 방식 — §12.5.3), **`Accept-Language`**(원하는 언어 — §12.5.4)(근거는 step 0 결과대로). 값을 `,`로 여럿 적을 수 있고 `*`은 「아무것이나」다(`text/*`·`*/*` — 근거대로). 셋은 각각 응답의 `Content-Type`·`Content-Encoding`·`Content-Language`와 짝을 이룬다(근거대로 — 짝짓기를 단정하지 않게 「서버가 고른 결과를 알리는 줄」로). 브라우저는 사용자가 정한 언어 설정으로 `Accept-Language`를 채운다는 것은 근거가 있을 때 한 줄. 서버는 이 요청을 따르지 않아도 된다(근거대로 — 말의 세기). **Accept와 Content-Type**(4절 — 요청에서 원하는 것을 적는가, 응답에서 보낸 것을 적는가). 예: `Accept-Language: ko-KR`과 `Accept-Encoding: gzip, br`을 보낸 요청에 `Content-Language: ko-KR`·`Content-Encoding: gzip`이 실린 응답(「예시 값」 — 줄마다) |
| 9 | `quality-values` | 품질 값 (q) | `content-negotiation` | p498–p501 | 5 | **품질 값**(quality value — 후보 뒤에 `;q=` 숫자를 붙여 얼마나 원하는지 순위를 매기는 값, 0부터 1까지, 클수록 먼저 — RFC 9110 §12.4.2, 근거는 step 0 결과대로). `q`를 적지 않은 후보는 1이다, `q=0`은 「받지 않겠다」다, 소수점 아래는 세 자리까지(근거대로). 순위는 적은 차례가 아니라 숫자로 정한다(근거대로). 서버는 가진 표현 가운데 순위가 가장 높은 것을 고른다(근거대로 — 서버가 꼭 따르는지는 `accept-headers`와 같은 말의 세기로). 강의 p498–p501의 값은 옮기지 않는다. **적은 차례와 품질 값**(4절 — 무엇이 순위를 정하는가). 예: `Accept-Language: ko-KR, ko;q=0.9, en;q=0.8`이면 `ko-KR`(1)·`ko`(0.9)·`en`(0.8) 차례이고, 영어 문서만 가진 서버는 영어 문서를 보낸다(「예시 값」 — 단계대로) |

### `http-cache` — HTTP 캐시 (강의 Ch5-8 p465–p477, 기출 0)

| # | 슬러그 | name | parentId | 강의 | step | 다룰 것 |
|---|---|---|---|---|---|---|
| 1 | `http-caching` | HTTP 캐시 | — | p467–p468 + 면접 Q34 | 7 | 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·자원·헤더를 짧게 푼다. HTTP는 앞 요청을 기억하지 않는데, 같은 자원을 요청할 때마다 서버에서 다시 받아야 하는가라는 물음(p467 — 장면은 직접). **캐시**(받은 응답을 저장해 두었다가 같은 요청이 다시 오면 서버까지 가지 않고 저장한 응답으로 답하는 것 — 또 그 저장소, RFC 9111 §1·기존 줄, 근거는 step 6 결과대로, `network-devices.proxy-server`의 캐시 풀이와 뜻을 맞춘다). 왜 쓰는가 — 응답이 빨라지고 오가는 데이터와 서버의 일이 준다(근거대로 — 면접 Q34의 「정적 콘텐츠는 캐시해 둔다」를 한 줄로). 캐시가 놓이는 곳 — 브라우저 안, 클라이언트와 서버 사이의 프록시(근거대로 — 이름과 한 줄만). 저장한 응답을 언제까지·어떻게 다시 쓸지는 서버가 응답 헤더로 알린다는 것 한 줄(진행 안내 없이). 캐시는 주로 GET 응답을 저장한다는 것(근거대로 — `http-messages.safe-idempotent`의 캐시 가능과 뜻을 맞춘다). 이 캐시는 DNS 캐시와 다른 것이다(한 줄 — 무엇을 저장하는가). **캐시에서 받은 응답과 서버에서 받은 응답**(4절 — 서버까지 가는가). 예: 브라우저가 `/css/site.css`를 처음 받아 저장하고, 다른 페이지에서 같은 파일이 필요할 때 저장한 것을 쓴다(「예시 값」 — 단계대로) |
| 2 | `private-shared-cache` | 개인 캐시와 공유 캐시 | `http-caching` | p468 | 7 | **개인 캐시**(private cache — 한 사용자만 쓰는 캐시, 흔히 브라우저 안에 있다)와 **공유 캐시**(shared cache — 여러 사용자가 함께 쓰는 캐시, 흔히 프록시 안에 있다)(RFC 9111 §1·기존 줄, 근거는 step 6 결과대로 — 강의 p468의 「클라이언트(브라우저)」·「캐시 서버, 프록시 서버」와 맞춘다). 공유 캐시는 한 사람이 받아 간 응답을 다른 사람에게도 내준다 — 그래서 로그인한 사람만 보는 페이지처럼 한 사용자에게만 맞는 응답은 공유 캐시가 저장하면 안 된다(근거대로 — RFC 9111 §3.5·§5.2.2.7의 `private`는 이 개념에서 이름 한 줄까지, 지시어의 뜻은 `cache-control`이 푼다 — 진행 안내 없이). CDN은 쓰지 않는다(근거가 없으면). **개인 캐시와 공유 캐시**(4절 — 누가 다시 쓰는가). 예: 같은 회사 안의 두 사용자가 프록시를 거쳐 `/images/logo.png`를 받을 때, 둘째 사용자는 프록시의 공유 캐시에서 받는다. 반면 `/my/orders`는 각자의 브라우저 캐시에만 둔다(「예시 값」 — 단계대로) |
| 3 | `cache-control` | Cache-Control | — | p469 | 8 | **`Cache-Control`**(응답을 캐시가 저장해도 되는지, 얼마 동안 다시 써도 되는지 같은 지시를 담는 헤더 — RFC 9111 §5.2, 근거는 step 6 결과대로). 지시어(directive)를 `,`로 여럿 이어 적는다. 강의가 드는 셋 — **`max-age=초`**(응답을 받은 뒤 그 초 동안은 서버에 묻지 않고 다시 써도 된다 — §5.2.2.1), `no-cache`·`no-store`(이름과 한 줄씩 — 차이는 딸린 개념이 푼다, 진행 안내 없이)와, 개인 캐시에만 저장하라는 `private`(§5.2.2.7 — 한 줄). 지시어는 주로 서버가 응답에 싣는다(요청에 싣는 지시어는 근거가 있을 때 한 줄 — 세부 금지). 캐시는 지시를 따라야 한다는 것의 말의 세기(근거대로). `Expires`는 `freshness`가 한 줄로 다룬다 — 이 개념에서는 쓰지 않는다. **Cache-Control 지시어와 다른 헤더**(4절 — 예: 저장·재사용의 규칙인가, 본문의 모습인가 — 근거대로). 예: `/css/site.css`의 응답에 `Cache-Control: max-age=600`이 실리면, 브라우저는 600초 동안 그 파일을 서버에 묻지 않고 저장한 것으로 쓴다(「예시 값」 — 단계대로) |
| 4 | `no-cache-no-store` | no-cache와 no-store | `cache-control` | p469 | 8 | **`no-cache`**(저장은 해도 되지만, 다시 쓸 때마다 먼저 서버에 아직 그대로인지 확인을 받아야 한다 — RFC 9111 §5.2.2.4)와 **`no-store`**(어떤 캐시도 이 요청·응답을 저장하지 않는다 — §5.2.2.5)(근거는 step 6 결과대로). 이름과 달리 `no-cache`는 「캐시하지 말라」가 아니라는 것(흔한 오해 — 근거대로). 확인을 받는 방법은 조건부 요청(바뀌었을 때만 새로 보내 달라는 요청 — 한 줄, 진행 안내 없이)이고, 바뀌지 않았으면 서버는 본문 없이 304로 답한다(`http-messages.redirection-3xx`와 뜻을 맞춘다). 언제 무엇을 쓰는가 — 늘 최신이어야 하지만 저장해도 되는 것은 `no-cache`, 개인 정보처럼 어디에도 남으면 안 되는 것은 `no-store`(근거대로). **no-cache와 no-store**(4절 — 저장하는가, 다시 쓰기 전에 확인하는가). 예: `no-cache`를 받은 `/docs/guide`를 다시 열면 브라우저가 서버에 확인하고 304를 받아 저장한 것을 쓰고, `no-store`를 받은 `/my/orders`는 저장한 것이 없으니 처음부터 다시 받는다(「예시 값」 — 단계대로) |
| 5 | `freshness` | 신선한 응답과 오래된 응답 | `cache-control` | p470 | 9 | **신선한(fresh) 응답**(정해진 유효 기간이 아직 지나지 않아, 서버에 묻지 않고 다시 써도 되는 저장 응답)과 **오래된(stale) 응답**(유효 기간이 지난 것)(RFC 9111 §4.2, 이름은 step 6 결과대로). 유효 기간은 `max-age`로 정하고, 받은 뒤 지난 시간(나이 — 한 줄)이 그것을 넘으면 오래된 응답이 된다(§4.2 — 근거대로, 계산식은 쓰지 않는다). `Expires` 헤더로 끝나는 날짜와 시각을 적을 수도 있고, 둘 다 있으면 `max-age`가 앞선다(§4.2.1·§5.3 — 근거대로 한 줄). 오래된 응답은 바로 버려지지 않는다 — 서버에 확인을 받아 아직 그대로라면 다시 신선한 응답으로 쓴다(§4.3 — 근거대로). 유효 기간이 적혀 있지 않을 때 캐시가 스스로 어림하는 일(§4.2.2)은 근거대로 한 줄까지 — 강의 p470이 `Last-Modified`를 「유효 기간」과 함께 든 것이 표준과 어긋나면 step 6 결과대로(새 L 항목 후보). **신선한 응답과 오래된 응답**(4절 — 서버에 묻지 않고 쓰는가, 확인을 받은 뒤 쓰는가). 예: `max-age=600`인 `/css/site.css`를 받은 지 300초 뒤에는 저장한 것을 그대로 쓰고, 900초 뒤에는 서버에 확인한다(「예시 값」 — 단계대로) |
| 6 | `cache-validation` | 캐시 검증과 조건부 요청 | — | p471–p472 + 면접 Q28·Q35 | 9 | **L22·I6 처리대로.** **캐시 검증**(저장한 응답이 서버의 자원과 아직 같은지 서버에 확인하는 일 — RFC 9111 §4.3·기존 줄, 근거는 step 6 결과대로). 그 방법이 **조건부 요청**(조건을 붙여 보내, 조건이 맞을 때만 자원을 보내 달라는 요청 — RFC 9110 §13, 근거대로). 확인에 쓰는 값을 검증자(validator)라 하고, 서버가 앞선 응답에 실어 준다 — 마지막으로 바뀐 시각과 버전을 가리는 문자열 둘(이름은 딸린 개념이 푼다 — 진행 안내 없이 한 줄, 면접 Q35의 「두 방법」). 서버의 답 둘 — 바뀌지 않았으면 **304 Not Modified**(본문 없이 — 캐시는 저장한 응답을 다시 쓰고, 304에 실려 온 헤더로 저장한 응답을 갱신한다, RFC 9111 §4.3.3·§4.3.4 기존 줄), 바뀌었으면 200과 새 본문(캐시는 저장한 것을 바꾼다). 304는 다른 곳으로 보내는 응답이 아니다(L22·I6 — `http-messages.redirection-3xx`와 같은 뜻 한 줄). 왜 쓰는가 — 바뀌지 않았으면 본문을 다시 받지 않아 오가는 데이터가 준다(근거대로). **조건부 요청과 보통 요청**(4절 — 무엇이 달라지고, 바뀌지 않았을 때 무엇이 오는가). 예: 오래된 `/css/site.css`를 조건부 요청으로 확인해 304를 받으면 저장한 파일을 쓰고, 200을 받으면 새 파일로 바꾼다(「예시 값」 — 단계대로) |
| 7 | `last-modified` | Last-Modified와 If-Modified-Since | `cache-validation` | p470–p473 + 면접 Q35 | 10 | **`Last-Modified`**(서버가 그 자원이 마지막으로 바뀌었다고 아는 날짜와 시각 — 응답 헤더, RFC 9110 §8.8.2)와 **`If-Modified-Since`**(그 시각 뒤로 바뀌었을 때만 보내 달라 — 요청 헤더, §13.1.3)(근거는 step 6 결과대로). 차례: 처음 응답에 `Last-Modified`가 실린다 → 캐시가 저장한다 → 확인할 때 그 값을 `If-Modified-Since`에 그대로 실어 보낸다 → 그 뒤로 바뀌지 않았으면 304, 바뀌었으면 200과 새 본문·새 `Last-Modified`(근거대로). 이 방법은 시각을 초 단위로만 적으므로 한계가 있다는 것(1초 안에 두 번 바뀌는 경우 등 — 근거가 있을 때 한 줄). `If-Modified-Since`는 GET·HEAD에만 쓴다는 것(근거대로 한 줄). 시각의 꼴은 `Date`와 같다(`http-headers.server-date`와 맞춘다 — 근거대로 한 줄). **Last-Modified와 Date**(4절 — 자원이 바뀐 시각인가, 메시지를 만든 시각인가). 예: 처음 응답의 `Last-Modified: Tue, 01 Dec 2026 09:00:00 GMT`를 다음 확인 요청의 `If-Modified-Since: Tue, 01 Dec 2026 09:00:00 GMT`로 보내 304를 받는다(「예시 값」 — 줄마다) |
| 8 | `etag` | ETag와 If-None-Match | `cache-validation` | p474–p477 + 면접 Q35 | 11 | **I14 처리대로**(표기 `ETag`). **`ETag`**(엔터티 태그 — 서버가 자원의 지금 판에 붙여 주는 식별 문자열, 내용이 바뀌면 값이 바뀐다, 따옴표로 감싼다 — RFC 9110 §8.8.3)와 **`If-None-Match`**(가진 ETag와 서버의 지금 ETag가 다를 때만 보내 달라 — §13.1.2)(근거는 step 6 결과대로). 차례: 처음 응답에 `ETag: "v1"` → 캐시가 저장 → 확인할 때 `If-None-Match: "v1"` → 같으면 304, 다르면 200과 새 본문·새 `ETag`(근거대로). 값을 어떻게 만드는지는 서버가 정한다(근거대로 — 클라이언트는 값의 뜻을 따지지 않고 그대로 돌려준다). 시각보다 정확하다(1초 안의 변경도 가린다 — 근거대로). `If-None-Match`와 `If-Modified-Since`가 함께 오면 서버는 `If-Modified-Since`를 무시하고 `If-None-Match`로 판단한다(§13.1.3 — 근거대로). 약한 ETag(`W/`)는 쓰지 않는다. **ETag와 Last-Modified**(4절 — 버전을 가리는 문자열인가, 바뀐 시각인가 — 무엇이 더 정확한가). 예: 저장한 `/css/site.css`의 ETag가 `"v1"`일 때, 서버의 파일이 그대로면 304, 고쳐져 `"v2"`가 되었으면 200과 새 파일·`ETag: "v2"`(「예시 값」 — 단계대로) |

### `http-cookie` — 쿠키와 세션 (강의 Ch5-9 p478–p492, 기출 0)

| # | 슬러그 | name | parentId | 강의 | step | 다룰 것 |
|---|---|---|---|---|---|---|
| 1 | `cookie` | 쿠키 | — | p480–p483 + 면접 Q26 | 13 | 이 주제의 첫 개념이라 클라이언트·서버·브라우저·요청·응답·헤더·도메인 이름을 짧게 푼다. HTTP는 앞 요청을 기억하지 않는다(스테이트리스 — `http-basics.stateless`와 같은 뜻 한 줄) — 그러면 로그인 상태나 「오늘은 그만 보기」 같은 설정을 어떻게 잇는가라는 물음(p480–p481 — 장면은 직접). **쿠키**(서버가 브라우저에 맡겨 두는 `이름=값` 꼴의 작은 정보 — 브라우저는 저장해 두었다가 그 서버로 보내는 다음 요청마다 돌려준다, RFC 6265 §1·§3 기존 줄, 근거는 step 12 결과대로, `http-basics.stateless`의 쿠키 풀이와 뜻을 맞춘다). 서버는 돌아온 쿠키로 요청한 쪽을 알아보고 앞의 상태를 잇는다(면접 Q26). 쓰임 — 로그인 같은 세션 관리, 사용자 설정, 사용자 행동 기록(근거대로 — MDN 「Using HTTP cookies」). 쿠키마다 보낼 곳(도메인과 경로)과 유효 기간이 정해진다는 것 한 줄(진행 안내 없이). 브라우저는 쿠키를 아무 서버에나 보내지 않는다 — 맡긴 서버와 맞는 곳에만(근거대로). 개발자 도구에서 볼 수 있다는 강의 p483은 근거가 있을 때만 한 줄. **쿠키와 쿼리**(4절 — 정보를 요청마다 URL에 직접 싣는가, 브라우저가 저장했다가 저절로 싣는가 — 근거대로). 예: `www.example.com`이 `theme=dark`를 맡기면 브라우저는 그 뒤 `www.example.com`으로 보내는 요청에 이 쿠키를 싣고, `www.example.org`로 보내는 요청에는 싣지 않는다(「예시 값」 — 단계대로) |
| 2 | `set-cookie-header` | Set-Cookie와 Cookie | `cookie` | p484, p491–p492 + 면접 Q26 | 13 | **`Set-Cookie`**(서버가 응답에 실어 쿠키를 맡기는 헤더 — 쿠키 하나에 한 줄, `이름=값` 뒤에 `;`로 속성을 붙인다, RFC 6265 §4.1)와 **`Cookie`**(브라우저가 요청에 실어 저장한 쿠키를 돌려주는 헤더 — `이름=값`만 `; `로 이어 적고 속성은 싣지 않는다, §4.2)(근거는 step 12 결과대로). 한 응답에 쿠키가 둘이면 `Set-Cookie` 줄이 둘이다(근거대로 — RFC 9110 §5.3의 예외 한 줄은 근거가 있을 때). 같은 이름의 쿠키를 다시 받으면 새 값으로 바뀐다(근거대로 한 줄). 강의 p491–p492의 연습 줄은 옮기지 않는다(L24 — `Domain=/` 금지). **Set-Cookie와 Cookie**(4절 — 누가 어느 메시지에 싣는가, 속성이 실리는가). 예: 응답 `Set-Cookie: theme=dark; Path=/` → 다음 요청 `Cookie: theme=dark`, 쿠키가 둘이면 `Cookie: theme=dark; lang=ko`(「예시 값」 — 줄마다) |
| 3 | `cookie-domain-path` | 쿠키의 Domain과 Path | `cookie` | p485–p486 | 14 | **L24 처리대로.** **`Domain`**(쿠키를 보낼 호스트 — `example.com`이면 `www.example.com`·`shop.example.com` 같은 하위 도메인에도 보낸다, RFC 6265 §4.1.2.3 기존 줄)과, `Domain`을 빼면 쿠키를 준 그 호스트에만 보낸다는 것(기존 줄). 쿠키를 보내는 서버와 상관없는 도메인은 적을 수 없다(어기면 쿠키를 버린다 — §5.3 기존 줄, 근거대로). **`Path`**(쿠키를 보낼 경로 — 그 경로와 그 아래 경로로 가는 요청에만 싣는다, §4.1.2.4·§5.1.4, 근거는 step 12 결과대로 — 강의 p486의 「하위 경로」와 맞춘다). `Path`를 빼면 어떻게 정해지는지는 근거대로 한 줄. `Path`는 보안 장치가 아니다(같은 호스트의 다른 경로를 막아 주지 못한다 — RFC 6265 §8.6 등 근거가 있을 때 한 줄). **Domain과 Path**(4절 — 어느 서버로 보내는가, 그 서버의 어느 경로로 보내는가). 예: `www.example.com`이 맡긴 `Set-Cookie: lang=ko; Domain=example.com; Path=/docs`는 `shop.example.com/docs/guide` 요청에는 실리고 `www.example.com/blog` 요청에는 실리지 않는다(「예시 값」 — 단계대로) |
| 4 | `cookie-lifetime` | 쿠키의 유효 기간 | `cookie` | p487 | 14 | 쿠키는 언제까지 남는가(근거는 step 12 결과대로) — **`Expires`**(지울 날짜와 시각 — RFC 6265 §4.1.2.1, 꼴은 `Date`와 같다)와 **`Max-Age`**(받은 뒤 몇 초 동안 남길지 — §4.1.2.2). 둘 다 있으면 `Max-Age`가 앞선다(§5.3 — 근거대로). 둘 다 없으면 **세션 쿠키** — 브라우저가 정한 세션이 끝날 때(흔히 브라우저를 닫을 때) 지워진다(§5.3 — 말의 세기는 근거대로). 유효 기간이 있는 것을 영속 쿠키(persistent cookie)라 부른다(이름은 근거대로). 서버가 쿠키를 지우려면 지난 시각이나 `Max-Age=0`으로 다시 보낸다(근거대로 한 줄). 이름 「세션 쿠키」의 「세션」은 브라우저 쪽 기간을 말한다는 것(같은 주제의 `session` — 서버가 기억하는 상태 — 과 헷갈리지 않게 한 줄, 진행 안내 없이). **세션 쿠키와 영속 쿠키**(4절 — 언제 지워지는가). 예: `Set-Cookie: lang=ko; Max-Age=3600`은 한 시간 뒤 지워지고, `Expires=Thu, 31 Dec 2026 23:59:59 GMT`는 그 시각에, 둘 다 없는 `theme=dark`는 브라우저를 닫으면 지워진다(「예시 값」 — 단계대로) |
| 5 | `session` | 세션 | — | p489 + 면접 Q26 | 15 | **세션**(서버가 한 사용자와 이어지는 여러 요청을 하나로 묶어, 그 사용자의 상태 — 로그인했는지, 장바구니 — 를 서버 쪽에 저장해 두는 방식 — 이름과 뜻은 step 12 결과대로, 강의 p489). 서버는 사용자마다 가려낼 값 — **세션 ID**(그때그때 만든, 짐작하기 어려운 값 — 근거대로) — 를 만들어 쿠키로 맡기고, 다음 요청에 실려 온 세션 ID로 저장해 둔 상태를 찾는다(RFC 6265 §3.1·§8.4 기존 줄). 그래서 세션 방식도 쿠키를 쓴다 — 쿠키에는 상태 대신 세션 ID만 담긴다(근거대로). 쿠키에 상태를 다 담는 것과 견주어 — 정보는 서버에 남고 브라우저에는 열쇠만 간다(근거대로 — 장점을 단정하지 않는다). 서버가 세션을 무엇에 저장하는지와 토큰 방식은 쓰지 않는다. 이 「세션」은 OSI의 세션 계층과 다른 말이라는 것은 근거가 있을 때 한 줄. **쿠키와 세션**(4절 — 상태를 어디에 저장하는가 — 강의 p489). 예: 사용자가 `POST /login`으로 로그인하면 서버가 세션을 만들어 `Set-Cookie: sid=a1b2c3; HttpOnly`(속성은 이름만 — 진행 안내 없이)를 보내고, 다음 요청의 `Cookie: sid=a1b2c3`로 그 사용자를 알아본다(「예시 값」 — 단계대로) |
| 6 | `cookie-security` | 쿠키 보안 | — | p488 + 면접 Q39 | 15 | 쿠키는 요청마다 실려 다니고 브라우저에 남으므로 새어 나갈 수 있다 — 세션 ID가 든 쿠키를 다른 사람이 손에 넣으면 그 사람이 그 사용자인 척 요청할 수 있다(RFC 6265 §8.3·§8.4 등, 근거는 step 12 결과대로 — 이름 「세션 하이재킹」은 근거가 있을 때만). 새는 길 — 암호화하지 않은 연결(`http`)로 보낼 때 중간에서 엿보는 것(§8.3 — 근거대로), 페이지에 끼어든 남의 스크립트가 쿠키를 읽는 것(XSS — 크로스 사이트 스크립팅, 웹 페이지에 공격자의 스크립트가 끼어들어 사용자의 브라우저에서 실행되는 공격, MDN 용어집 — 근거대로 한 줄). 그래서 비밀번호나 중요한 개인 정보를 쿠키에 담지 않는다(면접 Q39 — 근거대로), 쿠키는 사용자가 보고 고칠 수 있다(근거대로 한 줄). 막는 속성 둘이 있다는 것 한 줄(이름만 — 진행 안내 없이). 강의 p488의 `password=1234` 그림은 옮기지 않는다. **쿠키를 엿보는 것과 쿠키를 읽는 스크립트**(4절 — 연결 위에서 새는가, 브라우저 안에서 새는가). 예: `sid=a1b2c3`이 든 쿠키가 `http` 연결로 오가다 엿보이면, 그 값을 실은 요청을 다른 사람이 보내도 서버는 원래 사용자의 요청과 가려내지 못한다(「예시 값」 — 단계대로) |
| 7 | `secure-httponly` | Secure와 HttpOnly | `cookie-security` | p490, p492 + 면접 Q39 | 16 | **L23 처리대로.** **`Secure`**(암호화한 연결 — 흔히 HTTPS — 로 보내는 요청에만 쿠키를 싣는다, RFC 6265 §4.1.2.5·MDN 기존 줄, `app-protocols-mgmt-security.https`의 HTTPS와 뜻을 맞춘다)와 **`HttpOnly`**(스크립트가 쿠키를 읽지 못하게 한다 — 그래도 HTTP 요청에는 그대로 실린다, §4.1.2.6·MDN 기존 줄)(근거는 step 12 결과대로). `HttpOnly`는 XSS를 막지 않고, XSS가 일어났을 때 쿠키를 빼앗기는 피해를 줄인다(L23). 속성 이름의 표기는 `HttpOnly`(L23 — 대소문자를 가리지 않고 읽는다는 것 한 줄). 둘은 막는 길이 다르므로 세션 ID 쿠키에는 함께 붙인다(근거대로 — 권고의 근거가 있을 때). **Secure와 HttpOnly**(4절 — 연결 위에서 엿보이는 것을 막는가, 브라우저 안의 스크립트가 읽는 것을 막는가). 예: `Set-Cookie: sid=a1b2c3; Secure; HttpOnly`를 받은 브라우저는 `https://www.example.com` 요청에는 이 쿠키를 싣고 `http://www.example.com` 요청에는 싣지 않으며, 페이지의 스크립트가 쿠키를 읽으려 해도 `sid`는 보이지 않는다(「예시 값」 — 단계대로) |

**문항 수**: 개념마다 하나, 여섯(`quality-values`·`no-cache-no-store`·`etag`·`cookie-domain-path`·`session`·`secure-httponly`)만 둘 — 모두 30개, `n445`~`n474`. 문항은 개념 순서대로 `questions.json` 끝에 붙인다.
step마다 맡는 id: step 1 `n445`~`n446`, step 2 `n447`~`n448`, step 3 `n449`~`n450`, step 4 `n451`~`n452`, step 5 `n453`~`n454`,
step 7 `n455`~`n456`, step 8 `n457`~`n459`, step 9 `n460`~`n461`, step 10 `n462`, step 11 `n463`~`n464`,
step 13 `n465`~`n466`, step 14 `n467`~`n469`, step 15 `n470`~`n472`, step 16 `n473`~`n474`.

**예시 값 — 주제마다**(본문에서 처음 쓸 때 예로 붙인 이름·값이라고 밝힌다):

- 세 주제가 함께: 서버 이름은 `www.example.com`(`example.com`은 문서의 예로 쓰라고 남겨 둔 이름 — RFC 2606, 근거는 `standards.md`의 「(phase 73) 문서용 주소와 이름」 항목), 다른 사이트가 필요하면 `www.example.org`(같은 근거), 하위 도메인은 `shop.example.com`. 클라이언트는 「브라우저」, 사용자는 「사용자 A」·「사용자 B」.
- 날짜는 `Sat, 12 Dec 2026 09:00:00 GMT`(토요일)·`Tue, 01 Dec 2026 09:00:00 GMT`(화요일)·`Thu, 31 Dec 2026 23:59:59 GMT`(목요일)만 쓴다 — 요일이 달력과 맞는 값이다. 다른 날짜가 필요하면 요일을 달력으로 확인한다.
- `http-headers`: 요청 `GET /docs/guide HTTP/1.1`과 `Host: www.example.com`, 링크가 있던 페이지 `https://www.example.com/docs/`, `User-Agent`의 값은 step 0이 MDN에서 고른 예, `Server`의 값은 step 0이 근거로 고른 짧은 꼴, `Date: Sat, 12 Dec 2026 09:00:00 GMT`,
  `Content-Type: text/html; charset=utf-8`·`application/json`(데이터 `/api/notes`)·`image/png`, `Content-Encoding: gzip`, `Content-Language: ko-KR`, `Content-Length: 2048`, `Accept-Language: ko-KR, ko;q=0.9, en;q=0.8`, `Accept-Encoding: gzip, br`, 한국어 문서와 영어 문서.
- `http-cache`: 스타일 파일 `/css/site.css`, 그림 `/images/logo.png`, 개인 페이지 `/my/orders`, 문서 `/docs/guide`, `Cache-Control: max-age=600`, 지난 시간 300초·900초, `Last-Modified: Tue, 01 Dec 2026 09:00:00 GMT`, `ETag: "v1"` → `"v2"`, 「프록시」(이름표).
- `http-cookie`: `theme=dark`, `lang=ko`, `Set-Cookie: theme=dark; Path=/`, `Set-Cookie: lang=ko; Domain=example.com; Path=/docs`, `Max-Age=3600`, `Expires=Thu, 31 Dec 2026 23:59:59 GMT`, 경로 `/docs/guide`·`/blog`, 로그인 `POST /login`, 세션 ID `sid=a1b2c3`.
- 강의 그림의 값(`Sat, 07 Aug 2023 12:34:56 GMT` 같은 날짜, `https://www.google.com/`, 강의 p447의 Chrome `User-Agent` 문자열, `Apache/2.4.38 (Unix) OpenSSL/1.1.1d PHP/7.3.6`, `https://www.example.com/redirected-page`·`/new-page`, `/example.jpg`·`/example.css`, `"abc123"`, `/posts`, `session_id=abcdef1234567890`, `username=user&password=1234`, 위키백과 화면)은 옮기지 않는다.
  이름표일 뿐 사실 주장이 아니다 — 주소·경로·값은 예시 값이고 그렇게 밝힌다. 표준이 정한 값(헤더 이름, 지시어·속성 이름, 미디어 타입, 304 같은 상태 코드, `q`의 범위)은 예시 값이 아니라 출처 step이 확인한 사실로 쓴다.
- **문항은 본문과 다른 값을 쓴다** — 다른 호스트(`files.example.com`·`api.example.com`·`news.example.com`), 다른 경로(`/pub/readme.txt`·`/css/print.css`·`/members/profile`·`/help`), 다른 쿠키(`cart=3`·`sid=z9y8x7`), 다른 값(`max-age=120`·`ETag: "r7"`·`Accept-Language: fr, en;q=0.5`).

도식은 본문에 나온 예시 값만 쓴다(ADR-038) — 그러니 이 값들을 도식에 쓰려면 그 개념의 본문에 먼저 쓴다.

## 출처

- 사실은 `docs/source/network/lecture-outline.md`(강의)·`interview-facts.md`(면접)·`standards.md`(표준·공식 문서)에서만 가져온다. 강의·면접의 주장이 수정 이력(`L…`·`I…`)에 걸려 있으면 **고친 쪽**을 쓴다.
  이 phase가 특히 기대는 것: **L17·L21·L22·L23·L24**, **I6·I14·I15**(「배경」). 면접 Q26·Q28·Q34·Q35·Q36·Q39.
- **이미 있는 항목을 다시 찾지 않는다** — `standards.md`에 RFC 9110(HTTP Semantics), RFC 9111(HTTP Caching — §1 개인·공유 캐시, §4.3 검증, §4.3.3·§4.3.4 304), RFC 9112(HTTP/1.1), RFC 6265(쿠키 — Domain·Secure·HttpOnly·속성 이름·§5.3, 세션 식별자), MDN 「Set-Cookie」(HttpOnly·Domain·Secure), MDN 「Connection」, MDN 「Redirections in HTTP」(304),
  「(phase 85 step 7) MDN — Media types (MIME types)」, 「(phase 85 step 11) IANA — HTTP Method Registry, HTTP Status Code Registry」, 「(phase 73) 문서용 주소와 이름 — RFC 5737, RFC 3849, RFC 2606」이 이미 있다.
  같은 문서에 사실을 더할 때는 새 항목을 만들지 말고 그 항목에 「(phase 86 step N)」을 붙인 줄로 더한다.
- **허용한 곳**(모두 `docs/source/network/CLAUDE.md` 「허용하는 출처」 안이다 — **새 출처를 더하지 않는다**):
  - IETF RFC(`rfc-editor.org` — RFC 9110 HTTP Semantics(§5 필드, §6.6.1 Date, §8 표현, §8.8 검증자, §10 요청·응답 문맥 필드, §12 콘텐츠 협상, §13 조건부 요청, §15.4.5 304, §15.5.7 406), RFC 9111 HTTP Caching, RFC 6265 HTTP State Management Mechanism(**json으로 상태를 보고 Obsoleted by가 있으면 그 RFC를 따른다**), RFC 1952 gzip·RFC 1950/1951 deflate·RFC 7932 Brotli(이름과 한 줄이 필요할 때만), RFC 2045·RFC 2046 MIME(이름의 내력이 필요할 때만), RFC 5646 언어 태그(`ko-KR`의 꼴 한 줄이 필요할 때만)).
    인터넷 초안(Internet-Draft — 예: 쿠키의 개정 초안)은 RFC가 아니므로 근거로 쓰지 않는다.
  - IANA 레지스트리(`iana.org` — HTTP Field Name Registry, HTTP Content Coding Registry, Media Types, HTTP Cache Directive Registry).
  - MDN(`developer.mozilla.org` — HTTP 안내서(HTTP headers·Content negotiation·HTTP caching·Using HTTP cookies·Conditional requests), 헤더 참조 쪽(User-Agent·Referer·Server·Date·Content-Type·Content-Encoding·Content-Language·Content-Length·Accept·Accept-Encoding·Accept-Language·Cache-Control·Expires·Last-Modified·If-Modified-Since·ETag·If-None-Match·Cookie·Set-Cookie), 용어집(Request header·Response header·Representation header·Quality values·Cross-site scripting (XSS)·Session hijacking 같은 MDN의 문서)).
  `docs/source/network/CLAUDE.md` 「허용하는 출처」에 없는 곳(위키백과·OWASP·브라우저 업체 블로그·web.dev 등)은 쓰지 않는다. 강의가 가리킨 위키백과 화면(Ethernet·Internet 문서)도 허용한 출처가 아니다.
  꼭 필요한 곳이 목록에 없으면 쓰지 말고 summary의 「사용자 확인」에 적는다.
- **판을 적는다** — RFC는 번호와 그것을 고친 RFC(Updated by·Obsoleted by)와 상태, MDN은 문서 제목과 확인한 날, IANA는 레지스트리 이름과 마지막 갱신일을 `standards.md` 항목에 적는다.
- **문서를 받는 법** — RFC는 `https://www.rfc-editor.org/rfc/rfcNNNN.txt`(상태는 `…/rfcNNNN.json`), MDN은 페이지를 받는다. 응답이 느리면 `curl -4`로 다시 받는다. 내려받은 문서는 저장소 밖(임시 디렉터리)에 둔다.
- **한국어 이름**: 학습자가 기출과 교재 밖에서 보는 이름을 세우고 영문을 함께 적는다(헤더·요청 헤더·응답 헤더·표현·표현 헤더·미디어 타입·콘텐츠 협상·품질 값·캐시·개인 캐시·공유 캐시·지시어·신선한 응답·오래된 응답·검증·검증자·조건부 요청·엔터티 태그·쿠키·속성·세션 쿠키·영속 쿠키·세션·세션 ID).
  표준에 한국어판이 없으므로 이름을 고른 까닭(강의가 쓰는 이름, 앞 phase가 쓴 이름, MDN 한국어판이 쓰는 이름)을 `standards.md` 항목에 적는다. 강의가 쓴 이름이 있으면 그것을 먼저 쓴다(강의 주제다) — 다만 외래어 표기는 표준 표기로 맞춘다(강의 「컨텐츠」 → 「콘텐츠」 같은 것, 까닭을 적는다).
- step 0·6·12가 그 주제에 필요한 사실을 확인해 `standards.md`의 「(phase 86)」 항목·줄에 남긴다. 그 summary가 개념마다 무엇을 쓰고 무엇을 쓰지 않는지 적는다.
- 개념 step에서 그 밖의 사실이 필요하면, 허용한 출처를 실제로 열어 확인하고 `standards.md`에 절 번호·URL과 「쓰인 곳」을 적은 뒤 쓴다.
  확인하지 못한 사실은 쓰지 않는다. 위키백과·블로그·자격증 교재·업체 학습 페이지·Q&A 사이트는 쓰지 않는다.
- **사실만 가져오고 문장은 직접 쓴다**(ADR-009). 강의·면접·공식 문서의 문장을 옮기지 않는다. `check-verbatim`은 강의·면접만 대조하므로 공식 문서와 겹치는 문장은 자기 검수로 막는다.
  RFC·MDN의 정의 문장을 번역해 옮기는 것도 전사다 — 무엇을 하는지 자기 말로 쓴다. 이 phase는 강의 주제라 강의 문장과 겹칠 수 있다 — `check-verbatim` 결과를 summary에 적는다.

## 글 — `docs/WRITING_GUIDE.md`를 따른다(ADR-056)

- `summary`는 WRITING_GUIDE 2절 — 처음 보는 사람이 일상 말로 「무엇이고 무슨 역할인지」 알게 하는 한 문장. 다른 전문용어를 알아야 이해되면 안 되고, 제목 낱말을 되풀이하는 순환 정의, 식·값·수치·분류를 넣지 않는다.
- `paragraphs`는 3절의 흐름(개념 → 원리 → 예시 → 특징)을 필요한 만큼. 누가·무엇을·어디서 어디로를 빠뜨리지 않는다. 같은 말을 되풀이하지 않는다.
  헷갈리는 짝(위 표의 「**A와 B**(4절)」)은 4절대로 무엇이 다르고 왜 나눠 부르는지를 말한다.
- **주고받는 차례를 따라 할 수 있게 쓴다.** 요청과 응답을 주고받는 개념(헤더를 싣고 읽는 것, 콘텐츠 협상, 캐시가 응답하는 것, 검증, 쿠키를 맡기고 돌려받는 것, 세션)은
  누가 누구에게 무엇(어느 헤더를, 어느 값으로)을 보내고, 받은 쪽이 무엇을 보고 무엇을 하고(저장한다·고른다·확인한다·싣는다·싣지 않는다·찾는다), 그 결과 무엇이 달라지는지를 차례대로 쓴다.
- **글자 그대로 보이는 것은 줄 그대로 보인다.** 헤더를 다루는 개념은 예시 헤더 줄(`Cache-Control: max-age=600`·`Set-Cookie: theme=dark; Path=/`)을 실제로 적고, 어느 글자부터 어느 글자까지가 이름·값·지시어·속성인지 짚는다. 결과만 적지 않는다.
- **이 주제 화면만 읽고 뜻이 서야 한다.** 학습자는 주제 목록에서 아무 주제로나 바로 들어오므로, 다른 주제에 정의가 있다는 것은 도움이 되지 않는다.
  이 주제 안에서 처음 쓰는 낱말(클라이언트, 서버, 브라우저, 요청, 응답, 자원, URL, 경로, HTTP 메시지, 헤더, 본문, 상태 코드, 프록시, 도메인 이름, 하위 도메인, HTTPS, 스크립트 등)은 그 자리에서 짧게 푼다.
  앞 step이 같은 주제에서 이미 푼 낱말은 다시 풀지 않는다 — 쓰기 전에 그 주제의 앞 개념을 읽는다. 도식의 라벨·곁말·캡션도 화면의 글이다.
  앞 phase가 쓴 말(`http-messages.http-message`·`redirection-3xx`·`http-basics.stateless`·`network-devices.proxy-server`·`app-protocols-mgmt-security.https`의 풀이)과 뜻을 맞춘다 — 같은 대상을 다른 이름으로 부르지 않는다. 이 phase 안에서도 세 주제가 같은 이름을 쓴다(헤더·요청 헤더·응답 헤더·공유 캐시·세션 ID).
- **진행 안내 문장을 쓰지 않는다**(「배경」). 다른 주제나 뒤 개념을 가리키는 말이 필요하면 그 낱말을 그 자리에서 한 줄로 풀고, 「~에서 다룬다」·「~에서 자세히」·「다음 개념의」·「(다음 개념)」을 붙이지 않는다.
- 비유는 이해를 돕는 데만 쓰고, 실제 동작과 다르면 그 자리에서 밝힌다(예: 쿠키를 「번호표」에 비유한다면 무엇이 다른지). 비유로 사실을 대신하지 않는다.
- `name`은 명사구다(ADR-030 기준 1). **굵은 글씨(`**`)는 목록 항목의 이름에만** 쓴다(ADR-055). 목록 개념은 소개 문단 하나 뒤에 `- **이름**(English name)은 …` 꼴 항목을 두고, 항목은 혼자 서지 않는다(ADR-046).
  이 phase에서 목록을 쓸 만한 곳은 헤더 몇 개를 나란히 푸는 곳(`representation-headers`·`accept-headers`)과 지시어를 나란히 푸는 곳(`cache-control`)이다 — 쓰면 선례(`tcp-udp.tcp-header`·`http-messages.http-methods`)대로 쓰고 summary에 적는다.
  위 표에서 굵게 적은 말(예: 「**캐시**」, 「**`Set-Cookie`**」)은 이 문서의 강조일 뿐이고, 문단에서는 굵게 쓰지 않는다.
  **굵은 글씨 안에 백틱을 넣지 마라** — `src/components/EmphasizedText.tsx`는 `**…**` 안의 백틱을 코드로 바꾸지 않는다. 목록 항목 이름이 헤더 이름이면 `- **Content-Type**은 …`처럼 백틱 없이 굵게 쓴다.
- 관용 표현(`돌린다`·`띄운다`·`태운다`·`물린다`·`던진다`·`쏜다`·`찍는다`·`뿌린다`·`쏟아낸다`·`굽는다`)을 쓰지 않고 하는 일을 그대로 쓴다(ADR-030 기준 5) — 쿠키를 「굽는다」가 아니라 「맡긴다」·「보낸다」, 응답을 「뿌린다」가 아니라 「돌려준다」. 평서문 「~다」로 쓴다.
- 「A vs B」 제목은 쓰지 않는다(ADR-055·ADR-059).
- **백틱**(ADR-044 — 한 주제 안에서 하나로 맞춘다): 헤더 이름(`Cache-Control`·`Set-Cookie`·`User-Agent`), 글자 그대로 적은 헤더 줄과 메시지 줄(`Cache-Control: max-age=600`·`GET /docs/guide HTTP/1.1`), 지시어(`max-age`·`no-cache`·`no-store`·`private`), 쿠키 속성(`Domain`·`Path`·`Expires`·`Max-Age`·`Secure`·`HttpOnly`),
  쿠키 `이름=값`(`theme=dark`), 미디어 타입(`text/html`), 압축 방식 값(`gzip`·`br`), 언어 값(`ko-KR`), ETag 값(`"v1"`), 품질 값(`q=0.9`), URL·경로·호스트 이름(`/css/site.css`·`www.example.com`)은 백틱으로 감싼다.
  메서드 이름(GET·POST), 상태 코드와 그 이름(304, 304 Not Modified), 버전 이름(HTTP/1.1), 약어(HTTP·HTTPS·MIME·XSS·ID)는 문장 속에서 백틱 없이 쓴다. 개념의 `name`에는 백틱을 쓰지 않는다.

## 문항 — WRITING_GUIDE 「객관식 문제의 문장과 선택지 구성 원칙」과 ADR-054·ADR-030

가장 중요한 원칙: **질문은 쉽게 이해할 수 있도록, 선택은 충분한 생각이 필요하도록.**

1. **정의에서 이름만 지운 「무엇인가?」 꼴을 내지 않는다.** 개념에 맞는 방식 하나를 고른다 — 개념 확인, 원리 이해, 상황 적용, 개념 비교, 원인과 결과. 고른 방식과 이유를 summary에 적는다.
   헤더 문항은 「이 응답을 받은 브라우저는 다음에 무엇을 하나」·「이 요청에 쿠키가 실리나」 꼴의 상황으로, 헤더 이름을 고르는 문항은 장면을 주고 그 장면에 맞는 것을 고르게 한다.
2. **사람이 사람에게 묻듯 쓴다.** 소리 내어 읽어 어색하거나 한 번에 이해되지 않으면 다시 쓴다. 쉼표로 조건을 줄줄이 잇는 압축문을 쓰지 않는다.
3. 무엇을 묻는지는 첫 읽기에 분명하고, 어려움은 보기를 고르는 데서 나온다. 문제문을 비틀어 난이도를 만들지 않는다.
   **문제문이 답의 이유를 먼저 알려 주지 않는다** — phase 75의 n115는 문제문에 이유를 적어 개념을 몰라도 「예」를 고를 수 있었고, 사용자 검토에서 고쳤다.
   예/아니요의 주장은 개념을 알아야 판단할 수 있는 결과나 동작으로 세운다.
4. 보기는 기술적으로 갈리고 정답은 하나다. 비슷한 개념을 보기로 둘 때는 그 차이를 판단할 조건을 문제문에 준다. 오답은 문제문이 묻는 범주 안에서, 실제로 헷갈리는 것에서 고른다(ADR-030 기준 4).
   정답의 이름이나 그 일부를 문제문에 쓰지 않는다(기준 3). 보기 넷은 서로 다르다. **오답은 흔한 혼동에서** 고른다 — 요청 헤더와 응답 헤더를 바꾼 것, `User-Agent`와 `Referer`·`Server`를 바꾼 것, `Date`와 `Last-Modified`를 바꾼 것,
   `Content-Type`의 `charset`과 `Content-Encoding`을 바꾼 것, `Accept`와 `Content-Type`을 바꾼 것, 개인 캐시와 공유 캐시를 바꾼 것, `no-cache`와 `no-store`를 바꾼 것, 304와 301·200을 바꾼 것, `If-None-Match`와 `If-Modified-Since`를 바꾼 것,
   `Set-Cookie`와 `Cookie`를 바꾼 것, `Domain`과 `Path`를 바꾼 것, `Expires`와 `Max-Age`를 바꾼 것, 쿠키와 세션을 바꾼 것, `Secure`와 `HttpOnly`를 바꾼 것.
   **보기는 하나만 맞는지 실제로 따져 본다** — 같은 장면에 표준이 둘 이상을 허용하면(예: 서버가 원하는 언어가 없을 때 다른 언어로 보내도 되고 406으로 거절해도 된다) 조건을 문제문에 준다.
5. 판단에 쓰이지 않는 정보(전문용어·수치·조건·부정문)를 늘어놓지 않는다. 판단에 필요한 조건은 남긴다.
6. **형식(ADR-054)**: 흔히 오해하는 것을 바로잡으면 예/아니요, 비슷한 개념을 구별하거나 계산하면 4지선다, 상황을 주는 문항은 문제문의 모양으로. 같은 범주의 그럴듯한 오답 셋을 출처 안에서 쓸 수 없으면 예/아니요.
   예/아니요는 주장 하나, 이중 부정·「항상」「절대」「반드시」·「꼭」·「~만」 금지, 「~인가요?」「~나요?」로 끝난다. **아니요 문항의 해설은 무엇이 틀렸는지에서 그치지 않고 맞는 사실을 가르친다.**
   예/아니요의 주장은 맞는 쪽으로도 틀린 쪽으로도 세울 수 있다 — 아래 균형을 맞추려고 주장의 방향을 고른다. step 문서가 적은 방향은 계획이고, 균형 규칙이 먼저다.
7. **문항은 풀면서 배우게 쓴다.** 문항은 섞여 나오고 랜덤 세트는 일부만 뽑으므로 혼자 읽혀야 한다. 문제문이 이 주제 밖의 낱말을 풀이 없이 전제하지 않는다(기준 5).
   상황에 쓰는 이름(「브라우저」·`files.example.com`)·숫자는 사실 주장이 아니어야 하고, 그 상황의 정답은 출처의 사실로 정해져야 한다. 문항 상황은 본문 예와 다르게 만들어 본문 문장을 외워서 풀리지 않게 한다(「예시 값」의 「문항은 본문과 다른 값」).
   **문항 글에 백틱을 쓰지 않는다** — 퀴즈 화면(`QuizRunner`)은 문제문·보기·해설을 글자 그대로 그려 백틱이 기호로 보인다(phase 78 통독에서 n198·n199를 고쳤다). 헤더 줄·URL·경로는 백틱 없이 그대로 적는다.
8. **해설은 187자 이상**이고 그 개념을 가르치는 글이다(ADR-026·027). 4지선다는 정답이 왜 맞는지와 오답 셋이 각각 왜 아닌지를 담는다. 약어는 해설마다 처음 쓸 때 풀어 쓴다.
   같은 말을 늘려 길이를 채우지 않는다. 해설의 사실은 개념 본문이나 출처 문서에 있는 것이다. 해설도 평서문 「~다」로 쓴다.
9. **균형 — step이 끝났을 때 과목 전체에서**: 예/아니요의 예와 아니요 수 차이 **1 이하**, 4지선다의 정답 위치(`answerIndex` 0~3) 수의 최대·최소 차이 **2 이하**.
   phase 86 시작 때는 문항 444개, 예/아니요 184개(예 92·아니요 92), 4지선다 260개(정답 위치 65/65/65/65)다. step 문서의 방향·정답 위치 계획대로 가면 끝에 예/아니요 198개(예 99·아니요 99), 4지선다 276개(정답 위치 69/69/69/69)가 된다.
10. 한 문항은 개념 하나만 묻는다(ADR-030 기준 2). 같은 개념의 두 문항은 서로 다른 것을 묻는다.
11. 기출 문항의 문장·보기 구성을 옮기지 않는다 — 이 phase의 세 주제에는 기출이 없다. 강의의 「헤더 해석 연습」(p449·p491–p492)의 줄 묶음도 문항으로 옮기지 않는다 — 상황과 줄은 직접 만든다.

검수 — 문항마다 WRITING_GUIDE 객관식 7항의 여섯 질문으로 다시 읽고, 보기마다 「이것이 정답이라고 우길 수 있는가」를 따진다. 문제문만 읽고 보기를 보지 않은 채 정답 글자를 짐작할 수 있지 않은지도 본다.
상황 문항은 정답을 출처의 절과 다시 대조하고, 오답 셋이 정말 틀렸는지도 따진다(특히 쿠키가 실리는가 — `Domain`·`Path`·`Secure`의 규칙을 글자마다 대조한다).

## 도식 — 개념마다 하나 이상

선례는 앞 phase의 도식들이다 — `src/components/diagrams/`의 `HttpMessagePartsDiagram`(메시지를 줄마다 쌓은 칸), `RedirectCodesDiagram`·`ThreeWayHandshakeDiagram`·`KeepAliveTimelineDiagram`(두 장치 사이를 오가는 차례), `WebWasTierDiagram`(기둥 셋),
`StatelessServersDiagram`(같은 요청을 다른 곳이 받는 견줌), `HttpExchangeDiagram`(요청 하나와 응답 하나), `CacheExpiryDiagram`(DNS 캐시의 시간 — 시간축 없이 차례로), `SafeIdempotentDiagram`(묶음), `PacketLossDiagram`(끊긴 경로)과 그 `.test.tsx`,
`src/data/network/visuals/http-messages.json`·`http-basics.json`·`uri-web-server.json`·`dns.json`.
규칙의 근거는 UI_GUIDE 「도식 전용 색상」·「도식」 절 전체, ADR-036·037·038·047·048·056, `src/components/diagrams/CLAUDE.md`다.
사용자 미리보기 승인을 받지 않고 **step이 좌표를 설계한다.** 그래서 기계 검사를 모두 통과시키고 설계를 summary에 남긴다.

- **파일**: 컴포넌트는 `src/components/diagrams/<이름>Diagram.tsx`(이름이 `Diagram.tsx`로 끝나야 교차 검사와 커버리지 테스트가 도식으로 본다), 테스트는 같은 이름의 `.test.tsx`.
  문구(물음형 제목 `question`·노드 라벨·곁말·캡션·`idleCaption`·`legend`·figure `label`·`svgLabel`·시나리오·`sources`)는 그 주제의 `src/data/network/visuals/<주제 id>.json`의 `diagrams["<키>"]`에 둔다.
  `glossary`는 빈 배열이다(ADR-037·ADR-055). 도식 이름과 키는 step 문서가 정한다 — 이미 있는 도식 이름과 겹치지 않는 것을 골라 두었다(2026-12-12 확인).
- **사실은 본문에만 있는 것**(ADR-036). 캡션·곁말·라벨의 사실마다 그 개념(과 같은 주제의 다른 개념) 본문의 문단을 근거로 댈 수 있어야 한다. 예시 값도 본문에 나오는 것만(ADR-038).
  「브라우저」·「서버」·「프록시」·「사용자 A」처럼 대상을 가르는 이름표는 사실이 아니므로 써도 된다. 글과 도식을 같은 step이 만드므로, 도식에 필요한 사실은 **글에 먼저 쓴다** — 출처에 없으면 그리지 않는다.
- **그래프를 그리지 않는다.** 곡선·꺾은선 그래프, 축과 눈금, 시간축 위의 막대를 그리지 않는다. 차례는 **노드를 위에서 아래로 놓은 줄**로, 견줌은 **같은 꼴의 줄 둘을 시나리오로 나눈 것**으로 보인다.
  시간이 지나는 것(300초 뒤·900초 뒤·한 시간 뒤)도 시간축이 아니라 차례대로 놓은 노드나 시나리오로 보인다. 비스듬한 선을 쓰지 마라 — 경로는 직교만 된다.
- **말**: 노드 라벨·곁말은 본문에 쓰인 말과 같게 쓴다. 라벨을 줄이거나 영문 약어로 바꿔 폭을 맞추지 마라 — 노드를 넓히거나 배치를 바꾼다.
- **글자 크기**: 노드 라벨 10, 그룹 라벨·곁말 9(viewBox 단위). `estimateTextWidth(라벨, 10) + 12 <= 노드 폭`. 노드 높이는 32다(교차 검사기가 32로 본다 — 키 큰 노드를 만들지 말고 그룹 박스를 쓴다).
- **글자 폭의 여유**: `estimateTextWidth`는 반각 문자(영문·숫자·기호)를 0.55em으로 보지만 실제 화면에서는 0.61em까지 넓다(phase 72 화면 실측). 이 phase의 라벨은 헤더 줄(`Cache-Control: max-age=600`·`Set-Cookie: sid=a1b2c3; Secure; HttpOnly`·`If-Modified-Since: Tue, 01 Dec 2026 09:00:00 GMT`)처럼 **반각 문자가 아주 많고 길다**.
  그래서 반각 문자가 섞인 노드 라벨·곁말·그룹 라벨은 `estimateTextWidth` 값의 **1.15배**를 폭으로 잡아 노드 폭·배치를 정하고, 그 범위가 둘레 박스와 `viewBox` 안에 들게 한다(phase 73~85가 이렇게 해서 화면 실측 걸침이 0이었다).
  긴 헤더 줄은 280 폭에 한 노드로 들지 않는다 — **이름과 값을 노드 둘로 나누거나**(`If-Modified-Since:` / `Tue, 01 Dec 2026 09:00:00 GMT`), 속성마다 노드를 나눈다(`sid=a1b2c3` / `Secure` / `HttpOnly`). 글자를 줄이거나 말줄임표로 자르지 마라.
  **곁말을 노드 묶음(그룹 박스) 안에 둘 때는 노드 사이 빈자리에 두고 노드 상자에 걸치지 않게 한다** — phase 82·83 끝의 화면 실측기가 그룹 박스 안 곁말을 라벨로 잘못 재어 오탐이 났다(실제 걸침은 0). 곁말의 위·아래 4 이상을 비운다.
- **주고받는 차례 그림**(User-Agent와 Referer, 콘텐츠 협상, 캐시가 응답하는 것, 검증, 쿠키를 맡기고 돌려받는 것, 세션): 브라우저와 서버(필요하면 가운데 프록시·캐시)를 세로 기둥으로 두고, 요청·응답 하나를 노드 하나로 기둥 사이에 위에서 아래로 차례대로 놓는다(선례 `RedirectCodesDiagram`·`KeepAliveTimelineDiagram`).
  노드 라벨은 요청의 메서드와 경로나 응답의 상태 코드, 그리고 그 장면의 요점인 헤더 줄이다. 방향은 노드 양옆의 짧은 화살표 경로로 보인다. 받은 쪽이 무엇을 했는지(저장함·고름·확인함·쿠키를 실음·싣지 않음·찾음)는 그 기둥 곁의 곁말이나 상태 노드로 보인다.
  싣지 않은 쿠키·가지 않은 요청은 색이 아니라 **흐림(opacity)과 곁말**(「실리지 않음」·「서버까지 가지 않음」)로 보인다. 280 폭에서 한 줄에 노드 넷 이상을 나란히 두지 마라 — 세로로 쌓는다. 세로가 길어지면 시나리오로 나눠 한 시나리오에 보이는 노드를 줄인다.
- **칸 줄 그림**(헤더 줄, 표현 헤더, 미디어 타입, `Cache-Control` 지시어, `Set-Cookie` 속성): 헤더 줄을 이름·값·매개변수·속성마다 빈틈없이 이은 노드 줄로 그린다(선례 `HttpMessagePartsDiagram`·`TcpHeaderDiagram`). 280 폭에 한 줄로 들지 않으면 두 줄로 나누거나 세로로 세운다(나눈 까닭은 곁말이 아니라 배치로).
  메시지는 시작줄·헤더 줄·빈 줄·본문을 위에서 아래로 쌓은 노드로 그리고, 요청과 응답을 다른 그룹 박스로 나눈다.
- **색**: 노드는 모두 회색(`stroke-disabled`, 선례와 같은 클래스). 도식 전용 두 색(`diagram-managed`·`diagram-resource`)은 AWS 계층의 뜻이라 쓰지 않는다. 초록·빨강·주황, 16진 색, 이모지, O/X, 자물쇠·쿠키·시계 그림도 쓰지 않는다(ADR-036).
  강조는 opacity로만 한다 — 선택 밖 노드 `0.25`, 그룹 박스는 흐려지지 않는다. 나쁜 상태(거절·실리지 않음·지워짐·빼앗김)는 색이 아니라 곁말과 흐림·끊긴 경로로 보인다(UI_GUIDE 「수량과 상태를 바꾸는 도식」).
- **두 배치**: 세로형(`viewBox` 폭 280)과 가로형(폭 440)을 함께 만든다. 가로형은 `useWideDiagram()`이 `true`일 때 쓴다. `nodes`·`wideNodes`·경로·`wideGroups`·`wideNotes`를 **한 줄에 하나씩 글자 그대로** 적는다 —
  반복문이나 계산으로 만들지 마라(교차 검사기가 글자로 읽는다). 노드 id·경로 id·시나리오·문구는 두 배치가 함께 쓰고, 고른 시나리오는 배치가 바뀌어도 유지된다.
- **경로**: 직교(M/H/V)만, 노드 변에서 시작하고 끝나며, 다른 노드 상자 안을 지나지 않는다. 늘 보이는 연결선도 같은 경로 선언 꼴(`'id': 'M…'`)로 적는다.
  화살표 마커는 선례와 같고 마커 id는 `useId`로 만든다. 그룹 라벨 영역을 지나는 선분이 없어야 한다. 노드에 닿지 않는 경로(끊긴 경로)가 필요하면 선례(`PacketLossDiagram`)가 그것을 어떻게 적고 시험하는지 따른다.
  `phases/38-service-diagrams/tools/check-path-crossings.mjs`는 `*Diagram.tsx`의 `const nodes = [`·`const wideNodes = [` 블록에서 `{ id: '…', x: N, y: N, width: N` 순서를, 경로 객체에서 `'id': 'M…'`를 정규식으로 읽는다. 이 형식을 지켜라.
- **물음형 제목**(ADR-038): 그림이 답하는 것 하나를 학습자의 말로. step 문서의 예는 바꿔도 된다.
- **시나리오**: step 문서에 적힌 시나리오를 둔다. 「정지 그림」은 `scenarios` 없이 `idleCaption`이 캡션 노릇을 한다. 시나리오가 있는 도식은 `전체`(아무것도 고르지 않음)에서 노드가 모두 선명하다.
  두 시나리오의 「선명한 노드 + 보이는 경로 + 보이는 곁말」이 같으면 그 시나리오는 아무것도 가르지 못한다 — 다르게 설계한다. 캡션은 20자를 넘는다(`visuals.test.ts`).
  시나리오마다 다른 결과 노드는 다른 id를 다른 자리에 둔다 — 같은 자리에 겹쳐 두고 opacity로 가리지 마라.
- **금지**: SVG 두 개를 그려 놓고 CSS로 하나를 숨기지 마라. 기준 폭 문자열(`'(min-width: 768px)'`)을 도식 파일에 쓰지 마라(ADR-047). 흐르는 점·자동 재생·움직이는 패킷·깜박이는 표시 같은 애니메이션 금지.
  공용 컴포넌트(`DiagramFrame.tsx`·`ComparisonTableFigure.tsx`·`ConceptList.tsx`·`useWideDiagram.ts`)와 교차 검사기, `src/lib/svg-bounds.ts`를 고치지 마라.
- **registry**: `src/components/diagrams/registry.ts`의 `diagramsByConceptId`에 `'<개념 id>': <이름>Diagram` 한 줄씩. import는 기존 정렬(모듈 경로 알파벳순)을 따른다.
  키는 **`'http-messages.server-error-5xx'` 줄 바로 뒤·`'network-devices.device-layers'` 줄 앞**에 개념 순서대로(`http-headers.*` 다음에 `http-cache.*`, 그다음 `http-cookie.*`) 끼운다. 기존 줄의 차례는 바꾸지 않는다.
- **주제의 시각 요소 파일**: 주제의 첫 개념을 넣는 step(`http-headers`는 step 1, `http-cache`는 step 7, `http-cookie`는 step 13)이
  `src/data/network/visuals/<주제 id>.json`(`{ "diagrams": {}, "tables": {}, "glossary": [] }` 꼴)을 만들고 `src/data/network/index.ts`에 import와 `visualsByTopicId` 항목을 넣는다.
  import 이름은 `httpHeadersVisuals`·`httpCacheVisuals`·`httpCookieVisuals`이고, import 줄은 기존 정렬(경로 알파벳순)대로 — `http-basics.json` · `http-cache.json` · `http-cookie.json` · `http-headers.json` · `http-messages.json` 차례가 되게 끼운다
  (step 1은 `http-headers.json`을 `http-basics.json` 뒤·`http-messages.json` 앞에, step 7은 `http-cache.json`을 `http-basics.json` 뒤·`http-headers.json` 앞에, step 13은 `http-cookie.json`을 `http-cache.json` 뒤·`http-headers.json` 앞에).
  `visualsByTopicId` 항목은 `'http-headers'`를 **`'http-messages'` 항목 바로 뒤**에, `'http-cache'`를 **`'http-headers'` 바로 뒤**에, `'http-cookie'`를 **`'http-cache'` 바로 뒤**(= `'network-devices'` 앞)에 둔다. 비교표는 이 phase에서 만들지 않는다.

### 도식 테스트 — 도식마다 먼저 쓰고 실패를 확인한 뒤 구현한다

`<이름>Diagram.test.tsx` — 선례와 같은 관문을 건다. 세로형은 `matchMedia` 없이, 가로형은 `describe('가로형 (768px 이상)', …)` 안에서만 `vi.stubGlobal('matchMedia', …)`.

1. 물음형 제목이 시나리오 버튼보다(정지 그림이면 SVG보다) 앞에 보인다(헤딩이 아니다).
2. 처음(`전체`)에는 노드가 모두 선명하다. 시나리오에만 쓰이는 경로는 보이지 않는다(늘 보이는 연결선은 보인다).
3. 시나리오마다 선명한 노드 집합, 보이는 경로, 보이는 곁말, 캡션이 JSON·step 문서의 설계와 같다. 선택 밖 노드는 opacity `0.25`, 그룹 박스는 흐려지지 않는다.
4. 모든 `rect`가 `boxesOutsideViewBox`로 `viewBox` 안이고, 노드 라벨이 `estimateTextWidth(라벨, 10) + 12 <= 노드 폭`이다. 곁말·그룹 라벨은 `estimateTextWidth(문구, 9)`로 잰 가로 범위가 `viewBox` 안이다.
5. 경로의 끝점이 노드 변 위에 있고(끊긴 경로는 선례의 예외 방식대로), 어떤 선분도 다른 노드 상자 안과 그룹 라벨 영역을 지나지 않는다.
6. **그 도식의 요점** — step 문서에 도식마다 적힌 「요점 테스트」.
7. 두 번 렌더해도 화살표 마커 id가 겹치지 않는다. JSON의 시나리오 id 집합과 컴포넌트의 것이 같고, 문구를 JSON에서 읽는다.
8. `ConceptList`에 앵커 개념을 주면 본문 뒤에 이 도식이 온다.
9. 가로형: `viewBox` 폭 440, 래퍼에 `w-full`이 있고 `max-w-[380px]`·`-mx-4`가 없다. 노드·그룹 id 집합과 경로 id 합집합이 세로형과 같고, 3~6번을 가로형에서도 통과한다. 폭이 바뀌어도 고른 시나리오와 캡션이 유지된다.

정지 그림은 시나리오에 관한 항목(2의 경로 부분, 3, 7의 시나리오 id, 9의 선택 유지)을 「캡션이 `idleCaption`이고 버튼이 없다」로 바꿔 건다.

## 파일 형식

- `topics.json`: 주제 객체는 2칸 들여쓰기, `concepts` 배열의 개념은 **한 줄에 하나**(6칸 들여쓰기 + `JSON.stringify(concept)`). 개념 키 순서는 `id`, `parentId`(있을 때), `name`, `summary`, `paragraphs`.
  주제 키 순서는 `id`, `title`, `importance`, `sourcePages`, `concepts`(기존 주제와 같게). 주제 객체 사이는 기존 꼴대로 `  }` 줄, `,` 줄, `  {` 줄로 잇는다(끼우기 전에 기존 꼴을 눈으로 본다).
  앞 step이 쓴 줄과 다른 주제의 줄은 글자 하나도 바꾸지 않고, 자기 개념을 그 주제의 `concepts` 끝에 덧붙인다.
  **새 주제는 「세 주제와 개념 24개」의 자리에 끼운다** — 끼운 자리의 앞뒤 쉼표와 줄바꿈이 기존 꼴과 같은지 본다.
- `questions.json`: `[` 다음 줄부터 **한 줄에 문항 하나**, 마지막 줄 뒤에 `]`. 키 순서 — 4지선다 `id`, `topicId`, `conceptId`, `format`, `prompt`, `choices`, `answerIndex`, `explanation` /
  예/아니요 `id`, `topicId`, `conceptId`, `format`, `prompt`, `answer`, `explanation`. 기존 줄은 바꾸지 않고 끝에 덧붙인다.
- 파일 끝 줄바꿈 하나. 스크립트로 쓸 때 CRLF로 바꾸지 않는다. JSON 문자열 안의 백슬래시와 큰따옴표(ETag 값 `"v1"`)는 JSON 이스케이프로 적고, 화면에 원하는 글자로 보이는지 테스트나 `node -e`로 확인한다.
- 이 저장소의 TDD 훅은 테스트 파일 없이 새 `.js`·`.ts` 파일을 쓰지 못하게 막는다. 데이터를 고치는 일회용 스크립트가 필요하면 저장소 밖(임시 디렉터리)에 `.cjs`로 두거나 `node -e`를 쓴다.

## 개념을 넣는 step(출처 step 0·6·12를 뺀 모든 step)의 공통 — 읽어야 할 파일

step 문서의 「읽어야 할 파일」은 이 목록에 그 step만의 것을 더한다.

- **이 문서(`phases/86-network-headers-cache-cookie/guide.md`) 전체** — **이 문서를 따른다**
- `phases/86-network-headers-cache-cookie/index.json`의 그 주제 출처 step `summary`와 같은 주제 앞 step들의 `summary`
- **`docs/WRITING_GUIDE.md` 전체**
- `docs/ADR.md`의 **ADR-056**, **ADR-055**, **ADR-059**, **ADR-054**, **ADR-030**, **ADR-026**·**ADR-027**, **ADR-041**, **ADR-044**, **ADR-046**, **ADR-036**·**ADR-037**·**ADR-038**, **ADR-047**·**ADR-048**, **ADR-009**
- `docs/UI_GUIDE.md`의 「도식 전용 색상」과 「도식」 절 전체
- `docs/source/network/CLAUDE.md`, `docs/source/network/lecture-outline.md`의 그 주제 절(Ch5-6과 Ch5-10, Ch5-8 또는 Ch5-9)과 수정 이력 **L17·L21·L22·L23·L24**(그 주제에 걸린 것)·출처 step이 더한 **L61~**, `docs/source/network/interview-facts.md`의 그 주제의 Q와 수정 이력 **I6·I14·I15**(걸린 것),
  `docs/source/network/standards.md`(그 주제 출처 step이 더한 「(phase 86 step N)」 줄과 항목, RFC 9110·9111·6265 항목)
- `src/data/CLAUDE.md`, `src/components/diagrams/CLAUDE.md`
- `src/data/network/topics.json` — **그 주제의 앞 개념 열**과 step 문서가 「뜻을 맞춘다」고 적은 앞 phase의 개념(특히 `http-messages.http-message`·`redirection-3xx`, `http-basics.stateless`, `network-devices.proxy-server`)
- `src/data/network/questions.json`, `src/data/network/index.ts`, `src/data/network/data.test.ts`, `src/data/network/visuals.test.ts`, `src/data/index.test.ts`의 예/아니요 불변식, `src/components/diagrams/networkDiagramCoverage.test.ts`
- `src/data/network/visuals/<그 주제>.json`(있으면), `src/components/diagrams/registry.ts`, `src/types/visuals.ts`, `src/components/diagrams/DiagramFrame.tsx`(고치지 마라), `src/hooks/useWideDiagram.ts`, `src/lib/svg-bounds.ts`
- step 문서가 적은 도식 선례와 그 테스트
- 강의 원문은 `docs/source/network/raw/lecture.md`의 그 쪽(그림의 내용을 확인할 때만 — 문장을 옮기지 않는다)

## 개념을 넣는 step의 공통 AC와 검증

```bash
npm run build
npm run lint
npm test
node phases/38-service-diagrams/tools/check-path-crossings.mjs
node scripts/check-verbatim.mjs --subject network
node -e "const q=require('./src/data/network/questions.json');const yn=q.filter(x=>x.format==='yes-no');const ch=q.filter(x=>x.format==='choice');const pos=[0,1,2,3].map(i=>ch.filter(x=>x.answerIndex===i).length);console.log('문항',q.length,'마지막',q[q.length-1].id,'정답 위치',pos.join('/'),'예',yn.filter(x=>x.answer).length,'아니요',yn.filter(x=>!x.answer).length)"
git status --porcelain
```

- `check-verbatim`은 「전사 이상 없음」이고 **「원본 2개」를 대조했다고 나와야 한다**(`raw/`가 없으면 「건너뜀」으로 통과하므로 그때는 blocked로 멈춘다). 세 주제는 강의 주제라 강의 문장과 겹칠 수 있다 — 대조 결과를 summary에 적는다.
  균형은 위 「문항」 9항, 교차 검사기는 「교차 없음」이고 노드·경로 수가 이 step이 더한 만큼 늘어야 한다(phase 86 시작 때 세로·가로 모두 노드 3363개·경로 2315개. 앞 step이 끝났을 때의 수는 그 step summary에 있다). **검사기를 고쳐서 통과시키지 마라.**
- **바뀌지 않아야 하는 것을 기계로 확인한다** — `git show HEAD:src/data/network/topics.json`·`questions.json`과 `visuals/*.json`을 지금 파일과 node로 읽어, 기존 주제 객체·기존 개념·기존 문항·기존 도식 문구가 통째로 같은지 본다.
  새 주제를 끼우므로 **주제 id의 차례**도 본다 — 기존 주제의 상대 차례가 그대로이고, 새 주제가 「세 주제와 개념 24개」의 자리에(만든 것까지만) 있어야 한다.
- **문항 글에 백틱이 없는지 본다** — `node -e`로 `n445` 이후 문항의 `prompt`·`choices`·`explanation`에 백틱이 없는지 센다(「문항」 7항).
- **글로 읽는다** — 그 주제의 개념을 처음부터 이 step의 개념까지 처음 배우는 사람의 눈으로 통독하고, 풀이 없이 처음 나오는 낱말을 세어 본다(도식 문구 포함). 진행 안내 문장이 없는지도 본다. 불변식과 테스트는 이런 결함을 잡지 못한다.
  요청·응답의 차례는 출처의 절·강의 그림과 하나씩 대조하고, 헤더 줄은 글자마다 다시 짚어 본다(이름의 대소문자·`:`·`;`·`,`·따옴표). **강의·면접·공식 문서 문장을 옮기지 않았는지** 자기가 쓴 문장을 출처와 나란히 놓고 본다.
  브라우저 화면 실측은 하지 않는다(「배경」의 시간 제한 — phase 끝에 메인 세션이 한다).
- 이모지·O/X·빨강·초록·주황·도식 전용 두 색·16진 색·애니메이션·기준 폭 문자열이 새 파일에 없는지 `grep`으로 본다.
- 바뀐 파일은 `src/data/network/topics.json`·`questions.json`·`visuals/<주제>.json`(과 주제를 만드는 step은 `src/data/network/index.ts`), 새 도식 컴포넌트·테스트,
  `src/components/diagrams/registry.ts`, (더했다면) `docs/source/network/standards.md`, phase 메타데이터뿐이어야 한다.

**검증 절차의 끝 — `phases/86-network-headers-cache-cookie/index.json`의 그 step을 갱신한다.**
- 성공 → 아래 「summary에 적을 것」.
- 3회 실패 → `"status": "error"`, `"error_message"`에 구체적 내용.
- `check-verbatim`이 원본을 찾지 못해 「건너뜀」으로 끝나면 → `"status": "blocked"`, `"blocked_reason"`에 사유를 적고 멈춘다.

**summary에 적을 것**(사용자가 이것을 읽고 판단한다): 개념마다 id와 **새 요약문 전문**, 문항마다 id·개념·형식·고른 방식·**문제문 전문**·정답, 균형 줄(예/아니요·정답 위치),
도식마다 이름·두 배치의 `viewBox`·시나리오별 선명한 노드·경로·곁말과 캡션 요지·물음형 제목·요점 테스트, 설계 의도와 달라진 점과 이유, `standards.md`에 더한 사실,
`check-verbatim` 결과 줄, 교차 검사 결과 줄, 새 테스트 수와 전체 테스트 수, 앞 개념에 고칠 것(없으면 「없음」), 걸린 시간의 어림.

## 출처 step(0·6·12)의 공통

- **읽어야 할 파일**: 이 문서의 「배경」·그 주제의 개념 표·「예시 값」·「출처」, `docs/source/network/CLAUDE.md`(**이 규칙을 따른다**), `docs/source/network/standards.md`(머리의 규칙과 기존 항목의 형식 — 특히 RFC 9110·9111·6265·MDN 「Set-Cookie」 항목, phase 85의 「(phase 85 step N)」 항목이 판을 어떻게 적었는지 — **있는 사실을 다시 찾지 않는다**),
  `docs/source/network/lecture-outline.md`의 그 주제 절과 수정 이력 L17·L21~L24(마지막 번호 L60 — 새 것은 **L61**부터, 앞 출처 step이 더했으면 그 다음), `docs/source/network/raw/lecture.md`의 그 쪽(그림의 내용 — 문장을 옮기지 않는다),
  `docs/source/network/interview-facts.md`의 그 주제의 Q와 I6·I14·I15, `docs/ADR.md`의 **ADR-059**·**ADR-009**, step 문서가 적은 앞 phase 개념(뜻을 맞춘다).
- **`standards.md`에 더하는 꼴**: 기존 항목의 형식을 따른다 — `## (phase 86 step N) <출처 이름> — <문서 제목들>`, URL 한 줄씩, **판** 한 줄, 직접 쓴 사실 한 줄씩 끝에 `— 절 번호`, 「쓰인 곳」(**쓰일 개념 id**).
  같은 문서의 기존 항목이 있으면 새 항목을 만들지 말고 그 항목에 「(phase 86 step N)」을 붙인 줄로 더한다. 항목마다 **한국어 이름** 줄(영문 → 한국어, 고른 까닭)을 둔다.
  머리의 「확인한 날」 문단들 끝에 「(phase 86 step N)」이 붙은 줄과 항목이 무엇인지 한 문장을 더한다.
- **`exam-notes.md`는 고치지 않는다** — 세 주제에 기출이 없다(「배경」).
- **강의 수정 이력**: 강의의 그 주제 쪽 주장 가운데 표준과 다른데 L17·L21~L24가 아직 다루지 않은 것을 찾으면 `lecture-outline.md` 「수정 이력」 끝에 다음 L 번호로 더하고, 그 강의 절의 정리 줄에 `⚠ L…`를 붙인다(기존 L 항목의 형식 — 강의·표준·근거·처리). 기존 L 항목은 고치지 않는다.
- **summary**: 그 step이 맡은 개념마다 한 줄씩 — **무엇을 쓸 수 있는지(문서·판·절), 무엇을 쓰지 않는지, 한국어 이름**. step 문서의 확인 표 항목마다 결과(확인함/못 찾음)와 근거 문서·판. 못 찾은 것은 무엇을 어디서 찾아봤는지.
  끝에 「사용자 확인」 칸을 둔다 — 사용자가 정해야 할 것(허용 출처를 넓혀야 하는 일 등)이 있으면 적고, 없으면 「없음」.
- **AC**: `npm test`, `git status --porcelain`, `git diff --stat`. `npm test`는 코드를 고치지 않았으므로 그대로 통과해야 한다.
- **검증 절차**: AC를 실행한다 → 바뀐 파일이 `docs/source/network/standards.md`(·`lecture-outline.md`의 수정 이력과 ⚠ 표시)와 phase 메타데이터뿐인지 본다(내려받은 문서는 저장소 밖) → 더한 사실마다 URL을 실제로 열어 확인했는지, 판을 적었는지, 문장이 원문을 옮기지 않았는지 다시 본다(표준의 정의 문장을 번역해 옮기는 것도 전사다) →
  `phases/86-network-headers-cache-cookie/index.json`의 그 step을 갱신한다(성공 → summary / 3회 실패 → `"status": "error"`·`"error_message"` / 인터넷 연결이 없어 문서를 열 수 없는 등 확인 자체가 불가능하면 → `"status": "blocked"`·`"blocked_reason"` — 확인하지 못한 사실을 지어서 적지 마라).
- **금지**: `src/`의 데이터·코드·테스트를 고치지 마라(이 step은 출처만 확인한다). 확인하지 못한 사실을 standards.md에 적지 마라. 허용 목록 밖의 문서를 근거로 쓰지 마라(ADR-059 — 꼭 필요한 곳이 목록에 없으면 「사용자 확인」에).
  공식 문서의 문장을 옮기지 마라. 기존 항목의 줄을 고치거나 지우지 마라(더할 것은 「(phase 86 step N)」 줄로). 다른 출처 step이 맡은 개념을 정리하지 마라.
  `interview-facts.md`·`exam-notes.md`·`docs/source/network/CLAUDE.md`·`topic-map.md`를 고치지 마라(이 phase는 새 출처를 더하지 않고, 기출이 없다). `lecture-outline.md`는 수정 이력에 새 L 항목을 더하고 정리 줄에 ⚠ 표시를 붙이는 것만 된다.
  **이 step이 정리하는 범위는 위 「배경」의 면접이 묻는 것과 개념 표의 「다룰 것」까지다** — 표준 문서에 있다고 「배경」이 끌어오지 않기로 한 것을 정리하지 않는다.

## 모든 step의 공통 금지

- **출처 문서에 없는 사실을 쓰거나 그리지 마라.** 이유: 원본에 없는 내용을 지어내지 않는 것이 이 저장소의 규칙이다(루트 CLAUDE.md, ADR-036). 필요하면 확인해서 `standards.md`에 먼저 더한다.
  헤더의 뜻·지시어와 속성의 규칙·캐시와 브라우저의 동작도 사실이다 — 출처가 보이는 것이 아니면 지어서 보이지 마라.
- **강의·면접·공식 문서의 문장을 옮기지 마라.** 이유: ADR-009. `check-verbatim --subject network`는 강의·면접만 대조하는 하한선일 뿐이다.
- **수정 이력에 걸린 강의·면접의 주장을 그대로 가르치지 마라.** 이유: 틀린 사실을 학습자가 외우게 된다(ADR-055). 특히 「`Connection: keep-alive`가 있어야 연결이 유지된다」(L17·I15), `Content-Encoding: UTF-8`(L21), 「304는 캐시로 리다이렉트하라는 뜻」(L22·I6),
  「HttpOnly가 XSS 공격을 막는다」·`HTTPOnly` 표기(L23), `Domain=/`(L24), 「Etag」 표기(I14), 그리고 출처 step이 더한 L61~.
- **불변식 테스트·커버리지 테스트를 고치거나 예외를 더하지 마라.** 이유: 테스트가 실패하면 데이터를 고치거나 도식을 그린다(ADR-026·ADR-056). 진행 안내 가드 테스트도 마찬가지다 — 걸리면 문장을 고친다.
  `data.test.ts`의 주제 지도 표는 이미 세 주제의 회차를 갖고 있다 — 고칠 일이 없다.
- **자기 step의 개념이 아닌 개념을 만들거나, 앞 step이 쓴 글·문항·도식을 고치지 마라.** 이유: 범위가 겹치면 사용자가 무엇이 어디서 바뀌었는지 따라갈 수 없다.
  앞 개념에 고칠 것을 찾으면 고치지 말고 summary에 적는다.
- AWS·Azure 데이터와 앞 phase의 서른아홉 주제(`network-basics`·`protocols-encapsulation`·`transmission-media`·`network-topology`·`ethernet`·`hub-switch-vlan`·`wireless-lan`·`ip-protocol`·`arp`·`icmp`·`ip-addressing`·`ip-address-types`·`routing`·`ports`·`tcp-udp`·`tcp-connection`·`tcp-retransmission`·`tcp-flow-congestion`·`dns`·
  `app-protocols-mail-file`·`app-protocols-mgmt-security`·`uri-web-server`·`http-basics`·`http-messages`·`network-devices`·`network-security`·`cloud-sdn`·`diagnostic-commands`·`linux-filesystem`·`linux-permissions`·`linux-shell`·`linux-process-boot`·`linux-accounts`·`linux-servers`·`windows-ad`·`windows-server-roles`·`windows-hyperv`·`windows-admin-tools`·`raid-storage`)를 고치지 마라. 기존 테스트를 깨뜨리지 마라.
- **`docs/source/network/topic-map.md`·`CLAUDE.md`·`interview-facts.md`·`exam-notes.md`를 고치지 마라.** 이유: 이 phase는 새 출처를 더하지 않고 기출이 없다. `lecture-outline.md`는 출처 step이 수정 이력에 새 L 항목을 더할 때만 고친다.
- **브라우저 실측을 하지 마라.** 이유: step 시간 제한(「배경」). 화면 확인은 phase 끝에 한꺼번에 한다.
