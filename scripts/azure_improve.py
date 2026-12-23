#!/usr/bin/env python3
"""Run fresh, sequential Codex sessions for the Azure learning pages."""

import argparse
from contextlib import contextmanager
import csv
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time


ROOT = Path(__file__).absolute().parent.parent
DOCS = Path("docs/azure-improvement")
RUNTIME = ROOT / ".azure-improvement"
FINAL = "integration"
MODEL = "gpt-6.2-sol"
EFFORT = "xhigh"
REVIEW_CHECKS = ("comparison", "relationships", "keywords", "review_navigation")
CHECKS = ("content", "accuracy", "learning", *REVIEW_CHECKS, "visual", "behavior", "code", "build", "tests")
COMMON_UI = {
    "src/App.tsx", "src/index.css", "src/pages/ConceptReadPage.tsx", "src/components/Layout.tsx",
    "src/components/ConceptList.tsx", "src/components/EmphasizedText.tsx", "src/types/visuals.ts",
    "src/components/diagrams/DiagramFrame.tsx", "src/components/diagrams/ComparisonTableFigure.tsx",
}
GLOBAL_ERROR = re.compile(
    r"usage limit|rate.limit|too many requests|quota exceeded|\b429\b|"
    r"authentication required|not logged in|unauthorized|\b401\b|"
    r"not available for (?:your|this) (?:account|plan)|"
    r"unsupported model|invalid (?:model|reasoning effort)|"
    r"(?:model|reasoning effort).+(?:not found|not supported|does not exist)|"
    r"failed to (?:initialize|resolve) (?:sandbox|codex_home)|could not find home directory",
    re.IGNORECASE,
)
USAGE_RESET = re.compile(r"usage limit[^\r\n]*?try again at (0?[1-9]|1[0-2]):([0-5]\d)\s*([AP]M)\b", re.IGNORECASE)
RECHECK_MINUTES = (2, 5, 15)


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path, value):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # A concurrent --status read can briefly hold the old file open on Windows.
    for retry in range(5):
        try:
            temporary.replace(path)
            return
        except PermissionError:
            if retry == 4:
                raise
            time.sleep(0.05)


def capture(*command):
    return subprocess.check_output(command, cwd=ROOT, stderr=subprocess.PIPE)


def current_branch():
    branch = capture("git", "rev-parse", "--abbrev-ref", "HEAD").decode().strip()
    return capture("git", "rev-parse", "HEAD").decode().strip() if branch == "HEAD" else branch


def inventory():
    pages = read_json(ROOT / DOCS / "pages.json")
    topic_path = "src/data/azure/topics.json"
    expected = [page["id"] for page in pages]
    try:
        topics = read_json(ROOT / topic_path)
    except (OSError, ValueError):
        topics = []
    if [topic["id"] for topic in topics] != expected:
        state_path = RUNTIME / "state.json"
        if state_path.exists() and read_json(state_path)["blocker"]:
            topics = json.loads(capture("git", "show", f"HEAD:{topic_path}"))
    titles = {topic["id"]: topic["title"] for topic in topics}
    if expected != list(titles):
        raise RuntimeError("pages.json의 주제와 순서를 topics.json에 맞춰 검토하세요.")
    for page in pages:
        if page["state"] not in {"partial", "unimproved", "reference"}:
            raise RuntimeError(f"알 수 없는 분류 · {page['id']}")
        page["title"] = titles[page["id"]]
    return pages


def preflight(settings):
    version = capture("codex", "--version").decode().strip()
    root_help = capture("codex", "--help").decode()
    exec_help = capture("codex", "exec", "--help").decode()
    if any(flag not in root_help for flag in ("--ask-for-approval", "--search")) or any(
        flag not in exec_help
        for flag in ("--model", "--config", "--sandbox", "workspace-write", "--ephemeral",
                     "--json", "--output-schema", "--output-last-message")
    ):
        raise RuntimeError(f"{version}에서 필요한 codex exec 옵션을 찾지 못했습니다.")
    catalog = json.loads(capture("codex", "debug", "models", "--bundled"))
    levels = {
        entry["slug"]: [level["effort"] for level in entry.get("supported_reasoning_levels", [])]
        for entry in catalog["models"]
    }
    if settings["effort"] not in levels.get(settings["model"], []):
        raise RuntimeError(f"{version} 모델 카탈로그에 해당 조합이 없습니다 · {settings}")
    # The argument parser handles --help without creating a session.
    capture(*codex_command(settings), "--help")
    print(f"{version} · {settings['model']} / {settings['effort']} · never / workspace-write", flush=True)

    if not shutil.which("npm.cmd" if os.name == "nt" else "npm") or not (ROOT / "node_modules/vitest").is_dir():
        raise RuntimeError("npm과 저장소의 설치된 의존성(node_modules/vitest)이 필요합니다.")
    try:
        claude_version = capture("claude", "--version").decode().strip()
        help_text = capture("claude", "--help").decode()
        if any(flag not in help_text for flag in (
            "--print", "--restricted", "--strict-mcp-config", "--tools", "--permission-mode",
            "acceptEdits", "--model", "sonnet", "--effort", "low", "--no-session-persistence",
        )):
            raise RuntimeError("기존 비대화형 호출 옵션을 지원하지 않습니다.")
    except (OSError, subprocess.CalledProcessError, RuntimeError) as error:
        issue = f"Claude 사전 점검 실패 · {error}"
        print(issue, flush=True)
        return issue
    print(f"{claude_version} · sonnet / low · restricted / acceptEdits", flush=True)
    return ""


