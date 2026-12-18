#!/usr/bin/env python3
"""Python runner and input validator for dvo-dockerfile-multistage-slim."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "126",
  "slug": "dvo-dockerfile-multistage-slim",
  "title": "Multi-Stage Slim Dockerfiles and Non-Root Container Images",
  "description": "Builds minimal, deterministic, and non-root production container images using multi-stage Dockerfiles, pinned base digests, layer caching, and vulnerability scanning.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Runtime Stack",
      "detail": "Language, framework, and version (e.g., Node 22, Python 3.12, Go 1.23, Java 21)."
    },
    {
      "field": "Build & Start Commands",
      "detail": "Exact compilation command, asset bundler, and production entrypoint."
    },
    {
      "field": "OS & Native Dependencies",
      "detail": "Required shared libraries, CA certificates, timezone data, or CGO/wheel headers."
    },
    {
      "field": "Target Registry & Architecture",
      "detail": "Target CPU architectures (linux/amd64, linux/arm64) and container registry."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Audit Current Build Context and Base Image",
      "actions": [
        "Create or tighten .dockerignore to exclude .git, node_modules, .env, build outputs, and test fixtures.",
        "Select a minimal runtime base such as distroless, alpine, or debian-slim pinned to a specific digest."
      ]
    },
    {
      "stepTitle": "Design the Builder Stage with Cache Optimization",
      "actions": [
        "Copy only lockfiles and dependency manifests first, then run package installation using BuildKit cache mounts.",
        "Copy application source and execute compilation, tree-shaking, or static binary linking."
      ]
    },
    {
      "stepTitle": "Construct the Minimal Runtime Stage",
      "actions": [
        "Copy only compiled binaries, production dependencies, and required runtime assets from the builder stage.",
        "Create a dedicated non-root user and group (e.g., UID 10001) and set explicit ownership on writable directories."
      ]
    },
    {
      "stepTitle": "Harden Entrypoint, Signals, and Metadata",
      "actions": [
        "Use exec-form ENTRYPOINT/CMD so PID 1 receives SIGTERM directly for graceful shutdown.",
        "Avoid baking secrets into ENV or ARG layers; rely on runtime secret injection or BuildKit secret mounts."
      ]
    },
    {
      "stepTitle": "Verify Size, Runtime Behavior, and CVEs",
      "actions": [
        "Build with BuildKit and inspect layer sizes using docker history or dive.",
        "Scan the final image with Trivy or Grype and verify the container starts and passes healthchecks as non-root."
      ]
    }
  ],
  "rules": [
    "Final runtime image size target: < 50 MB for Go/Rust static binaries, < 180 MB for Node/Python slim services.",
    "Never store credentials in ENV, LABEL, or unmounted ARG instructions; use --mount=type=secret during builds.",
    "Always pair apt-get update && apt-get install --no-install-recommends with rm -rf /var/lib/apt/lists/* in the same RUN layer."
  ],
  "pitfalls": [
    "Using shell-form CMD ('cmd arg') which spawns /bin/sh -c and swallows SIGTERM signals during Kubernetes termination.",
    "Copying the entire repo before installing dependencies, busting the dependency cache on every commit.",
    "Switching to USER nonroot before creating or chowning required /tmp or cache directories, causing permission denied errors."
  ],
  "checklist": [
    "Multi-stage Dockerfile with pinned base digests and non-root USER",
    "Strict .dockerignore file excluding VCS, secrets, and local caches",
    "Image size and layer breakdown report before and after optimization",
    "Clean vulnerability scan output with zero critical/high OS CVEs in runtime"
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
