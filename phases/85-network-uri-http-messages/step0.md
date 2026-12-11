# Step 0: uri-web-sources

## 배경

phase 85는 네트워크 과목의 강의 주제 셋 — `uri-web-server`(URI와 웹 서버)·`http-basics`(HTTP의 특성과 버전)·`http-messages`(HTTP 메시지·메서드·상태 코드) — 을 만든다. 전체 계획과 결정은 `phases/85-network-uri-http-messages/guide.md`에 있다.
step 1~5가 `uri-web-server`의 개념 9개(URI, URL과 URN, URL의 구조, 호스트와 포트, 경로와 쿼리, 프래그먼트, 웹 서버, WAS, 웹 서버와 WAS를 나눈 구성)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다. 뒤 step은 이 step이 남긴 기록과 summary를 보고 무엇을 쓰고 무엇을 쓰지 않을지 정한다.

강의(Ch5-2 p352–p372, Ch5-3 p373–p392)가 범위와 순서를 정하고, 설명은 RFC·IANA·MDN으로 채운다. 강의 수정 이력 L16(`mailto:`의 `//`, 쿼리의 꼴)이 이미 있고, RFC 3986·RFC 6068·MDN 「What is a URL?」 항목이 `standards.md`에 이미 있다.
**이 주제의 기출은 없다**(0/11회) — 그래서 이 step은 `exam-notes.md`에 문단을 두지 않는다. 면접 Q34(트래픽이 몰릴 때의 웹 서버 구성)가 `web-was-separation`에 닿는다.

## 읽어야 할 파일

