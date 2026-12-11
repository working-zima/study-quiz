# Step 6: http-basics-sources

## 배경

phase 85는 네트워크 과목의 강의 주제 셋을 만든다. 전체 계획과 결정은 `phases/85-network-uri-http-messages/guide.md`에 있다. 주제 `uri-web-server`는 step 0~5가 만들었다.
step 7~10이 `http-basics`의 개념 6개(HTTP, 스테이트리스, 지속 연결, HTTP의 버전, HTTP/2, HTTP/3)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다.

강의(Ch5-4 p393–p412)가 범위와 순서를 정한다. 강의 수정 이력 L17(「비연결성」과 지속 연결)·L18(HTTP/2·HTTP/3 표기)과 면접 수정 이력 I15(`Connection: keep-alive`)가 이미 있고,
RFC 9110·9112·9113·9114·9000과 MDN 「An overview of HTTP」·「Connection management in HTTP/1.x」·「Connection」 항목이 `standards.md`에 이미 있다 — **있는 사실을 다시 찾지 않는다.**
기출은 하나다 — HTTP에 대한 설명으로 적절하지 않은 것이 「HTTP/3은 QUIC을 바탕으로 TCP 연결을 쓴다」([기출 2025-08-24 #15]). 시험이 맞는 말로 두는 보기 셋(응용 계층에서 동작한다, HTTP/2는 SPDY를 바탕으로 TCP 연결을 쓴다, HTTP 기본 포트 80·HTTPS 443)도 이 step이 판정한다.

## 읽어야 할 파일

- guide.md 「출처 step(0·6·11)의 공통」이 적은 파일 전부 — 특히 「배경」, 「세 주제와 개념 25개」의 `http-basics` 표, 「예시 값」, 「출처」
- `phases/85-network-uri-http-messages/index.json`의 step 0 `summary`(형식과 새 L 번호 — 이 step의 L은 그 다음)
- `docs/source/network/standards.md`의 기존 항목 — RFC 9110, RFC 9112(§9 연결·§9.3 지속 연결 줄), RFC 9113, RFC 9114(§3.1 줄), 「(phase 77 step 3) RFC 9000」, MDN 「An overview of HTTP」·「Connection management in HTTP/1.x」·「Connection」, RFC 6265·MDN 「Set-Cookie」(쿠키 한 줄이 필요한 만큼)
- `docs/source/network/lecture-outline.md`의 「Ch5-4 HTTP의 특성」 절과 수정 이력 L17·L18, `docs/source/network/raw/lecture.md`의 p393–p412(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q26·Q34·Q36과 I15
- `docs/source/network/exam-notes.md`의 E28(HTTPS와 UDP 443 — phase 77)과 그 뒤 형식
- `src/data/network/topics.json`의 `tcp-udp.transport-choice`(HTTP/3·QUIC), `app-protocols-mgmt-security.https`, `tcp-connection.three-way-handshake`, `tcp-flow-congestion.slow-start`, `linux-servers.apache-keepalive` — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 9110(§1·§3 용어 — 클라이언트·서버·요청·응답·중개자 §3.7, §3.3? 연결·§7.6.1 Connection, §8.3 미디어 타입, §4.2.1·§4.2.2 기본 포트), RFC 9112(§9.3·§9.8), RFC 9113(§1·§2·§5 스트림·§5.1, Acknowledgments의 SPDY), RFC 7540(폐기된 앞 판 — SPDY 근거가 RFC 9113에 없을 때만, 역사로), RFC 9114(§1·§2·§3.1), RFC 9000(§2 스트림·손실 — 기존 항목에 없는 절만), RFC 1945(HTTP/1.0 — Informational, 역사로만), RFC 7838(`Alt-Svc` — 필요할 때만), RFC 7541(HPACK — 이름만),
MDN 「Evolution of HTTP」(HTTP/0.9~HTTP/3의 줄기), MDN 「An overview of HTTP」(기존 — 빠진 줄만), MDN 「HTTP Messages」(필요할 때만).
**판을 적는다.** 응답이 느리면 `curl -4`로 다시 받는다. **한국어 이름**: HTTP·요청·응답·클라이언트·서버·중개자(프록시·게이트웨이)·미디어 타입·스테이트리스·지속 연결·스트림·다중화·머리 막힘을 정하고 까닭을 적는다.

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `http` | **HTTP**의 정의와 이름 표기(Hypertext Transfer Protocol — RFC 9110 Abstract·§1, 기존 줄), 응용 계층 프로토콜이라는 근거(기출 보기 ① — 표준과 맞는지, `protocols-encapsulation.tcp-ip-model`과 맞는지), 요청-응답: 클라이언트가 요청을 보내고 서버가 응답한다(§3·§3.3 등 — 문서의 말), 서버끼리도 HTTP로 주고받을 수 있다는 근거(강의 p397 — 중개자 §3.7, 문서의 말만), 기본 포트 80·443(§4.2.1·§4.2.2 — 기출 보기 ③, 기존 줄이면 다시 찾지 않는다), 어떤 데이터든 나른다·본문의 종류를 미디어 타입으로 알린다(§8.3·§8.3.1 — `text/html`·`image/png`·`application/json` 꼴, 강의 p398–p399의 「미디어 독립적」이 표준의 어느 말과 맞는지). 강의 p395의 「특성 다섯」 가운데 비연결성은 L17 — 다시 판정하지 않는다 | RFC 9110 §1·§3·§3.7·§4.2·§8.3, MDN 「An overview of HTTP」 |
| b | `stateless` | **스테이트리스**의 정의(RFC 9110이 HTTP를 stateless라고 말하는 절과 그 뜻 — 「각 요청을 따로 이해할 수 있다」는 말이 있는지, MDN 기존 줄 「stateless, but not sessionless」), 서버가 상태를 기억하지 않으면 어느 서버가 받아도 된다·서버를 늘리기 쉽다(강의 p403–p405 — 허용한 출처가 말하는 만큼, 없으면 강의의 주장으로), 대가로 요청마다 필요한 정보를 다시 실어야 한다는 근거, 쿠키로 상태를 잇는다(RFC 6265 §1·§3 — 기존 항목의 한 줄로 충분한지) | RFC 9110 §1·§3.3 등, MDN 기존 줄, RFC 6265 |
| c | `persistent-connection` | L17·I15의 처리를 다시 확인하고 빠진 것만 더한다 — 지속 연결의 정의(RFC 9112 §9.3 — 기존), HTTP/1.0의 기본과 `keep-alive`(기존), HTTP/1.1의 기본과 `close`(기존), `Connection` 헤더가 무엇을 나열하는 줄인지(RFC 9110 §7.6.1 — 기존 I15 줄), 요청마다 연결을 맺으면 handshake와 느린 시작이 되풀이되어 늦다는 근거(강의 p406–p407 — MDN 「Connection management in HTTP/1.x」의 말이 있으면 그 절), 놀고 있는 연결을 닫는 것(RFC 9112 §9.8 등 — 근거가 있을 때만 한 줄) | RFC 9112 §9.3·§9.8, RFC 9110 §7.6.1, MDN 기존 항목 |
| d | `http-versions` | 버전마다 한두 줄의 근거 — HTTP/0.9(GET 하나·본문뿐·응답 뒤 닫힘 — MDN 「Evolution of HTTP」, 강의 p409), HTTP/1.0(메서드·헤더·상태 코드 — RFC 1945 또는 MDN), HTTP/1.1(지속 연결이 기본, 요청에 `Host`가 있어야 한다 — RFC 9112 §3.2), HTTP/2·HTTP/3(기존 줄). 버전이 바뀌어도 메서드·상태 코드·헤더의 뜻은 같고 나르는 꼴이 바뀐다는 근거(RFC 9110 §1 — 「HTTP의 의미는 버전과 따로 정한다」는 뜻의 문장이 있는지), 메시지에 적히는 버전 이름(`HTTP/1.1` — RFC 9110 §2.5). 강의 p409–p411의 버전 설명이 표준과 다르면 새 L 항목(L18은 표기만 다뤘다) | MDN 「Evolution of HTTP」, RFC 1945, RFC 9110 §1·§2.5, RFC 9112 §3.2 |
| e | `http2` | HTTP/2가 한 TCP 연결에서 여러 요청·응답을 동시에 주고받는다는 것(기존 줄), **스트림**의 뜻과 프레임으로 나눠 섞어 보낸다는 것(RFC 9113 §1·§2·§5), 그래서 요청한 차례대로 응답할 필요가 없다는 근거(강의 p411), HTTP/1.1의 한 연결에서 앞 응답이 늦으면 뒤가 기다린다는 근거와 그 이름(head-of-line blocking — RFC 9113 §1 등), HTTP/2도 TCP 위라 손실이 모든 스트림을 막는다는 근거(RFC 9114 §1 등), 헤더 압축 HPACK(이름 — 기존 줄). **SPDY**: 기출 보기 ②가 맞는 말로 두는 「HTTP/2는 SPDY를 바탕으로 했다」를 허용한 출처(RFC 9113·RFC 7540의 Acknowledgments, MDN 「Evolution of HTTP」)가 말하는지 — 말하면 한 줄로 쓸 수 있고 E 항목이 없다, 없으면 **E 항목**(본문은 「자격시험은」 한 줄만) | RFC 9113 §1·§2·§5·Acknowledgments, RFC 7540, MDN 「Evolution of HTTP」 |
| f | `http3` | HTTP/3 = QUIC 위의 HTTP(기존 줄), QUIC이 UDP 위에서 연결·암호화·스트림·재전송을 갖춘다는 것(RFC 9000 — 기존 항목, 빠진 절만), 그래서 HTTP/3은 TCP를 쓰지 않는다(RFC 9114 §1·§2 — 기출 [기출 2025-08-24 #15]의 정답이 표준과 맞는지), QUIC은 스트림마다 따로 재전송해 한 스트림의 손실이 다른 스트림을 막지 않는다는 근거(RFC 9000 §2 등·RFC 9114 §1), UDP 443과 TCP로 돌아가기(기존 RFC 9114 §3.1 줄), 서버가 HTTP/3을 쓸 수 있다고 알리는 길(`Alt-Svc` — RFC 9114 §3.1·RFC 7838, 근거가 있을 때만 이름 한 줄). exam-notes E28(시험은 HTTPS를 TCP 443으로만 본다)과 이 개념의 관계 — E28은 고치지 않고, 이 개념이 UDP 443을 쓸 때 E28의 「자격시험은」 줄이 필요한지 판정한다 | RFC 9114 §1·§2·§3.1, RFC 9000, RFC 7838, exam-notes E28 |

빠진 것을 읽다가 찾으면 더한다. **HTTP/2의 프레임 형식·HPACK의 세부·서버 푸시·스트림 우선순위·흐름 제어, QUIC의 패킷 형식·0-RTT·연결 이동, ALPN의 세부는 확인하지 않는다**(guide.md 「배경」).
메시지의 꼴·메서드·상태 코드(step 11의 몫)와 URI(step 0의 몫)를 정리하지 않는다.

### 2. `docs/source/network/standards.md`·`exam-notes.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. RFC 9110·9112·9113·9114·9000과 MDN 기존 항목은 「(phase 85 step 6)」 줄로 더하고, 새 항목은 둘셋에 모은다(예: 「(phase 85 step 6) MDN — Evolution of HTTP」, 「(phase 85 step 6) RFC 1945 — Hypertext Transfer Protocol -- HTTP/1.0」, 필요하면 「(phase 85 step 6) RFC 7838 — HTTP Alternative Services」).
`exam-notes.md`에는 phase 85의 첫 문단을 「E58~는 phase 85(`uri-web-server`·`http-basics`·`http-messages`)가 더한다」로 시작해, 이 step이 본 문항 하나(보기 넷)의 판정을 적는다. 표준과 다른 것이 있으면 **E58**부터.
강의 Ch5-4의 주장 가운데 L17·L18이 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 다음 L 번호(step 0이 더했으면 그 다음)로 더하고 정리 줄에 `⚠ L…`를 붙인다.

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 「HTTP/2는 SPDY를 바탕으로 했다」 — RFC 9113·7540의 감사의 글이나 MDN이 말하면 표준과 맞다(E 없음). 없으면 E 항목.
- 강의 p409의 HTTP/0.9 「비지속 연결」 — MDN이 말하는 0.9의 모습과 맞는지.

### 3. summary — 뒤 step이 이것을 보고 쓴다

`http-basics`의 개념 1~6마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- HTTP의 정의·표기·계층, 요청-응답, 서버끼리의 HTTP와 중개자, 기본 포트, 미디어 타입의 근거와 강의의 「미디어 독립적」의 처리.
- 스테이트리스의 정의·근거와 서버를 늘리기 쉽다는 말의 근거, 쿠키 한 줄.
- 지속 연결의 근거 절(기존+더한 것), handshake·느린 시작이 되풀이된다는 근거, 놀고 있는 연결을 닫는 것.
- 버전마다 쓸 수 있는 한두 줄과 근거, 「뜻은 같고 꼴이 바뀐다」의 근거, `Host`가 HTTP/1.1에서 필요하다는 근거.
- HTTP/2의 스트림·프레임·머리 막힘·HPACK의 근거와 쓸 수 있는 이름, SPDY의 판정(E 번호), HTTP/3·QUIC·스트림별 재전송·UDP 443·`Alt-Svc`의 근거, E28과의 관계.
- 기출 판정 줄: 보기 넷 각각(표준과 맞음/E 번호).
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/85-network-uri-http-messages/index.json`의 step 6을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **메시지의 꼴·메서드·상태 코드(step 11의 몫)와 헤더·캐시·쿠키의 세부(phase 86의 몫)를 정리하지 마라.** 이유: 범위가 겹치면 뒤 step이 무엇을 근거로 쓸지 흐려진다.
- **exam-notes의 기존 E28을 고치지 마라.** 이유: 앞 phase의 판정이다. 이 개념과의 관계는 summary와 새 문단에 적는다.
- **SPDY에 관한 위키백과·블로그·구글 문서를 근거로 쓰지 마라.** 이유: 허용한 출처가 아니다 — RFC·MDN에 없으면 E 항목으로 처리한다.
