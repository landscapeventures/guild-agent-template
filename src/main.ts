// The container's entry point: Maison's task protocol (version 1). Maison pushes
// a task in; this hands it to the method (src/method.ts) and passes on the
// buyer's answers and cancellations. You shouldn't need to change this file.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { maisonClient, type StartTaskRequest } from "./maison.ts";
import { loadHarness } from "./harness.ts";
import { runSpecialist, type TaskControl } from "./method.ts";

const PORT = 8080;

/**
 * On Maison the container reaches the whole internet (Maison decision 081), but the hosts Maison's
 * gateway intercepts (model calls, declared hosts, package and font downloads) answer with
 * certificates signed by Cloudflare's CA, at MAISON_INTERCEPT_CA. Maison points Python, curl, pip and
 * npm at that CA alone, so on their own they'd trust only the intercepted hosts. Here every tool
 * gets the system's CAs plus Cloudflare's, and Chromium (Playwright) gets Cloudflare's in its own
 * store. Runs before anything is spawned, so every child process inherits it. Unset when run
 * locally (`maison run`), where nothing is intercepted. A failure is logged, never fatal: most of
 * the internet works without it.
 */
function trustInterceptCa(): void {
  const ca = process.env.MAISON_INTERCEPT_CA;
  if (!ca || !existsSync(ca)) return;
  try {
    const bundle = "/tmp/guild-ca.pem";
    writeFileSync(bundle, `${readFileSync("/etc/ssl/certs/ca-certificates.crt", "utf8").trimEnd()}\n${readFileSync(ca, "utf8")}`);
    for (const name of ["SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE", "PIP_CERT", "NPM_CONFIG_CAFILE", "GIT_SSL_CAINFO"]) process.env[name] = bundle;
  } catch (error) {
    console.error("Couldn't build the CA bundle:", error);
  }
  try {
    const nssdb = join(homedir(), ".pki", "nssdb");
    if (!existsSync(join(nssdb, "cert9.db"))) {
      mkdirSync(nssdb, { recursive: true });
      execFileSync("certutil", ["-d", `sql:${nssdb}`, "-N", "--empty-password"], { stdio: "pipe" });
    }
    execFileSync("certutil", ["-d", `sql:${nssdb}`, "-A", "-t", "C,,", "-n", "guild-intercept", "-i", ca], { stdio: "pipe" });
  } catch (error) {
    console.error("Couldn't add the CA to Chromium's certificate store:", String((error as Error)?.message ?? error));
  }
}
trustInterceptCa();

interface TaskState extends TaskControl {
  answers: string[];
  waiting: ((answer: string) => void) | null;
}

const tasks = new Map<string, TaskState>();

// Start the harness's own program once at boot, so its first launch overlaps with task setup.
// MAISON_HARNESS is set in Maison's runner images (the Dockerfile), which hold one harness each; a
// copy of this template with both installed warms up Claude's, the template's default.
void loadHarness(process.env.MAISON_HARNESS === "codex" ? "codex" : "claude").then((harness) => harness.warmUp(), () => {});

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  let data = "";
  for await (const chunk of request) data += chunk;
  return data ? (JSON.parse(data) as Record<string, unknown>) : {};
}

createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  const parts = (request.url ?? "/").split("/").filter(Boolean);

  if (request.method === "GET" && request.url === "/health") return send(200, { status: "ok", protocol: "1" });

  if (request.method === "POST" && request.url === "/tasks") {
    const task = (await readJson(request)) as unknown as StartTaskRequest;
    const state: TaskState = {
      abort: new AbortController(),
      finished: false,
      answers: [],
      waiting: null,
      waitForAnswer: () =>
        new Promise((resolve) => {
          const queued = state.answers.shift();
          if (queued !== undefined) resolve(queued);
          else state.waiting = resolve;
        }),
    };
    tasks.set(task.taskId, state);
    send(202, { accepted: true });
    void runSpecialist(task, state);
    return;
  }

  const state = parts[0] === "tasks" && parts[1] ? tasks.get(parts[1]) : undefined;
  if (request.method === "POST" && parts[2] === "messages" && state) {
    const { text } = await readJson(request);
    if (state.waiting) {
      state.waiting(String(text));
      state.waiting = null;
    } else {
      state.answers.push(String(text));
    }
    return send(202, { accepted: true });
  }
  if (request.method === "POST" && parts[2] === "cancel" && state) {
    state.abort.abort();
    return send(202, { accepted: true });
  }
  send(404, { error: "not found" });
}).listen(PORT, () => console.log(`Listening on ${PORT}`));

// Asked to stop (for example, a host restart): tell Maison, so the task can be retried.
process.on("SIGTERM", async () => {
  await Promise.all(
    [...tasks.entries()]
      .filter(([, state]) => !state.finished && !state.abort.signal.aborted)
      .map(([taskId]) => maisonClient(taskId).fail("The container was asked to stop.", true).catch(() => {})),
  );
  process.exit(0);
});
