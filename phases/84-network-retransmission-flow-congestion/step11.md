# Step 11: fast-recovery-review

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 `tcp-flow-congestion`의 마지막 개념(9 빠른 회복)의 글·문항·도식을 만들고, 주제 전체(9개념)를 통독한다.** 9는 `congestion-control`에 딸린 개념이다. 이 step은 문항이 둘이다.
쓰기를 마친 뒤 주제 전체를 통독하는 데 시간을 쓴다. phase의 마지막 step이다.

강의 수정 이력 **L14** — 빠른 회복의 조건은 중복 ACK 셋이고, 셈은 표준대로(ssthresh = FlightSize의 절반·2×SMSS 이상, 혼잡 윈도우 = ssthresh + 3×SMSS, 중복 ACK가 더 오면 하나씩, 새 ACK가 오면 ssthresh로) 쓴다. 강의 p326은 TCP Tahoe와 TCP Reno를 견준다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 6 `summary`(빠른 회복의 차례·3×SMSS의 까닭·Tahoe·Reno 이름의 처리, 「예시 값」 셈의 손 확인)와 step 7~10 `summary`
- `src/data/network/topics.json` — **`tcp-flow-congestion`의 앞 개념 여덟 전부**(특히 `congestion-window`·`slow-start`·`congestion-avoidance`의 값과 약속), `tcp-retransmission.duplicate-ack`·`fast-retransmit`(같은 과목의 풀이 — 뜻을 맞춘다, 이 주제 안에서 한 줄로 다시 푼다)
- `docs/source/network/lecture-outline.md` 수정 이력 L14, `standards.md`의 RFC 5681 항목과 「(phase 84 step 6)」 항목
- 도식 선례: step 10의 `SlowStartGrowthDiagram`·`CongestionAvoidanceDiagram`, `tcp-retransmission`의 `FastRetransmitDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `tcp-flow-congestion` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 9 | `tcp-flow-congestion.fast-recovery` | 빠른 회복 | `tcp-flow-congestion.congestion-control` | guide.md 표 9행 전부(L14). 빠른 재전송을 이 주제 안에서 한 줄로 다시 푼다(같은 번호의 중복 ACK 셋 → 타이머를 기다리지 않고 다시 보냄). 빠른 회복의 차례(셋째 중복 ACK → ssthresh → 다시 보냄 → 혼잡 윈도우 = ssthresh + 3 → 중복 ACK마다 하나씩 → 새 ACK에 ssthresh로 → 혼잡 회피), 3을 더하는 까닭과 느린 시작으로 돌아가지 않는 까닭(step 6 결과대로), Tahoe·Reno(이름의 처리는 step 6 결과대로). 계산 예: 혼잡 윈도우 20(FlightSize 20)에서 셋째 중복 ACK → ssthresh 10, 혼잡 윈도우 10 + 3 = 13 → 새 ACK → 10 → 혼잡 회피 11. 같은 때 빠른 회복이 없으면 혼잡 윈도우 1에서 느린 시작(단계대로). **빠른 회복과 타임아웃 뒤의 느린 시작**(4절 — 혼잡 윈도우가 어디까지 내려가는가, 왜 다르게 다루는가) |

### 2. 문항 — `src/data/network/questions.json`에 `n411`~`n412`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n411` | `fast-recovery` | 4지선다 「계산」 — 본문과 다른 값으로. 예: 혼잡 윈도우가 세그먼트 16이고 보냈지만 확인되지 않은 세그먼트도 16일 때 같은 번호의 중복 ACK를 세 번째로 받았다. 빠른 회복에 들어간 바로 그때 혼잡 윈도우는 세그먼트 몇인가(정답 11, 오답 — 8(3을 더하지 않은 것)·1(타임아웃 때의 동작과 바꾼 것)·19(줄이지 않고 3만 더한 것)). 해설은 ssthresh와 혼잡 윈도우를 단계대로 셈한다. **정답 위치 2** |
| `n412` | `fast-recovery` | 4지선다 「원리 이해」 — n411과 다른 것을 묻는다(셈이 아니라 까닭). 예: 중복 ACK 셋으로 손실을 알아챘을 때 빠른 회복이 혼잡 윈도우를 1로 내려 느린 시작부터 다시 하지 않는 까닭으로 맞는 것은(정답 — 중복 ACK가 계속 온다는 것은 뒤 세그먼트들이 받는 쪽에 닿고 있어 네트워크가 아직 데이터를 나르고 있다는 뜻이다(step 6이 확인한 말대로), 오답 — 받는 쪽 수신 버퍼가 비었다는 뜻이다(흐름 제어와 바꾼 것)·잃은 세그먼트가 하나도 없다는 뜻이다·재전송 타이머가 새로 켜졌기 때문이다). **정답 위치 3** |

