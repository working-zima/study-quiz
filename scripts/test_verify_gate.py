"""
hooks/codex-verify-gate.sh 테스트.

턴 시작(UserPromptSubmit)과 끝(Stop)의 워킹 트리를 비교해, 이번 턴에 파일이 바뀌었을 때만
lint·build·test를 돌리는지 본다. 바꿨다가 원래대로 되돌린 것은 바뀐 것으로 치지 않는다.
npm은 호출을 기록만 하는 가짜로 바꾼다.
"""

import json
import os
import shutil
import subprocess
from pathlib import Path
from types import SimpleNamespace

import pytest

SCRIPT = Path(__file__).parent / "hooks" / "codex-verify-gate.sh"
BASH = shutil.which("bash")
GATE = ["run lint", "run build", "run test"]


@pytest.fixture
def repo(tmp_path):
    """커밋 하나와, 턴 전부터 있던 미커밋 변경을 가진 임시 저장소."""
    root = tmp_path / "repo"
    root.mkdir()

    def git(*args):
        subprocess.run(["git", *args], cwd=root, check=True, capture_output=True)

    git("init", "-q")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    (root / "package.json").write_text("{}")
    (root / "a.txt").write_text("base\n")
    git("add", ".")
    git("commit", "-qm", "init")
    (root / "a.txt").write_text("dirty before turn\n")

    bindir = tmp_path / "bin"
    bindir.mkdir()
    log = tmp_path / "npm.log"
    (bindir / "npm").write_text(f'#!/bin/bash\necho "$*" >> "{log.as_posix()}"\n')
    state = tmp_path / "state"
    state.mkdir()

    env = dict(os.environ)
    env["PATH"] = str(bindir) + os.pathsep + env["PATH"]
    env["TMPDIR"] = state.as_posix()
    env.pop("CLAUDE_PROJECT_DIR", None)

    def npm_calls():
        return log.read_text().splitlines() if log.exists() else []

    return SimpleNamespace(root=root, env=env, npm_calls=npm_calls, git=git)


def hook(repo, event, agent="claude", **ids):
    payload = {"session_id": "s1", "hook_event_name": event, **ids}
    if event == "Stop":
        payload["stop_hook_active"] = False
    env = dict(repo.env)
    if agent == "claude":
        env["CLAUDE_PROJECT_DIR"] = str(repo.root)
    result = subprocess.run(
        [BASH, str(SCRIPT)], input=json.dumps(payload), cwd=repo.root, env=env,
        capture_output=True, text=True, encoding="utf-8",
    )
    assert result.returncode == 0, result.stderr


def test_claude_question_only_turn_skips_even_with_uncommitted_changes(repo):
    hook(repo, "UserPromptSubmit", prompt_id="p1")
    hook(repo, "Stop", prompt_id="p1")
    assert repo.npm_calls() == []


@pytest.mark.parametrize("change", ["edit tracked", "add untracked"])
def test_claude_turn_that_changes_files_runs_gate(repo, change):
    hook(repo, "UserPromptSubmit", prompt_id="p1")
    if change == "edit tracked":
        (repo.root / "a.txt").write_text("changed in turn\n")
    else:
        (repo.root / "new.txt").write_text("new\n")
    hook(repo, "Stop", prompt_id="p1")
    assert repo.npm_calls() == GATE


def test_claude_change_reverted_within_turn_skips(repo):
    hook(repo, "UserPromptSubmit", prompt_id="p1")
    (repo.root / "a.txt").write_text("changed in turn\n")
    (repo.root / "a.txt").write_text("dirty before turn\n")
    hook(repo, "Stop", prompt_id="p1")
    assert repo.npm_calls() == []


@pytest.mark.parametrize("action", ["stage", "commit tracked", "commit untracked"])
def test_claude_turn_that_only_stages_or_commits_skips(repo, action):
    # 스테이징·커밋은 파일 내용을 바꾸지 않는다. 다른 미커밋 변경이 남아 있어도 건너뛴다.
    (repo.root / "b.txt").write_text("untracked before turn\n")
    hook(repo, "UserPromptSubmit", prompt_id="p1")
    if action == "stage":
        repo.git("add", "a.txt")
    elif action == "commit tracked":
        repo.git("commit", "-qam", "commit a")
    else:
        repo.git("add", "b.txt")
        repo.git("commit", "-qm", "commit b")
    hook(repo, "Stop", prompt_id="p1")
    assert repo.npm_calls() == []


def test_claude_interrupted_turn_record_is_replaced_by_next_turn(repo):
    # 중단된 턴은 Stop이 오지 않는다. 다음 턴은 자기 시작 상태와 비교한다.
    hook(repo, "UserPromptSubmit", prompt_id="p1")
    (repo.root / "a.txt").write_text("changed in interrupted turn\n")
    hook(repo, "UserPromptSubmit", prompt_id="p2")
    hook(repo, "Stop", prompt_id="p2")
    assert repo.npm_calls() == []


def test_codex_turn_id_still_decides(repo):
    hook(repo, "UserPromptSubmit", agent="codex", turn_id="t1")
    hook(repo, "Stop", agent="codex", turn_id="t1")
    assert repo.npm_calls() == []

    hook(repo, "UserPromptSubmit", agent="codex", turn_id="t2")
    (repo.root / "a.txt").write_text("changed in turn\n")
    hook(repo, "Stop", agent="codex", turn_id="t2")
    assert repo.npm_calls() == GATE
