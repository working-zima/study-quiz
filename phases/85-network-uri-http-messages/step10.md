# Step 10: http3-review

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-basics`의 마지막 개념(6 HTTP/3)의 글·문항·도식을 더하고, 주제 전체를 통독한다.** HTTP의 버전에 딸린 개념이다(`parentId` `http-basics.http-versions`).
기출 [기출 2025-08-24 #15]가 「HTTP/3은 QUIC을 바탕으로 TCP 연결을 쓴다」를 틀린 말로 둔다(정답) — 이 개념이 그 사실을 가르친다. exam-notes E28(시험은 HTTPS를 TCP 443으로만 본다)과의 관계는 step 6 결과대로다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 6~9 `summary`(HTTP/3·QUIC·스트림별 재전송·UDP 443·`Alt-Svc`의 근거, E28과의 관계, 기출 판정)
- `src/data/network/topics.json`의 `http-basics` 앞 개념 다섯, `tcp-udp.transport-choice`(HTTP/3·QUIC의 풀이 — 같은 뜻으로), `app-protocols-mgmt-security.https`(UDP `443`과 「자격시험은」 줄 — 어긋나지 않게), `tcp-udp.udp`(UDP의 풀이)
- `docs/source/network/exam-notes.md`의 E28
- 도식 선례: step 9의 `Http2StreamsDiagram`, `HttpsStackDiagram`(계층 쌓기), `PacketLossDiagram`(사라짐)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-basics` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 6 | `http-basics.http3` | HTTP/3 | `http-basics.http-versions` | guide.md 표 6행 전부. HTTP/3 = QUIC 위의 HTTP, QUIC(한 줄 풀이 — UDP 위에서 연결·암호화·스트림·재전송을 갖춘다), 그래서 TCP 연결을 쓰지 않는다, 스트림마다 따로 재전송해 한 스트림의 손실이 다른 스트림을 막지 않는다(근거는 step 6 결과대로), UDP `443`과 TCP로 돌아가기, `Alt-Svc`(근거가 있을 때만 이름 한 줄). UDP `443`을 쓰면 E28의 「자격시험은」 줄이 필요한지는 step 6 결과대로. **HTTP/2와 HTTP/3**(4절). 예: 앞 개념과 같은 문서·그림 둘을 받는 중에 그림 `/images/a.png`를 나르던 패킷 하나가 사라지면 — HTTP/2에서는 TCP가 그 패킷을 다시 받을 때까지 문서와 그림 b의 데이터도 넘겨지지 못하고, HTTP/3에서는 그림 a의 스트림만 다시 받기를 기다리고 문서와 그림 b는 먼저 끝날 수 있다(단계대로 — 근거가 말하는 만큼) |

### 2. 문항 — `src/data/network/questions.json`에 `n430`~`n431`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n430` | `http3` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 흔한 오해 「HTTP/3도 먼저 TCP 연결을 맺는다」를 겨냥한다. 기출 보기의 문장을 옮기지 말고 상황으로 묻는다. 예: 브라우저가 HTTP/3로 서버에 요청을 보내려 한다. 브라우저는 먼저 3-way handshake로 TCP 연결을 맺은 뒤 그 위에서 요청을 보내나요?(아니요 — HTTP/3은 UDP 위의 QUIC 연결로 요청을 나른다). 해설은 QUIC이 무엇을 갖추는지와 TCP로 돌아가는 경우를 가르친다 |
| `n431` | `http3` | 4지선다 「원인과 결과」 — 패킷 하나를 잃었을 때 다른 응답이 어떻게 되는지를 묻는다. 예: 브라우저가 한 연결로 문서 하나와 그림 셋을 받는 중에, 그림 하나를 나르던 패킷이 사라졌다. HTTP/3에서 나머지 문서와 그림 둘의 데이터는 어떻게 되나?(정답 — 사라진 그림의 스트림과 따로 계속 받을 수 있다, 오답 — 사라진 패킷을 다시 받을 때까지 모두 기다린다(HTTP/2와 헷갈림)·연결을 끊고 처음부터 다시 받는다·사라진 그림은 다시 보내지 않고 건너뛴다(UDP라 재전송이 없다는 오해)). 정답이 하나뿐인지 step 6의 근거로 따진다. **정답 위치 1** |

이 step이 끝나면 예 88·아니요 89, 정답 위치 64/64/63/63이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `http3` — `Http3QuicDiagram`, JSON 키 `http3-quic`

- 물음형 제목 예: `패킷 하나를 잃으면 다른 응답도 멈출까?`
- 그릴 것: 두 줄을 다른 자리에 — HTTP/2 줄(계층 칸 「HTTP/2」·「TCP」·「IP」을 쌓고, 그 위 스트림 노드 셋 「문서」·「그림 a」·「그림 b」가 모두 「TCP 재전송 기다림」 노드로 이어짐)과 HTTP/3 줄(계층 칸 「HTTP/3」·「QUIC」·「UDP」·「IP」을 쌓고, 「그림 a」 스트림만 「다시 받기 기다림」으로, 「문서」·「그림 b」는 「먼저 끝남」으로). 사라진 패킷은 끊긴 경로와 곁말 「사라짐」으로(색 금지).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `over-tcp` | HTTP/2 | HTTP/2 줄 전부 | TCP 위에서는 패킷 하나를 잃으면 그 연결의 모든 스트림이 기다린다 |
  | `over-quic` | HTTP/3 | HTTP/3 줄 전부 | QUIC은 스트림마다 따로 다시 받으므로 잃은 스트림만 기다린다 |

- 요점 테스트: `over-quic`에서 선명한 계층 칸에 「TCP」가 없고 「QUIC」·「UDP」가 있다. `over-tcp`에서는 스트림 노드 셋이 모두 「기다림」 노드로 이어지고, `over-quic`에서는 「기다림」으로 이어지는 스트림 노드가 하나뿐이다.

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 「자격시험은」으로만 쓴 것(E28 등)은 그리지 않는다.

### 4. 주제 `http-basics` 통독

쓰기를 마친 뒤 **주제 `http-basics`의 여섯 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — 클라이언트·서버·TCP·UDP·handshake·느린 시작·스트림·쿠키), 개념 사이의 어긋남(문서·그림 예의 경로와 수, 버전 표기, 「지속 연결」·「다중화」라는 말),
되풀이(TCP·handshake·스트림을 여러 곳이 다시 푸는 곳), 같은 사실을 여러 곳이 다르게 말하는 곳, 진행 안내 문장, L17·L18·I15의 처리가 지켜졌는지, 앞 주제 `uri-web-server`와 같은 말을 쓰는지. 도식 여섯 개의 문구도 함께 읽는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 431개, 마지막 id는 `n431`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. QUIC을 처음 쓰는 자리에서 풀었는가. `tcp-udp.transport-choice`·`app-protocols-mgmt-security.https`와 어긋나지 않는가.
3. n431의 보기 넷을 step 6의 근거로 하나씩 따져 정답이 하나뿐인지 본다(특히 「UDP라 다시 보내지 않는다」가 정말 틀린 말인지 — QUIC의 재전송 근거).
4. 위 통독을 하고 summary에 적는다.
5. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 10을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **QUIC의 패킷 형식·0-RTT·연결 이동·암호화 핸드셰이크의 세부를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 둔 것이다.
- **기출 보기 「QUIC을 바탕으로 TCP 연결을 쓴다」를 그대로 옮겨 문제문으로 쓰지 마라.** 이유: 기출 문장 전사 금지(ADR-057) — 상황으로 묻는다.
- **통독에서 찾은 앞 개념의 결함을 고치지 마라.** 이유: summary에 적는다.
