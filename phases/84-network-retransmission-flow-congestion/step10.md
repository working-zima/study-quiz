# Step 10: slow-start-avoidance

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 `tcp-flow-congestion`의 개념 둘(7 느린 시작, 8 혼잡 회피)의 글·문항·도식을 만든다.** 둘 다 `congestion-control`에 딸린 개념이다.

강의 수정 이력 **L14** — 임계치 이름은 ssthresh(강의의 「sshresh」를 쓰지 않는다), 혼잡 회피 중의 조건은 「세 번의 중복 세그먼트」가 아니라 중복 ACK 셋, 타임아웃 때는 ssthresh를 보냈지만 확인되지 않은 양의 절반(2×SMSS 이상)으로 두고 혼잡 윈도우를 세그먼트 하나로 줄여 느린 시작부터 다시 한다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 6 `summary`(초기 윈도우 규칙, ssthresh의 처음 값과 같을 때의 처리, 「예시 값」 셈의 손 확인 — 느린 시작 2 → 4 → 8, 혼잡 회피 8 → 9 → 10과 타임아웃 뒤 ssthresh 5·1 → 2 → 4 → 5)와 step 7~9 `summary`(혼잡 윈도우를 세그먼트 수로 세는 약속)
- `src/data/network/topics.json` — `tcp-flow-congestion`의 앞 개념 여섯(특히 `congestion-control`·`congestion-window`), `tcp-udp.mss`
- `docs/source/network/lecture-outline.md` 수정 이력 L14, `standards.md`의 RFC 5681 항목
- 도식 선례: `TdmSlotsDiagram`(칸 줄), step 9의 `SendLimitDiagram`, step 4의 `RtoTimerDiagram`(값 노드의 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `tcp-flow-congestion` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 7 | `tcp-flow-congestion.slow-start` | 느린 시작 | `tcp-flow-congestion.congestion-control` | guide.md 표 7행 전부. RTT(한 줄 — 이 주제에서 처음 쓰면 푼다), 느린 시작의 뜻과 동작(ACK 하나마다 MSS 하나), RTT마다 대략 두 배가 되는 까닭(한 RTT 동안 받는 ACK 수가 혼잡 윈도우의 세그먼트 수와 같다), 처음 값(초기 윈도우 — step 6 결과대로, 강의 p322의 「1부터」의 처리도 step 6 결과대로), ssthresh(L14)에 이르면 혼잡 회피로(같을 때의 처리는 step 6 결과대로). 이름은 「느린」이지만 늘어나는 빠르기는 빠르다는 것(4절로). 계산 예: MSS 1,000바이트, 혼잡 윈도우 2 → (RTT 하나 뒤) 4 → 8, ssthresh 8에 이르러 혼잡 회피로 — ACK 하나마다 1씩 늘어 RTT 뒤 두 배가 되는 과정을 처음 RTT에서 한 번 풀어 보인다(단계대로). **느린 시작과 혼잡 회피**(4절 — 앞 개념과 이 개념의 짝은 개념 8이 마무리한다, 여기서는 「늘어나는 빠르기」만) |
| 8 | `tcp-flow-congestion.congestion-avoidance` | 혼잡 회피 | `tcp-flow-congestion.congestion-control` | guide.md 표 8행 전부(L14). 혼잡 회피의 뜻과 동작(RTT마다 대략 MSS 하나), 천천히 늘리는 까닭(근거대로), 타임아웃 때의 동작(FlightSize — 한 줄, ssthresh·혼잡 윈도우·느린 시작부터 다시), 중복 ACK 셋 때는 한 줄만(크게 줄이되 1로는 내리지 않는다 — 셈은 쓰지 않는다). 계산 예: 앞 개념에 이어 8 → 9 → 10(RTT마다), 혼잡 윈도우 10(FlightSize 10)에서 타임아웃 → ssthresh 10 ÷ 2 = 5, 혼잡 윈도우 1 → 느린 시작으로 1 → 2 → 4 → 5에서 다시 혼잡 회피(step 6 결과대로 — 단계대로). **느린 시작과 혼잡 회피**(4절 — RTT마다 두 배인가 하나씩인가, 경계는 무엇인가) |

### 2. 문항 — `src/data/network/questions.json`에 `n409`~`n410`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n409` | `slow-start` | 4지선다 「계산」 — 본문과 다른 값으로. 예: 혼잡 윈도우가 세그먼트 3에서 느린 시작을 하고 ssthresh는 16이다. 손실 없이 RTT 두 번이 지나면 혼잡 윈도우는 세그먼트 몇인가(정답 12, 오답 — 5(RTT마다 하나씩 — 혼잡 회피와 바꾼 것)·6(RTT 한 번만 센 것)·16(ssthresh까지 바로 간다고 본 것)). 초기 윈도우 3이 step 6이 확인한 규칙(SMSS에 따른 상한)에 어긋나면 문제문에 「연결이 이미 진행 중이고」 같은 조건을 주거나 값을 바꾸고 summary에 적는다. 해설은 RTT마다 ACK 수만큼 늘어나는 셈을 단계대로 보인다. **정답 위치 1** |
| `n410` | `congestion-avoidance` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 예: 혼잡 회피 중에는 RTT 하나 동안 확인 응답을 여러 개 받아도 혼잡 윈도우가 대략 세그먼트 하나만큼만 늘어나나요?(예 — 느린 시작과 다른 점). 해설은 느린 시작과의 차이와 경계(ssthresh)를 가르친다. 문제문에 「조심스럽게」 같은 이유를 쓰지 않는다 |

이 step이 끝나면 예 84·아니요 84, 정답 위치 61/61/60/60이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `slow-start` — `SlowStartGrowthDiagram`, JSON 키 `slow-start-growth`

- 물음형 제목 예: `느린 시작에서 혼잡 윈도우는 얼마나 빨리 커질까?`
- 그릴 것: 값을 적은 노드를 위에서 아래로 — 「처음: 2」 → 「RTT 1 뒤: 4」 → 「RTT 2 뒤: 8」 → 「ssthresh 8에 이름 → 혼잡 회피」. 처음 RTT를 풀어 보이는 줄(다른 자리 — 「ACK 1: 3」 → 「ACK 2: 4」)을 곁에 둔다. **그래프·축을 그리지 않는다**(guide.md 「도식」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `per-ack` | ACK 하나마다 | 처음: 2·ACK 1·ACK 2·RTT 1 뒤: 4 | 확인 응답 하나마다 하나씩 늘어 RTT 한 번에 두 배가 된다 |
  | `per-rtt` | RTT마다 | 처음·RTT 1 뒤·RTT 2 뒤·ssthresh에 이름 | RTT마다 두 배로 커지다 ssthresh에 이르면 혼잡 회피로 넘어간다 |

- 요점 테스트: `per-rtt`에서 선명한 값 노드의 수가 차례로 2·4·8이고(라벨에서 수를 읽는다) 뒤 값이 앞 값의 두 배다. `per-ack`의 마지막 값이 `per-rtt`의 「RTT 1 뒤」 값과 같다.

#### 3-2. `congestion-avoidance` — `CongestionAvoidanceDiagram`, JSON 키 `congestion-avoidance`

- 물음형 제목 예: `ssthresh를 넘으면 혼잡 윈도우는 어떻게 커지고, 타임아웃이 나면 어디로 갈까?`
- 그릴 것: 값 노드 줄 — 「8」 → 「9」 → 「10」(RTT마다 — 곁말), 「타임아웃」 노드, 그 뒤 다른 자리에 「ssthresh 5」·「혼잡 윈도우 1」 → 「1 → 2 → 4 → 5」(느린 시작 — 본문대로) → 「혼잡 회피」. 그래프·축을 그리지 않는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `grow` | 하나씩 늘리기 | 8·9·10 | ssthresh에 이른 뒤에는 RTT마다 하나씩만 늘린다 |
  | `timeout` | 타임아웃 뒤 | 10·타임아웃·ssthresh 5·혼잡 윈도우 1·느린 시작 줄 | 타임아웃이 나면 ssthresh를 절반으로 낮추고 1부터 느린 시작을 다시 한다 |

- 요점 테스트: `grow`에서 선명한 값 노드의 수가 하나씩 는다(8·9·10). `timeout`에서 「ssthresh 5」의 수가 타임아웃 직전 값(10)의 절반이다(라벨에서 수를 읽는다).

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. step 6이 예시 값을 바꿨으면 본문·도식·요점 테스트를 그 값으로 맞춘다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 410개, 마지막 id는 `n410`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 느린 시작과 혼잡 회피의 셈을 RTT마다·ACK마다 손으로 다시 한다(본문·도식·n409). L14의 처리를 지켰는지 본다.
3. n409의 보기 넷이 정말 서로 다른 실수에서 나온 값인지, 정답이 RFC 5681의 규칙과 같은지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 10을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 9(빠른 회복)를 만들지 마라.** 이유: step 11의 범위다. 중복 ACK 셋 때의 셈(ssthresh + 3)을 이 step에서 쓰지 않는다.
- **혼잡 윈도우의 변화를 그래프로 그리지 마라.** 이유: guide.md 「도식」.
- **더 큰 초기 윈도우의 실험 규칙(있다면)을 표준처럼 쓰지 마라.** 이유: 상태가 다른 문서다 — step 6이 적은 상태대로 한 줄만.
