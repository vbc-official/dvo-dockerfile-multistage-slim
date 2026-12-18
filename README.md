# Multi-Stage Slim Dockerfiles and Non-Root Container Images (Tối ưu Dockerfile Multi-Stage gọn nhẹ và chạy Non-Root)

> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-dockerfile-multistage-slim` | **License:** MIT

- **EN:** Builds minimal, deterministic, and non-root production container images using multi-stage Dockerfiles, pinned base digests, layer caching, and vulnerability scanning.
- **VI:** **Tối ưu Dockerfile Multi-Stage gọn nhẹ và chạy Non-Root** - Xây dựng container image production tối giản, ổn định và chạy non-root bằng multi-stage Dockerfile, ghim digest base image, cache layer và quét lỗ hổng.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Multi-Stage Slim Dockerfiles and Non-Root Container Images** (**Tối ưu Dockerfile Multi-Stage gọn nhẹ và chạy Non-Root**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Container images exceed 300 MB because build toolchains, compilers, or package caches remain in the runtime layer.
- Security scanners flag root-user execution, unnecessary OS utilities, or unpinned base image tags.
- CI builds take too long because dependency installation invalidates the cache on every source code edit.

**Sample Prompts (EN / VI):**
- *"Use `dvo-dockerfile-multistage-slim` to execute Multi-Stage Slim Dockerfiles and Non-Root Container Images for my current project."*
- *"Áp dụng skill `dvo-dockerfile-multistage-slim` (Tối ưu Dockerfile Multi-Stage gọn nhẹ và chạy Non-Root) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Multi-Stage Slim Dockerfiles and Non-Root Container Images."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Separate build-time dependencies from runtime artifacts using explicit builder and runtime stages.
- Run application processes as an unprivileged UID/GID with read-only root filesystem compatibility where possible.
- Order Dockerfile instructions from least-frequently changed to most-frequently changed to maximize layer cache hits.
- Pin base images by immutable SHA-256 digest in production and use .dockerignore to exclude local artifacts and secrets.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Runtime Stack** | Language, framework, and version (e.g., Node 22, Python 3.12, Go 1.23, Java 21). |
| **Build & Start Commands** | Exact compilation command, asset bundler, and production entrypoint. |
| **OS & Native Dependencies** | Required shared libraries, CA certificates, timezone data, or CGO/wheel headers. |
| **Target Registry & Architecture** | Target CPU architectures (linux/amd64, linux/arm64) and container registry. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Runtime Stack": "<Language, framework, and version (e.g., Node 22,>",
  "Build & Start Commands": "<Exact compilation command, asset bundler, and pr>",
  "OS & Native Dependencies": "<Required shared libraries, CA certificates, time>",
  "Target Registry & Architecture": "<Target CPU architectures (linux/amd64, linux/arm>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Audit Current Build Context and Base Image
  - Create or tighten .dockerignore to exclude .git, node_modules, .env, build outputs, and test fixtures.
  - Select a minimal runtime base such as distroless, alpine, or debian-slim pinned to a specific digest.

### Step 2: Design the Builder Stage with Cache Optimization
  - Copy only lockfiles and dependency manifests first, then run package installation using BuildKit cache mounts.
  - Copy application source and execute compilation, tree-shaking, or static binary linking.

### Step 3: Construct the Minimal Runtime Stage
  - Copy only compiled binaries, production dependencies, and required runtime assets from the builder stage.
  - Create a dedicated non-root user and group (e.g., UID 10001) and set explicit ownership on writable directories.

### Step 4: Harden Entrypoint, Signals, and Metadata
  - Use exec-form ENTRYPOINT/CMD so PID 1 receives SIGTERM directly for graceful shutdown.
  - Avoid baking secrets into ENV or ARG layers; rely on runtime secret injection or BuildKit secret mounts.

### Step 5: Verify Size, Runtime Behavior, and CVEs
  - Build with BuildKit and inspect layer sizes using docker history or dive.
  - Scan the final image with Trivy or Grype and verify the container starts and passes healthchecks as non-root.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Final runtime image size target: < 50 MB for Go/Rust static binaries, < 180 MB for Node/Python slim services.
- Never store credentials in ENV, LABEL, or unmounted ARG instructions; use --mount=type=secret during builds.
- Always pair apt-get update && apt-get install --no-install-recommends with rm -rf /var/lib/apt/lists/* in the same RUN layer.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Using shell-form CMD ('cmd arg') which spawns /bin/sh -c and swallows SIGTERM signals during Kubernetes termination.
- [!] Copying the entire repo before installing dependencies, busting the dependency cache on every commit.
- [!] Switching to USER nonroot before creating or chowning required /tmp or cache directories, causing permission denied errors.

### Verification Checklist
- [ ] Multi-stage Dockerfile with pinned base digests and non-root USER
- [ ] Strict .dockerignore file excluding VCS, secrets, and local caches
- [ ] Image size and layer breakdown report before and after optimization
- [ ] Clean vulnerability scan output with zero critical/high OS CVEs in runtime

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dvo-dockerfile-multistage-slim.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dvo-dockerfile-multistage-slim` (Windows) or `~/.gemini/config/plugins/dvo-dockerfile-multistage-slim` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dvo-dockerfile-multistage-slim/` into `.agents/skills/dvo-dockerfile-multistage-slim` or `.claude/skills/dvo-dockerfile-multistage-slim`.

### Repository Layout / Cấu trúc tệp
```text
dvo-dockerfile-multistage-slim/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dvo-dockerfile-multistage-slim/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
