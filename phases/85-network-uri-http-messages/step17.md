# Step 17: server-error-review

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-messages`의 마지막 개념(10 5xx 서버 오류)의 글·문항·도식을 더하고, 주제 전체를 통독한다.** HTTP 상태 코드에 딸린 개념이다(`parentId` `http-messages.status-codes`).
면접 수정 이력 I7(501은 다시 보내도 달라질 까닭이 없고, 503은 시간이 지나면 될 수 있다)을 따른다. 이 step이 phase 85의 마지막 step이다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 11~16 `summary`(500·501·503·`Retry-After`의 근거, 앞 개념이 쓴 예)
- `src/data/network/topics.json`의 `http-messages` 앞 개념 아홉(특히 `client-error-4xx`의 「4xx와 5xx」 짝 — 되풀이하지 않고 이어 쓴다), `uri-web-server.was`(WAS의 풀이 — 500 예에 쓴다면 같은 말로)
- `docs/source/network/interview-facts.md`의 Q29와 I7
- 도식 선례: step 16의 `ClientErrorCodesDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-messages` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 10 | `http-messages.server-error-5xx` | 5xx 서버 오류 | `http-messages.status-codes` | guide.md 표 10행 전부(I7). 5xx의 뜻, 500·501·503의 뜻과 근거(step 11 결과대로), 503과 `Retry-After`(한 줄 풀이 — 다시 시도하기 전에 기다릴 시간을 알리는 헤더), 502·504는 쓰지 않는다. 「4xx와 5xx」 짝은 앞 개념이 이미 견줬으므로 되짚기 한 줄만. 목록으로 쓰면 ADR-046 꼴로. **500과 503**(4절 — 무엇이 잘못됐는가, 기다리면 될 수 있는가). 예: WAS가 주문을 처리하다 예상하지 못한 오류를 만나 `500`, 점검 중인 서버가 `503`과 `Retry-After: 120`(120초 뒤에 다시 — 값은 예시라고 밝힌다)(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n444`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n444` | `server-error-5xx` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 503의 뜻과 다시 시도를 묻는다(step 11의 근거대로). 예: 서버가 점검 중이라며 503으로 답하고, 응답에 다시 시도하기 전에 기다릴 시간을 함께 담았다. 이 요청은 알려 준 시간이 지난 뒤 다시 보내면 처리될 수 있나요?(예 — 503은 일시적인 상태다). 해설은 500·501과 무엇이 다른지(501은 다시 보내도 달라질 까닭이 없다 — I7)를 가르친다 |

이 step이 끝나면 예 92·아니요 92, 정답 위치 65/65/65/65다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `server-error-5xx` — `ServerErrorCodesDiagram`, JSON 키 `server-error-codes`

- 물음형 제목 예: `서버 오류 가운데 기다리면 되는 것은 무엇일까?`
- 그릴 것: 두 기둥 「브라우저」·「서버」. 두 장면을 다른 자리에 — 요청 → 서버 곁 「예상하지 못한 오류」 → `500`(곁말 「서버 안에서 처리 실패」), 요청 → 서버 곁 「점검 중」 → `503` + `Retry-After: 120` → 브라우저 곁 「120초 뒤 다시 요청」 → 다시 요청 → 응답(점검이 끝났다는 것은 본문이 그 장면을 쓴 만큼만). 501은 본문이 예를 들었을 때만 셋째 장면으로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `internal` | 500 | 첫 장면 | 서버가 예상하지 못한 상황을 만나 처리하지 못하면 500으로 답한다 |
  | `unavailable` | 503 | 둘째 장면 | 503은 지금은 처리할 수 없다는 뜻이고, 기다릴 시간을 알려 주면 그 뒤에 다시 요청할 수 있다 |

- 요점 테스트: `unavailable`에서 선명한 요청 노드가 둘(처음과 다시)이고 `internal`에서는 하나다. `Retry-After` 노드는 `unavailable`에서만 선명하다.

위 도식 설계는 출발점이다. 본문(step 11 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

### 4. 주제 `http-messages` 통독과 phase 마무리 확인

쓰기를 마친 뒤 **주제 `http-messages`의 열 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — 요청줄·상태줄·헤더·본문·멱등·인증·WAS), 개념 사이의 어긋남(예시 경로·코드·헤더 줄의 꼴, 「요청 대상」·「상태 코드」·「이유 문구」라는 말),
되풀이(상태줄·범주·`Location`을 여러 곳이 다시 푸는 곳), 같은 사실을 여러 곳이 다르게 말하는 곳, 진행 안내 문장, L19~L22·I6·I7·I12의 처리가 지켜졌는지. 도식 열 개의 문구도 함께 읽는다.
그리고 **세 주제 사이**에서 같은 말이 같은 뜻인지 훑는다 — `uri-web-server`의 경로·쿼리·프래그먼트와 `http-messages`의 요청 대상, `http-basics`의 버전 이름과 `http-messages`의 요청줄·상태줄의 버전 칸. 어긋남은 summary에 적는다(고치지 않는다).

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 444개, 마지막 id는 `n444`이고, 예/아니요 184개(예 92·아니요 92), 4지선다 260개(정답 위치 65/65/65/65)다.
그에 더해 세 주제의 개념 수가 9·6·10이고 모든 개념에 도식이 붙었는지(`networkDiagramCoverage.test.ts`) 본다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 502·504를 쓰지 않았는가. 앞 개념의 「4xx와 5xx」와 겹치는 말을 되풀이하지 않았는가.
3. n444의 주장이 step 11의 근거로 정말 「예」인지 본다.
4. 위 통독을 하고 summary에 적는다.
5. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 17을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **502·504 같은 강의·면접에 없는 5xx를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 둔 것이다.
- **통독에서 찾은 앞 개념·다른 주제의 결함을 고치지 마라.** 이유: 범위가 겹치면 무엇이 어디서 바뀌었는지 따라갈 수 없다. summary에 적는다.
- **phase 86의 주제(헤더·캐시·쿠키)를 미리 만들지 마라.** 이유: 다음 phase의 범위다.
