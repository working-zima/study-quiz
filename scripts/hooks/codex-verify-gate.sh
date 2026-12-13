#!/bin/bash
# Codex·Claude 턴 시작(UserPromptSubmit)·Stop — lint/build/test 게이트.
# 턴 시작에 워킹 트리 상태를 기록하고, Stop에서 그때와 달라졌을 때만 검사한다.
# 통과하면 정상 stop, 실패하면 decision:block 으로 codex를 이어 자가교정시킨다
# (codex의 Stop block은 턴을 거부하지 않고 reason을 새 프롬프트로 이어붙임).
# 입력: stdin JSON. .stop_hook_active 로 무한 루프를 막는다.
INPUT=$(cat)
ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
ALLOW='{"continue": true}'

skip_gate() {
  printf '%s\n' "$ALLOW"
  exit 0
}

# 이미 Stop 훅으로 한 번 이어졌으면 더 반복하지 않는다(한 번만 자가교정).
ACTIVE=$(printf '%s' "$INPUT" | jq -r '.stop_hook_active // false')
[ "$ACTIVE" = "true" ] && { printf '%s\n' "$ALLOW"; exit 0; }

# 아직 npm 프로젝트가 없으면(스캐폴딩 전) 게이트를 건너뛴다.
if [ ! -f "$ROOT/package.json" ]; then
  printf '%s\n' "$ALLOW"
  exit 0
fi

cd "$ROOT" || { printf '%s\n' "$ALLOW"; exit 0; }

# 턴 시작과 종료의 워킹 트리 내용(미추적 파일 포함, .gitignore 제외)을 트리 해시로 비교한다.
# 커밋·스테이징은 내용을 바꾸지 않으므로 바뀐 것으로 치지 않는다.
# 실제 인덱스를 복사한 임시 인덱스에 담으므로 실제 인덱스는 건드리지 않는다.
worktree_snapshot() (
  INDEX=$(git rev-parse --git-path index) || exit 1
  TMP_INDEX=$(mktemp) || exit 1
  trap 'rm -f -- "$TMP_INDEX"' EXIT
  if [ -f "$INDEX" ]; then cp -- "$INDEX" "$TMP_INDEX" || exit 1; else rm -f -- "$TMP_INDEX"; fi
  GIT_INDEX_FILE="$TMP_INDEX" git add -A -- . 2>/dev/null &&
    GIT_INDEX_FILE="$TMP_INDEX" git write-tree
)

EVENT=$(printf '%s' "$INPUT" | jq -r '.hook_event_name // empty')
SESSION=$(printf '%s' "$INPUT" | jq -r '.session_id // empty')
# Claude Code는 turn_id 대신 턴 시작과 Stop에 같은 prompt_id를 준다.
TURN=$(printf '%s' "$INPUT" | jq -r '.turn_id // .prompt_id // empty')
if [ -n "$SESSION" ] && [ -n "$TURN" ]; then
  KEY=$(printf '%s\0%s' "$ROOT" "$SESSION" | git hash-object --stdin)
  STATE="${TMPDIR:-/tmp}/aws-quiz-verify-$KEY"

  if [ "$EVENT" = "UserPromptSubmit" ]; then
    # 같은 턴에 사용자가 메시지를 추가해도 최초 상태를 유지한다.
    if [ -f "$STATE" ] && read -r START_TURN START_HASH < "$STATE" && [ "$START_TURN" = "$TURN" ]; then
      exit 0
    fi
    START_HASH=$(worktree_snapshot) || exit 0
    TEMP_STATE=$(mktemp "$STATE.XXXXXX") || exit 0
    if ! printf '%s %s\n' "$TURN" "$START_HASH" > "$TEMP_STATE" || ! mv -f -- "$TEMP_STATE" "$STATE"; then
      rm -f -- "$TEMP_STATE"
    fi
    exit 0
  fi

  # 턴 시작 훅이 등록되기 전에 연 세션에는 시작 기록이 없을 수 있다.
  [ -f "$STATE" ] && read -r START_TURN START_HASH < "$STATE" && [ "$START_TURN" = "$TURN" ] || skip_gate
  rm -f -- "$STATE"
  END_HASH=$(worktree_snapshot) || skip_gate
  [ "$START_HASH" != "$END_HASH" ] || skip_gate
elif [ -z "${CLAUDE_PROJECT_DIR:-}" ]; then
  skip_gate
fi

# 워킹 트리가 깨끗하면(이미 커밋을 마친 턴 등) 게이트를 건너뛴다.
if [ -z "$(git status --porcelain 2>/dev/null)" ]; then
  printf '%s\n' "$ALLOW"
  exit 0
fi

if OUT=$(npm run lint 2>&1 && npm run build 2>&1 && npm run test 2>&1); then
  printf '%s\n' "$ALLOW"
else
  jq -cn --arg r "lint/build/test가 실패했습니다. green이 될 때까지 고치세요.

$(printf '%s' "$OUT" | tail -n 40)" '{decision: "block", reason: $r}'
fi

exit 0