def codex_command(settings):
    return [
        "codex", "-a", "never", "--search", "exec", "-C", str(ROOT),
        "-m", settings["model"], "-c", f"model_reasoning_effort={json.dumps(settings['effort'])}",
        "-c", "features.memories=false",
        "-s", "workspace-write", "--ephemeral", "--json", "--color", "never",
    ]


@contextmanager
def run_lock():
    RUNTIME.mkdir(exist_ok=True)
    with (RUNTIME / "run.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            raise RuntimeError("이 저장소에서 자동화가 실행 중입니다.") from error
        yield


def snapshot():
    files = {}
    for item in capture("git", "status", "--porcelain=v1", "-z", "-uall", "--no-renames").split(b"\0"):
        if item:
            path = item[3:].decode("utf-8")
            file = ROOT / path
            digest = hashlib.sha256(file.read_bytes()).hexdigest() if file.is_file() else None
            files[path] = [item[:2].decode("ascii"), digest]
    content = {}
    for name, group_key in (("topics", "id"), ("questions", "topicId")):
        try:
            groups = {}
            for item in read_json(ROOT / f"src/data/azure/{name}.json"):
                groups.setdefault(item[group_key], []).append(item)
            content[name] = {
                key: hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()
                for key, value in groups.items()
            }
        except (OSError, ValueError, TypeError, KeyError):
            content[name] = None
    return {
        "head": capture("git", "rev-parse", "HEAD", "--symbolic-full-name", "HEAD").decode().strip(),
        "index": capture("git", "diff", "--cached", "--raw", "-z", "--no-renames").hex(),
        "files": files,
        **content,
    }


def differences(before, after):
    return {key for key in before.keys() | after.keys() if before.get(key) != after.get(key)}


def report_schema():
    string = {"type": "string"}
    array = {"type": "array", "items": string}
    checks = {name: {"type": "string", "enum": ["passed", "failed", "not-run"]} for name in CHECKS}
    properties = {
        "status": {"type": "string", "enum": ["completed", "failed", "blocked"]},
        "summary": string, "claude": string, "evidence": array, "issues": array,
        "checks": {"type": "object", "properties": checks, "required": list(checks),
                   "additionalProperties": False},
    }
    return {"type": "object", "properties": properties, "required": list(properties),
            "additionalProperties": False}


def browser_evidence(folder):
    try:
        evidence = read_json(RUNTIME / "integration-browser-results.json")
        dist = ROOT / "dist"
        files = [dist / "index.html", dist / "favicon.svg", *(dist / "assets").iterdir()]
        hashes = {file.relative_to(dist).as_posix(): hashlib.sha256(file.read_bytes()).hexdigest()
                  for file in files}
        if evidence["build"] == hashes and evidence["layouts"] > 0:
            verified = folder / "browser-verification.json"
            save_json(verified, evidence)
            return verified
    except (OSError, KeyError, ValueError, TypeError):
        pass
    return None


def prompt_for(page, claude_issue, verification_log, browser_log=None):
    common = (
        f"전역 AGENTS.md, 루트 CLAUDE.md, {DOCS.as_posix()}/GUIDE.md와 pages.json을 읽으세요. "
        "현재 워킹 트리에 기존 사용자 변경과 이전 작업의 결과가 있습니다. 보존하세요. "
        "Git 브랜치 변경, 스테이징, 커밋, 푸시, 배포, 전역 설정 변경은 하지 마세요. "
        "추가 Codex 작업 세션을 만들지 마세요. 현재 권한 안에서 실행하고 "
        "권한·도구·출처 접근 제약과 영향을 기록하세요.\n"
        "최종 답변은 제공된 JSON 스키마를 따르세요. summary에는 변경이나 점검 결과, claude에는 위임 결과·오류·대체 구현을 씁니다. "
        "evidence에는 콘텐츠를 대조한 근거, 공식 출처 URL과 날짜, 실제 뷰포트 결과, 테스트 명령과 결과를 남기세요. "
        "비교 기준으로 풀 수 있는 대표 상황, 관계의 종류와 방향, 선별한 암기 키워드와 시험 판단 단서, "
        "첫 화면과 본문 중간에서 복습 정보·상세 설명을 찾는 이동 횟수와 결과를 evidence에 남기세요. "
        f"checks {len(CHECKS)}항목을 직접 통과했고 미해결 issues가 없을 때만 completed를 사용하세요. "
        "페이지 한정 실패는 failed로, 후속 페이지에 영향을 주는 공용 문제나 실행 환경 문제는 blocked로 보고하세요. "
        "실패 원인, 영향과 재작업 항목을 issues에 적으세요."
    )
    if page["id"] == FINAL:
        browser_prompt = (
            f"실행기가 이번 산출물과 파일 해시가 일치함을 확인한 호스트 Chrome 검증 결과는 {browser_log}에 있습니다. "
            "이 결과를 읽어 실제 화면·키보드·복습 동선 근거로 활용하세요. 같은 동작의 호스트 검증이 있으면 세션에서 브라우저를 다시 실행할 필요가 없습니다. "
            if browser_log else ""
        )
        return common + (
            "\n새 통합 검증 세션입니다. 앱 소스나 자동화 상태를 편집하지 말고 참조 페이지를 포함해 "
            "Azure 전체 20개를 가이드에 따라 검증하세요. .azure-improvement/state.json의 완료 현황과 "
            "각 시도의 report.json을 확인하세요. 주제별로 비교의 판단 기준과 포함·연동·의존·흐름의 정확성, "
            "키워드 선별 및 정의·구분 단서, 핵심 복습과 전체 본문의 이동 동선을 확인하세요. "
            "관련 과목과 공용 렌더러의 영향도 확인하세요. "
            f"실행기가 현재 작업 트리에서 표준 lint, build, 전체 Vitest를 실행해 모두 통과했습니다. "
            f"{verification_log}의 명령과 결과를 읽고 보고서의 build·tests 근거로 쓰세요. "
            "이 세 명령은 세션에서 다시 실행할 필요가 없습니다. "
            f"{browser_prompt}"
            "학습 판단을 바꾸는 오류, 주요 화면이나 조작의 회귀, 필수 검증 실패처럼 배포를 막을 문제를 issues에 남기세요. "
            "가벼운 문구·배치 개선 제안은 선택 사항으로 evidence에 기록하세요."
        )
    return common + (
        f"\n작업 대상은 {page['title']} 한 페이지입니다 · #/azure/topic/{page['id']}.\n"
        f"초기 분류와 점검 메모 · {page['state']} · {page['note']}\n"
        "현재 코드와 화면을 분석하고 최소 수정과 통과 기준을 정한 다음 이 페이지의 구현과 검증을 완료하세요. "
        "혼동하기 쉬운 개념은 역할·사용 상황·시험 판단 기준으로 비교하세요. 실제 포함 관계와 연동·의존·흐름을 구분해 "
        "적절한 표현을 고르세요. 핵심 암기 키워드를 선별하고 정의와 구분·판단 단서를 빠르게 찾게 하세요. "
        "기존 본문을 보존하고 가이드의 공통 UI 결정을 적용해 복습 동선을 확인하세요. 전체 기능을 한꺼번에 도입할 필요는 없습니다. "
        "이 페이지에 남아 있는 중간 변경도 먼저 살피세요. 실제 개선 필요성이 없는 항목에는 현행 상태를 "
        "확인한 근거를 남기세요. 공용 UI 변경이 꼭 필요하면 구현 전에 문제와 공통 설계 후보를 보고하고 blocked로 종료하세요. "
        "자동화 파일과 참조 페이지에는 손대지 마세요. 단순 구현은 가이드의 Claude 호출로 위임하고 "
        "Codex가 diff와 최종 결과를 직접 검토하세요."
        + (f" Claude 실행 옵션의 사전 점검 결과 · {claude_issue} 가능한 구현은 Codex가 맡으세요." if claude_issue else "")
    )


def pid_is_running(pid):
    if os.name == "nt":
        rows = capture("tasklist.exe", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH")
        return any(len(row) > 1 and row[1] == str(pid)
                   for row in csv.reader(rows.decode(errors="replace").splitlines()))
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    return True


def invoke(state_path, state, attempt, command, *, stdout, stderr, prompt=None):
    with subprocess.Popen(command, cwd=ROOT, stdout=stdout, stderr=stderr,
                          stdin=subprocess.PIPE if prompt else subprocess.DEVNULL) as process:
        try:
            attempt["pid"] = process.pid
            save_json(state_path, state)
            process.communicate(prompt.encode("utf-8") if prompt else None)
        except BaseException:
            if process.poll() is None:
                if os.name == "nt":
                    try:
                        subprocess.run(["taskkill.exe", "/PID", str(process.pid), "/T", "/F"],
                                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10)
                    except (OSError, subprocess.TimeoutExpired):
                        pass
                if process.poll() is None:
                    process.kill()
            process.wait()
            raise
        finally:
            attempt.pop("pid", None)
        return process.returncode


def verify(state_path, state, attempt, log_path, changed, full):
    npm = "npm.cmd" if os.name == "nt" else "npm"
    tests = ["src/App.test.tsx", "src/data/azure", "src/components/diagrams/registry.test.tsx",
             "src/components/diagrams/azureDiagramCoverage.test.ts"]
    for path in sorted(changed):
        if path.endswith((".ts", ".tsx")) and ".test." not in path:
            base, extension = path.rsplit(".", 1)
            path = f"{base}.test.{extension}"
        if ".test." in path and (ROOT / path).is_file() and path not in tests:
            tests.append(path)
    test_args = ([] if full else tests) + ["--maxWorkers=2", "--minWorkers=1", "--reporter=dot"]
    commands = [[npm, "run", "lint"], [npm, "run", "build"], [npm, "run", "test", "--", *test_args]]
    with log_path.open("wb") as log:
        for command in commands:
            log.write(("> " + " ".join(command) + "\n").encode())
            log.flush()
            code = invoke(state_path, state, attempt, command, stdout=log, stderr=subprocess.STDOUT)
            attempt.setdefault("verification", {})[command[2]] = code
            if code != 0:
                return f"{command[2]} 실패 · 종료 코드 {code}"
    return ""


def cli_error(folder):
    messages = []
    with (folder / "events.jsonl").open(encoding="utf-8", errors="replace") as events:
        for line in events:
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if isinstance(event, dict) and event.get("type") in {"error", "turn.failed"}:
                messages.append(line)
    messages.extend((folder / "stderr.log").read_text(encoding="utf-8", errors="replace").splitlines()[-8:])
    return "\n".join(messages)


def assess(folder, exit_code):
    try:
        if exit_code != 0:
            raise ValueError(f"codex exec 종료 코드 {exit_code} · 실행 로그 확인")
        report = read_json(folder / "report.json")
        status = report["status"]
        if status not in {"completed", "failed", "blocked"} or not report["summary"].strip():
            raise ValueError("상태 또는 요약이 비어 있습니다.")
        if status == "completed" and (report["issues"] or not report["evidence"]
                                      or report["checks"] != dict.fromkeys(CHECKS, "passed")):
            raise ValueError("검증 항목 또는 완료 근거가 남아 있습니다.")
        return status, report["summary"]
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        if match := GLOBAL_ERROR.search(cli_error(folder)):
            return "blocked", f"{error} · {match.group()}"
        return "failed", str(error)


def quota_retry_at(attempt):
    # Scope failures append their own reason and must still stop the queue.
    if attempt["status"] != "blocked" or not attempt.get("summary", "").lower().endswith(" · usage limit"):
        return None
    match = USAGE_RESET.search(cli_error(RUNTIME / attempt["folder"]))
    if match is None:
        return None
    hour, minute, period = match.groups()
    ended = datetime.fromisoformat(attempt["ended"]).astimezone()
    reset = ended.replace(hour=int(hour) % 12 + 12 * (period.upper() == "PM"),
                          minute=int(minute), second=0, microsecond=0)
    if ended - reset > timedelta(hours=12):
        reset += timedelta(days=1)
    # The CLI displays the reset only to the minute.
    return reset + timedelta(minutes=1)


def attempt_page(page, settings, claude_issue, state, state_path):
    page_id = page["id"]
    history = state["tasks"].setdefault(page_id, [])
    folder = RUNTIME / page_id / f"{len(history) + 1:03d}"
    folder.mkdir(parents=True, exist_ok=True)
    before = snapshot()
    previous = history[-1] if state["blocker"] == page_id and history else None
    baseline = (previous["baseline"] if page_id != FINAL and previous and previous.get("changed_files") != []
                else str((folder / "before.json").relative_to(RUNTIME)))
    save_json(folder / "before.json", before)
    attempt = {"status": "running", "started": now(), "folder": str(folder.relative_to(RUNTIME)),
               "baseline": baseline}
    if claude_issue:
        attempt["claude_preflight_issue"] = claude_issue
    history.append(attempt)
    state["blocker"] = page_id
    save_json(state_path, state)
    print(f"[시작] {page['title']} · {attempt['folder']}", flush=True)
    command = codex_command(settings) + [
        "--output-schema", str(RUNTIME / "schema.json"),
        "--output-last-message", str(folder / "report.json"), "-",
    ]
    baseline_snapshot = read_json(RUNTIME / baseline)
    local = {f"src/data/azure/visuals/{page_id}.json"}
    try:
        verification_log = folder / "verification.log"
        if page_id == FINAL and (issue := verify(state_path, state, attempt, verification_log, set(), full=True)):
            raise ValueError(issue)
        browser_log = browser_evidence(folder) if page_id == FINAL else None
        with (folder / "events.jsonl").open("wb") as stdout, (folder / "stderr.log").open("wb") as stderr:
            code = invoke(state_path, state, attempt, command, stdout=stdout, stderr=stderr,
                          prompt=prompt_for(page, claude_issue, verification_log, browser_log))
        status, summary = assess(folder, code)
        after = snapshot()
        changed = differences(baseline_snapshot["files"], after["files"])
        attempt["changed_files"] = sorted(changed)
        invalid_content = any(after[key] is None for key in ("topics", "questions"))
        other_topic = any(
            differences(baseline_snapshot[key] or {}, after[key] or {}) - {page_id}
            for key in ("topics", "questions")
        )
        topic_order_changed = list(baseline_snapshot["topics"] or {}) != list(after["topics"] or {})
        protected = any(
            path.startswith(("docs/azure-improvement/", "scripts/", ".codex/", ".claude/", ".github/"))
            or path in {".gitignore", "AGENTS.md", "CLAUDE.md", "package.json", "package-lock.json"}
            or (path.startswith("src/data/") and not path.startswith("src/data/azure/"))
            or (path.startswith("src/data/azure/visuals/") and path not in local)
            for path in changed
        )
        if invalid_content:
            status, summary = "blocked", f"{summary} · Azure 주제 또는 문항 데이터를 읽을 수 없음"
        elif common_edits := changed & COMMON_UI:
            status, summary = "blocked", f"{summary} · 공통 UI의 선행 설계 범위 확인 · {', '.join(sorted(common_edits))}"
        elif (other_topic or topic_order_changed or protected or (page_id == FINAL and changed) or
            any(baseline_snapshot[key] != after[key] for key in ("head", "index"))):
            status, summary = "blocked", f"{summary} · 지정 작업 범위 밖의 변경 확인"
        if page_id != FINAL and (status == "completed" or (status == "failed" and changed and changed <= local)):
            issue = verify(state_path, state, attempt, verification_log, changed, full=False)
            if issue:
                status, summary = "blocked", f"{summary} · {issue}"
        if status == "failed" and changed - local:
            status, summary = "blocked", f"{summary} · 공용 또는 범위를 단정할 수 없는 변경이 남음"
    except KeyboardInterrupt:
        status, summary = "interrupted", "사용자가 중단했습니다."
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        status, summary = "blocked", str(error)

    attempt.update(status=status, summary=summary, ended=now())
    if status in {"completed", "failed"}:
        state["blocker"] = None
    save_json(state_path, state)
    print(f"[{status}] {page['title']} · {summary}", flush=True)
    return status


def run_page(page, settings, claude_issue, state, state_path):
    page_id = page["id"]
    history = state["tasks"].get(page_id, [])
    reset = quota_retry_at(history[-1]) if state["blocker"] == page_id and history else None
    previous_reset = None
    rechecks = 0
    while True:
        if reset is not None:
            current = datetime.now().astimezone()
            retry_at = reset
            if previous_reset is not None and reset <= previous_reset:
                minutes = RECHECK_MINUTES[min(rechecks, len(RECHECK_MINUTES) - 1)]
                retry_at = max(reset, current + timedelta(minutes=minutes))
                rechecks += 1
            else:
                rechecks = 0
            wait_seconds = (retry_at - current).total_seconds()
            if wait_seconds > 0:
                print(f"[대기] {page['title']} · 사용량 한도 재확인 {retry_at.isoformat(timespec='seconds')}", flush=True)
                time.sleep(wait_seconds)
                if current_branch() != state["branch"]:
                    raise RuntimeError("대기 중에 Git 브랜치가 바뀌었습니다. 기록된 브랜치로 재실행하세요.")
            previous_reset = reset
        status = attempt_page(page, settings, claude_issue, state, state_path)
        if status != "blocked":
            return status
        reset = quota_retry_at(state["tasks"][page_id][-1])
        if reset is None:
            return status


def run(pages, settings, claude_issue):
    with run_lock():
        state_path = RUNTIME / "state.json"
        branch = current_branch()
        state = (read_json(state_path) if state_path.exists()
                 else {"settings": settings, "branch": branch, "blocker": None, "tasks": {}})
        if state["settings"] != settings or state["branch"] != branch:
            raise RuntimeError("기록에 남은 모델·effort와 Git 브랜치로 재실행하세요.")
        save_json(RUNTIME / "schema.json", report_schema())
        queue = [p for category in ("partial", "unimproved") for p in pages if p["state"] == category]
        final_page = {"id": FINAL, "title": "Azure 최종 통합 검증"}
        if blocker := state["blocker"]:
            last = state["tasks"][blocker][-1]
            if last["status"] == "running":
                if last.get("pid") and pid_is_running(last["pid"]):
                    raise RuntimeError(f"{blocker}의 이전 프로세스가 살아 있습니다 · PID {last['pid']}")
                last.update(status="interrupted", summary="이전 실행이 종료 상태를 기록하지 못했습니다.", ended=now())
                last.pop("pid", None)
                save_json(state_path, state)
            if blocker != FINAL:
                if all(page["id"] != blocker for page in queue):
                    raise RuntimeError(f"재실행 우선 대상이 작업 목록에서 빠졌습니다 · {blocker}")
                queue.sort(key=lambda page: page["id"] != blocker)
        for page in queue:
            history = state["tasks"].get(page["id"], [])
            if history and history[-1]["status"] == "completed":
                continue
            if run_page(page, settings, claude_issue, state, state_path) in {"blocked", "interrupted"}:
                return 1
        if any(state["tasks"][page["id"]][-1]["status"] != "completed" for page in queue):
            print("미완료 페이지가 남았습니다. 재실행하면 해당 페이지부터 다시 시도합니다.")
            return 1
        history = state["tasks"].get(FINAL, [])
        if not history or history[-1]["status"] != "completed":
            return int(run_page(final_page, settings, claude_issue, state, state_path) != "completed")
        print("페이지 작업과 최종 통합 검증이 모두 완료됐습니다.")
        return 0


def show_status(pages):
    state_path = RUNTIME / "state.json"
    state = read_json(state_path) if state_path.exists() else {"tasks": {}, "blocker": None}
    if state_path.exists():
        print(f"{state['branch']} · {state['settings']} · 상태 파일 {state_path}")
    for page in pages + [{"id": FINAL, "title": "Azure 최종 통합 검증", "state": "pending"}]:
        attempts = state["tasks"].get(page["id"], [])
        if attempts:
            last = attempts[-1]
            detail = f"{last['status']} · {last['started']} ~ {last.get('ended', '진행 중')} · {last['folder']}"
            if "summary" in last:
                detail += f" · {last['summary']}"
        else:
            detail = page["state"]
        print(f"{page['title']} ({page['id']}) · {detail}")
    if state["blocker"]:
        print(f"재실행 우선 대상 · {state['blocker']}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="check installed CLIs without starting a session")
    mode.add_argument("--status", action="store_true", help="show inventory and progress")
    mode.add_argument("--run", action="store_true", help="run or resume the queue with new sessions")
    parser.add_argument("--model", default=MODEL)
    parser.add_argument("--effort", default=EFFORT)
    args = parser.parse_args()
    settings = {"model": args.model, "effort": args.effort}
    try:
        pages = inventory()
        if args.status:
            show_status(pages)
            return 0
        claude_issue = preflight(settings)
        return run(pages, settings, claude_issue) if args.run else 0
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        print(f"오류 · {error}", file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr.decode(errors="replace").strip(), file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    sys.exit(main())
