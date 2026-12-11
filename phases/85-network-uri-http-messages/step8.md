# Step 8: persistent-connection-versions

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-basics`에 개념 둘(3 지속 연결, 4 HTTP의 버전)의 글·문항·도식을 더한다.** 지속 연결은 HTTP에 딸린 개념(`parentId` `http-basics.http`), HTTP의 버전은 최상위 개념이다.
강의 수정 이력 L17(「비연결성」은 HTTP/1.0의 기본 동작으로만)·L18(HTTP/2·HTTP/3 표기)과 면접 수정 이력 I15(`Connection: keep-alive`)를 따른다. 면접 Q36이 지속 연결에 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 6·7 `summary`(지속 연결의 근거 절, handshake·느린 시작이 되풀이된다는 근거, 버전마다 쓸 수 있는 줄, 「뜻은 같고 꼴이 바뀐다」의 근거, `Host`)
- `src/data/network/topics.json`의 `http-basics` 앞 개념 둘, `tcp-connection.three-way-handshake`, `tcp-flow-congestion.slow-start`(느린 시작의 풀이 — 같은 뜻으로), `linux-servers.apache-keepalive`(어긋나지 않게 — 설정 이름은 쓰지 않는다)
- `docs/source/network/interview-facts.md`의 Q36과 I15
- 도식 선례: `KeepAliveTimelineDiagram`(연결을 이어 쓰는 차례), `ThreeWayHandshakeDiagram`과 그 테스트, step 7의 `HttpExchangeDiagram`

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-basics` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `http-basics.persistent-connection` | 지속 연결 | `http-basics.http` | guide.md 표 3행 전부(L17·I15). 3-way handshake와 느린 시작은 한 줄씩 다시 푼다(앞 phase와 같은 뜻으로). 요청마다 맺는 연결의 비용, 지속 연결의 정의, HTTP/1.0과 HTTP/1.1의 기본, `Connection: keep-alive`와 `Connection: close`(I15), 놀고 있는 연결을 닫는 것(근거가 있을 때만). **지속 연결과 요청마다 맺는 연결**(4절). 예: 문서 `/docs/guide`와 그림 `/images/a.png`·`/images/b.png`를 받을 때 — 요청마다 연결을 맺으면 handshake 셋·연결 셋, 지속 연결이면 handshake 하나·연결 하나(단계대로) |
| 4 | `http-basics.http-versions` | HTTP의 버전 | — | guide.md 표 4행 전부(L18 표기). 버전마다 한두 줄은 step 6 결과대로. 「뜻은 같고 나르는 꼴이 바뀐다」, 메시지에 적히는 버전 이름 한 줄. HTTP/2·HTTP/3은 한 줄씩만(딸린 개념이 푼다 — 진행 안내 없이). ALPN 금지. **HTTP의 뜻과 메시지를 나르는 꼴**(4절). 예: 같은 문서 하나와 그림 둘을 HTTP/1.0(요청마다 연결)·HTTP/1.1(한 연결에서 차례대로)·HTTP/2(한 연결에서 섞어서)로 받는 차례를 견준다(단계대로 — 값과 장면은 직접, 강의 p412 그림을 옮기지 않는다) |

### 2. 문항 — `src/data/network/questions.json`에 `n426`~`n428`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n426` | `persistent-connection` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다(I15). 흔한 오해 「HTTP/1.1에서도 keep-alive를 보내야 연결이 이어진다」를 겨냥한다. 예: HTTP/1.1 클라이언트가 Connection 헤더를 넣지 않고 요청을 보냈다. 서버는 이 응답을 보낸 뒤 연결을 닫나요?(아니요 — HTTP/1.1은 지속 연결이 기본이라, close를 받기 전까지 이어 쓴다). 「꼭」·「반드시」를 쓰지 않는다. 해설은 HTTP/1.0과 HTTP/1.1의 기본 동작 차이를 가르친다 |
| `n427` | `persistent-connection` | 4지선다 「계산」 — 본문과 다른 수로 handshake 횟수를 세게 한다. 예: 브라우저가 한 서버에서 문서 하나와 그림 셋을 받는다. 요청마다 TCP 연결을 새로 맺던 HTTP/1.0의 기본 동작이라면, 3-way handshake는 모두 몇 번 일어나나?(정답 — 4번, 오답 — 1번(지속 연결과 헷갈림)·3번(문서를 빼고 셈)·8번(요청·응답을 따로 셈)). 해설은 지속 연결이면 1번이 되는 까닭까지 보인다. **정답 위치 3** |
| `n428` | `http-versions` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 버전이 바뀌어도 메서드·상태 코드의 뜻은 같다는 것을 묻는다(step 6의 근거대로). 예: 같은 서버에 HTTP/1.1로 보낸 GET 요청과 HTTP/2로 보낸 GET 요청은 같은 일을 해 달라는 뜻이고, 없는 자원이면 둘 다 404로 답하나요?(예). 해설은 버전마다 바뀐 것(나르는 꼴)과 같은 것(뜻)을 가르친다 |

