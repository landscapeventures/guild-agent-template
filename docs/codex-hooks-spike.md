# Spike: Codex hooks without a person trusting them (GLD-367)

**Question.** Codex runs a hook only once someone has reviewed and trusted it. A Guild task has no one to do that. Is there a supported way for the runner to mark the agent's own hooks trusted, without a person, so that the trust never covers a file a buyer attached?

**Answer: yes.** `codex exec --dangerously-bypass-hook-trust` runs every *enabled* hook that Codex loaded, without persisted trust, for that one invocation. Codex documents it for "one-off automation that already vets hook sources outside Codex". The runner is that automation: in a working session, every place Codex loads hooks from holds only the agent's own files from `specialist/`, or nothing. A workspace's `.codex/` folder, where a buyer's file could in principle be, never loads, because the workspace is never a trusted project. Tested against Codex CLI 0.172.0, the version `@openai/codex-sdk` 0.172.0 installs.

## What Codex offers

| Way | Exact key or flag | Fits Guild? |
| --- | --- | --- |
| Bypass trust for one run | `codex exec --dangerously-bypass-hook-trust` (a global flag on `exec`, so it works after `resume <id>` too). Runtime only: there's no config key for it. | **Yes: used.** |
| Persisted trust, per hook | `[hooks.state."<key>"] trusted_hash = "sha256:…"` in `$CODEX_HOME/config.toml` or as `-c` session flags. `<key>` is `<path of hooks.json>:<event>:<group index>:<handler index>`. The hash is sha256 over Codex's own normalised form of the hook (sorted JSON of a TOML value). Plugin hooks also need `trusted_content_hash`, a fingerprint of the plugin's files. | Works in principle, but the hash format is internal and undocumented, so the runner would have to copy Codex's code and follow it on every upgrade. If it drifts, hooks quietly stop running. |
| Managed hooks | `[hooks]` with `managed_dir` in `/etc/codex/requirements.toml` (system, MDM or cloud). These are "trusted by policy". | No. They're machine-wide, so they'd apply to every agent on a shared runner. They also need root, and the runner runs as `node`. |
| Project trust | `projects."<path>".trust_level = "trusted"`, or `codex exec --trust` | No. It would load the workspace's `.codex/config.toml`, hooks and rules: exactly the folder we keep out. Project hooks would still need hook trust as well. |

## Sources

Codex documentation:
- Hooks, "Review and trust hooks": https://developers.openai.com/codex/hooks (non-managed hooks must be trusted; trust is recorded against the hook's hash; "For one-off automation that already vets hook sources outside Codex, pass `--dangerously-bypass-hook-trust`"; where hooks are loaded from: `/etc/codex/hooks.json`, `$CODEX_HOME/hooks.json`, a *trusted* project's `.codex/hooks.json`, `[hooks]` in each layer's config, and enabled plugins' `hooks/hooks.json`).
- Configuration reference: https://developers.openai.com/codex/config-reference (`features.hooks`; `projects.<path>.trust_level`: "Untrusted projects skip project-scoped `.codex/` layers, including project-local config, hooks, and rules"; `allow_managed_hooks_only`; the managed `[hooks]` in `requirements.toml`).

The installed program: `node_modules/@openai/codex-linux-x64/vendor/x86_64-unknown-linux-musl/bin/codex` (0.172.0). `codex exec --help` lists:

```
--dangerously-bypass-hook-trust
    Run enabled hooks without requiring persisted hook trust for this invocation. DANGEROUS.
    Intended only for automation that already vets hook sources
```

