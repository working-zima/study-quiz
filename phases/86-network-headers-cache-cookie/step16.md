# Step 16: secure-httponly-review

## 배경

phase 86은 네트워크 과목의 `http-headers`·`http-cache`·`http-cookie`를 만든다. 전체 계획·결정·공통 규칙은 `phases/86-network-headers-cache-cookie/guide.md`에 있다.
**이 step은 주제 `http-cookie`의 마지막 개념(7 Secure와 HttpOnly)의 글·문항·도식을 더하고, 주제 전체를 통독한다.** 쿠키 보안에 딸린 개념이다(`parentId` `http-cookie.cookie-security`).
강의 수정 이력 L23을 따른다 — 표기는 `HttpOnly`이고, `HttpOnly`는 XSS를 막지 않고 쿠키를 빼앗기는 피해를 줄인다. 면접 Q39가 이 개념에 닿는다.

## 읽어야 할 파일

- guide.md 「개념을 넣는 step의 공통 — 읽어야 할 파일」 전부. 그에 더해:
- `phases/86-network-headers-cache-cookie/index.json`의 step 12~15 `summary`(`Secure`·`HttpOnly`의 근거, 함께 붙이라는 권고의 근거, 쿠키 보안의 새는 길 둘)
- `docs/source/network/lecture-outline.md`의 L23, `docs/source/network/interview-facts.md`의 Q39
- `src/data/network/topics.json`의 `http-cookie` 앞 개념 여섯(특히 `cookie-security`의 새는 길 둘과 XSS 풀이, `session`의 `HttpOnly` 한 줄 — 같은 말로), `app-protocols-mgmt-security.https`(HTTPS — 같은 뜻으로)
- 도식 선례: step 15의 `CookieTheftDiagram`, step 13의 `CookieRoundTripDiagram`과 그 테스트

## 작업

### 1. 개념 — `src/data/network/topics.json`의 `http-cookie` 끝에 덧붙인다

| # | id | name | parentId | 이 step에서 특히 |
|---|---|---|---|---|
| 7 | `http-cookie.secure-httponly` | Secure와 HttpOnly | `http-cookie.cookie-security` | guide.md 표 7행 전부. `Secure`(암호화한 연결 — HTTPS — 로 보내는 요청에만 싣는다 — HTTPS는 `app-protocols-mgmt-security.https`와 같은 뜻으로 한 줄)와 `HttpOnly`(스크립트가 읽지 못하게 한다, HTTP 요청에는 그대로 실린다)의 뜻, `HttpOnly`는 XSS를 막지 않고 피해를 줄인다(L23), 표기와 대소문자(L23 한 줄), 둘이 막는 길이 다르다는 것과 세션 ID 쿠키에 함께 붙인다는 권고(근거가 있을 때만). 앞 개념의 새는 길 둘과 짝을 맞춘다 — 되풀이해 길게 풀지 않는다. **Secure와 HttpOnly**(4절). 예: `Set-Cookie: sid=a1b2c3; Secure; HttpOnly`를 받은 브라우저는 `https://www.example.com` 요청에는 이 쿠키를 싣고 `http://www.example.com` 요청에는 싣지 않으며, 페이지의 스크립트가 쿠키를 읽으려 해도 `sid`는 보이지 않는다(단계대로) |

### 2. 문항 — `src/data/network/questions.json`에 `n473`~`n474`

| id | 개념 | 방향(바꿀 수 있다 — 바꾸면 이유를 summary에) |
|---|---|---|
| `n473` | `secure-httponly` | 4지선다 「상황 적용」 — files.example.com이 세션 ID 쿠키 sid=z9y8x7이 암호화하지 않은 http 연결로는 보내지지 않게 하려 한다. Set-Cookie 줄에 어떤 속성을 붙이나?(정답 — Secure, 오답 — HttpOnly(스크립트가 읽는 것을 막는다)·Path=/(보낼 경로)·Max-Age=0(쿠키를 바로 지운다) — 하나만 맞는지 step 12의 근거로 따진다). **정답 위치 3** |
| `n474` | `secure-httponly` | 예/아니요 「개념 확인」 — **아니요** 쪽으로 세운다. L23의 오해를 겨냥한다. 예: news.example.com이 세션 ID 쿠키에 HttpOnly를 붙였다. 그러면 이 누리집에서 XSS 공격 자체가 일어나지 않게 되나요?(아니요 — `HttpOnly`는 끼어든 스크립트가 쿠키를 읽어 빼앗는 피해를 줄일 뿐 공격 자체를 막지 않는다, 스크립트가 보낸 요청에도 쿠키는 실린다). 해설은 `HttpOnly`가 막는 것과 막지 못하는 것, XSS의 뜻을 가르친다. n473과 다른 것을 묻는지 본다 |

