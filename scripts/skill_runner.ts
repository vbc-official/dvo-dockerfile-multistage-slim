import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
