# Step 2: url-structure-authority

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `uri-web-server`에 개념 둘(3 URL의 구조, 4 호스트와 포트)의 글·문항·도식을 더한다.** URL의 구조는 최상위 개념, 호스트와 포트는 그것에 딸린 개념이다(`parentId` `uri-web-server.url-structure`).
강의 수정 이력 L16(`//`는 authority가 있을 때만)과, step 0이 찾았으면 사용자 정보에 관한 새 L 항목을 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 0·1 `summary`(다섯 부분과 구분 기호, 스킴의 뜻·IANA 레지스트리, 기본 포트, authority의 꼴, 사용자 정보의 처리와 L 번호)
- `src/data/network/topics.json`의 `uri-web-server` 앞 개념 둘, `ports.well-known-ports`(80·443 — 같은 값·뜻으로 쓴다), `ports.client-server-ports`(포트의 풀이), `app-protocols-mgmt-security.https`(`https://` 주소의 풀이)
- 도식 선례: `EncapsulationDiagram`·`TcpHeaderDiagram`(칸 줄)과 그 테스트, step 1의 `UriKindsDiagram`

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `uri-web-server` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `uri-web-server.url-structure` | URL의 구조 | — | guide.md 표 3행 전부. 예시 URL `https://www.example.com:8443/docs/guide?lang=ko&page=2#install`을 앞에서부터 다섯 부분으로 나누고, 어느 글자부터 어느 글자까지가 무엇이고 무엇으로 구분되는지(`://`·`/`·`?`·`#`) 짚는다. 늘 있는 부분과 빠질 수 있는 부분, 스킴의 뜻·대소문자·IANA 레지스트리, `//`는 authority가 있을 때만(L16), `http`·`https`의 기본 포트는 step 0 결과대로. 다섯 부분의 자세한 뜻은 한 줄씩만(딸린 개념이 푼다 — 진행 안내 없이). **스킴과 프로토콜**(4절 — step 0 결과가 말하는 만큼) |
| 4 | `uri-web-server.url-authority` | 호스트와 포트 (authority) | `uri-web-server.url-structure` | guide.md 표 4행 전부. authority의 꼴과 끝나는 곳, 호스트(도메인 이름·IP 주소 — IPv6 대괄호는 근거가 있을 때), 포트(생략하면 스킴의 기본 포트). 사용자 정보는 step 0 결과대로 — `http`·`https`에서 쓰지 않도록 했다면 그렇게 쓰고 까닭을 근거대로 한 줄, 비밀번호가 든 URL을 예로 적지 않는다. 한국어 이름은 step 0 결과대로(이름을 바꿔야 하면 `name`은 그대로 두고 summary에 적는다). **호스트와 포트**(4절 — `ports`의 포트 뜻과 맞춘다). 예: `www.example.com:8443`과 `www.example.com`(`https`라 `443`) |

### 2. 문항 — `src/data/network/questions.json`에 `n416`~`n417`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n416` | `url-structure` | 4지선다 「개념 확인」 — 본문과 다른 URL을 주고 한 부분의 일을 묻는다. 예: 주소 ftp://files.example.com/pub/readme.txt 에서 이 자원에 어떤 규칙으로 닿을지 정하는 부분은?(정답 — ftp, 오답 — files.example.com·/pub/readme.txt·readme.txt — 같은 URL의 다른 부분). 정답이 하나뿐인지 step 0의 스킴 정의로 따진다. **정답 위치 1** |
| `n417` | `url-authority` | 4지선다 「상황 적용」 — 포트를 적지 않은 URL의 포트를 묻는다. 예: 브라우저에 https://shop.example.com/members/list 를 입력했다. 브라우저가 연결할 서버의 포트는?(정답 — 443, 오답 — 80(http와 헷갈림)·8443(본문 예의 포트를 외운 것)·8080 같은 같은 범주의 포트 — 정답이 하나뿐인지 step 0의 기본 포트 근거로 따진다). **정답 위치 2** |

