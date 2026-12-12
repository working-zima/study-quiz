# Step 10: last-modified

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cache`의 개념 하나(7 Last-Modified와 If-Modified-Since)의 글·문항·도식을 더한다.** 캐시 검증과 조건부 요청에 딸린 개념이다(`parentId` `http-cache.cache-validation`).
면접 Q35(캐시를 검증하는 두 방법 가운데 둘째)가 이 개념에 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 6~9 `summary`(`Last-Modified`·`If-Modified-Since`의 뜻과 차례, 초 단위의 한계, GET·HEAD, 강의 p470의 처리)
- `docs/source/network/interview-facts.md`의 Q35
- `src/data/network/topics.json`의 `http-cache` 앞 개념 여섯(검증·조건부 요청·검증자·304를 어떻게 풀었는지 — 같은 말로), `http-headers.server-date`(`Date`의 뜻과 꼴 — 4절 짝)
- 도식 선례: step 9의 `CacheValidationDiagram`, step 2의 `ServerDateHeadersDiagram`(이름과 값을 나눈 헤더 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-cache` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 7 | `http-cache.last-modified` | Last-Modified와 If-Modified-Since | `http-cache.cache-validation` | guide.md 표 7행 전부. `Last-Modified`(응답 헤더 — 자원이 마지막으로 바뀐 시각)와 `If-Modified-Since`(요청 헤더 — 그 시각 뒤에 바뀌었을 때만 보내 달라)의 뜻, 차례(처음 응답 → 저장 → 확인 요청에 같은 값 → 304 또는 200과 새 본문·새 `Last-Modified`), 시각의 꼴은 `Date`와 같다는 것, 초 단위의 한계(근거가 있을 때 한 줄), GET·HEAD에만 쓴다는 것(근거대로 한 줄). 앞 개념의 304·200을 다시 길게 풀지 않는다. **Last-Modified와 Date**(4절). 예: 처음 응답 `Last-Modified: Tue, 01 Dec 2026 09:00:00 GMT` → 다음 확인 요청 `If-Modified-Since: Tue, 01 Dec 2026 09:00:00 GMT` → 그대로면 304. 그 사이 파일이 고쳐졌다면 200과 새 본문, 새 `Last-Modified: Sat, 12 Dec 2026 09:00:00 GMT`(줄마다) |

### 2. 문항 — `src/data/network/questions.json`에 `n462`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n462` | `last-modified` | 4지선다 「상황 적용」 — 브라우저가 어제 받은 /pub/readme.txt의 응답에 Last-Modified: Mon, 30 Nov 2026 18:00:00 GMT가 있었다(2026-11-30은 월요일 — 요일이 맞다). 오늘 이 파일이 그 뒤로 바뀌었는지 서버에 물으려면 요청에 어느 줄을 싣나?(정답 — If-Modified-Since: Mon, 30 Nov 2026 18:00:00 GMT, 오답 — If-None-Match: Mon, 30 Nov 2026 18:00:00 GMT(ETag를 싣는 줄과 혼동)·Last-Modified: Mon, 30 Nov 2026 18:00:00 GMT(응답 헤더를 요청에)·Date: Mon, 30 Nov 2026 18:00:00 GMT(메시지를 만든 시각과 혼동) — 하나만 맞는지 step 6의 근거로 따진다). **정답 위치 1** |

이 step이 끝나면 예 96·아니요 96, 정답 위치 68/68/67/67이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `last-modified` — `LastModifiedValidationDiagram`, JSON 키 `last-modified-validation`

- 물음형 제목 예: `마지막으로 바뀐 시각으로 어떻게 확인할까?`
- 그릴 것: 기둥 둘 「브라우저」·「서버」. 위에서 아래로 — 처음 응답 노드 `200 OK`와 그 아래 헤더 줄 `Last-Modified:` / `Tue, 01 Dec 2026 09:00:00 GMT`(이름과 값을 나눈다), 브라우저 곁 「저장」, 확인 요청 노드 `GET /css/site.css`와 헤더 줄 `If-Modified-Since:` / `Tue, 01 Dec 2026 09:00:00 GMT`. 결과 둘을 다른 자리에 — `304 Not Modified`, `200 OK`와 새 `Last-Modified:` / `Sat, 12 Dec 2026 09:00:00 GMT`.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `unchanged` | 바뀌지 않음 | 처음 응답·저장·확인 요청·304 | 받은 `Last-Modified` 값을 `If-Modified-Since`에 그대로 실어 묻고, 그 뒤로 바뀌지 않았으면 304가 온다 |
  | `changed` | 바뀜 | 처음 응답·저장·확인 요청·200과 새 `Last-Modified` | 그 시각 뒤에 파일이 고쳐졌으면 서버는 200과 새 본문, 새 `Last-Modified`를 보낸다 |

- 요점 테스트: `If-Modified-Since` 값 노드의 라벨이 처음 응답의 `Last-Modified` 값 노드 라벨과 같다. `changed`에서 새 `Last-Modified` 값이 처음 값과 다르다. 304 노드와 200 결과 노드가 서로 다른 자리에 있다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 462개, 마지막 id는 `n462`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 헤더 줄의 날짜를 글자마다 대조한다(요일·`GMT`·두 줄의 값이 같은지). `Date`와의 차이가 `http-headers.server-date`와 어긋나지 않는가.
3. n462의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 10을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **`ETag`·`If-None-Match`(개념 8)를 미리 풀지 마라.** 이유: step 11의 범위다. 견줌이 필요하면 「버전을 가리는 문자열을 쓰는 다른 방법이 있다」 한 줄까지만.
- **`If-Unmodified-Since`·412를 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **강의 p473의 날짜와 경로를 옮기지 마라.** 이유: 요일이 틀렸고, 예는 guide.md 「예시 값」을 쓴다.