이 step이 끝나면 예 84·아니요 84, 정답 위치 61/61/61/61이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `fast-recovery` — `FastRecoveryDiagram`, JSON 키 `fast-recovery`

- 물음형 제목 예: `중복 ACK 셋 뒤에 혼잡 윈도우는 어디까지 내려갈까?`
- 그릴 것: 값 노드 줄 — 「혼잡 윈도우 20」 → 「셋째 중복 ACK」. 그 아래 두 갈래를 다른 자리에 — 빠른 회복(「ssthresh 10 · 혼잡 윈도우 13」 → 「새 ACK: 10」 → 「혼잡 회피: 11」)과 빠른 회복이 없을 때(「ssthresh 10 · 혼잡 윈도우 1」 → 「느린 시작」). 갈래 이름(Tahoe·Reno)은 본문이 쓴 만큼만 곁말에. 그래프·축을 그리지 않는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `with` | 빠른 회복 | 20·셋째 중복 ACK·빠른 회복 갈래 | 절반으로 줄이고 셋을 더해 이어 가다, 새 ACK가 오면 ssthresh에서 혼잡 회피로 간다 |
  | `without` | 빠른 회복이 없으면 | 20·셋째 중복 ACK·1로 내려가는 갈래 | 빠른 회복이 없으면 1부터 느린 시작을 다시 한다 |

- 요점 테스트: `with`의 「혼잡 윈도우 13」이 「ssthresh 10」에 3을 더한 값이고, `with`의 마지막 값이 `without`의 혼잡 윈도우(1)보다 크다(라벨에서 수를 읽는다). 두 시나리오의 갈래 노드 집합이 겹치지 않는다.

위 도식 설계는 출발점이다. 본문(step 6 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

### 4. 주제 `tcp-flow-congestion` 통독

쓰기를 마친 뒤 **주제 `tcp-flow-congestion`의 아홉 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — RTT·MSS·라우터·확인 응답), 개념 사이의 어긋남(혼잡 윈도우를 바이트로 세는 자리와 세그먼트 수로 세는 자리, 예시 값이 개념마다 이어지는지), 되풀이(흐름 제어와 혼잡 제어의 짝, ssthresh·FlightSize의 풀이를 여러 곳이 다시 하는 곳),
같은 사실을 여러 곳이 다르게 말하는 곳, 진행 안내 문장, L14·I13의 처리가 지켜졌는지. 도식 아홉 개의 문구도 함께 읽는다.
그리고 두 주제(`tcp-retransmission`·`tcp-flow-congestion`)가 같은 낱말(확인 응답·중복 ACK·빠른 재전송·RTT·세그먼트 단위 번호)을 같은 뜻·같은 이름으로 쓰는지 견준다 — 어긋나면 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 412개, 마지막 id는 `n412`, 예 84·아니요 84, 정답 위치 61/61/61/61이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 빠른 회복의 셈을 손으로 다시 한다(본문·도식·n411).
3. n411·n412의 보기 넷을 RFC 5681 §3.2로 하나씩 따져 정답이 하나뿐인지 본다. 같은 개념의 두 문항이 서로 다른 것을 묻는지 본다.
4. 주제 `tcp-flow-congestion`의 아홉 개념을 통독한다(「작업」 4). 도식 아홉 개의 문구도 함께 읽는다.
5. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 11을 갱신한다(「앞 개념에 고칠 것」에 통독 결과).

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **NewReno의 부분 확인 응답 처리, SACK 기반 손실 회복 같은 세부를 쓰지 마라.** 이유: 기출이 묻지 않는다(guide.md 「배경」). Reno라는 이름이 필요할 때만 step 6이 확인한 문서를 가리킨다.
- **step 7~10의 개념·문항·도식과 주제 `tcp-retransmission`을 고치지 마라.** 이유: 다른 step의 범위다. 통독에서 고칠 것을 찾으면 summary에 적는다.