이 step이 끝나면 예 99·아니요 99, 정답 위치 69/69/69/69다(guide.md 「문항」 9항 — phase의 끝 균형). 문항 글에 백틱을 쓰지 않는다.

### 3. 도식 — `secure-httponly` — `SecureHttpOnlyDiagram`, JSON 키 `secure-httponly`

- 물음형 제목 예: `Secure와 HttpOnly는 각각 무엇을 막을까?`
- 그릴 것: 위에 `Set-Cookie` 줄을 칸으로 나눈 노드 줄 — `sid=a1b2c3`, `Secure`, `HttpOnly`. 그 아래 장면 둘을 다른 자리에 — `Secure` 장면(「브라우저」에서 `https://www.example.com` 요청 — 쿠키 노드가 붙음, `http://www.example.com` 요청 — 곁말 「실리지 않음」), `HttpOnly` 장면(「페이지의 스크립트」가 쿠키를 읽으려 함 → 곁말 「`sid`가 보이지 않음」, 같은 브라우저의 HTTP 요청에는 쿠키 노드가 붙음).
- 시나리오:

  | id | label | 선명한 것 | 곁말·캡션이 말할 것 |
  |---|---|---|---|
  | `secure` | Secure | `Secure` 칸·`Secure` 장면의 노드들 | `Secure`가 붙은 쿠키는 암호화한 HTTPS 요청에만 실리고 `http` 요청에는 실리지 않는다 |
  | `httponly` | HttpOnly | `HttpOnly` 칸·`HttpOnly` 장면의 노드들 | `HttpOnly`가 붙은 쿠키는 페이지의 스크립트가 읽지 못하지만 HTTP 요청에는 그대로 실린다 |

- 요점 테스트: `secure`에서 `HttpOnly` 칸이, `httponly`에서 `Secure` 칸이 흐리다. `secure`의 `http` 요청 곁에는 쿠키 노드가 보이지 않는다. `httponly`에서 HTTP 요청 곁 쿠키 노드는 보인다(실린다 — L23).

위 도식 설계는 출발점이다. 본문과 맞지 않거나 280 폭에 들지 않으면 바꾸되, 바꾼 것과 이유를 summary에 적는다.

### 4. 주제 `http-cookie` 통독

쓰기를 마친 뒤 **주제 `http-cookie`의 일곱 개념을 처음부터 끝까지 통독**하고, 앞 개념에 고칠 것을 summary의 「앞 개념에 고칠 것」에 적는다 — 고치지는 않는다. 볼 것:
풀이가 빠진 낱말(이 주제로 바로 들어온 학습자에게 — 스테이트리스·헤더·도메인 이름·하위 도메인·경로·HTTPS·스크립트·XSS), 개념 사이의 어긋남(예시 쿠키 이름·값·호스트·경로가 개념마다 다르게 쓰인 곳, 「세션 쿠키」의 세션과 「세션」 개념이 헷갈리게 쓰인 곳, 백틱이 갈린 곳),
되풀이(쿠키의 뜻·`Set-Cookie`의 꼴·새는 길을 여러 곳이 다시 길게 푸는 곳), 같은 사실을 여러 곳이 다르게 말하는 곳(세션 쿠키가 언제 지워지는지의 말의 세기), 진행 안내 문장, L23·L24와 step 12의 새 L 항목이 지켜졌는지. 도식 일곱 개의 문구도 함께 읽는다.

## Acceptance Criteria

guide.md 「개념을 넣는 step의 공통 AC와 검증」의 명령 전부. 이 step이 끝나면 문항은 474개, 마지막 id는 `n474`이고, 예 99·아니요 99, 정답 위치 69/69/69/69다.

## 검증 절차

1. guide.md 공통 AC를 실행하고 그 절의 확인을 모두 한다.
2. 개념을 WRITING_GUIDE 「6. 최종 검토」와 「맥락」 절의 질문으로 다시 읽는다. L23을 지켰는가(XSS를 「막는다」로 쓰지 않았는가, 표기 `HttpOnly`).
3. n473의 보기 넷을 본문으로 하나씩 따져 정답이 하나뿐인지 본다.
4. 위 통독을 하고 summary에 적는다.
5. guide.md 「검증 절차의 끝」대로 `phases/86-network-headers-cache-cookie/index.json`의 step 16을 갱신한다.

## 금지사항

guide.md 「모든 step의 공통 금지」에 더해:

- **`SameSite`·쿠키 이름 접두사·`Secure` 쿠키를 덮어쓰는 규칙을 쓰지 마라.** 이유: guide.md 「배경」이 범위 밖으로 두었다.
- **「HttpOnly가 XSS를 막는다」·`HTTPOnly` 표기를 쓰지 마라.** 이유: L23.
- **통독에서 찾은 앞 개념의 결함을 고치지 마라.** 이유: 범위가 겹치면 무엇이 어디서 바뀌었는지 따라갈 수 없다. summary에 적는다.
