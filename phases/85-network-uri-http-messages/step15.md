# Step 15: success-redirection

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `http-messages`에 개념 둘(7 2xx 성공 응답, 8 3xx 리다이렉션)의 글·문항·도식을 더한다.** 둘 다 HTTP 상태 코드에 딸린 개념이다(`parentId` `http-messages.status-codes`).
강의 수정 이력 L22(304는 저장해 둔 사본을 쓰라는 응답, Location으로 옮기는 3xx는 301·302·307·308)와 면접 수정 이력 I6(리다이렉션의 정의)·I12(「URL 간소화」를 쓰지 않는다)를 따른다. 면접 Q28이 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 11~14 `summary`(2xx 넷의 근거, 3xx 넷과 영구/임시·메서드 바꿈의 근거, 304 한 줄, 앞 개념이 쓴 예 — `POST /orders`·`/orders/1001`)
- `src/data/network/topics.json`의 `http-messages` 앞 개념 여섯(특히 `get-post`의 201·`Location` 한 줄, `status-codes`의 범주 — 같은 말로)
- `docs/source/network/interview-facts.md`의 Q28과 I6·I12
- 도식 선례: step 14의 `StatusCodeClassesDiagram`, `HttpExchangeDiagram`(step 7 — 두 기둥 사이의 요청·응답)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-messages` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 7 | `http-messages.success-2xx` | 2xx 성공 응답 | `http-messages.status-codes` | guide.md 표 7행 전부. 2xx의 뜻, 200·201·202·204의 뜻(근거는 step 11 결과대로), 강의의 짝(200-GET·201-POST)이 규칙이 아니라 예라는 것(한 메서드에 여러 코드가 올 수 있다 — 근거대로). 목록으로 쓰면 ADR-046 꼴로. **200과 204**(4절), **201과 202**(4절). 예: `POST /orders`에 201과 `Location: /orders/1001`, 오래 걸리는 처리를 맡긴 요청에 202, 본문 없이 끝난 처리에 204 |
| 8 | `http-messages.redirection-3xx` | 3xx 리다이렉션 | `http-messages.status-codes` | guide.md 표 8행 전부(L22·I6·I12). 3xx의 뜻, 301·302·307·308과 `Location`(한 줄 풀이), 영구와 임시의 차이(근거대로), 307·308은 메서드를 바꾸지 않는다는 것(근거대로 한 줄), 쓰임(주소를 옮긴 뒤 잇기·점검 중 잠시·`http`를 `https`로 — 「URL 간소화」 금지), 304는 다른 곳으로 보내지 않고 저장해 둔 사본을 쓰라는 응답이고 본문이 없다(한 줄 — 조건부 요청 헤더와 캐시 세부 금지). **영구 이동과 임시 이동**(4절), **301·302와 304**(4절). 예: 브라우저가 `/old-guide`를 요청하면 — 첫째, 서버가 `301`과 `Location: /docs/guide`로 답하고, 둘째, 브라우저가 `/docs/guide`를 다시 요청하고, 셋째, 서버가 `200`과 문서를 돌려준다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n440`~`n441`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n440` | `success-2xx` | 4지선다 「상황 적용」 — 장면이 코드 하나만 맞게 조건을 준다(guide.md 「문항」 4항). 예: 브라우저가 /notes/9 를 지워 달라는 요청을 보냈고, 서버는 지우기를 마쳤지만 돌려줄 내용은 없어 본문 없이 응답하려 한다. 알맞은 상태 코드는?(정답 — 204 No Content, 오답 — 200 OK(본문에 결과를 담을 때)·201 Created(새 자원을 만들었을 때)·202 Accepted(아직 처리를 마치지 않았을 때)). 「지우기를 마쳤다」·「본문 없이」 두 조건이 정답을 하나로 세우는지 step 11의 근거로 따진다. **정답 위치 2** |
| `n441` | `redirection-3xx` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 임시 이동의 뜻을 묻는다(step 11의 근거대로). 예: 점검 동안 shop.example.com/help 를 잠시 다른 주소로 보내려고 서버가 302로 응답했다. 이 응답은 앞으로도 원래 주소 /help 를 계속 쓰라는 뜻을 담고 있나요?(예 — 임시 이동은 옛 주소를 그대로 두고 잠시 다른 곳으로 보낸다, 영구 이동 301·308과 다르다). 근거의 말과 주장이 맞지 않으면 다른 「예」 주장(예: 301을 받은 브라우저가 Location의 주소로 다시 요청하는가)으로 바꾸고 summary에 적는다 |

이 step이 끝나면 예 91·아니요 91, 정답 위치 65/65/65/64다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `success-2xx` — `SuccessCodesDiagram`, JSON 키 `success-codes`

- 물음형 제목 예: `성공 응답은 어떤 경우에 어떤 코드일까?`
- 그릴 것: 「2xx 성공」 그룹 박스 안에 코드 노드 넷(`200 OK`·`201 Created`·`202 Accepted`·`204 No Content`)을 세로로. 각 코드 곁에 가르는 조건 노드 — 「결과를 본문에 담음」·「새 자원을 만듦」·「처리를 아직 마치지 않음」·「돌려줄 본문이 없음」. 견줄 짝을 시나리오로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `body` | 본문이 있나 | 200·204와 그 조건 | 처리를 마쳤어도 돌려줄 본문이 있으면 200, 없으면 204다 |
  | `done` | 끝났나 | 201·202와 그 조건 | 새 자원을 만들어 끝냈으면 201, 받기만 하고 처리가 남았으면 202다 |

- 요점 테스트: 두 시나리오의 선명한 코드 노드 집합이 겹치지 않고 합치면 넷이다. 코드 노드가 위에서 아래로 200 → 201 → 202 → 204 차례다.

#### 3-2. `redirection-3xx` — `RedirectCodesDiagram`, JSON 키 `redirect-codes`

- 물음형 제목 예: `3xx를 받은 브라우저는 무엇을 할까?`
- 그릴 것: 두 기둥 「브라우저」·「서버」. 리다이렉트 줄 — 요청 `/old-guide`, 응답 `301` + `Location: /docs/guide`(두 줄 노드나 넓은 노드), 다시 요청 `/docs/guide`, 응답 `200`. 304 줄은 다른 자리에 — 요청 `/docs/guide`(저장해 둔 사본이 있음 — 조건부 요청의 헤더 이름은 쓰지 않는다), 응답 `304`(본문 없음), 브라우저 곁 「저장해 둔 사본을 씀」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `moved` | 301 | 리다이렉트 줄 넷 | 301을 받으면 브라우저가 `Location`의 새 주소로 다시 요청한다 |
  | `not-modified` | 304 | 304 줄 | 304는 다른 주소로 보내지 않고, 저장해 둔 사본을 그대로 쓰라는 응답이다 |

- 요점 테스트: `moved`에서 선명한 요청 노드가 둘이고 둘째 요청의 라벨이 응답 노드의 `Location` 값과 같은 경로다. `not-modified`에서 선명한 요청 노드는 하나이고, 「사본을 씀」 노드가 브라우저 기둥 쪽에 있다.

위 도식 설계는 출발점이다. 본문(step 11 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 441개, 마지막 id는 `n441`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 「3xx는 모두 Location으로 옮긴다」고 쓰지 않았는가(L22·I6). 「URL 간소화」가 없는가(I12). 앞 개념(`get-post`)의 201·`Location`과 같은 말인가.
3. n440의 장면이 코드 하나만 맞는지 step 11의 근거로 따지고, n441의 주장이 근거로 정말 「예」인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 15를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **조건부 요청 헤더(`If-Modified-Since`·`If-None-Match`)와 `ETag`·캐시의 세부를 쓰지 마라.** 이유: phase 86 `http-cache`의 범위다. 304는 한 줄까지다.
- **300·303·305 같은 강의·면접에 없는 3xx를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 둔 것이다.
- **개념 9·10(4xx·5xx)을 만들지 마라.** 이유: step 16·17의 범위다.