- guide.md 「출처 step(0·6·11)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 25개」의 `uri-web-server` 표, 「예시 값」, 「출처」
- `docs/source/network/standards.md`의 기존 항목 — RFC 6068, RFC 3986, MDN 「What is a URL?」, RFC 9110(§4 URI 관련 줄이 있는지), 「(phase 73) 문서용 주소와 이름」(RFC 2606), Apache HTTP Server·IIS 항목(phase 79·81 — 웹 서버가 무엇을 하는지 줄이 있는지). **있는 사실을 다시 찾지 않는다**
- `docs/source/network/lecture-outline.md`의 「Ch5-2 자원과 자원의 식별」·「Ch5-3 웹 서버와 웹 어플리케이션 서버」 절과 수정 이력 L16, `docs/source/network/raw/lecture.md`의 p352–p392(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q34
- `src/data/network/topics.json`의 `network-basics.client-server`, `ports.well-known-ports`, `network-devices.proxy-server`·`l7-switch`(URL 경로 풀이), `windows-server-roles.iis-home-directory`(URL 풀이), `linux-servers.httpd-conf` — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 3986(§1.1·§1.1.3·§1.2·§3·§3.1~§3.5), RFC 8141(URN), RFC 9110(§4 Identifiers in HTTP — §4.2.1·§4.2.2·§4.2.4·§4.2.5, §7.1 요청 대상, §3.7 중개자), IANA URI Schemes 레지스트리, MDN 「What is a URL?」(기존)·「What is a web server?」·Glossary(Static/Dynamic 같은 낱말이 있으면).
**판을 적는다** — RFC는 번호·상태·Updated by·Obsoleted by, MDN은 문서 제목과 확인한 날, IANA는 마지막 갱신일. 응답이 느리면 `curl -4`로 다시 받는다.
**한국어 이름**: 개념마다 학습자에게 보일 한국어 이름(자원·식별자·스킴·authority·호스트·포트·사용자 정보·경로·쿼리·프래그먼트·정적 자원·동적 자원·웹 서버·웹 애플리케이션 서버)을 정하고 고른 까닭을 적는다 — 강의가 쓴 이름을 먼저 본다.

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `uri` | **자원**이 무엇인가(RFC 3986 §1.1의 「resource」 — 넓은 뜻, 강의 p354–p355의 파일·이미지·JSON과 맞는지), **URI**의 정의(자원을 가리키는 문자열 — 문서의 말), 이름의 세 낱말 Uniform·Resource·Identifier가 각각 무엇을 뜻하는지(§1.1), URI는 스킴 이름으로 시작하고 `:` 뒤의 꼴은 스킴마다 정해진다는 것(§3·§3.1), 웹 주소가 아닌 URI의 예(`mailto:` — 기존 RFC 6068·L16 줄) | RFC 3986 §1.1·§3, 기존 RFC 3986·6068 항목 |
| b | `url-urn` | **URL**과 **URN**의 뜻(§1.1.3 — 「위치로 가리킨다」·「이름으로 가리킨다, 자원이 사라져도 남는다」의 근거 문장), 한 URI가 둘 다일 수 있다는 것과 「URI」 하나로 부르기를 권한다는 것(§1.1.3 — 말의 세기), URN의 문법 `urn:<네임스페이스>:<이름>`(RFC 8141 §2), 본문 예로 쓸 수 있는 **실제 URN 하나**(예: RFC 문서를 가리키는 `urn:ietf:rfc:3986` — RFC 2648 등 허용한 출처에 그 꼴이 있을 때만, ISBN처럼 실제 책을 가리키는 번호를 예시 값으로 지어내지 않는다). 강의 p357–p360의 「URI는 URL과 URN으로 나눌 수 있다」가 표준과 어긋나면 새 L 항목 | RFC 3986 §1.1.3, RFC 8141, RFC 2648 |
| c | `url-structure` | URI의 다섯 부분과 구분 기호(§3 — scheme ":" hier-part ["?" query] ["#" fragment], hier-part의 `//` authority), 늘 있는 부분과 빠질 수 있는 부분(스킴과 경로는 늘 있고 경로는 빌 수 있는지 — 문서의 말), **스킴**의 뜻·대소문자(§3.1), IANA URI Schemes 레지스트리가 무엇을 모으는지(레지스트리 이름·갱신일, 강의 p362), `//`가 authority가 있을 때만 붙는다는 것(L16 — 기존 줄), `http`·`https` 스킴의 기본 포트(RFC 9110 §4.2.1·§4.2.2 — 기존 줄이 있으면 다시 찾지 않는다), 스킴과 프로토콜의 관계(스킴 이름이 곧 프로토콜이라고 단정할 수 있는지 — 문서의 말만) | RFC 3986 §3·§3.1, IANA URI Schemes, RFC 9110 §4.2 |
| d | `url-authority` | **authority**의 꼴 `[userinfo "@"] host [":" port]`와 끝나는 곳(§3.2), **호스트**(도메인 이름·IPv4·대괄호로 감싼 IPv6 — §3.2.2), **포트**(생략·비어 있음과 기본 포트 — §3.2.3), **사용자 정보**: 강의 p363의 「사용자 이름으로 인증할 수 있다(생략 가능)」와 p367의 `https://john.doe@…` 예를 RFC 9110 §4.2.4(`http`·`https` URI의 userinfo를 쓰지 않도록 한 절 — 말의 세기와 까닭)와 견준다 — 다르면 **새 L 항목**(처리: `http`·`https`에서는 쓰지 않는다고 한정해 쓴다). RFC 3986 §3.2.1이 `user:password` 꼴을 무엇이라 하는지(근거가 있을 때만 한 줄) | RFC 3986 §3.2·§3.2.1~§3.2.3, RFC 9110 §4.2.4 |
| e | `url-path-query` | **경로**(§3.3 — `/`로 나눈 층, authority가 있으면 `/`로 시작하거나 비어 있다), 경로가 서버의 파일 위치와 같을 필요가 없다는 근거가 있는지(§1.2.3 등 — 없으면 쓰지 않는다), **쿼리**(§3.4 — `?` 뒤부터 `#` 앞까지, 경로와 함께 자원을 가리키는 데 쓰는 층이 없는 정보), 쿼리의 `이름=값`·`&`가 관례라는 것(L16 — 기존 MDN 줄), 쿼리가 다르면 다른 URI인가(§3.4·§6 비교 — 문서의 말만) | RFC 3986 §1.2.3·§3.3·§3.4·§6, 기존 MDN 「What is a URL?」 |
| f | `url-fragment` | **프래그먼트**(§3.5 — `#` 뒤, 주된 자원 안의 부분을 가리킨다), 프래그먼트는 역참조(요청) 전에 떼어 내 클라이언트 쪽에서만 쓴다는 것(§3.5), HTTP 요청의 요청 대상에 프래그먼트가 들어가지 않는다는 것(RFC 9110 §7.1 등 — 절 번호를 적는다), 프래그먼트의 뜻이 받은 자원의 미디어 타입에 따라 정해진다는 것(§3.5), HTML 문서에서 무엇을 가리키는지(MDN — 근거가 있을 때만 한 줄) | RFC 3986 §3.5, RFC 9110 §4.2.5·§7.1, MDN |
| g | `web-server` | **웹 서버**가 무엇인가(MDN 「What is a web server?」 — 하드웨어 쪽과 소프트웨어 쪽, HTTP 요청을 받아 파일을 찾아 돌려준다), **정적 자원**과 **동적 자원**의 구분이 허용한 출처에 있는가(MDN의 static/dynamic web server 설명 등 — 있으면 문서·절, 없으면 「강의 p377–p382의 구분으로 쓴다」), 강의 p383의 예(Apache HTTP Server·NGINX·Microsoft IIS)가 웹 서버라는 근거 — Apache·IIS는 기존 항목(phase 79·81)에 있으면 다시 찾지 않는다, NGINX는 허용한 출처가 아니므로 강의의 이름으로만 쓴다고 적는다 | MDN 「What is a web server?」, 기존 Apache·IIS 항목 |
| h | `was` | **WAS**(Web Application Server, 웹 애플리케이션 서버)라는 이름과 정의가 허용한 출처에 있는가(MDN·RFC — 없으면 「강의 p383–p384의 이름과 정의로 쓴다」고 적는다), 「동적 자원을 만들어 응답한다」·「데이터베이스를 쓰는 일이 많다」(p380–p382)의 근거, 강의 p384의 예(Apache Tomcat·JBoss·IBM WebSphere)는 허용한 출처가 아니므로 강의의 이름으로만 쓴다고 적는다. MDN이 「application server」를 말하면 그 뜻이 강의와 맞는지 | MDN 「What is a web server?」·Glossary, 강의 p380–p387 |
| i | `web-was-separation` | 웹 서버를 앞에, WAS를 뒤에 두고 정적 요청은 웹 서버가, 동적 요청은 WAS가 맡는 구성(p388–p389)의 근거 — 웹 서버가 클라이언트 대신 뒤 서버에 요청을 넘기는 일이 RFC 9110 §3.7의 「게이트웨이(역방향 프록시)」와 같은지(기존 `network-devices.proxy-server`의 근거 줄을 먼저 본다), 강의의 이점 셋(부하·보안·WAS를 늘리기 쉬움 — p390–p392)을 허용한 출처가 어디까지 말하는지(없으면 「강의의 주장으로 쓴다」, 보안은 「클라이언트가 WAS에 바로 닿지 않는다」 너머를 단정하지 않는다), 면접 Q34의 처리(로드 밸런서·오토 스케일링은 강의 범위 밖 — 기존 처리) | RFC 9110 §3.7, 기존 `network-devices.proxy-server`의 근거 |

빠진 것을 읽다가 찾으면 더한다. **URI의 ABNF 전체, 퍼센트 인코딩의 세부, 상대 참조의 해석, IRI, URN 네임스페이스 등록 절차, 웹 서버 설정 지시자는 확인하지 않는다**(guide.md 「배경」).
HTTP의 특성·메시지(step 6·11의 몫)를 정리하지 않는다 — 단, 읽다가 step 11이 쓸 「요청 대상에 경로와 쿼리가 들어간다」(RFC 9112 §3.2 origin-form)를 보면 그 줄은 적어 두고 「쓰일 곳」에 `http-messages.http-message`를 적는다.

### 2. `docs/source/network/standards.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 3986·6068·9110·MDN 「What is a URL?」은 기존 항목에 「(phase 85 step 0)」 줄로 더하고, 새 항목은 둘셋에 모은다(예: 「(phase 85 step 0) RFC 8141 — Uniform Resource Names (URNs)」, 「(phase 85 step 0) IANA — Uniform Resource Identifier (URI) Schemes」, 「(phase 85 step 0) MDN — What is a web server?」).
강의 Ch5-2·Ch5-3의 주장 가운데 L16이 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 **L56**부터 더하고 그 절의 정리 줄에 `⚠ L…`를 붙인다(없으면 더하지 않는다). 이 주제는 기출이 없으므로 `exam-notes.md`는 고치지 않는다.

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 강의 p363·p367의 「사용자 정보로 인증」과 `https://john.doe@…` — RFC 9110 §4.2.4가 `http`·`https`에서 userinfo를 쓰지 않도록 했다면 새 L 항목.
- 강의 p357의 「URI는 URL과 URN으로 나눌 수 있다」 — RFC 3986 §1.1.3의 말과 견준다(한 URI가 둘 다일 수 있다면 한정해 쓴다).

### 3. summary — 뒤 step이 이것을 보고 쓴다

`uri-web-server`의 개념 1~9마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- 자원·URI의 뜻과 근거, 세 낱말의 뜻, 본문에 쓸 URN 예(근거 문서)와 URL·URN 구분의 말의 세기.
- 다섯 부분과 구분 기호, 늘 있는 부분, 스킴의 뜻과 IANA 레지스트리, `http`·`https`의 기본 포트.
- authority의 꼴, 호스트·포트, 사용자 정보의 처리(새 L 번호가 있으면).
- 경로·쿼리·프래그먼트의 뜻, 쿼리가 다르면 다른 URI인지, 프래그먼트가 요청에 실리지 않는다는 근거 절.
- 웹 서버·정적/동적 자원·WAS의 근거(허용한 출처에 있는 것과 강의로만 쓰는 것을 갈라), 제품 이름을 어디까지 쓰는지, 나눈 구성과 역방향 프록시의 관계, 이점 셋을 어디까지 말하는지.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/85-network-uri-http-messages/index.json`의 step 0을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **HTTP의 특성·버전·메시지·메서드·상태 코드(step 6·11의 몫)를 정리하지 마라.** 이유: 범위가 겹치면 뒤 step이 무엇을 근거로 쓸지 흐려진다.
- **NGINX·Apache Tomcat·JBoss·IBM WebSphere의 문서를 열어 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다(guide.md 「출처」). 강의가 드는 이름으로만 쓴다.
- **위키백과에서 URI·URL·WAS의 정의를 가져오지 마라.** 이유: 허용한 출처가 아니다.
