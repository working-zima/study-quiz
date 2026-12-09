# Step 3: selective-repeat-tcp-scheme

## 배경

phase 84는 네트워크 과목의 `tcp-retransmission`·`tcp-flow-congestion`을 만든다. 전체 계획·결정·공통 규칙은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
**이 step은 `tcp-retransmission`의 개념 둘(5 Selective Repeat ARQ, 6 TCP의 재전송 방식)의 글·문항·도식을 만든다.** 5는 `arq`에 딸린 개념이고, 6은 최상위 개념이다.

개념 6은 강의 수정 이력 **L13**의 처리를 가르친다 — 강의는 ARQ 셋을 소개하고 TCP가 그 가운데 무엇인지 말하지 않는다. TCP는 누적 확인 응답을 쓰지만 먼저 온 세그먼트를 버리지 않고, SACK을 켜면 빠진 것만 다시 보낼 수 있다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/84-network-retransmission-flow-congestion/index.json`의 step 0 `summary`(Selective Repeat의 동작·다른 이름·한국어 이름, TCP 재전송 방식의 절)와 step 1·2 `summary`
- `src/data/network/topics.json` — `tcp-retransmission`의 앞 개념 넷(특히 `go-back-n-arq`의 예와 확인 응답 표기의 약속), `tcp-udp.sequence-number`·`ack-number`(바이트 번호·누적 확인·먼저 온 것 보관 — 뜻을 맞춘다), `tcp-connection.three-way-handshake`(SYN — 한 줄로 다시 푼다)
- `docs/source/network/lecture-outline.md` 수정 이력 L13, `standards.md`의 RFC 9293·RFC 2018 항목
- 도식 선례: step 2의 `GoBackNDiagram`, `AckNumbersDiagram`(순서 번호와 확인 응답 번호)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `tcp-retransmission` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 5 | `tcp-retransmission.selective-repeat-arq` | Selective Repeat ARQ | `tcp-retransmission.arq` | guide.md 표 5행 전부. 받는 쪽이 뒤에 온 것을 받아 두고 개별 확인 응답, 빠진 것만 다시 보낸다, 빈자리가 채워지면 차례대로 넘긴다, 받는 쪽의 버퍼와 다시 맞추는 일, 다른 이름(SREJ·선택적 재전송 — step 0 결과대로). **Selective Repeat와 Go-Back-N**(4절 — 버리는가 받아 두는가, 무엇을 다시 보내는가, 확인 응답이 누적인가 개별인가). 예: 앞 개념과 같은 장면(윈도우 4, 세그먼트 0~3, 2가 사라짐)에서 B는 3을 받아 두고 3을 확인한다 → A는 2만 다시 보낸다 → B가 2·3을 차례대로 넘긴다(단계대로) |
| 6 | `tcp-retransmission.tcp-retransmission-scheme` | TCP의 재전송 방식 | — | guide.md 표 6행 전부(L13). 앞 셋과 달리 TCP는 바이트 번호(순서 번호)를 쓴다는 것을 한 줄로 다시 푼다(`tcp-udp.sequence-number`와 뜻을 맞춘다 — 이 개념부터 「예시 값」의 순서 번호 `20001`…을 쓴다). 누적 확인 응답(Go-Back-N과 같은 꼴), 먼저 온 세그먼트를 버리지 않는다(Go-Back-N과 다른 점 — RFC 9293의 말의 세기대로), SACK(받은 구간을 알린다, SYN의 SACK-Permitted로 둘 다 쓰기로 해야 켜진다 — 3-way handshake와 SYN을 한 줄로 푼다). 그래서 TCP를 셋 가운데 하나로 부르지 않는다. 다시 보내는 계기(타이머와 중복 확인 응답)는 이름과 한 줄만. **누적 확인 응답과 SACK**(4절). 예: `20001`·`21001`·`22001`·`23001`(1,000바이트씩) 가운데 `21001`이 사라지면 B는 뒤 둘을 받아 두고 확인 응답 번호 `21001`을 보낸다. SACK을 켰으면 `22001`~`24000`을 받았다는 구간도 함께 알린다(단계대로 — SACK 블록의 꼴은 쓰지 않는다) |

### 2. 문항 — `src/data/network/questions.json`에 `n396`~`n397`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n396` | `selective-repeat-arq` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 대가를 묻는다 — 예: Selective Repeat ARQ에서는 받는 쪽이 빠진 세그먼트 뒤에 도착한 세그먼트를 넣어 둘 공간을 마련해야 하나요?(예 — 받아 두었다가 빈자리가 채워지면 차례대로 넘기므로). 해설은 Go-Back-N과 무엇을 맞바꾸는지(다시 보내는 양과 받는 쪽의 일) 가르친다. 문제문에 「받아 두므로」 같은 이유를 쓰지 않는다 |
| `n397` | `tcp-retransmission-scheme` | 4지선다 「개념 비교」 — 본문과 다른 값으로 TCP의 동작을 묻는다. 예: 순서 번호 `40001`부터 1,000바이트씩 세그먼트 다섯을 보냈는데 `42001`부터의 세그먼트만 사라졌다. SACK을 쓰지 않는 TCP 연결에서 받는 쪽이 뒤 세그먼트들을 받은 뒤 하는 일로 맞는 것은(정답 — 뒤 세그먼트들을 가지고 있고 확인 응답 번호 42001을 보낸다, 오답 — 뒤 세그먼트들을 버리고 42001을 보낸다(Go-Back-N과 바꾼 것)·뒤 세그먼트마다 그 번호를 따로 확인한다(개별 확인과 바꾼 것)·확인 응답 번호 45001을 보낸다(누적 확인을 잊은 것)). **정답 위치 2** |