이 step이 끝나면 예 85·아니요 85, 정답 위치 62/62/62/61이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `url-structure` — `UrlPartsDiagram`, JSON 키 `url-parts`

- 물음형 제목 예: `URL은 어떤 부분으로 나뉠까?`
- 그릴 것: 예시 URL을 부분마다 칸으로 이은 줄 — `https`·`://`·`www.example.com:8443`·`/docs/guide`·`?lang=ko&page=2`·`#install`(구분 기호를 따로 칸으로 둘지, 부분에 붙일지는 280 폭에 맞춰 정하고 summary에 적는다). 각 칸 아래(또는 곁)에 그 부분의 이름 노드 「스킴」·「authority」·「경로」·「쿼리」·「프래그먼트」. 280 폭에 한 줄로 들지 않으면 두 줄이나 세로로 세운다(guide.md 「칸 줄 그림」). 정지 그림으로 해도 된다(그때는 `idleCaption`).
- 시나리오(두는 경우):

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `server` | 어느 서버로 | 스킴·authority 칸과 그 이름 | 앞부분은 어떤 규칙으로 어느 서버에 닿을지 정한다 |
  | `resource` | 서버 안의 무엇을 | 경로·쿼리·프래그먼트 칸과 그 이름 | 뒷부분은 서버 안의 어느 자원과 그 안의 어느 부분인지 가리킨다 |

- 요점 테스트: 칸 노드의 라벨을 차례대로 이으면 예시 URL과 글자 하나까지 같다(구분 기호를 칸에 붙였다면 그 꼴대로). 두 시나리오의 선명한 칸 집합이 겹치지 않고 합치면 칸 전부다.

#### 3-2. `url-authority` — `UrlAuthorityDiagram`, JSON 키 `url-authority`

- 물음형 제목 예: `포트를 적지 않으면 어느 포트로 갈까?`
- 그릴 것: 위에 두 URL의 authority 칸 — `www.example.com:8443`(포트를 적음)과 `www.example.com`(적지 않음). 각각 「호스트」 칸과 「포트」 칸으로 나누고, 포트를 적지 않은 쪽은 스킴 `https`에서 기본 포트 「`443`」 노드로 가는 경로. 아래에 「서버 `www.example.com`」 노드와 그 안의 포트 노드(`8443`·`443`)로 가는 경로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `written` | 포트를 적으면 | 포트를 적은 authority·`8443` 포트 노드 | 적은 포트 번호로 서버에 닿는다 |
  | `default` | 포트를 적지 않으면 | 포트를 적지 않은 authority·스킴 `https`·`443` 포트 노드 | 포트를 적지 않으면 스킴의 기본 포트로 닿는다 |

- 요점 테스트: `default`에서 보이는 경로가 스킴 노드에서 `443` 노드로 이어지고, `written`에서는 스킴 노드에서 나가는 경로가 보이지 않는다. 두 시나리오의 호스트 칸 라벨이 같다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 417개, 마지막 id는 `n417`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 예시 URL을 나눈 글이 글자 하나까지 맞는가. 앞 개념(URI·URL과 URN)과 같은 낱말을 같은 뜻으로 쓰는가.
3. n416·n417의 보기 넷을 step 0의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 2를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 5~9를 만들지 마라.** 이유: step 3~5의 범위다. 경로·쿼리·프래그먼트는 이 step에서 한 줄씩만 쓴다.
- **사용자 이름이나 비밀번호가 든 URL을 예로 적지 마라.** 이유: 표준이 `http`·`https`에서 쓰지 않도록 한 꼴이라면 학습자가 따라 쓰게 된다(step 0 결과대로).
- **URL을 말줄임표로 자르거나 글자 크기를 줄여 280 폭에 넣지 마라.** 이유: guide.md 「도식」의 글자 폭 규칙. 칸을 나누거나 줄을 나눈다.
