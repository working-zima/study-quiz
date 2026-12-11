# Step 11: etag-review

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cache`의 마지막 개념(8 ETag와 If-None-Match)의 글·문항·도식을 더하고, 주제 전체를 통독한다.** 캐시 검증과 조건부 요청에 딸린 개념이다(`parentId` `http-cache.cache-validation`).
면접 수정 이력 I14(표기 `ETag`)를 따른다. 면접 Q35(캐시를 검증하는 두 방법 가운데 첫째)가 이 개념에 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 6~10 `summary`(`ETag`·`If-None-Match`의 뜻과 차례, 값을 누가 어떻게 만드는가, 둘이 함께 올 때)
- `docs/source/network/interview-facts.md`의 Q35와 I14
- `src/data/network/topics.json`의 `http-cache` 앞 개념 일곱
- 도식 선례: step 10의 `LastModifiedValidationDiagram`, step 9의 `CacheValidationDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-cache` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 8 | `http-cache.etag` | ETag와 If-None-Match | `http-cache.cache-validation` | guide.md 표 8행 전부. `ETag`(엔터티 태그 — 자원의 지금 판에 붙인 식별 문자열, 따옴표로 감싼다, 내용이 바뀌면 바뀐다)와 `If-None-Match`(가진 ETag와 다를 때만 보내 달라)의 뜻, 차례(처음 응답 `ETag: "v1"` → 저장 → 확인 요청 `If-None-Match: "v1"` → 같으면 304, 다르면 200과 새 본문·새 `ETag`), 값은 서버가 정하고 클라이언트는 그대로 돌려준다는 것, 시각보다 정확한 까닭(근거대로), 둘이 함께 오면 `If-None-Match`로 판단한다는 것(근거대로 — 말의 세기). 약한 ETag는 쓰지 않는다. **ETag와 Last-Modified**(4절 — 앞 개념과 짝). 예: 저장한 `/css/site.css`의 ETag가 `"v1"`일 때 서버의 파일이 그대로면 304가, 고쳐져 `"v2"`가 되었으면 200과 새 파일·`ETag: "v2"`가 온다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n463`~`n464`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n463` | `etag` | 4지선다 「상황 적용」 — 브라우저가 저장한 /css/print.css의 ETag는 "r7"이다. 그 사이 서버의 파일이 고쳐져 지금 ETag는 "r8"이다. 브라우저가 If-None-Match: "r7"을 실어 확인하면 무엇이 오나?(정답 — 200 OK와 새 파일, 그리고 ETag: "r8", 오답 — 본문 없는 304 Not Modified(태그가 같을 때)·301과 Location에 "r8"(L22 혼동 — 태그는 주소가 아니다)·ETag만 담은 204 No Content — 하나만 맞는지 step 6의 근거로 따진다. 문항 글의 따옴표는 JSON 이스케이프로). **정답 위치 2** |
| `n464` | `etag` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 두 검증 방법이 함께 쓰일 때를 묻는다. 예: 브라우저가 보낸 확인 요청에 If-None-Match와 If-Modified-Since가 함께 실려 있다. 이때 서버는 If-Modified-Since는 무시하고 If-None-Match로 판단하나요?(예 — step 6 결과대로, 말의 세기가 다르면 주장을 그에 맞게 고친다). 해설은 두 방법의 차이(버전 문자열과 시각)와 판단 차례를 가르친다. n463과 다른 것을 묻는지 본다 |

이 step이 끝나면 예 97·아니요 96, 정답 위치 68/68/68/67이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `etag` — `EtagValidationDiagram`, JSON 키 `etag-validation`

- 물음형 제목 예: `버전 문자열로 어떻게 확인할까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 서버 곁에 지금 파일의 태그를 보이는 자리 — 그대로일 때 「서버의 지금 ETag `"v1"`」, 고쳐졌을 때 「서버의 지금 ETag `"v2"`」(다른 id·다른 자리). 위에서 아래로 — 처음 응답 `200 OK`와 `ETag: "v1"`, 브라우저 곁 「저장」, 확인 요청 `GET /css/site.css`와 `If-None-Match: "v1"`, 서버 곁 곁말 「가진 태그와 견준다」. 결과 둘을 다른 자리에 — `304 Not Modified`, `200 OK`와 `ETag: "v2"`·「새 본문」.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `same` | 태그가 같음 | 처음 응답·저장·확인 요청·서버의 `"v1"`·304 | 보낸 태그가 서버의 지금 태그와 같으면 파일이 그대로라는 뜻이라 304가 온다 |
  | `changed` | 태그가 다름 | 처음 응답·저장·확인 요청·서버의 `"v2"`·200과 새 태그 | 파일이 고쳐져 태그가 바뀌었으면 서버는 새 파일과 새 태그 `"v2"`를 보낸다 |

- 요점 테스트: `If-None-Match` 노드의 태그 값이 처음 응답의 `ETag` 값과 같다. `same`에서 선명한 서버 태그 노드의 값이 `"v1"`, `changed`에서 `"v2"`다. 노드 라벨의 따옴표가 화면에 큰따옴표로 보인다(JSON 이스케이프 확인).

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 앞 개념의 도식과 꼴이 비슷하므로, 서버 쪽 「지금 태그」 노드처럼 이 개념만의 요점(태그를 견준다)이 보이게 한다.

### 4. 주제 `http-cache` 통독

쓰기를 마친 뒤 **주제 `http-cache`의 여덟 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — 캐시·프록시·헤더·지시어·조건부 요청·검증자·304), 개념 사이의 어긋남(예시 경로·값(`max-age=600`·`"v1"`·날짜)이 개념마다 다르게 쓰인 곳, 같은 대상을 다른 이름으로 부른 곳 — 「저장한 응답」·「사본」·「캐시된 응답」),
되풀이(304·검증을 여러 곳이 다시 길게 푸는 곳), 같은 사실을 여러 곳이 다르게 말하는 곳(캐시가 지시를 따르는지·서버가 304를 보내는지의 말의 세기), 진행 안내 문장, L22·I6·I14와 step 6의 새 L 항목이 지켜졌는지. 도식 여덟 개의 문구도 함께 읽는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 464개, 마지막 id는 `n464`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 차례가 RFC 9110 §13.1.2와 맞는가. 표기가 `ETag`인가(I14).
3. n463의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. 위 통독을 하고 summary에 적는다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 11을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **약한 ETag(`W/`)·강한 비교·`If-Match`·412를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **강의 p474–p477의 `"abc123"`·`/example.css`를 옮기지 마라.** 이유: 예는 guide.md 「예시 값」을 쓴다.
- **통독에서 찾은 앞 개념의 결함을 고치지 마라.** 이유: 범위가 겹치면 무엇이 어디서 바뀌었는지 따라갈 수 없다. summary에 적는다.
- **`http-cookie`의 개념을 미리 만들지 마라.** 이유: step 12~16의 범위다.
