# Step 7: flow-control-sliding-window

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 주제 `tcp-flow-congestion`을 만들고 그 첫 개념 둘(1 흐름 제어, 2 슬라이딩 윈도우)의 글·문항·도식을 함께 만든다.** 2는 1에 딸린 개념이다. 이 step은 문항이 넷이다.

기출은 받는 쪽이 데이터 양·속도를 제한하는 기능을 흐름 제어로 보고([기출 2025-08-24 #23]), 흐름 제어와 관계있는 방식으로 Stop and Wait·XON/XOFF·Sliding Window를 둔다([기출 2024-05-19 #23] 등 세 회 — 관계없는 것은 Loop/Echo).
TCP의 흐름 제어 방식이 슬라이딩 윈도우라는 것을 두 번 물었다([기출 2024-02-25 #2]·[기출 2025-11-02 #9] — 오답 Go-Back-N·선택적 재전송·Idle-RQ).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 6 `summary`(흐름 제어의 뜻·계층·방식 셋의 근거, Loop/Echo의 처리, 슬라이딩 윈도우의 순서 공간 네 칸, 「동적」의 판정, E 번호)와 step 0·5 `summary`(앞 주제가 쓴 이름)
- `src/data/network/topics.json` — `tcp-udp.tcp`(흐름 제어의 한 줄 — 같은 뜻으로)·`tcp-header`(윈도우 칸)·`mss`, `protocols-encapsulation.osi-model`, `tcp-retransmission.stop-and-wait-arq`·`go-back-n-arq`(같은 과목의 이름 — 뜻을 맞춘다, 진행 안내 없이)
- 도식 선례: `TdmSlotsDiagram`(칸 줄)·`EncapsulationDiagram`, `RaidStripingDiagram`, `ThreeWayHandshakeDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`

`tcp-retransmission` 주제 객체 바로 뒤(= `dns` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "tcp-flow-congestion", "title": "TCP 흐름 제어와 혼잡 제어", "importance": 2, "sourcePages": [301, 327], "concepts": [ … ] }`.
`importance`가 2(★★☆, 출제 6/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `tcp-flow-congestion.flow-control` | 흐름 제어 | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 TCP·세그먼트·바이트·확인 응답·응용 프로그램을 짧게 푼다. 버퍼·송신 버퍼·수신 버퍼(p306), 넘침(p307), 흐름 제어의 뜻(step 6 결과대로), 방식 셋(이름과 한 줄 — Stop-and-Wait의 처리는 step 6 결과대로, E 번호면 「자격시험은」 한 줄), 계층(step 6 결과대로 한 줄), Loop/Echo는 step 6 결과대로(근거가 없으면 쓰지 않는다). **흐름 제어와 오류 제어**(4절). 예: 호스트 A가 빨리 보내는데 호스트 B의 응용 프로그램이 천천히 읽어 가 수신 버퍼가 차 간다(단계대로) |
| 2 | `tcp-flow-congestion.sliding-window` | 슬라이딩 윈도우 | `tcp-flow-congestion.flow-control` | guide.md 표 2행 전부. 윈도우·윈도우 크기, 확인을 기다리지 않고 이어 보내고 앞이 확인되면 미끄러진다, 순서 공간의 네 칸(이름은 step 6 결과대로), TCP의 윈도우 칸과 세그먼트마다 바뀌는 크기(「동적」 — step 6 결과대로), TCP의 흐름 제어 방식이 이것이라는 것, Go-Back-N·선택적 재전송은 오류 제어(재전송) 방식이라는 한 줄. **슬라이딩 윈도우와 Stop-and-Wait**(4절 — 근거가 있는 만큼), **송신 윈도우와 수신 윈도우**(4절 — 근거대로). 예: 세그먼트 1~9(세그먼트 단위 번호의 예시 값), 윈도우 3 — 1·2·3을 보내고, 1·2의 확인이 오면 윈도우가 3·4·5로 옮겨 가 4·5를 새로 보낼 수 있다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n401`~`n404`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n401` | `flow-control` | 4지선다 「상황 적용」 — 누가 한도를 정하는지로 가른다. 예: 호스트 B의 응용 프로그램이 받은 데이터를 늦게 가져가 B의 수신 버퍼가 거의 찼다. 호스트 A가 이 사정에 맞춰 보내는 양을 줄이게 하는 TCP의 장치는(정답 흐름 제어, 오답 — 혼잡 제어(네트워크 쪽과 바꾼 것)·오류 제어(재전송과 바꾼 것)·빠른 재전송). 기출의 기능 이름 넷 묶음(에러 제어·순서 제어·흐름 제어·접속 제어)을 쓰지 않는다 — 보기 둘 이상이 다르다. 문제문에 「받는 쪽 사정에 맞춰」처럼 답을 가리키는 말을 넣지 말고 장면으로만 준다. **정답 위치 1** |
| `n402` | `flow-control` | 예/아니요 「개념 확인」 — **예** 쪽으로 세운다. step 6이 근거를 찾은 사실 가운데 흔히 놓치는 것으로 — 예: 받는 쪽이 넘치지 않게 보내는 양을 맞추는 흐름 제어는 TCP 같은 전송 계층만이 아니라 데이터 링크 계층에서도 이루어지나요?(예 — step 6 결과대로. 근거가 없으면 다른 「예」 주장으로 바꾸고 summary에). 해설은 흐름 제어의 뜻과 계층마다 무엇 사이에서 하는지 가르친다. E 항목의 사실(시험만 그렇게 보는 것)을 주장으로 삼지 않는다 |
| `n403` | `sliding-window` | 4지선다 「계산」 — 본문과 다른 값으로. 예: 세그먼트에 7부터 번호를 매기고 윈도우 크기가 5다. 7~11을 보낸 뒤 7과 8의 확인 응답이 왔다. 이제 새로 보낼 수 있는 세그먼트는(정답 12·13, 오답 — 12만(하나만 미끄러진다고 본 것)·9·10(다시 보낸다고 헷갈린 것)·12~16(윈도우를 통째로 새로 연다고 본 것)). 해설은 윈도우의 앞뒤를 단계대로 옮겨 보인다. **정답 위치 2** |
| `n404` | `sliding-window` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 「동적」을 겨냥한다 — 예: TCP에서 받는 쪽이 알리는 윈도우 크기는 연결을 맺을 때 한 번 정하면 연결이 끝날 때까지 바뀌지 않나요?(아니요 — 세그먼트마다 지금 더 받을 수 있는 양을 다시 알린다, step 6 결과대로). 해설은 무엇이 크기를 바꾸는지(응용 프로그램이 읽어 가는 것) 가르친다 |

이 step이 끝나면 예 82·아니요 83, 정답 위치 60/60/60/59다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/tcp-flow-congestion.json`을 만들고 `src/data/network/index.ts`에 import(`tcpFlowCongestionVisuals` — 경로 알파벳순, `tcp-connection.json` 뒤·`tcp-retransmission.json` 앞)와 `visualsByTopicId`의 `'tcp-flow-congestion': tcpFlowCongestionVisuals`(`'tcp-retransmission'` 바로 뒤, `'dns'` 앞)를 넣는다.
registry 키는 `'tcp-retransmission.fast-retransmit'` 줄 바로 뒤·`'dns.dns'` 줄 앞에 넣는다.

#### 3-1. `flow-control` — `ReceiveBufferOverflowDiagram`, JSON 키 `receive-buffer-overflow`

- 물음형 제목 예: `받는 쪽이 천천히 읽으면 보내는 쪽은 어떻게 해야 할까?`
- 그릴 것: 왼쪽 「호스트 A」(송신 버퍼), 오른쪽 「호스트 B」 아래 「수신 버퍼」 칸 줄(차 있는 칸과 빈칸 — 칸 줄로)과 「응용 프로그램」(읽어 감). 결과 노드를 시나리오마다 다른 자리에 — 「버퍼가 넘쳐 버림」(흐름 제어 없이)과 「받을 수 있는 만큼만 보냄」(흐름 제어). 280 폭에서는 위아래로 놓는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `overflow` | 맞추지 않으면 | A·수신 버퍼·응용 프로그램·넘쳐 버림 | 읽어 가는 것보다 빨리 오면 수신 버퍼가 넘쳐 데이터를 버린다 |
  | `controlled` | 흐름 제어 | A·수신 버퍼·응용 프로그램·받을 수 있는 만큼만 보냄과 B에서 A로 가는 알림 경로 | 받는 쪽이 알린 만큼만 보내 넘치지 않는다 |

- 요점 테스트: `controlled`에서만 B에서 A로 가는 경로가 보이고, `overflow`에서만 「넘쳐 버림」 노드가 선명하다.

#### 3-2. `sliding-window` — `SlidingWindowDiagram`, JSON 키 `sliding-window`

- 물음형 제목 예: `확인 응답이 오면 윈도우는 어떻게 움직일까?`
- 그릴 것: 세그먼트 1~9 칸 줄(빈틈없이 — 280 폭에 아홉 칸이 한 줄에 들지 않으면 두 줄), 윈도우를 나타내는 그룹 박스 둘을 **다른 id로** — 처음 윈도우(1~3)와 옮겨 간 윈도우(3~5). 칸의 상태(확인됨·보냈지만 확인 안 됨·보낼 수 있음·아직 보낼 수 없음 — 이름은 step 6 결과대로)는 곁말이나 범례로. 「1·2의 확인 응답」 노드.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `start` | 처음 윈도우 | 칸 1~9·처음 윈도우 | 윈도우 안의 1·2·3은 확인을 기다리지 않고 이어 보낸다 |
  | `slide` | 확인 뒤 | 칸 1~9·1·2의 확인 응답·옮겨 간 윈도우 | 1·2가 확인되자 윈도우가 3·4·5로 옮겨 가 4·5를 새로 보낼 수 있다 |

  그룹 박스는 흐려지지 않으므로(guide.md 「도식」) 두 윈도우를 같은 자리에 겹쳐 두지 말고, 시나리오에 따라 보이고 숨는 방식은 선례(그룹 박스를 시나리오로 가리는 도식이 있으면 그것)를 따르거나 윈도우를 칸 노드의 선명함으로 보인다 — 고른 방식을 summary에 적는다.
- 요점 테스트: `slide`에서 윈도우에 든 칸이 3·4·5이고, `start`에서는 1·2·3이다(본문 예와 같다). 두 윈도우의 칸 수가 같다(윈도우 크기 3).

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 404개, 마지막 id는 `n404`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `tcp-retransmission` 바로 뒤·`dns` 바로 앞에 있고, `importance` 2·`sourcePages` [301, 327]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 이 주제로 바로 들어온 학습자가 TCP·확인 응답·윈도우 칸을 몰라도 막히지 않는가. step 6 summary가 「쓰지 않는다」·「자격시험은」으로 정한 것을 지켰는가. 윈도우 예를 칸마다 손으로 옮겨 본다.
4. n401·n403의 보기 넷을 step 6의 근거로 하나씩 따져 정답이 하나뿐인지 본다. n403은 칸마다 다시 센다.
5. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 7을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~9를 만들지 마라.** 이유: step 8~11의 범위다. 수신 윈도우의 셈·XON/XOFF·혼잡 제어는 이 step에서 이름과 한 줄만 쓴다.
- **ARQ 셋의 동작을 다시 가르치지 마라.** 이유: 주제 `tcp-retransmission`이 가르쳤다. Stop-and-Wait·Go-Back-N은 이 주제에 필요한 만큼 한 줄로 다시 푼다(진행 안내 없이).
- **Loop/Echo를 step 6이 확인하지 않은 뜻으로 쓰지 마라.** 이유: 표준에 없는 것을 지어내게 된다.
