# Step 14: cookie-domain-lifetime

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cookie`의 개념 둘(3 쿠키의 Domain과 Path, 4 쿠키의 유효 기간)의 글·문항·도식을 더한다.** 둘 다 쿠키에 딸린 개념이다(`parentId` `http-cookie.cookie`).
강의 수정 이력 L24(`Domain=/`)를 따른다 — `Domain`은 도메인으로만 적는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 12~13 `summary`(`Domain`·`Path`의 규칙과 기본값, 본문 예의 판정, `Expires`·`Max-Age`·세션 쿠키·영속 쿠키·지우는 법과 말의 세기)
- `docs/source/network/lecture-outline.md`의 L24
- `src/data/network/topics.json`의 `http-cookie` 앞 개념 둘(쿠키·`Set-Cookie`·`Cookie`·속성을 어떻게 풀었는지 — 같은 말로), `http-headers.server-date`(날짜의 꼴 — `Expires`에 맞춘다), `uri-web-server.url-authority`·`url-path-query`(호스트·경로의 풀이 — 뜻을 맞춘다)
- 도식 선례: step 13의 `CookieRoundTripDiagram`·`SetCookieHeaderDiagram`, step 3의 `ContentTypeMimeDiagram`(칸 줄)과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-cookie` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 3 | `http-cookie.cookie-domain-path` | 쿠키의 Domain과 Path | `http-cookie.cookie` | guide.md 표 3행 전부. 도메인 이름·하위 도메인·경로를 한 줄씩 다시 푼다(이 주제로 바로 들어온 학습자에게). `Domain`(하위 도메인까지 보낸다)과 빼면 그 호스트에만, 상관없는 도메인은 적을 수 없다(L24 — `Domain=/` 같은 값은 쓰지 않는다), `Path`(그 경로와 그 아래 경로 — 경로 맞춤의 규칙은 step 12 결과대로, `/docs`와 `/docsx`처럼 글자만 앞부분이 같은 경로를 어떻게 보는지 근거가 있으면 한 줄), `Path`를 빼면 정해지는 값(근거대로 한 줄), `Path`는 보안 장치가 아니라는 것(근거가 있을 때 한 줄). **Domain과 Path**(4절). 예: `www.example.com`이 맡긴 `Set-Cookie: lang=ko; Domain=example.com; Path=/docs`는 `shop.example.com/docs/guide` 요청에는 실리고, `www.example.org/docs/guide`(도메인이 다르다)와 `www.example.com/blog`(경로가 다르다) 요청에는 실리지 않는다(단계대로 — step 12의 판정과 맞는지) |
| 4 | `http-cookie.cookie-lifetime` | 쿠키의 유효 기간 | `http-cookie.cookie` | guide.md 표 4행 전부. `Expires`(지울 날짜와 시각 — 꼴은 `Date`와 같다)와 `Max-Age`(받은 뒤 몇 초), 둘 다 있으면 `Max-Age`, 둘 다 없으면 세션 쿠키(브라우저가 정한 세션이 끝날 때 — 말의 세기는 step 12 결과대로), 영속 쿠키라는 이름, 지우는 법(근거대로 한 줄), 「세션 쿠키」의 「세션」이 브라우저 쪽 기간이라는 것(같은 주제의 서버 쪽 세션과 헷갈리지 않게 한 줄 — 진행 안내 없이). **세션 쿠키와 영속 쿠키**(4절). 예: `Set-Cookie: lang=ko; Max-Age=3600`은 받은 뒤 한 시간 뒤에, 「오늘은 그만 보기」를 고른 사용자에게 맡긴 `Set-Cookie: notice=off; Expires=Thu, 31 Dec 2026 23:59:59 GMT`는 그 시각에, 둘 다 없는 `Set-Cookie: theme=dark; Path=/`는 브라우저를 닫으면 지워진다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n467`~`n469`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n467` | `cookie-domain-path` | 4지선다 「상황 적용」 — www.example.com이 Set-Cookie: lang=en; Domain=example.com; Path=/members를 보냈다. 다음 요청 가운데 이 쿠키가 실리는 것은?(정답 — https://news.example.com/members/profile, 오답 — https://www.example.com/help(경로가 다르다)·https://www.example.org/members(도메인이 다르다)·https://www.example.com/membership(글자만 앞부분이 같은 경로 — step 12가 경로 맞춤 규칙으로 「실리지 않는다」를 확인했을 때만 쓰고, 확인하지 못했으면 다른 오답으로 바꾼다) — `Domain`·`Path` 규칙을 글자마다 대조해 하나만 맞는지 따진다). **정답 위치 0** |
| `n468` | `cookie-domain-path` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. 「`Domain`을 빼면 더 넓게 보낸다」는 오해를 겨냥한다. 예: example.com이 Domain 속성 없이 Set-Cookie: pref=1을 보냈다. 이 쿠키는 하위 도메인인 news.example.com으로 가는 요청에도 실리나요?(아니요 — `Domain`이 없으면 쿠키를 준 그 호스트에만 보낸다, step 12 결과대로). 해설은 `Domain`을 적었을 때와 뺐을 때를 견주어 가르친다. n467과 다른 것을 묻는지 본다 |
| `n469` | `cookie-lifetime` | 4지선다 「개념 비교」 — 2026년 12월 12일에 브라우저가 Set-Cookie: pref=1; Max-Age=120; Expires=Thu, 24 Dec 2026 12:00:00 GMT를 받았다(2026-12-24는 목요일 — 요일이 맞다). 이 쿠키는 언제 지워지나?(정답 — 받은 뒤 120초가 지나면, 오답 — 12월 24일 12시(GMT)에(Expires를 먼저 봄)·브라우저를 닫을 때(세션 쿠키와 혼동)·둘 가운데 더 늦은 때에 — step 12의 「`Max-Age`가 앞선다」로 하나만 맞는지 따진다). **정답 위치 1** |

이 step이 끝나면 예 97·아니요 98, 정답 위치 69/69/68/68이다(guide.md 「문항」 9항). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식

#### 3-1. `cookie-domain-path` — `CookieScopeDiagram`, JSON 키 `cookie-scope`

- 물음형 제목 예: `이 쿠키는 어느 요청에 실릴까?`
- 그릴 것: 위에 `Set-Cookie` 줄을 칸으로 나눈 노드 줄 — `lang=ko`, `Domain=example.com`, `Path=/docs`(280 폭에 들지 않으면 두 줄로). 그 아래 요청 셋을 다른 자리에 — `shop.example.com/docs/guide`(곁말 「실림」), `www.example.org/docs/guide`(곁말 「실리지 않음 — 도메인」), `www.example.com/blog`(곁말 「실리지 않음 — 경로」). 각 요청 곁에 쿠키 노드가 붙는지(붙는 것만 선명)로 보인다 — O/X를 쓰지 않는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `domain` | Domain | `Domain=example.com` 칸·`shop.example.com` 요청·`www.example.org` 요청 | `Domain=example.com`이면 하위 도메인 `shop.example.com`에도 실리지만, 다른 도메인 `www.example.org`에는 실리지 않는다 |
  | `path` | Path | `Path=/docs` 칸·`shop.example.com/docs/guide` 요청·`www.example.com/blog` 요청 | `Path=/docs`이면 `/docs` 아래의 `/docs/guide`에는 실리고 `/blog`에는 실리지 않는다 |

- 요점 테스트: 두 시나리오 모두 「실림」 곁말이 붙은 요청이 하나다. `domain`에서 `Path` 칸이, `path`에서 `Domain` 칸이 흐리다. 「실리지 않음」 요청 곁에는 쿠키 노드가 보이지 않는다.

#### 3-2. `cookie-lifetime` — `CookieLifetimeDiagram`, JSON 키 `cookie-lifetime`

- 물음형 제목 예: `쿠키는 언제 지워질까?`
- 그릴 것: 쿠키 셋을 위에서 아래로 — `theme=dark`(속성 없음), `lang=ko; Max-Age=3600`, `notice=off; Expires=Thu, 31 Dec 2026 23:59:59 GMT`(길면 이름=값과 속성을 나눈다). 각 쿠키에서 오른쪽(세로형에서는 바로 아래)으로 결과 노드 — 「브라우저를 닫으면 지워짐」, 「3600초 뒤 지워짐」, 「그 시각에 지워짐」. 시간축을 그리지 않는다.
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `session` | 세션 쿠키 | `theme=dark`와 그 결과 | 유효 기간 속성이 없으면 세션 쿠키라 브라우저가 정한 세션이 끝날 때 지워진다 |
  | `max-age` | Max-Age | `lang=ko`와 그 결과 | `Max-Age=3600`은 받은 뒤 3600초가 지나면 지우라는 뜻이다 |
  | `expires` | Expires | `notice=off`와 그 결과 | `Expires`는 지울 날짜와 시각을 적고, 그때까지 브라우저를 닫아도 남는다 |

- 요점 테스트: 시나리오마다 선명한 쿠키 노드가 하나이고, 보이는 경로가 그 쿠키에서 그 결과로 가는 것 하나다. 캡션의 「브라우저를 닫아도 남는다」는 본문에 근거가 있을 때만 — 없으면 캡션을 바꾸고 summary에 적는다.

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 469개, 마지막 id는 `n469`이다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. 본문 예의 「실린다·실리지 않는다」를 RFC 6265의 도메인 맞춤·경로 맞춤 규칙과 하나씩 대조한다. 날짜의 요일을 달력과 대조한다.
3. n467·n469의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 14를 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **개념 5~7(세션·쿠키 보안·Secure와 HttpOnly)을 만들지 마라.** 이유: step 15~16의 범위다.
- **`SameSite`·쿠키 이름 접두사·공개 접미사 목록을 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **강의 p485–p487의 `/posts`·날짜를 옮기지 마라.** 이유: 예는 guide.md 「예시 값」을 쓰고, 강의 날짜는 요일이 틀렸다.
