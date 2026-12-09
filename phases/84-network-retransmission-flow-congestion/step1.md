# Step 1: error-control-arq

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 주제 `tcp-retransmission`을 만들고 그 첫 개념 둘(1 오류 제어, 2 ARQ)의 글·문항·도식을 함께 만든다.** 둘 다 최상위 개념이다(`parentId` 없음).

기출은 「ACK를 정해진 시간 안에 받지 못하면 다시 보내는 기능」을 오류 제어로 보고([기출 2024-02-25 #24]·[기출 2026-05-17 #19]), FEC가 자동 재전송 기법이 아니라는 것을 묻는다([기출 2025-11-02 #23]).
「Adaptive ARQ」([기출 2024-08-25 #21] 등 세 회)의 처리는 step 0 결과대로다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 0 `summary`(오류 제어의 뜻·잘못의 갈래·FEC와 재전송·「프로토콜 기능」 목록의 처리, ARQ의 정의·갖추는 것·Adaptive ARQ의 처리, E 번호, 한국어 이름)
- `src/data/network/topics.json`의 `tcp-udp.tcp`(신뢰성·흐름 제어·혼잡 제어의 한 줄 — 같은 뜻으로 쓴다), `tcp-udp.ack-number`, `transmission-media.channel-coding`(FEC — 같은 이름 「전진 오류 정정(FEC, Forward Error Correction)」으로 쓴다)
- 도식 선례: `ChannelCodingFlowDiagram`(FEC의 차례), `ThreeWayHandshakeDiagram`(두 기둥 사이를 오가는 차례), `PacketLossDiagram`(사라짐)과 그 테스트, `src/data/network/visuals/tcp-connection.json`

## 작업

### 1. 개념 — `src/data/network/topics.json`

`tcp-connection` 주제 객체 바로 뒤(= `dns` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "tcp-retransmission", "title": "TCP 재전송과 ARQ", "importance": 2, "sourcePages": [281, 300], "concepts": [ … ] }`.
`importance`가 2(★★☆, 출제 8/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `tcp-retransmission.error-control` | 오류 제어 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 TCP·세그먼트·바이트·순서 번호·확인 응답(ACK)·체크섬을 짧게 푼다(`tcp-udp.tcp`와 뜻을 맞춘다). TCP의 장치 셋(p283–p284)은 한 줄씩 — 흐름 제어·혼잡 제어는 뜻 한 줄만(방식 금지, 진행 안내 금지). 잘못의 갈래·오류 제어의 뜻은 step 0 결과대로. FEC는 `transmission-media.channel-coding`의 이름·뜻 그대로 한 줄. 보낸 쪽이 알아채는 신호 둘(p285)은 한 줄. 「프로토콜 기능」 목록은 step 0이 근거를 찾았을 때만 — 없으면 「자격시험은」 줄(E 번호가 있을 때). **오류 제어와 흐름 제어**(4절), **FEC와 재전송**(4절). 예: 호스트 A의 세그먼트 하나가 오는 길에 망가져 호스트 B가 버리고, A가 그것을 다시 보낸다 |
| 2 | `tcp-retransmission.arq` | ARQ (Automatic Repeat reQuest) | — | guide.md 표 2행 전부. 정의·이름은 step 0 결과대로. 갖추는 것 셋(오류 검출·확인 응답·타이머)과 번호로 같은 것을 가리는 것. ARQ가 데이터 링크(프레임)와 전송 계층(세그먼트)에서 모두 쓰인다는 것과 이 주제는 「세그먼트」로 부르고 **세그먼트 단위 번호(0·1·2…)** 로 센다는 것(TCP는 바이트마다 번호를 매긴다는 것을 한 줄로 밝힌다 — guide.md 「예시 값」). 대표 방식 셋은 이름과 한 줄씩. FEC는 ARQ가 아니다. Adaptive ARQ는 step 0 결과대로(E 항목이면 「자격시험은」 한 줄만). **ARQ와 FEC**(4절). 예: 호스트 A가 세그먼트 0을 보내며 타이머를 켠다 → B가 오류 없이 받아 ACK → A가 타이머를 끈다 |

### 2. 문항 — `src/data/network/questions.json`에 `n390`~`n392`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n390` | `error-control` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 흔한 오해 「TCP는 받는 쪽이 망가진 데이터를 고쳐 쓴다」를 겨냥한다(I2). 예: 호스트 B가 받은 세그먼트의 체크섬이 맞지 않았다. TCP에서 호스트 B는 이 세그먼트의 바뀐 비트를 찾아 고친 뒤 응용 프로그램에 넘기나요?(아니요 — 버리고, 확인 응답이 가지 않으니 보낸 쪽이 다시 보낸다). 해설은 재전송으로 바로잡는 차례와 FEC와의 차이를 가르친다. 기출의 「프로토콜 기능」 보기 넷을 쓰지 않는다 |
| `n391` | `arq` | 4지선다 「개념 비교」 — FEC와 ARQ를 가르는 조건을 상황으로 묻는다(예: 받는 쪽이 보내는 쪽으로 「다시 보내 달라」고 알릴 길이 없는 회선이라면 오류를 바로잡는 데 어느 쪽이 쓰일 수 있나 — 근거가 step 0에 있을 때. 없으면 「ARQ가 쓰려면 꼭 있어야 하는 것」 꼴로 — 정답 확인 응답이 돌아올 길과 타이머, 오답 여분 비트로 고치는 복호기 등). 오답은 같은 범주에서 실제로 헷갈리는 것 — 기출의 자동 재전송 기법 보기 넷(Stop and Wait·Go-Back N·FEC·Selective Repeat)을 쓰지 않는다. **정답 위치 3** |
| `n392` | `arq` | 예/아니요 「원인과 결과」 — **예** 쪽으로 세운다. 확인 응답 자체가 사라진 경우를 묻는다 — 예: 호스트 B가 세그먼트를 제대로 받고 보낸 확인 응답이 오는 길에 사라졌다. ARQ에서는 이때 호스트 A가 같은 세그먼트를 다시 보내게 되나요?(예 — 타이머가 끝나므로. 그래서 B는 번호로 같은 세그먼트임을 알아보고 버리거나 다시 확인한다 — step 0 결과대로). 해설은 타이머와 번호가 왜 둘 다 필요한지 가르친다 |

이 step이 끝나면 예 80·아니요 80, 정답 위치 58/58/58/58이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/tcp-retransmission.json`을 만들고 `src/data/network/index.ts`에 import(`tcpRetransmissionVisuals` — 경로 알파벳순, `tcp-connection.json` 뒤·`tcp-udp.json` 앞)와 `visualsByTopicId`의 `'tcp-retransmission': tcpRetransmissionVisuals`(`'tcp-connection'` 바로 뒤)를 넣는다.
registry 키는 `'tcp-connection.time-wait'` 줄 바로 뒤에 넣는다.

#### 3-1. `error-control` — `ErrorControlWaysDiagram`, JSON 키 `error-control-ways`

- 물음형 제목 예: `망가진 데이터는 누가 어떻게 바로잡을까?`
- 그릴 것: 왼쪽 기둥 「호스트 A」, 오른쪽 기둥 「호스트 B」. 두 갈래를 다른 자리에 둔다 — FEC 갈래(A가 「데이터 + 여분 비트」를 보냄 → B 곁 노드 「여분 비트로 고침」 → 「응용 프로그램에 넘김」)와 재전송 갈래(A가 「세그먼트」를 보냄 → B 곁 「체크섬이 맞지 않아 버림」 → 확인 응답이 가지 않음(곁말) → A가 「같은 세그먼트를 다시 보냄」 → B 「받아서 넘김」). 280 폭에서는 두 갈래를 위아래로 나눈다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `fec` | 받는 쪽이 고친다 | 두 기둥과 FEC 갈래 | 받는 쪽이 덧붙은 여분 비트로 스스로 고친다(FEC) |
  | `retransmit` | 다시 받는다 | 두 기둥과 재전송 갈래 | 받는 쪽은 버리고, 보낸 쪽이 다시 보낸다 — TCP가 이렇게 바로잡는다 |

- 요점 테스트: `retransmit`에서 보이는 경로 가운데 A에서 B로 가는 것이 둘(처음 보냄·다시 보냄)이고, `fec`에서는 하나다. 두 시나리오의 선명한 노드 집합이 기둥 둘 말고는 겹치지 않는다.

#### 3-2. `arq` — `ArqLoopDiagram`, JSON 키 `arq-loop`

- 물음형 제목 예: `확인 응답이 오지 않으면 보낸 쪽은 무엇을 할까?`
- 그릴 것: 두 기둥(호스트 A·호스트 B). A 곁에 「타이머 켬」 상태 노드, 두 기둥 사이에 `세그먼트 0`·`ACK` 노드. 결과 노드를 시나리오마다 다른 자리에 — 「타이머 끔」(정상)과 「타이머 끝남 → 세그먼트 0을 다시 보냄」(사라짐). 사라진 것은 끊긴 경로와 곁말 「사라짐」으로(guide.md 「도식」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `ack` | 확인 응답이 온다 | 세그먼트 0·ACK·타이머 켬·타이머 끔 | 확인 응답이 타이머가 끝나기 전에 오면 다음으로 넘어간다 |
  | `lost` | 확인 응답이 오지 않는다 | 세그먼트 0·타이머 켬·타이머 끝남·다시 보냄 | 기다리던 확인 응답이 오지 않으면 타이머가 끝날 때 같은 것을 다시 보낸다 |

- 요점 테스트: `lost`에서 「다시 보냄」 노드가 선명하고 「타이머 끔」은 흐리며, `ack`에서는 거꾸로다. 두 시나리오 모두 「타이머 켬」이 선명하다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 시나리오의 사실이 본문에 없으면 그 시나리오를 빼거나 바꾸고 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 392개, 마지막 id는 `n392`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `tcp-connection` 바로 뒤·`dns` 바로 앞에 있고, `importance` 2·`sourcePages` [281, 300]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 요약만 읽고 무엇인지 알 수 있는가. 이 주제로 바로 들어온 학습자가 TCP·세그먼트·확인 응답을 몰라도 막히지 않는가. step 0 summary가 「쓰지 않는다」·「자격시험은」으로 정한 것을 지켰는가.
4. n391의 보기 넷을 step 0의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 1을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~9를 만들지 마라.** 이유: step 2~5의 범위다. 대표 방식 셋과 타임아웃·중복 ACK는 이 step에서 이름과 한 줄만 쓴다.
- **흐름 제어·혼잡 제어의 방식(윈도우·혼잡 윈도우)을 쓰지 마라.** 이유: 주제 `tcp-flow-congestion`의 범위다. 뜻 한 줄만 쓴다.
- **Adaptive ARQ를 step 0이 확인하지 않은 뜻으로 가르치지 마라.** 이유: 표준에 없는 시험 쪽 구분을 사실처럼 가르치게 된다(ADR-059).
