"""Exercise the queue with simulated CLI results and isolated progress files."""

import contextlib
from copy import deepcopy
from datetime import datetime, timedelta
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import azure_improve as flow


class AzureImprovementQueueTest(unittest.TestCase):
    def setUp(self):
        workspace = self.enterContext(tempfile.TemporaryDirectory())
        self.runtime = Path(workspace)
        self.state_path = self.runtime / "state.json"
        self.tree = {
            "head": "main:123", "index": "", "files": {},
            "topics": {"azure-first": "a", "azure-second": "b", "azure-reference": "r"},
            "questions": {"azure-reference": "q"},
        }
        self.pages = [
            {"id": "azure-second", "state": "unimproved", "title": "두 번째", "note": ""},
            {"id": "azure-first", "state": "partial", "title": "첫 번째", "note": ""},
            {"id": "azure-reference", "state": "reference", "title": "참고", "note": ""},
        ]
        self.settings = {"model": flow.MODEL, "effort": flow.EFFORT}
        self.starts = []
        self.test_commands = []
        self.scenario = {}
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))
        self.enterContext(patch.object(flow, "RUNTIME", self.runtime))
        self.enterContext(patch.object(flow, "capture", return_value=b"main"))
        self.enterContext(patch.object(flow, "snapshot", side_effect=lambda: deepcopy(self.tree)))
        self.enterContext(patch.object(flow, "invoke", side_effect=self.simulate_command))

    def simulate_command(self, state_path, state, attempt, command, *, stdout, stderr, prompt=None):
        if command[0] != "codex":
            self.test_commands.append(command)
            return self.scenario.get(command[2], 0)

        report_path = Path(command[command.index("--output-last-message") + 1])
        page_id = report_path.parents[1].name
        self.starts.append(page_id)
        self.assertEqual(command[:5], ["codex", "-a", "never", "--search", "exec"])
        self.assertEqual(command[command.index("-m") + 1], "gpt-6.2-sol")
        self.assertIn('model_reasoning_effort="xhigh"', command)
        self.assertIn("features.memories=false", command)
        self.assertIn("--ephemeral", command)
        self.assertIn("workspace-write", command)
        self.assertEqual(command[-1], "-")
        self.assertIn("docs/azure-improvement/GUIDE.md", prompt)
        self.assertIn("암기 키워드", prompt)
        if page_id != flow.FINAL:
            self.assertIn(f"#/azure/topic/{page_id}", prompt)
        else:
            self.assertEqual(attempt["verification"], {"lint": 0, "build": 0, "test": 0})
            self.assertIn(str(report_path.parent / "verification.log"), prompt)

        outcome = self.scenario.get(page_id, "completed")
        if callable(outcome):
            outcome = outcome()
        if outcome == "limit" or outcome.startswith("limit:"):
            message = "usage limit reached"
            if ":" in outcome:
                message += f". Please try again at {outcome.partition(':')[2]}."
            event = {"type": "turn.failed", "error": {"message": message}}
            stdout.write((json.dumps(event) + "\n").encode())
            return 1
        report = {
            "status": "completed" if outcome in {"unchecked", "legacy-only"} else outcome,
            "summary": "Recorded simulated result",
            "checks": dict.fromkeys(flow.CHECKS, "passed"),
            "evidence": ["Simulated build, tests, and visual verification"],
            "issues": [],
            "claude": "Simulated",
        }
        if outcome == "unchecked":
            report["checks"]["visual"] = "not-run"
        if outcome == "legacy-only":
            for check in ("comparison", "relationships", "keywords", "review_navigation"):
                del report["checks"][check]
        flow.save_json(report_path, report)
        return 0

    def test_page_specific_failure_continues_then_resumes_and_integrates(self):
        self.scenario["azure-first"] = "failed"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first", "azure-second"])
        self.assertIsNone(flow.read_json(self.state_path)["blocker"])

        self.scenario.clear()
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        self.assertEqual(self.starts, ["azure-first", "azure-second", "azure-first", flow.FINAL])
        self.assertIn("src/data/azure", self.test_commands[2])
        self.assertNotIn("src/data/azure", self.test_commands[-1])
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        self.assertEqual(len(self.starts), 4)

    def test_shared_failure_remains_pinned_across_retries(self):
        def change_shared_file():
            self.tree["files"]["src/components/ConceptList.tsx"] = [" M", "new digest"]
            return "failed"

        self.scenario["azure-first"] = change_shared_file
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first"])
        self.scenario["azure-first"] = "failed"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        state = flow.read_json(self.state_path)
        self.assertEqual(state["blocker"], "azure-first")
        attempts = state["tasks"]["azure-first"]
        self.assertEqual([attempt["status"] for attempt in attempts], ["blocked", "blocked"])
        self.assertEqual(attempts[0]["baseline"], attempts[1]["baseline"])

    def test_report_without_visual_verification_does_not_pass(self):
        self.scenario["azure-first"] = "unchecked"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first", "azure-second"])
        self.assertEqual(flow.read_json(self.state_path)["tasks"]["azure-first"][-1]["status"], "failed")

    def test_report_without_comparison_relationships_keywords_and_navigation_does_not_pass(self):
        self.scenario["azure-first"] = "legacy-only"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first", "azure-second"])
        self.assertEqual(flow.read_json(self.state_path)["tasks"]["azure-first"][-1]["status"], "failed")

    def test_successful_report_cannot_land_shared_ui_changes_from_a_page_session(self):
        def change_shared_ui():
            self.tree["files"]["src/pages/ConceptReadPage.tsx"] = [" M", "new digest"]
            return "completed"

        self.scenario["azure-first"] = change_shared_ui
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first"])
        attempt = flow.read_json(self.state_path)["tasks"]["azure-first"][-1]
        self.assertEqual(attempt["status"], "blocked")
        self.assertIn("공통 UI", attempt["summary"])

    def test_separately_prepared_common_ui_can_be_used_after_untouched_attempt(self):
        self.scenario["azure-first"] = "blocked"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.tree["files"]["src/pages/ConceptReadPage.tsx"] = [" M", "verified common UI"]
        self.scenario.clear()
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        self.assertEqual(self.starts, ["azure-first", "azure-first", "azure-second", flow.FINAL])

    def test_independent_check_failure_blocks_reported_success(self):
        self.scenario["build"] = 1
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first"])
        attempt = flow.read_json(self.state_path)["tasks"]["azure-first"][-1]
        self.assertEqual(attempt["status"], "blocked")
        self.assertEqual(attempt["verification"], {"lint": 0, "build": 1})

    def test_failed_final_host_checks_block_before_starting_reviewer(self):
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        state = flow.read_json(self.state_path)
        # Start a fresh final review of the already verified pages.
        state["tasks"].pop(flow.FINAL)
        flow.save_json(self.state_path, state)
        self.starts.clear()
        self.scenario["test"] = 1

        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, [])
        attempt = flow.read_json(self.state_path)["tasks"][flow.FINAL][-1]
        self.assertEqual(attempt["status"], "blocked")
        self.assertEqual(attempt["verification"], {"lint": 0, "build": 0, "test": 1})

    def test_browser_evidence_matches_the_exact_production_build(self):
        dist = self.runtime / "dist"
        (dist / "assets").mkdir(parents=True)
        output = {"index.html": b"index", "favicon.svg": b"icon", "assets/app.js": b"bundle"}
        for path, content in output.items():
            (dist / path).write_bytes(content)
        evidence = {
            "layouts": 100,
            "build": {path: hashlib.sha256(content).hexdigest() for path, content in output.items()},
        }
        flow.save_json(self.runtime / "integration-browser-results.json", evidence)
        with patch.object(flow, "ROOT", self.runtime):
            result = flow.browser_evidence(self.runtime)
            self.assertEqual(flow.read_json(result), evidence)
            (dist / "assets/app.js").write_bytes(b"changed bundle")
            self.assertIsNone(flow.browser_evidence(self.runtime))

    def test_final_retry_checks_the_current_tree_after_a_scope_block(self):
        def change_during_final_review():
            self.tree["files"]["src/pages/ConceptReadPage.tsx"] = [" M", "concurrent digest"]
            return "completed"

        self.scenario[flow.FINAL] = change_during_final_review
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(flow.read_json(self.state_path)["tasks"][flow.FINAL][-1]["status"], "blocked")

        self.tree["files"]["src/pages/ConceptReadPage.tsx"] = [" M", "revised and ready"]
        self.scenario.clear()
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        attempts = flow.read_json(self.state_path)["tasks"][flow.FINAL]
        self.assertNotEqual(attempts[0]["baseline"], attempts[1]["baseline"])
        self.assertEqual(attempts[1]["changed_files"], [])

    def test_limit_blocks_without_starting_another_page(self):
        self.scenario["azure-first"] = "limit"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first"])
        attempt = flow.read_json(self.state_path)["tasks"]["azure-first"][-1]
        self.assertIn("usage limit", attempt["summary"])

    def test_rechecks_same_reset_before_continuing_the_queue(self):
        current = datetime(2026, 11, 30, 5, 27).astimezone()
        outcomes = iter(["limit:5:28 AM"] * 4 + ["completed"])
        self.scenario["azure-first"] = lambda: next(outcomes)

        def current_time(tz=None):
            return current.astimezone(tz)

        def advance(seconds):
            nonlocal current
            current += timedelta(seconds=seconds)

        with (
            patch.object(flow, "datetime", wraps=datetime) as clock,
            patch.object(flow.time, "sleep", side_effect=advance) as sleep,
        ):
            clock.now.side_effect = current_time
            self.assertEqual(flow.run(self.pages, self.settings, ""), 0)

        self.assertEqual([call.args[0] for call in sleep.call_args_list], [120, 120, 300, 900])
        self.assertEqual(self.starts, ["azure-first"] * 5 + ["azure-second", flow.FINAL])
        attempts = flow.read_json(self.state_path)["tasks"]["azure-first"]
        self.assertEqual([attempt["status"] for attempt in attempts], ["blocked"] * 4 + ["completed"])

    def test_keeps_quota_wait_when_resuming_saved_integration_attempt(self):
        current = datetime(2026, 11, 30, 5, 27).astimezone()
        self.scenario[flow.FINAL] = "limit:5:28 AM"
        with (
            patch.object(flow, "datetime", wraps=datetime) as clock,
            patch.object(flow.time, "sleep", side_effect=KeyboardInterrupt),
        ):
            clock.now.side_effect = lambda tz=None: current.astimezone(tz)
            with self.assertRaises(KeyboardInterrupt):
                flow.run(self.pages, self.settings, "")

        self.scenario.clear()
        with patch.object(flow, "datetime", wraps=datetime) as clock, patch.object(flow.time, "sleep") as sleep:
            clock.now.side_effect = lambda tz=None: current.astimezone(tz)
            self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        sleep.assert_called_once_with(120)
        self.assertEqual(self.starts, ["azure-first", "azure-second", flow.FINAL, flow.FINAL])

    def test_quota_delay_does_not_retry_a_common_ui_change(self):
        def change_shared_ui():
            self.tree["files"]["src/pages/ConceptReadPage.tsx"] = [" M", "new digest"]
            return "limit:5:28 AM"

        self.scenario["azure-first"] = change_shared_ui
        with patch.object(flow.time, "sleep") as sleep:
            self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        sleep.assert_not_called()
        self.assertEqual(self.starts, ["azure-first"])

    def test_interrupt_is_recorded_and_resume_starts_a_new_attempt(self):
        def interrupt():
            raise KeyboardInterrupt

        self.scenario["azure-first"] = interrupt
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        attempt = flow.read_json(self.state_path)["tasks"]["azure-first"][-1]
        self.assertEqual(attempt["status"], "interrupted")
        self.scenario.clear()
        self.assertEqual(flow.run(self.pages, self.settings, ""), 0)
        self.assertEqual(self.starts, ["azure-first", "azure-first", "azure-second", flow.FINAL])

    def test_other_topics_questions_cannot_change_in_successful_attempt(self):
        def change_other_content():
            self.tree["questions"]["azure-reference"] = "changed"
            return "completed"

        self.scenario["azure-first"] = change_other_content
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        self.assertEqual(self.starts, ["azure-first"])

    def test_existing_state_rejects_different_model_settings(self):
        self.scenario["azure-first"] = "limit"
        self.assertEqual(flow.run(self.pages, self.settings, ""), 1)
        with self.assertRaisesRegex(RuntimeError, "effort"):
            flow.run(self.pages, {**self.settings, "effort": "high"}, "")
        self.assertEqual(self.starts, ["azure-first"])


class ChildProcessTest(unittest.TestCase):
    def test_invoke_sends_utf8_through_stdin_and_waits(self):
        with tempfile.TemporaryDirectory() as directory:
            state_path = Path(directory) / "state.json"
            stdout_path = Path(directory) / "stdout.log"
            attempt = {}
            prompt = "새 Azure 페이지 분석"
            child = [sys.executable, "-c", "import sys; sys.stdout.buffer.write(sys.stdin.buffer.read())"]
            with stdout_path.open("wb") as stdout:
                result = flow.invoke(state_path, attempt, attempt, child,
                                     stdout=stdout, stderr=subprocess.STDOUT, prompt=prompt)
            self.assertEqual(result, 0)
            self.assertEqual(stdout_path.read_text(encoding="utf-8"), prompt)
            self.assertNotIn("pid", attempt)


if __name__ == "__main__":
    unittest.main()