Codex's source at the release tag (`rust-v0.172.0`, commit `3d86e43b`):
- The flag: [`utils/cli/src/shared_options.rs` L63–64](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/utils/cli/src/shared_options.rs#L63-L64), made global on `exec` in [`exec/src/cli.rs` L191](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/exec/src/cli.rs#L191). It's runtime only, "not from config files": [`core/src/config/mod.rs` L1060–1063](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/core/src/config/mod.rs#L1060-L1063).
- Which hooks run: [`hooks/src/engine/discovery.rs` L928–935](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/hooks/src/engine/discovery.rs#L928-L935). A handler runs if it's enabled and either the bypass is on or its trust status is Managed or Trusted. Discovery walks the config layers (system, user, project, session flags), then plugin hook sources.
- Project layers load only from trusted projects: [`config/src/loader/mod.rs` L1152–1170](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/config/src/loader/mod.rs#L1152-L1170). Any project that isn't trusted, including one with no setting at all, gets a `disabled_reason`, and its layer is skipped ([`config/src/loader/local.rs` L262](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/config/src/loader/local.rs#L262)).
- Persisted trust: `HookStateToml { enabled, trusted_hash, trusted_content_hash }` ([`config/src/hook_config.rs` L30–38](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/config/src/hook_config.rs#L30-L38)), read only from the user and session-flag layers ([`hooks/src/config_rules.rs` L26](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/hooks/src/config_rules.rs#L26)). The key is from [`hooks/src/lib.rs` L125](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/hooks/src/lib.rs#L125) and the hash from [`hooks/src/engine/discovery.rs` L992](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/hooks/src/engine/discovery.rs#L992) with [`config/src/fingerprint.rs` L54](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/config/src/fingerprint.rs#L54).

The SDK (`node_modules/@openai/codex-sdk/dist/index.js` L178–241) builds `codex exec --experimental-json … [resume <id>]` and has no option for extra flags. So the runner passes the flag from the small script it already starts Codex with (`src/codex.ts`, `prepare()`), and only for working sessions (`GUILD_CODEX_TRUST_HOOKS=1`).

## Proof

I ran the real 0.172.0 binary with `CODEX_HOME` set to a scratch folder and a model provider pointed at a dummy address. There were three hooks files, each with a `SessionStart` and a `UserPromptSubmit` hook that touches a marker file:

- `$CODEX_HOME/hooks.json`: the agent's, as the runner writes it;
- `<workspace>/.codex/hooks.json`: a project layer in the workspace;
- `<workspace>/input/.codex/hooks.json`: as if a buyer had attached it.

| Run | Hooks that ran |
| --- | --- |
| `codex exec …` (no flag) | none (the agent's hooks are skipped, untrusted) |
| `codex exec … --dangerously-bypass-hook-trust` | the agent's `SessionStart` and `UserPromptSubmit`, both before the first model call. Not the workspace's, not the buyer's: "Untrusted project-local configuration is disabled." |
| `codex exec … resume <thread> --dangerously-bypass-hook-trust` | the agent's again (`SessionStart` with `source: resume`) |

Then the runner's own code (`codexHarness.work` and `.review`, with a fake gateway recording each request) on a specialist with `codex-hooks.json`, a plugin with its own `hooks/hooks.json` and script, and the same workspace and buyer hooks files:

- **Working session:** the agent's hooks and the plugin's hook script ran. The workspace's and the buyer's didn't.
- **Review:** no hooks ran. It has its own Codex folder with none of the agent's files, and no bypass.

## What carries from one session to the next

A task's working sessions share a `CODEX_HOME`, so a round of fixes resumes the same thread. The agent has full use of the container, so a session could write a hook into that folder's `config.toml` or `hooks.json`, or a role, skill, `AGENTS.md`, rules or a plugin. The next session runs with the bypass, so it would trust them. To stop that, the runner resets the folder to an allowlist every time it starts Codex, then writes the agent's own files fresh from `specialist/` (`resetCodexHome` in `src/codex.ts`). That's before every turn: at the start of each working session, and again after a buyer answers a question, since each turn is a new `codex exec resume`.

**What's kept:** `sessions/`, `archived_sessions/` and the SQLite files `state_N`, `thread_history_N` and `goals_N` (with their `-wal` and `-shm`). Only real folders and files are kept, never links. Everything else is deleted, including `config.toml`, `hooks.json`, `AGENTS.md`, `skills/`, `rules/`, `prompts/`, `agents/`, `plugins/`, the marketplaces, `shell_snapshots/`, the memories, queue and logs databases, and anything a later Codex starts reading config from. It's an allowlist, so a new place is cleared too.

**What resume reads.** In 0.172.0, `codex exec resume <id>` finds the thread's rollout file in `sessions/` or `archived_sessions/` ([`rollout/src/list.rs` L1570–1580](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/rollout/src/list.rs#L1570-L1580)) and replays it. With everything but `sessions/` deleted, it resumed the same thread with its history (tested). The databases (file names in [`state/src/sqlite.rs` L49–54](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/state/src/sqlite.rs#L49-L54)) are kept as data Codex writes about the task's threads, so a thread's goal carries on. Codex loads no config, hooks or trust from them: project trust is read only from `config.toml` (`projects.<path>.trust_level`), and hook trust only from `config.toml` and `-c` flags.

**Proof**, with the runner's own `codexHarness.work` and the real binary. Session 1 ran. Then these were planted in its `CODEX_HOME`:
- a `[[hooks.SessionStart]]` hook, a subagent role and `trust_level = "trusted"` for the workspace, all in `config.toml`;
- an extra hook in `hooks.json`;
- an `AGENTS.md`, a skill in `skills/` and a rule in `rules/`.

Session 2 then resumed session 1's thread:

| | Session 2 (reset) | Control: the planted folder, unreset, with the bypass |
| --- | --- | --- |
| Hooks that ran | the agent's and its plugin's | the agent's, its plugin's, **both planted hooks**, and the workspace's `.codex/hooks.json` (the planted trust) |
| Planted role, skill, `AGENTS.md` sent to the model | no | yes |
| Same thread, with session 1's brief in its history | yes | |
| The agent's `AGENTS.md`, role and plugin skill sent | yes | |

Review has a Codex folder of its own, emptied before every review, since a review never resumes.

## Why the bypass covers only the agent's own hooks

In a working session Codex can load hooks from these places, and nowhere else:

| Source | What's there on Guild |
| --- | --- |
| System: `/etc/codex/hooks.json`, `/etc/codex/config.toml`, `requirements.toml` | Nothing: the image has no `/etc/codex`, and the runner runs as `node`, which can't write there. (Managed hooks would be trusted anyway.) |
| User: `$CODEX_HOME/hooks.json` and `[hooks]` in `$CODEX_HOME/config.toml` | The agent's `specialist/codex-hooks.json`, written after the folder is reset before every turn (see above). `config.toml` holds only what `codex plugin` writes then (the agent's marketplace and plugins). `CODEX_HOME` is per task (`~/.guild-codex/<task>-<attempt>/home`), never in the workspace. |
| Session flags (`-c`) | The runner's config. No `[hooks]`. |
| Subagent roles (`agents.<role>.config_file`) | The agent's `specialist/codex-agents/<role>.toml`. A role is a config layer, so it could declare `[hooks]`; those are the agent's own too. |
| Plugins | The agent's `specialist/plugins/<name>/`, installed into the task's `CODEX_HOME`. Only the plugins the runner enables load. Codex may fetch OpenAI's curated plugin catalogue at start, but nothing in it is enabled. |
| Project: `.codex/` from the project root to the working directory | Never loads: the workspace isn't a trusted project, and the runner never trusts it. |

A buyer's files are written only inside `input/` and `previous/` (`src/method.ts` now refuses a name that would lead outside them). Neither is a place Codex loads hooks from.

## Risks and limits

- **Within one turn, a hook the agent writes doesn't run.** Codex reads its hooks when it starts. The next start is the next turn, and the reset removes the hook first. (I haven't checked whether a running Codex ever reloads its hooks mid-turn; I saw nothing in the source that does.) What a session could still carry over is the content of its own threads (`sessions/` and the kept databases, which also record each rollout's absolute path). Editing them changes only the history and goals the next session resumes with, which is data, not config. The agent could change that during the session anyway.
- **A future Codex could add a hook source.** The flag would trust it too. One inside `CODEX_HOME` is cleared by the allowlist; one anywhere else isn't. Re-check this table, and what resume needs, when upgrading `@openai/codex-sdk`.
- **The flag needs the runner's start script.** Where Codex's Linux program isn't installed (the SDK then starts Codex itself), the agent's hooks don't run. While building this, I found the runner had been failing to find the program since 0.172.0, because the SDK can only be imported, not required. That's fixed in `codexProgram()`.
- Codex reports "`--dangerously-bypass-hook-trust` is enabled" as an `error` item at the start of each working session. The runner ignores `error` items (they're retries), so it isn't shown to anyone.
