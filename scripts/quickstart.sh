#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="126"
SKILL_SLUG="dvo-dockerfile-multistage-slim"
REPO_URL="https://github.com/vbc-official/dvo-dockerfile-multistage-slim.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Runtime Stack" "Language, framework, and version (e.g., Node 22, Python 3.12, Go 1.23, Java 21)."
  printf '  - %s: %s\n' "Build & Start Commands" "Exact compilation command, asset bundler, and production entrypoint."
  printf '  - %s: %s\n' "OS & Native Dependencies" "Required shared libraries, CA certificates, timezone data, or CGO/wheel headers."
  printf '  - %s: %s\n' "Target Registry & Architecture" "Target CPU architectures (linux/amd64, linux/arm64) and container registry."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Multi-stage Dockerfile with pinned base digests and non-root USER"
  printf '%s\n' "2. [ ] Strict .dockerignore file excluding VCS, secrets, and local caches"
  printf '%s\n' "3. [ ] Image size and layer breakdown report before and after optimization"
  printf '%s\n' "4. [ ] Clean vulnerability scan output with zero critical/high OS CVEs in runtime"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