이 step이 끝나면 예 81·아니요 81, 정답 위치 59/59/59/58이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `selective-repeat-arq` — `SelectiveRepeatDiagram`, JSON 키 `selective-repeat`

- 물음형 제목 예: `받아 둔 세그먼트가 있으면 무엇만 다시 보낼까?`
- 그릴 것: 두 기둥. 처음 보내는 세그먼트 0·1·2(사라짐)·3, B가 보내는 개별 확인 응답(0·1·3), B 곁 「3을 받아 둠」, A가 다시 보내는 2(다른 자리의 다른 노드 id), B 곁 「2·3을 차례대로 넘김」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `buffer` | 받아 둔다 | 처음 보낸 0~3·개별 확인 응답·받아 둠 곁말 | 빠진 것 뒤에 온 것도 받아 두고 하나씩 확인한다 |
  | `resend` | 빠진 것만 다시 | 다시 보낸 2·차례대로 넘김 | 빠진 것만 다시 보내고, 빈자리가 채워지면 차례대로 넘긴다 |

- 요점 테스트: `resend`에서 선명한 「다시 보낸」 세그먼트 노드가 하나(2)다 — step 2의 `GoBackNDiagram`의 둘과 다르다. `buffer`에서 3에 대한 확인 응답 노드가 선명하다.

#### 3-2. `tcp-retransmission-scheme` — `TcpSackDiagram`, JSON 키 `tcp-sack`

- 물음형 제목 예: `TCP는 받아 둔 것을 어떻게 알릴까?`
- 그릴 것: 두 기둥. `20001`·`21001`(사라짐)·`22001`·`23001` 세그먼트, B 곁 「`22001`부터 둘을 받아 둠」, B가 보내는 확인 응답 노드 둘을 다른 자리에 — 「ACK 21001」(누적만)과 「ACK 21001 + 받은 구간 22001~24000」(SACK). A 쪽 결과 노드도 시나리오마다 다른 자리에 — 「무엇이 빠졌는지 모름」(곁말)과 「21001만 다시 보냄」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `cumulative` | 누적 확인 응답만 | 세그먼트 넷·받아 둠·ACK 21001 | 받아 둔 것이 있어도 확인 응답 번호는 빈자리에서 멈춘다 |
  | `sack` | SACK을 켰을 때 | 세그먼트 넷·받아 둠·SACK 확인 응답·21001만 다시 보냄 | 받은 구간을 함께 알려, 보낸 쪽이 빠진 것만 다시 보낸다 |

- 요점 테스트: 두 시나리오 모두 「받아 둠」이 선명하다(TCP는 버리지 않는다 — L13). `sack`에서만 받은 구간을 담은 확인 응답 노드가 선명하다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 397개, 마지막 id는 `n397`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 개념 6이 L13의 처리와 같은지 — TCP를 셋 가운데 하나로 부르지 않았는지 — 본다. 순서 번호·확인 응답 번호·구간을 손으로 다시 센다(`22001`~`24000`이 세그먼트 둘인지).
3. n397의 보기 넷을 RFC 9293·RFC 2018 근거로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/84-network-retransmission-flow-congestion/index.json`의 step 3을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 7~9를 만들지 마라.** 이유: step 4·5의 범위다. 타임아웃과 중복 확인 응답은 이 step에서 이름과 한 줄만 쓴다.
- **SACK 블록의 형식(옵션 번호·길이·왼쪽·오른쪽 가장자리 칸)을 쓰지 마라.** 이유: 기출이 묻지 않는다(guide.md 「배경」).
