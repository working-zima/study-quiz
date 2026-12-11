# Step 1: uri-url-urn

## 배경

phase 85는 네트워크 과목의 `uri-web-server`·`http-basics`·`http-messages`를 만든다. 전체 계획·결정·공통 규칙은 `phases/85-network-uri-http-messages/guide.md`에 있다.
**이 step은 주제 `uri-web-server`를 만들고 그 첫 개념 둘(1 URI, 2 URL과 URN)의 글·문항·도식을 함께 만든다.** URI는 최상위 개념, URL과 URN은 URI에 딸린 개념이다(`parentId` `uri-web-server.uri`).
이 주제의 기출은 없다. 강의 수정 이력 L16(`mailto:`에는 `//`가 없다)을 따른다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/85-network-uri-http-messages/index.json`의 step 0 `summary`(자원·URI의 뜻, 세 낱말, URL·URN의 뜻과 말의 세기, 본문에 쓸 URN 예, 한국어 이름, 새 L 번호)
- `src/data/network/topics.json`의 `network-basics.client-server`(클라이언트·서버의 풀이 — 같은 뜻으로 쓴다), `windows-server-roles.iis-home-directory`·`network-devices.l7-switch`(URL을 풀이한 문장 — 어긋나지 않게)
- 도식 선례: `ClientServerDiagram`(요청이 어디로 가는가), `EncapsulationDiagram`(칸 줄)과 그 테스트, `src/data/network/visuals/network-basics.json`

## 작업

### 1. 개념 — `src/data/network/topics.json`

`app-protocols-mgmt-security` 주제 객체 바로 뒤(= `network-devices` 주제 객체 앞)에 주제 객체를 끼운다 — `{ "id": "uri-web-server", "title": "URI와 웹 서버", "importance": 0, "sourcePages": [352, 392], "concepts": [ … ] }`.
`importance`가 0(별점 없음, 출제 0/11회)인지 `data.test.ts`의 주제 지도 표와, `sourcePages`가 강의 쪽 범위 테스트를 통과하는지 본다. 끼운 자리의 `  }` / `,` / `  {` 줄 꼴이 기존과 같은지 본다.

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 1 | `uri-web-server.uri` | URI (Uniform Resource Identifier) | — | guide.md 표 1행 전부. 이 주제의 첫 개념이라 네트워크·클라이언트·서버·요청·응답을 짧게 푼다(`network-basics.client-server`와 뜻을 맞춘다). 자원의 뜻과 식별자가 필요한 까닭, URI의 정의와 세 낱말, 스킴으로 시작한다는 것 한 줄, `mailto:` 예(L16 — `//` 없음)는 step 0 결과대로. URL·URN은 이름과 한 줄만(진행 안내 금지). **자원과 URI**(4절). 예: `https://www.example.com/docs/guide`와 `mailto:help@example.com` — `example.com`이 문서의 예로 쓰라고 남겨 둔 이름이라는 것을 한 줄로 밝힌다 |
| 2 | `uri-web-server.url-urn` | URL과 URN | `uri-web-server.uri` | guide.md 표 2행 전부. URL·URN의 뜻과 말의 세기(한 URI가 둘 다일 수 있다, 「URI」 하나로 부르기를 권한다)는 step 0 결과대로 — 강의의 「나눌 수 있다」를 단정하지 않는다. URN의 꼴 `urn:` 한 줄과 예(step 0이 찾은 실제 URN만 — 없으면 꼴만 말하고 예를 들지 않는다). 위치가 바뀌었을 때 URL과 URN이 어떻게 되는지. **URL과 URN**(4절). 예: 문서 `https://www.example.com/docs/guide`가 다른 서버로 옮겨지면 이 URL로는 닿지 못한다 |

### 2. 문항 — `src/data/network/questions.json`에 `n413`~`n415`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n413` | `uri` | 예/아니요 「개념 확인」 — **예** 쪽으로 세운다. 흔한 오해 「URI는 웹 페이지 주소만 가리킨다」를 겨냥한다. 예: 메일 주소를 가리키는 mailto:info@shop.example.com 같은 문자열도 URI에 드나요?(예 — 스킴으로 시작해 자원을 가리키는 문자열이면 URI다). 해설은 자원의 넓은 뜻과 스킴이 꼴을 정한다는 것을 가르친다(문항 글에 백틱 없이) |
| `n414` | `url-urn` | 4지선다 「상황 적용」 — 자원의 위치가 바뀌어도 그 자원을 계속 가리키는 식별자를 고르게 한다. 예: 어떤 문서가 files.example.com에서 다른 서버로 옮겨졌다. 옮긴 뒤에도 같은 문서를 가리키는 것으로 남는 식별자는?(정답 — URN, 오답 — 옛 서버 이름이 든 URL·옛 URL의 경로·옛 URL의 프래그먼트처럼 같은 범주(식별자나 그 부분)에서 위치에 묶인 것. 보기의 범주를 맞추되 하나만 맞는지 step 0의 근거로 따진다). **정답 위치 0** |
| `n415` | `url-urn` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 「URL과 URN은 겹치지 않아서, 어떤 URI든 둘 가운데 하나로만 나뉜다」류의 주장(step 0이 한 URI가 둘 다일 수 있다는 근거를 찾았을 때 — 없으면 다른 오해로 바꾸고 summary에 적는다). 해설은 RFC 3986이 「URI」 하나로 부르기를 권하는 까닭을 가르친다 |

이 step이 끝나면 예 85·아니요 85, 정답 위치 62/61/61/61이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

이 step이 `src/data/network/visuals/uri-web-server.json`을 만들고 `src/data/network/index.ts`에 import(`uriWebServerVisuals` — 경로 알파벳순, `transmission-media.json` 뒤·`windows-ad.json` 앞)와 `visualsByTopicId`의 `'uri-web-server': uriWebServerVisuals`(`'app-protocols-mgmt-security'` 바로 뒤)를 넣는다.
registry 키는 `'app-protocols-mgmt-security.sip'` 줄 바로 뒤에 넣는다.

#### 3-1. `uri` — `UriKindsDiagram`, JSON 키 `uri-kinds`

- 물음형 제목 예: `URI는 무엇을 가리킬 수 있을까?`
- 그릴 것: 가운데에 「URI」 묶음(그룹 박스) — 그 안에 두 URI 노드(`https://www.example.com/docs/guide`는 부분으로 나눠 두 줄이 되게 하거나 노드를 넓힌다 — 280 폭을 넘지 않게, `mailto:help@example.com`). 각 URI 노드에서 그것이 가리키는 자원 노드로 가는 경로 — 「웹 문서」, 「메일 주소」. 두 URI의 앞부분(스킴)이 다르다는 것을 곁말로.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `web` | 웹 문서 | `https` URI와 웹 문서 | 스킴 `https`로 시작하는 URI는 서버에 있는 웹 문서를 가리킨다 |
  | `mail` | 메일 주소 | `mailto` URI와 메일 주소 | 웹 주소가 아니어도 스킴으로 시작해 자원을 가리키면 URI다 |

- 요점 테스트: 두 시나리오의 선명한 URI 노드가 서로 다르고, 각 시나리오에서 보이는 경로가 그 URI에서 그 자원으로 가는 것 하나다. `mail`의 URI 노드 라벨에 `//`가 없다.

#### 3-2. `url-urn` — `UrlUrnDiagram`, JSON 키 `url-urn`

- 물음형 제목 예: `문서가 다른 곳으로 옮겨지면 어떤 이름이 남을까?`
- 그릴 것: 위에 문서 노드 「문서」, 그 아래 두 자리 — 「옮기기 전 서버」·「옮긴 뒤 서버」(서버 이름은 본문에 쓴 것만). URL 노드는 옮기기 전 서버를 가리키고, URN 노드는 문서 자체를 가리킨다(step 0이 URN 예를 찾지 못했으면 URN 노드 라벨은 「URN(`urn:`으로 시작하는 이름)」처럼 꼴만). 옮긴 뒤 URL의 경로는 기둥에 닿지 않고 끊긴 경로와 곁말 「닿지 못함」으로(guide.md 「도식」).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `before` | 옮기기 전 | URL·URN·문서·옮기기 전 서버 | URL은 문서가 있는 곳으로, URN은 문서의 이름으로 같은 문서를 가리킨다 |
  | `after` | 옮긴 뒤 | URL(끊긴 경로)·URN·문서·옮긴 뒤 서버 | 위치가 바뀌면 옛 URL로는 닿지 못하지만 URN은 그대로 그 문서를 가리킨다 |

- 요점 테스트: `after`에서 URL에서 나가는 경로가 어느 노드 변에도 닿지 않고(끊긴 경로), URN에서 문서로 가는 경로는 두 시나리오 모두에서 보인다.

위 도식 설계는 출발점이다. 본문(step 0 결과)과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다. 시나리오의 사실이 본문에 없으면 그 시나리오를 빼거나 바꾸고 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 415개, 마지막 id는 `n415`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 새 주제가 `topics.json`에서 `app-protocols-mgmt-security` 바로 뒤·`network-devices` 바로 앞에 있고, `importance` 0·`sourcePages` [352, 392]인지, `data.test.ts`의 주제 지도·`sourcePages`·진행 안내 테스트를 통과하는지 본다.
3. 개념마다 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 요약만 읽고 무엇인지 알 수 있는가. 이 주제로 바로 들어온 학습자가 클라이언트·서버·요청을 몰라도 막히지 않는가. step 0 summary가 「쓰지 않는다」로 정한 것을 지켰는가.
4. n414의 보기 넷을 step 0의 근거로 하나씩 따져 정답이 하나뿐인지 본다.
5. guide.md 「검증 절차의 끝」대로 `phases/85-network-uri-http-messages/index.json`의 step 1을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 3~9를 만들지 마라.** 이유: step 2~5의 범위다. URL의 부분(스킴·호스트·경로…)은 이 step에서 이름 정도만 쓴다.
- **실제로 있는 책·문서의 번호를 지어내 URN 예로 쓰지 마라.** 이유: 지어낸 번호가 실제 자원을 가리키는 것처럼 읽힌다. step 0이 근거로 찾은 URN만 쓴다.
