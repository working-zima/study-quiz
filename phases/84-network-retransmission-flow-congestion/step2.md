# Step 2: stop-and-wait-go-back-n

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 `tcp-retransmission`의 개념 둘(3 Stop-and-Wait ARQ, 4 Go-Back-N ARQ)의 글·문항·도식을 만든다.** 둘 다 `arq`에 딸린 개념이다.

기출은 오류가 난 블록으로 되돌아가 그 뒤를 모두 다시 보내는 방식이 Go-Back-N이라는 것을 세 번 물었다([기출 2024-02-25 #21]·[기출 2025-08-24 #24]·[기출 2026-08-02 #19] — 보기 Go-Back-N·Selective·Adaptive·Stop-and-Wait).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 0 `summary`(Stop-and-Wait·Go-Back-N의 동작·장단점·다른 이름, 파이프라이닝이라는 이름, 효율 셈의 처리)와 step 1 `summary`
- `src/data/network/topics.json` — `tcp-retransmission`의 앞 개념 둘(`error-control`·`arq` — 이미 푼 낱말과 세그먼트 단위 번호의 약속), `tcp-udp.ack-number`(누적 확인 — 뜻을 맞춘다)
- `docs/source/network/raw/lecture.md`의 p291–p296(그림의 차례 — 문장을 옮기지 않는다)
- 도식 선례: step 1의 `ArqLoopDiagram`, `ThreeWayHandshakeDiagram`·`AckNumbersDiagram`(두 기둥 사이 차례), `PacketLossDiagram`(사라짐)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `tcp-retransmission` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `tcp-retransmission.stop-and-wait-arq` | Stop-and-Wait ARQ | `tcp-retransmission.arq` | guide.md 표 3행 전부. 하나 보내고 기다리는 차례, 타이머가 끝나면 같은 것을 다시 보낸다, 효율이 낮은 까닭(step 0 결과대로 — 셈은 근거가 보일 때만), 파이프라이닝과 윈도우(이름은 step 0 결과대로 — 한 줄씩, 딸린 둘의 바탕). 한국어 이름과 다른 이름(Idle RQ 등)은 step 0 결과대로. **Stop-and-Wait와 파이프라이닝**(4절). 예: A가 세그먼트 0을 보내고 ACK를 받은 뒤 1을 보낸다 → 1이 사라진다 → 타이머가 끝나 1을 다시 보낸다(단계대로) |
| 4 | `tcp-retransmission.go-back-n-arq` | Go-Back-N ARQ | `tcp-retransmission.arq` | guide.md 표 4행 전부. 윈도우만큼 이어 보내기, 받는 쪽은 차례대로 온 것만 받고 빠진 것 뒤를 버린다, 누적 확인 응답(`tcp-udp.ack-number`와 뜻을 맞춘 한 줄), 빠진 것부터 모두 다시 보낸다(타이머·REJ — step 0 결과대로), 장단점. 이름의 뜻. **Go-Back-N과 Stop-and-Wait**(4절). 예: 윈도우 4로 세그먼트 0~3을 보냈는데 2가 사라진다 → B는 3을 받아도 버리고 「1까지 받았다」만 알린다 → 2의 타이머가 끝나 A가 2·3을 다시 보낸다(단계대로 — 확인 응답을 「다음에 받을 번호」로 적을지 「받은 번호」로 적을지는 step 0 결과와 앞 개념의 약속대로 하나로 맞춘다) |

### 2. 문항 — `src/data/network/questions.json`에 `n393`~`n395`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n393` | `stop-and-wait-arq` | 4지선다 「원인과 결과」 — 왜 효율이 낮은지를 상황으로 묻는다. 예: 아주 먼 두 호스트가 Stop-and-Wait ARQ로 세그먼트를 주고받는데, 보내는 데 걸리는 시간보다 확인 응답이 돌아오기까지가 훨씬 길다. 이때 회선이 주로 어떤 상태로 있나(정답 — 보낸 쪽이 확인을 기다리느라 회선이 대부분 비어 있다, 오답 — 같은 세그먼트를 자꾸 다시 보내 붐빈다·받는 쪽 버퍼가 넘친다·여러 세그먼트가 이어져 회선이 꽉 찬다 — step 0 결과대로). **정답 위치 0** |
| `n394` | `go-back-n-arq` | 4지선다 「상황 적용」 — 본문과 다른 값으로. 예: 윈도우 5로 세그먼트 7~11을 보냈는데 9만 사라지고 나머지는 닿았다. Go-Back-N ARQ에서 보낸 쪽이 다시 보내는 세그먼트는(정답 9·10·11, 오답 — 9만(Selective Repeat와 바꾼 것)·7~11 전부(처음부터라고 헷갈린 것)·10·11만(사라진 것을 빼고 버려진 것만)). 기출의 방식 이름 넷 묶음을 쓰지 않는다. **정답 위치 1** |
| `n395` | `go-back-n-arq` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 받는 쪽의 동작을 묻는다 — 예: Go-Back-N ARQ에서 받는 쪽은 빠진 세그먼트 뒤에 제대로 도착한 세그먼트를 받아 두었다가 빈자리가 채워지면 함께 넘기나요?(아니요 — 버린다, 그래서 보낸 쪽이 뒤를 모두 다시 보낸다). 해설은 왜 버려도 되는지(받는 쪽이 단순해진다)와 무엇을 대가로 치르는지 가르친다 |

이 step이 끝나면 예 80·아니요 81, 정답 위치 59/59/58/58이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `stop-and-wait-arq` — `StopAndWaitDiagram`, JSON 키 `stop-and-wait`

- 물음형 제목 예: `하나씩 보내고 기다리면 무엇을 잃을까?`
- 그릴 것: 두 기둥(호스트 A·호스트 B), 위에서 아래로 `세그먼트 0` → `ACK`(0의 확인) → `세그먼트 1`(사라짐 — 끊긴 경로와 곁말) → A 곁 「타이머 끝남」 → `세그먼트 1`(다시 보냄) → `ACK`(1의 확인). A 곁에 곁말 「확인을 기다리는 동안 보내지 않는다」. 세로가 길면 시나리오로 나눈다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `normal` | 하나씩 주고받기 | 세그먼트 0과 그 ACK, 기다림 곁말 | 확인 응답이 와야 다음 것을 보낸다 — 그동안 회선이 논다 |
  | `loss` | 사라졌을 때 | 사라진 세그먼트 1·타이머 끝남·다시 보낸 세그먼트 1과 그 ACK | 확인이 오지 않아 타이머가 끝나면 같은 것을 다시 보낸다 |

- 요점 테스트: 어느 시나리오에서도 A에서 B로 가는 보이는 경로 둘이 위아래로 같은 높이에 겹치지 않는다(한 번에 하나). `loss`에서 「타이머 끝남」이 선명하다.

#### 3-2. `go-back-n-arq` — `GoBackNDiagram`, JSON 키 `go-back-n`

- 물음형 제목 예: `하나가 빠지면 보낸 쪽은 어디부터 다시 보낼까?`
- 그릴 것: 두 기둥. 처음 보내는 세그먼트 0·1·2(사라짐)·3을 위에서 아래로, B 곁에 3에 대한 곁말 「차례가 아니라 버림」, B가 보내는 누적 확인 응답 노드(본문의 꼴대로), A 곁 「2의 타이머 끝남」, 다시 보내는 2·3(다른 자리의 다른 노드 id).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `discard` | 받는 쪽이 버린다 | 처음 보낸 0~3·누적 확인 응답·「버림」 곁말 | 빠진 것 뒤에 온 것은 제대로 왔어도 버린다 |
  | `resend` | 빠진 것부터 다시 | 타이머 끝남·다시 보낸 2·3 | 빠진 것부터 그 뒤 것을 모두 다시 보낸다 |

- 요점 테스트: `resend`에서 선명한 「다시 보낸」 세그먼트 노드가 둘(2·3)이고, `discard`에서 3에 「버림」 곁말이 보인다. 본문 예의 번호와 같다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 395개, 마지막 id는 `n395`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. Go-Back-N의 예를 세그먼트마다 손으로 따라가 본다(누가 무엇을 보내고 버리고 다시 보내는가).
3. n393·n394의 보기 넷을 step 0의 근거로 하나씩 따져 정답이 하나뿐인지 본다. n394는 세그먼트마다 다시 센다.
4. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 2를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 5~9를 만들지 마라.** 이유: step 3~5의 범위다. Selective Repeat는 Go-Back-N과 견주는 한 줄만 쓴다.
- **TCP를 Go-Back-N이라고 쓰지 마라.** 이유: L13 — TCP는 누적 확인 응답을 쓰지만 먼저 온 세그먼트를 버리지 않는다. TCP의 방식은 개념 6의 몫이다.
- **순서 번호 공간과 윈도우 크기의 관계식을 쓰지 마라.** 이유: 기출이 묻지 않는다(guide.md 「배경」).
