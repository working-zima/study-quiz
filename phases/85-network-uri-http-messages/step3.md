# Step 3: path-query-fragment

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `uri-web-server`에 개념 둘(5 경로와 쿼리, 6 프래그먼트)의 글·문항·도식을 더한다.** 둘 다 URL의 구조에 딸린 개념이다(`parentId` `uri-web-server.url-structure`).
강의 수정 이력 L16(쿼리의 `이름=값`·`&`는 관례, `;` 구분은 쓰지 않는다)을 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 0~2 `summary`(경로·쿼리·프래그먼트의 뜻과 근거 절, 쿼리가 다르면 다른 URI인지, 프래그먼트가 요청에 실리지 않는다는 근거)
- `src/data/network/topics.json`의 `uri-web-server` 앞 개념 넷, `network-devices.l7-switch`(경로의 풀이 — 같은 뜻으로), `windows-server-roles.iis-home-directory`(경로와 서버 폴더 — 어긋나지 않게)
- 도식 선례: step 2의 `UrlPartsDiagram`, `ClientServerDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `uri-web-server` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 5 | `uri-web-server.url-path-query` | 경로와 쿼리 | `uri-web-server.url-structure` | guide.md 표 5행 전부. 경로(층 — `/`로 나뉜다)와 쿼리(`?` 뒤, `#` 앞)의 뜻은 step 0 결과대로. 경로가 서버의 실제 파일 위치와 같을 필요가 없다는 것은 근거가 있을 때만. L16 — 「흔히 `이름=값` 짝을 `&`로 잇는다(관례)」, `;`는 쓰지 않는다. 쿼리가 다르면 다른 URI인지는 step 0 결과대로. **경로와 쿼리**(4절). 예: 경로 `/docs/guide`와 쿼리 `lang=ko&page=2`를 나눠 짚는다 |
| 6 | `uri-web-server.url-fragment` | 프래그먼트 | `uri-web-server.url-structure` | guide.md 표 6행 전부. 프래그먼트의 뜻, 요청에 실려 서버로 가지 않는다는 것(근거 절은 step 0 결과대로), 뜻이 받은 자원의 종류에 따라 정해진다는 것. **프래그먼트와 쿼리**(4절 — 서버로 가는가, 무엇이 달라지는가). 예: `https://www.example.com/docs/guide#install`을 열면 — 첫째, 브라우저가 `#install`을 떼고 `/docs/guide`를 요청한다, 둘째, 서버가 문서 전체를 돌려준다, 셋째, 브라우저가 문서 안의 `install` 부분으로 옮겨 간다(단계대로, 근거대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n418`~`n419`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n418` | `url-path-query` | 예/아니요 「원리 이해」 — **예** 쪽으로 세운다. 쿼리가 자원을 가리키는 데 쓰인다는 것을 묻는다. 예: https://shop.example.com/members/list?sort=new 와 https://shop.example.com/members/list?sort=old 는 경로가 같아도 서로 다른 URI인가요?(예 — 쿼리도 경로와 함께 자원을 가리키는 데 쓰이므로, step 0의 근거대로. 근거가 없으면 다른 주장으로 바꾸고 summary에 적는다). 해설은 경로와 쿼리의 일과, `이름=값`·`&`가 관례라는 것(L16)을 가르친다 |
| `n419` | `url-fragment` | 예/아니요 「원리 이해」 — **아니요** 쪽으로 세운다. 흔한 오해 「# 뒤의 부분도 서버로 보내진다」를 겨냥한다. 예: 브라우저가 https://shop.example.com/help#faq 를 열 때, 서버에 보내는 요청에도 #faq 가 들어가나요?(아니요 — 브라우저가 떼고 /help 를 요청한 뒤 받은 문서에서 그 자리를 찾는다). 해설은 프래그먼트와 쿼리의 차이를 가르친다 |

이 step이 끝나면 예 86·아니요 86, 정답 위치 62/62/62/61이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `url-path-query` — `UrlPathQueryDiagram`, JSON 키 `url-path-query`

- 물음형 제목 예: `경로와 쿼리는 각각 무엇을 정할까?`
- 그릴 것: 서버 「`www.example.com`」 그룹 박스 안에 경로의 층을 위에서 아래로 — `/`(맨 위) → `docs` → `guide`(자원). 그 옆에 쿼리 칸 `lang=ko`·`page=2`를 둔 노드 줄(`&`로 이은 두 짝은 곁말로 「관례」를 밝힌다). 경로 줄은 「어느 자원」을, 쿼리 줄은 「그 자원에 덧붙인 조건」을 곁말로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `path` | 경로 | 경로의 층 노드와 그 사이 경로 | 경로는 `/`로 나뉜 층을 따라 서버 안의 자원을 가리킨다 |
  | `query` | 쿼리 | 자원 노드와 쿼리 칸 | 쿼리는 `?` 뒤에 붙어 그 자원에 조건을 덧붙인다 — `이름=값`을 `&`로 잇는 꼴은 관례다 |

- 요점 테스트: `path`의 선명한 노드가 위에서 아래로 `/` → `docs` → `guide` 차례로 놓여 있다(y가 커진다). `query`에서 선명한 쿼리 칸이 둘이고 그 라벨이 본문의 `lang=ko`·`page=2`다.

#### 3-2. `url-fragment` — `UrlFragmentDiagram`, JSON 키 `url-fragment`

- 물음형 제목 예: `# 뒤의 부분은 서버로 갈까?`
- 그릴 것: 두 기둥 「브라우저」·「서버 `www.example.com`」. 브라우저 곁 맨 위에 입력한 URL 노드(`/docs/guide#install` — 호스트는 기둥 이름이 밝힌다), 그 아래 「`#install`을 뗀다」 상태 노드, 기둥 사이에 요청 노드 `GET /docs/guide`(메서드 이름은 본문에 쓴 만큼 — 본문이 메서드를 쓰지 않았다면 「`/docs/guide` 요청」)와 응답 노드 「문서 전체」, 브라우저 곁 맨 아래 「`install` 부분으로 옮겨 감」 상태 노드.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `request` | 서버로 가는 것 | URL 노드·떼는 노드·요청 노드 | 브라우저는 `#` 뒤를 떼고 나머지로 요청한다 |
  | `in-page` | 브라우저가 하는 것 | 응답 노드·옮겨 감 노드 | 서버는 문서 전체를 보내고, 브라우저가 문서 안에서 그 부분을 찾는다 |

- 요점 테스트: 요청 노드 라벨에 `#`가 없다. `in-page`에서 선명한 「옮겨 감」 노드가 브라우저 기둥 쪽에 있고, 서버 기둥 쪽의 선명한 노드는 응답을 보내는 것 하나뿐이다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 419개, 마지막 id는 `n419`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 앞 개념(URL의 구조)의 예시 URL과 같은 값을 쓰는가. 프래그먼트의 차례가 step 0의 근거 절과 맞는가.
3. n418·n419의 주장이 step 0의 근거로 정말 예·아니요로 갈리는지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 3을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **퍼센트 인코딩·상대 경로 해석을 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 둔 것이다.
- **쿼리의 `;` 구분이나 `key:value` 꼴을 가르치지 마라.** 이유: L16 — 근거가 없거나 강의가 틀린 꼴이다.
- **개념 7~9를 만들지 마라.** 이유: step 4·5의 범위다.
