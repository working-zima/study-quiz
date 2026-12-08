# Step 5: fast-retransmit-review

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 `tcp-retransmission`의 마지막 개념(9 빠른 재전송)의 글·문항·도식을 만들고, 주제 전체(9개념)를 통독한다.** 9는 `duplicate-ack`에 딸린 개념이다.
쓰기를 마친 뒤 주제 전체를 통독하는 데 시간을 쓴다.

개념 9는 강의 수정 이력 **L12**의 처리를 가르친다 — 강의 p299는 조건을 「중복 세그먼트가 수신되면」으로 적었고 그림의 중복 ACK를 「n+2번째 세그먼트 보내 줘」로 적었다. 조건은 같은 번호의 중복 **ACK** 셋이다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 0 `summary`(빠른 재전송의 조건과 셋을 기다리는 까닭)와 step 1~4 `summary`
- `src/data/network/topics.json` — **`tcp-retransmission`의 앞 개념 여덟 전부**(특히 `duplicate-ack`의 예와 `retransmission-timeout`), 앞 phase의 `tcp-udp.tcp`·`ack-number`(뜻을 맞춘다)
- `docs/source/network/lecture-outline.md` 수정 이력 L12, `standards.md`의 RFC 5681 항목
- 도식 선례: step 4의 `DuplicateAckDiagram`·`RtoTimerDiagram`, `AckNumbersDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `tcp-retransmission` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 9 | `tcp-retransmission.fast-retransmit` | 빠른 재전송 | `tcp-retransmission.duplicate-ack` | guide.md 표 9행 전부(L12). 같은 번호의 중복 ACK 셋을 받으면 타이머를 기다리지 않고 그 번호의 세그먼트를 다시 보낸다, 조건은 데이터 세그먼트의 중복이 아니라 중복 ACK, 셋을 기다리는 까닭(step 0 결과대로), 「빠르다」는 타이머보다 먼저라는 뜻. 그 뒤 보내는 양을 맞추는 일은 혼잡 제어가 한다는 한 줄(진행 안내 없이 — 방식은 쓰지 않는다). **빠른 재전송과 타임아웃 재전송**(4절). 예: 앞 개념의 장면에서 세 번째 중복 ACK `21001`을 받는 순간 A가 `21001` 세그먼트를 다시 보낸다 → B가 빈자리를 채우고 확인 응답 번호 `25001`을 보낸다(단계대로 — `25001`이 왜 나오는지 바이트를 세어 보인다) |

### 2. 문항 — `src/data/network/questions.json`에 `n400`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n400` | `fast-retransmit` | 4지선다 「상황 적용」 — 본문과 다른 값으로 계기를 묻는다. 예: 순서 번호 40001부터 1,000바이트씩 세그먼트 여섯을 보냈는데 41001부터의 세그먼트가 사라졌다. 보낸 쪽이 재전송 타이머가 끝나기 전에 그 세그먼트를 다시 보내게 되는 때는(정답 — 확인 응답 번호 41001을 담은 중복 ACK를 세 번째로 받았을 때, 오답 — 41001부터의 세그먼트가 두 번 도착했다는 알림을 받았을 때(L12의 「중복 세그먼트」)·확인 응답 번호 42001을 받았을 때(다음 번호와 헷갈린 것)·중복 ACK를 처음 하나 받았을 때(셋을 잊은 것)). **정답 위치 0** |

이 step이 끝나면 예 81·아니요 82, 정답 위치 60/59/59/59다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `fast-retransmit` — `FastRetransmitDiagram`, JSON 키 `fast-retransmit`

- 물음형 제목 예: `타이머가 끝나기 전에 다시 보낼 수 있을까?`
- 그릴 것: 두 기둥. 앞 개념의 장면을 줄여 — `21001`(사라짐), 중복 ACK `21001` 셋을 「첫째·둘째·셋째」 곁말과 함께, A 곁 결과 노드를 시나리오마다 다른 자리에 — 「셋째 중복 ACK에서 `21001`을 다시 보냄」(빠른 재전송)과 「타이머가 끝날 때까지 기다림 → 다시 보냄」(빠른 재전송이 없으면 — 본문이 그 견줌을 쓴 만큼). B의 확인 응답 `25001`.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `fast` | 중복 ACK 셋에서 | 중복 ACK 셋·셋째에서 다시 보냄·ACK 25001 | 같은 번호의 중복 ACK 셋을 받자마자 다시 보낸다 |
  | `timer` | 타이머를 기다리면 | 사라진 21001·타이머 끝남·다시 보냄 | 중복 ACK를 쓰지 않으면 타이머가 끝날 때까지 기다린다 |

- 요점 테스트: `fast`에서 선명한 중복 ACK 노드가 셋이고 그 라벨의 번호가 모두 같다. `fast`의 「다시 보냄」 노드가 `timer`의 「다시 보냄」 노드보다 위(먼저)에 있다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

### 4. 주제 `tcp-retransmission` 통독

쓰기를 마친 뒤 **주제 `tcp-retransmission`의 아홉 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게), 개념 사이의 어긋남(확인 응답을 「다음에 받을 번호」로 적는 꼴, 세그먼트 단위 번호와 바이트 번호를 오가는 자리), 되풀이(타이머·누적 확인 응답·FEC를 여러 곳이 다시 푸는 곳),
같은 사실을 여러 곳이 다르게 말하는 곳, 진행 안내 문장, L12·L13·I2의 처리가 지켜졌는지. 도식 아홉 개의 문구도 함께 읽는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 400개, 마지막 id는 `n400`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 예의 `25001`을 바이트로 다시 센다.
3. n400의 보기 넷을 RFC 5681 §3.2로 하나씩 따져 정답이 하나뿐인지 본다.
4. 주제 `tcp-retransmission`의 아홉 개념을 통독한다(「작업」 4). 도식 아홉 개의 문구도 함께 읽는다.
5. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 5를 갱신한다(「앞 개념에 고칠 것」에 통독 결과).

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **빠른 회복(혼잡 윈도우를 ssthresh + 3으로 두는 것)을 쓰지 마라.** 이유: 주제 `tcp-flow-congestion`의 개념 9다. 보내는 양은 혼잡 제어가 다시 맞춘다는 한 줄만 쓴다.
- **`tcp-flow-congestion`의 개념을 만들지 마라.** 이유: step 7~11의 범위다.
- **step 1~4의 개념·문항·도식을 고치지 마라.** 이유: 다른 step의 범위다. 통독에서 고칠 것을 찾으면 summary에 적는다.
