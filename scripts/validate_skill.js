#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