이 step이 끝나면 예 88·아니요 88, 정답 위치 63/63/63/63이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `persistent-connection` — `PersistentConnectionDiagram`, JSON 키 `persistent-connection`

- 물음형 제목 예: `연결 하나로 여러 번 주고받으면 무엇이 줄어들까?`
- 그릴 것: 두 기둥 「브라우저」·「서버」. 두 시나리오를 다른 자리에 — 요청마다 맺는 경우(연결 맺기 → 문서 요청·응답 → 닫기가 세 번 되풀이 — 280 폭에서 세로가 길어지면 「연결 맺기」·「요청·응답」·「닫기」를 한 묶음 노드로 줄여 세 묶음을 쌓는다)와 지속 연결(연결 맺기 한 번 → 요청·응답 셋 → 닫기 한 번). 「연결 맺기」 노드 곁말 「3-way handshake」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `per-request` | 요청마다 연결 | 연결 맺기 셋·요청·응답 셋·닫기 셋 | 요청마다 연결을 새로 맺으면 handshake가 자원 수만큼 되풀이된다(HTTP/1.0의 기본) |
  | `persistent` | 지속 연결 | 연결 맺기 하나·요청·응답 셋·닫기 하나 | 연결 하나를 이어 쓰면 handshake는 한 번이다(HTTP/1.1의 기본) |

- 요점 테스트: `per-request`에서 선명한 「연결 맺기」 노드가 셋이고 `persistent`에서는 하나다. 두 시나리오의 선명한 요청 노드 수가 같다(셋).

#### 3-2. `http-versions` — `HttpVersionsDiagram`, JSON 키 `http-versions`

- 물음형 제목 예: `버전이 바뀌면 무엇이 달라졌을까?`
- 그릴 것: 버전마다 한 줄 — 「HTTP/1.0」·「HTTP/1.1」·「HTTP/2」(·「HTTP/3」은 본문이 한 줄로 쓴 만큼). 각 줄에 그 버전으로 문서 하나와 그림 둘을 받을 때의 연결 모습을 노드로 — HTTP/1.0: 연결 노드 셋, HTTP/1.1: 연결 하나 안에 요청 셋이 차례대로, HTTP/2: 연결 하나 안에 요청 셋이 섞여서(스트림 노드 셋을 나란히 — 280 폭에서는 세로로). 아래에 「메서드·상태 코드·헤더의 뜻」 노드를 두고 모든 줄과 같다는 곁말.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `v10` | HTTP/1.0 | HTTP/1.0 줄 | 요청마다 연결을 맺는다 |
  | `v11` | HTTP/1.1 | HTTP/1.1 줄 | 연결 하나를 이어 쓰며 요청을 차례대로 주고받는다 |
  | `v2` | HTTP/2 | HTTP/2 줄 | 연결 하나에서 여러 요청·응답을 섞어 동시에 주고받는다 |

- 요점 테스트: `v10`에서 선명한 연결 노드가 셋, `v11`·`v2`에서는 하나다. 「뜻」 노드는 세 시나리오 모두에서 선명하다(바뀌지 않는 것).

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. HTTP/0.9를 그리려면 본문에 쓴 만큼만 그린다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 428개, 마지막 id는 `n428`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 「비연결성」을 현재 HTTP의 특성으로 쓰지 않았는가(L17). `Connection: keep-alive`를 I15대로 한정했는가. 버전 표기가 L18대로인가.
3. n427의 셈을 손으로 다시 하고, 오답 셋이 정말 틀렸는지 따진다.
4. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 8을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **HTTP/2·HTTP/3의 동작(스트림·프레임·QUIC)을 자세히 쓰지 마라.** 이유: step 9·10의 범위다. 버전 개념에서는 한 줄씩만 쓴다.
- **Apache의 `KeepAlive`·`KeepAliveTimeout` 같은 설정 이름을 쓰지 마라.** 이유: `linux-servers.apache-keepalive`의 범위다.
- **HTTP/1.1 파이프라이닝을 쓰지 마라.** 이유: 강의·면접이 묻지 않는다(guide.md 「배경」).
