# Step 5: quality-values-review

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-headers`의 마지막 개념(9 품질 값)의 글·문항·도식을 더하고, 주제 전체를 통독한다.** 콘텐츠 협상에 딸린 개념이다(`parentId` `http-headers.content-negotiation`).

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 0~4 `summary`(품질 값의 규칙 — 범위·기본값·`q=0`·소수점 자리·순위를 정하는 것, 서버가 따르는지의 말의 세기)
- `src/data/network/topics.json`의 `http-headers` 앞 개념 여덟
- 도식 선례: step 4의 `ContentNegotiationDiagram`·`AcceptHeadersDiagram`, step 3의 `ContentTypeMimeDiagram`(칸 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-headers` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 9 | `http-headers.quality-values` | 품질 값 (q) | `http-headers.content-negotiation` | guide.md 표 9행 전부. 품질 값의 뜻과 꼴(`;q=` 숫자), 0부터 1까지·클수록 먼저·적지 않으면 1·`q=0`은 받지 않겠다·소수점 아래 세 자리까지(근거는 step 0 결과대로), 순위는 적은 차례가 아니라 숫자로 정한다, 서버는 가진 것 가운데 순위가 가장 높은 것을 고른다(말의 세기는 step 0 결과대로 — 앞 개념과 같게). 이름은 step 0이 정한 한국어 이름. **적은 차례와 품질 값**(4절). 예: `Accept-Language: ko-KR, ko;q=0.9, en;q=0.8`을 후보마다 나눠 `ko-KR`(적지 않았으니 1)·`ko`(0.9)·`en`(0.8) 차례임을 짚고, 세 언어를 다 가진 서버는 `ko-KR` 문서를, 영어 문서만 가진 서버는 영어 문서를 보낸다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n453`~`n454`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n453` | `quality-values` | 4지선다 「계산」 — 브라우저가 api.example.com에 Accept-Language: fr;q=0.5, en;q=0.8, ko를 보냈다. 이 요청에서 브라우저가 가장 원한다고 알린 언어는?(정답 — ko(품질 값을 적지 않아 1), 오답 — fr(맨 앞에 적혔다 — 차례와 혼동)·en(적힌 숫자 가운데 가장 크다)·셋이 같은 순위다 — 하나만 맞는지 step 0의 근거로 따진다). **정답 위치 0** |
| `n454` | `quality-values` | 예/아니요 「개념 확인」 — **예** 쪽으로 세운다. `q=0`의 뜻을 묻는다. 예: 브라우저가 files.example.com에 Accept-Encoding: gzip, br;q=0을 보냈다. 이것은 br로 압축한 본문은 받지 않겠다는 뜻인가요?(예 — `q=0`은 받지 않겠다는 뜻이다, step 0 결과대로). 해설은 품질 값의 범위와 기본값 1, 0의 뜻을 가르친다. n453과 다른 것을 묻는지 본다(n453은 순위, n454는 0의 뜻) |

이 step이 끝나면 예 95·아니요 94, 정답 위치 67/66/66/66이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `quality-values` — `QualityValuesDiagram`, JSON 키 `quality-values`

- 물음형 제목 예: `여러 언어를 적으면 무엇이 먼저일까?`
- 그릴 것: 위에 헤더 줄을 후보마다 나눈 칸 줄 — `Accept-Language:`, `ko-KR`, `ko;q=0.9`, `en;q=0.8`(280 폭에 들지 않으면 두 줄로). 그 아래 순위 줄을 위에서 아래로 — 「1 `ko-KR`」, 「0.9 `ko`」, 「0.8 `en`」(라벨은 본문에 쓴 말로). 맨 아래 서버 쪽 장면 둘 — 「세 언어를 다 가진 서버」 → 「`ko-KR` 문서를 보낸다」, 「영어 문서만 가진 서버」 → 「영어 문서를 보낸다」 — 결과 노드는 다른 id를 다른 자리에.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `has-all` | 다 가진 서버 | 순위 줄·「세 언어를 다 가진 서버」·`ko-KR` 결과 | 품질 값을 적지 않은 `ko-KR`이 1이라 가장 앞서고, 서버는 그 문서를 고른다 |
  | `only-en` | 영어만 가진 서버 | 순위 줄의 `en`·「영어 문서만 가진 서버」·영어 결과 | 가장 원하는 언어가 없으면 서버는 가진 것 가운데 순위가 가장 높은 영어 문서를 고른다 |

- 요점 테스트: 순위 줄의 노드가 품질 값이 큰 것부터 위에서 아래로 놓인다(y가 1 → 0.9 → 0.8 차례로 커진다). 두 시나리오의 선명한 결과 노드가 서로 다르다. `only-en`에서 `ko-KR`·`ko` 순위 노드가 흐리다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 서버가 순위를 꼭 따른다고 step 0이 말하지 않았다면 캡션을 「고른다」 대신 근거의 말의 세기로 쓴다.

### 4. 주제 `http-headers` 통독

쓰기를 마친 뒤 **주제 `http-headers`의 아홉 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — 헤더·요청 헤더·응답 헤더·표현·미디어 타입·압축·프록시), 개념 사이의 어긋남(예시 헤더 줄·호스트·경로가 개념마다 다르게 쓰인 곳, 같은 헤더를 다른 말로 부른 곳, 백틱이 갈린 곳),
되풀이(헤더의 꼴·`Content-Type`을 여러 곳이 다시 푸는 곳), 같은 사실을 여러 곳이 다르게 말하는 곳(서버가 따르는지의 말의 세기), 진행 안내 문장, L17·L21과 step 0의 새 L 항목이 지켜졌는지. 도식 아홉 개의 문구도 함께 읽는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 454개, 마지막 id는 `n454`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 품질 값의 규칙을 RFC 9110 §12.4.2와 글자마다 대조한다.
3. n453의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. 위 통독을 하고 summary에 적는다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 5를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **강의 p498–p501의 값을 옮기지 마라.** 이유: 예는 guide.md 「예시 값」을 쓴다.
- **통독에서 찾은 앞 개념의 결함을 고치지 마라.** 이유: 범위가 겹치면 무엇이 어디서 바뀌었는지 따라갈 수 없다. summary에 적는다.
- **`http-cache`·`http-cookie`의 개념을 미리 만들지 마라.** 이유: step 6~16의 범위다.
