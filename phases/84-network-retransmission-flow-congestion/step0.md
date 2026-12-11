# Step 0: retransmission-sources

## 배경

phase 84는 네트워크 과목의 강의 주제 둘 — `tcp-retransmission`(TCP 재전송과 ARQ)·`tcp-flow-congestion`(TCP 흐름 제어와 혼잡 제어) — 을 만든다. 전체 계획과 결정은 `phases/84-network-retransmission-flow-congestion/guide.md`에 있다.
step 1~5가 `tcp-retransmission`의 개념 9개(오류 제어, ARQ, Stop-and-Wait ARQ, Go-Back-N ARQ, Selective Repeat ARQ, TCP의 재전송 방식, 재전송 타임아웃, 중복 ACK, 빠른 재전송)를 쓰기 전에,
**이 step은 그 개념들이 쓸 사실을 강의·표준으로 확인하고 출처 문서에 남긴다.** 데이터·코드는 고치지 않는다. 뒤 step은 이 step이 남긴 기록과 summary를 보고 무엇을 쓰고 무엇을 쓰지 않을지 정한다.

강의(Ch4-7 p281–p300)가 범위와 순서를 정하고, 설명은 IETF RFC와 ITU-T 권고로 채운다. 강의 수정 이력 L12(빠른 재전송의 조건)·L13(TCP와 ARQ 세 방식)이 이미 있다.
기출 9문항은 모두 일반 ARQ와 오류 제어를 묻는다 — Go-Back-N([기출 2024-02-25 #21]·[기출 2025-08-24 #24]·[기출 2026-08-02 #19]), Adaptive ARQ([기출 2024-08-25 #21]·[기출 2025-05-25 #18]·[기출 2026-02-01 #21]),
ACK를 정해진 시간 안에 받지 못하면 다시 보내는 기능이 오류 제어([기출 2024-02-25 #24]·[기출 2026-05-17 #19]), 자동 재전송 기법이 아닌 것이 FEC([기출 2025-11-02 #23]).

## 읽어야 할 파일

- guide.md 「출처 step(0·6)의 공통」이 적은 파일 전부 — 특히 「배경」, 「두 주제와 개념 18개」의 `tcp-retransmission` 표, 「예시 값」, 「출처」
- `docs/source/network/standards.md`의 기존 항목 — RFC 9293(§3.1·§3.4·§3.10.7.4 줄), RFC 5681(중복 ACK·빠른 재전송), RFC 2018(SACK), ITU-T X.200, phase 83의 FEC 항목(RFC 5052 등 — `transmission-media.channel-coding`의 근거). **있는 사실을 다시 찾지 않는다**
- `docs/source/network/lecture-outline.md`의 「Ch4-7 TCP 재전송 기능」 절과 수정 이력 L12·L13, `docs/source/network/raw/lecture.md`의 p281–p300(그림의 내용 — 문장을 옮기지 않는다)
- `docs/source/network/interview-facts.md`의 Q22와 I2
- `src/data/network/topics.json`의 `tcp-udp.tcp`·`sequence-number`·`ack-number`·`tcp-header`, `transmission-media.channel-coding`, `icmp.ping`(RTT) — 이미 가르친 사실(뜻을 맞춘다)

## 작업

### 1. 확인할 것 — 하나씩 허용한 출처를 실제로 열어 확인한다

볼 곳: RFC 3366(BCP 62 — 링크 ARQ 권고, Stop-and-wait·sliding window·Go-Back-N(REJ)·Selective Repeat(SREJ)·FEC·hybrid ARQ·adaptive ARQ), RFC 6298(재전송 타이머), RFC 9293(TCP — 재전송·확인 응답·먼저 온 세그먼트), RFC 5681(§2·§3.2·§4.2), RFC 2018,
ITU-T X.200(OSI 기본 참조 모델 — 계층 기능 목록: 오류 검출·확인 응답·흐름 제어·순서), ITU-T X.25 LAPB 또는 Q.921 LAPD(REJ·SREJ 절차 — 필요한 만큼만), ITU-T 용어 권고(ARQ의 정의가 있으면).
**판을 적는다** — RFC는 번호·상태·Updated by·Obsoleted by, ITU-T는 권고 번호·판(MM/YYYY)·상태. 응답이 느리면 `curl -4`로 다시 받는다. itu.int는 `Accept` 머리를 붙여 받는다.
**한국어 이름**: 개념마다 학습자에게 보일 한국어 이름(오류 제어·자동 재전송 요구·정지-대기·파이프라이닝·누적 확인 응답·개별 확인 응답·선택적 재전송·선택적 확인 응답·재전송 타이머·재전송 타임아웃·중복 ACK·빠른 재전송)을 정하고 고른 까닭을 적는다 — 강의가 쓴 이름을 먼저 본다.

| # | 개념 | 확인할 것 | 볼 곳(예) |
|---|---|---|---|
| a | `error-control` | **오류 제어**의 뜻(전송 중 오류를 찾아내고 바로잡는 기능 — 어느 문서의 말인지), 전송 중 생기는 잘못의 갈래(손실·손상·중복·차례 바뀜 — RFC 9293이 TCP가 바로잡는다고 드는 것), 바로잡는 두 갈래(FEC와 재전송 — RFC 3366의 말, phase 83 FEC 항목과 뜻을 맞춘다), TCP가 재전송으로 바로잡는다는 것(I2 — 이미 있다). **「프로토콜의 기본 기능」 목록**(오류 제어·흐름 제어·순서 제어·연결 제어)을 묶어 말하는 허용 출처가 있는지(X.200의 계층 기능 목록 등) — **[기출 2024-02-25 #24]·[기출 2026-05-17 #19]**(ACK를 정해진 시간 안에 받지 못하면 다시 보내는 기능 = 오류 제어)가 표준의 말과 맞는지, 그 기능 이름 묶음이 표준에 없으면 E 항목 후보(본문은 「오류 제어」를 표준의 말로 가르치고 목록은 쓰지 않는다) | X.200, RFC 3366, RFC 9293 §2.2·§3.4, 기존 RFC 9293 항목 |
| b | `arq` | **ARQ**의 정의와 이름(Automatic Repeat reQuest — 문서의 표기, 한국어 이름), 갖추는 것(오류 검출·확인 응답·타이머·번호), 확인 응답이 사라진 경우와 중복 받기를 번호로 가린다는 것, 데이터 링크(프레임)와 전송 계층에서 모두 쓰인다는 것, **FEC와 ARQ의 차이**(되돌아가는 길·기다림·여분 비트 — 문서의 말만), 하이브리드 ARQ. **[기출 2025-11-02 #23]**(FEC는 자동 재전송 기법이 아니다)가 문서와 맞는지. **「Adaptive ARQ」**: RFC 3366의 adaptive ARQ(적응형 FEC를 섞은 하이브리드 ARQ)와, 시험이 정답으로 보는 「전송 효율을 높이려고 프레임 길이를 동적으로 바꾸는 ARQ」(**[기출 2024-08-25 #21]·[기출 2025-05-25 #18]·[기출 2026-02-01 #21]**)를 견준다 — 프레임 길이를 바꾸는 ARQ를 말하는 허용 출처가 없으면 **E 항목**(본문은 「자격시험은 ~를 Adaptive ARQ라 부른다」 한 줄만, 사실처럼 가르치지 않는다) | RFC 3366 §1·§2 등, ITU-T 용어 권고, X.25·Q.921 |
| c | `stop-and-wait-arq` | 하나 보내고 확인 응답을 기다리는 방식의 정의(RFC 3366의 말), 번호가 0·1 둘이면 되는지(근거가 있을 때만), 효율이 낮은 까닭(왕복 동안 논다 — 문서가 말하는 만큼, 이용률 식은 문서가 보일 때만), **파이프라이닝**이라는 이름이 허용 출처에 있는지(없으면 「확인을 기다리지 않고 여럿을 이어 보낸다」는 말로만 쓰게 하고 이름은 강의 p293의 이름으로), sliding window ARQ의 윈도우 뜻. 기출 보기의 「Idle-RQ」라는 다른 이름이 허용 출처에 있는지(없으면 쓰지 않는다) | RFC 3366, 강의 p291–p293 |
| d | `go-back-n-arq` | 받는 쪽이 차례대로 온 것만 받고 뒤를 버린다, 누적 확인 응답, 보낸 쪽이 빠진 것부터 뒤를 모두 다시 보낸다(타이머 만료와 REJ), 받는 쪽 버퍼가 거의 필요 없다·이미 받은 것까지 다시 보낸다는 장단점 — 문서의 말. 다른 이름 Reject(REJ). **[기출 2024-02-25 #21]·[기출 2025-08-24 #24]·[기출 2026-08-02 #19]**(오류가 난 블록으로 되돌아가 그 뒤를 모두 다시 보내는 방식)가 문서와 맞는지 | RFC 3366, X.25 LAPB·Q.921의 REJ 절차, 강의 p294–p296 |
| e | `selective-repeat-arq` | 받는 쪽이 뒤에 온 것을 받아 두고 개별 확인 응답, 빠진 것만 다시 보낸다, 받는 쪽 버퍼와 다시 맞추기가 필요하다 — 문서의 말. 다른 이름 Selective Reject(SREJ), 한국어 이름 「선택적 재전송」(기출 보기가 쓰는 이름 — 허용 출처의 이름이 아니면 그렇다고 적는다) | RFC 3366, X.25·Q.921의 SREJ 절차, 강의 p297–p298 |
| f | `tcp-retransmission-scheme` | L13의 처리를 다시 확인하고 필요한 절만 더한다 — TCP 확인 응답이 누적이라는 것(RFC 9293 §3.4), 먼저 온 세그먼트를 버리지 말고 가지고 있어야 한다는 것(§3.10.7.4의 SHOULD — 말의 세기를 적는다), SACK(RFC 2018 — 이미 있다)과 SACK-Permitted를 SYN에 싣는다는 것. 이 셋 말고 기존 항목에 없는 것만 찾는다 | 기존 RFC 9293·2018 항목, RFC 9293 §3.4·§3.10.7.4 |
| g | `retransmission-timeout` | **RFC 6298** — 재전송 타이머를 켜고 끄는 규칙(언제 켜고, 확인 응답이 오면 어떻게 하고, 만료되면 무엇을 다시 보내는가), RTO의 셈(SRTT·RTTVAR, 처음 잰 RTT로 정하는 첫 값, 그 뒤 갱신하는 식의 꼴과 상수, RTO = SRTT + max(G, K×RTTVAR)의 K, **1초 하한**, 첫 RTT를 재기 전의 처음 RTO, 상한), 만료될 때마다 두 배(백오프), 다시 보낸 세그먼트의 RTT를 재지 않는다(Karn — 근거가 있을 때 한 줄). **RTT**의 뜻(문서의 말 — `icmp.ping`의 왕복 시간과 맞는지). guide.md 「예시 값」의 RTO 셈(처음 RTT `400 ms` → SRTT `400 ms`·RTTVAR `200 ms`·RTO `1200 ms` → 만료 뒤 `2.4 s`)이 RFC 6298의 셈과 맞는지 손으로 확인해 summary에 적는다(G를 무시해도 되는 까닭 포함). 강의 p285·p288의 타임아웃 설명이 표준과 맞는지 | RFC 6298 §2·§3·§5, RFC 9293 §3.8.1 |
| h | `duplicate-ack` | 중복 ACK의 정의(RFC 5681 §2 — 이미 있다), 받는 쪽이 차례가 어긋난 세그먼트를 받으면 중복 ACK를 바로 보내야 한다는 것(§4.2 — 말의 세기), 중복 ACK가 손실 말고도 차례 바뀜·복제로 생긴다는 것(§3.2 — 문서의 말), 그래서 하나만으로 잃었다고 보지 않는다는 것. 강의 p285–p287의 그림(n+1번을 잃으면 받는 쪽이 「n+1번 보내 줘」를 되풀이한다)이 표준과 맞는지(L12가 「맞다」고 했다 — 다시 찾지 않는다) | RFC 5681 §2·§3.2·§4.2 |
| i | `fast-retransmit` | L12의 처리(중복 ACK 셋 — 이미 있다)를 다시 확인하고, 셋을 기다리는 까닭을 문서가 말하는지(§3.2), 빠른 재전송과 빠른 회복이 한 절에서 함께 정해진다는 것 — 이 주제는 빠른 재전송만 쓴다 | RFC 5681 §3.2 |

빠진 것을 읽다가 찾으면 더한다. **ARQ의 순서 번호 공간과 윈도우 크기의 관계식, HDLC·LAPB 프레임 형식과 감독 프레임 전체, TCP 타임스탬프 옵션, SACK 블록의 형식, Karn 알고리즘의 세부는 확인하지 않는다**(guide.md 「배경」).
흐름 제어·혼잡 제어(step 6의 몫)를 정리하지 않는다 — 단, 「Stop-and-Wait이 흐름 제어 구실도 한다」를 RFC 3366이 말하면 그 줄은 적어 두고 step 6이 쓰게 「쓰일 곳」에 `tcp-flow-congestion.flow-control`을 적는다.

### 2. `docs/source/network/standards.md`·`exam-notes.md`·(필요하면) `lecture-outline.md`

guide.md 「출처 step의 공통」의 꼴대로 더한다. 이 step이 phase 84의 첫 출처 step이다 — `exam-notes.md`의 소개 문단을 「E56~는 phase 84(`tcp-retransmission`·`tcp-flow-congestion`)가 더한다」로 시작한다.
새 항목은 둘셋에 모은다(예: 「(phase 84 step 0) RFC 3366 — Advice to link designers on link ARQ」, 「(phase 84 step 0) RFC 6298 — Computing TCP's Retransmission Timer」, 「(phase 84 step 0) ITU-T 링크 계층 절차 — X.25 LAPB/Q.921의 REJ·SREJ」). RFC 9293·5681·2018·X.200은 기존 항목에 줄로 더한다.
강의 Ch4-7의 주장 가운데 L12·L13이 다루지 않은 표준과의 차이를 찾으면 `lecture-outline.md` 수정 이력 끝에 다음 L 번호로 더한다(없으면 더하지 않는다).

미리 본 것 — 판정은 이 step이 출처를 읽고 한다:
- 「Adaptive ARQ = 프레임 길이를 동적으로 바꾸는 ARQ」 — RFC 3366의 adaptive ARQ는 다른 뜻으로 보인다(적응형 FEC를 섞은 하이브리드 ARQ). 다르면 E 항목.
- 「프로토콜의 기본 기능」 목록 — X.200에 같은 묶음이 없으면 E 항목 후보(시험의 정답 「오류 제어」 자체는 표준의 말과 맞을 수 있다 — 맞는 것과 다른 것을 갈라 적는다).

### 3. summary — 뒤 step이 이것을 보고 쓴다

`tcp-retransmission`의 개념 1~9마다 한 줄씩(guide.md 「출처 step의 공통」의 summary 꼴). 특히 다음을 개념 step이 그대로 쓸 수 있게 적는다.
- 오류 제어의 뜻과 근거, 잘못의 갈래, FEC와 재전송, 「프로토콜 기능」 목록의 처리.
- ARQ의 정의·이름·갖추는 것, FEC와의 차이(문서의 말), Adaptive ARQ의 처리(E 번호), 이 주제가 쓸 단위 이름(세그먼트)과 데이터 링크의 이름(프레임).
- Stop-and-Wait·Go-Back-N·Selective Repeat의 동작·장단점·다른 이름(REJ·SREJ·Idle-RQ)·한국어 이름, 파이프라이닝이라는 이름을 쓸 수 있는지, 효율 셈을 쓸 수 있는지.
- RTO 셈의 꼴·상수·하한·처음 값·백오프와, 「예시 값」 셈의 손 확인 결과(맞지 않으면 고친 값).
- 중복 ACK의 정의·보내는 때·생기는 까닭 셋, 빠른 재전송의 조건과 셋을 기다리는 까닭.
- 기출 판정 줄: Go-Back-N 셋, Adaptive ARQ 셋, 오류 제어 둘, FEC 하나.
끝에 「사용자 확인」 칸 — 없으면 「없음」.

## Acceptance Criteria

guide.md 「출처 step의 공통」의 AC(`npm test`, `git status --porcelain`, `git diff --stat`).

## 검증 절차

guide.md 「출처 step의 공통」의 검증 절차대로 하고 `phases/84-network-retransmission-flow-congestion/index.json`의 step 0을 갱신한다.

## 금지사항

guide.md 「출처 step의 공통」의 금지와 「모든 step의 공통 금지」를 따른다. 그에 더해:

- **흐름 제어·슬라이딩 윈도우·XON/XOFF·혼잡 제어(step 6의 몫)를 정리하지 마라.** 이유: 범위가 겹치면 뒤 step이 무엇을 근거로 쓸지 흐려진다.
- **강의가 가리킨 교재(Kurose)나 위키백과에서 ARQ의 정의를 가져오지 마라.** 이유: 허용한 출처가 아니다(guide.md 「출처」).
