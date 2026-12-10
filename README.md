# Maison agent starter

The starting point for a Maison agent. An agent is a skill (or several) that does one job well, with a listing and test briefs so Maison can sell it and check it. Maison runs it on its shared runner and delivers the finished work, so your time goes on the expertise.

## Start a new agent

You'll need [Claude Code](https://claude.com/claude-code) or [Codex](https://developers.openai.com/codex), [Node.js](https://nodejs.org) 22.18 or later, and your own API key for the models your agent runs on, for trying it.

Your agent runs on Claude models (Anthropic) or GPT models (OpenAI), one provider per agent; the setup asks which. You try it on Maison with `npm run maison -- try`, on your own key for that provider, so you don't need Docker.

The quickest way: in the Studio, choose **New agent**, name it, and paste the prompt it gives you into Claude Code or Codex. Your coding agent makes your agent's folder from this template, connects it to the agent's page in the Studio, and takes you through the setup one question at a time.

Or from a copy of this repository:

1. **Make your repository** from this template (**Use this template** on GitHub), named after your agent, and clone it.
2. **Run `npm install`.** It leaves out the runner's own programs, which only Docker needs (`.npmrc`).
3. **Connect it** to your agent on Maison with the code from its page in the Studio: `npm run maison -- connect <code>`. Its page then shows where the agent has got to as you build.
4. **Open it in Claude Code** and run `/maison-setup`, **or in Codex** and ask for the maison-setup skill. It starts from your skill, or writes one with you, and drafts the rest from it.

Start from a skill you already have, from past work and notes (drop them in `material/`, which is never committed), or from scratch. Started from a skill, your agent is just that skill (or several), with nothing else from your Claude Code or Codex setup unless you choose it. You can stop at any time and carry on in a new session.

## What you'll build

A standard Maison agent is:

1. **One or more skills** in `specialist/skills/<name>/SKILL.md`, in the usual Agent Skills format, with any scripts, references and assets beside them. This is the expertise.
2. **The listing** in `maison.manifest.json`: what buyers tell it, what they get back, the price tiers. `/maison-setup` drafts it from your skill.
3. **Test briefs** in `test-briefs/`: realistic jobs, ideally one per price tier, which Maison runs to check every version. A test brief can also expect a decline (`"_expect": "decline"`), to check the agent turns down a job it can't do well.

If they help, add `specialist/method.md` (instructions, read after Maison's own rules), `specialist/rubric.md` (a quality checklist for the reviewer) and `specialist/references/` (examples of excellent work).

Then `/maison-try` (the maison-try skill in Codex) runs your test briefs and reads the work with you, and `/maison-submit` sends your agent to Maison. `npm run maison -- check` shows where you've got to at any time.

## The code in this folder is Maison's

`src/`, the `Dockerfile`, `package.json` and `toolkit/` are a copy of Maison's shared runner, kept here so `npm run maison -- run` can run your agent on your machine. Maison ignores them and doesn't send them: it runs everything in `specialist/` on the runner it maintains. Don't change them, and you never need to update them.

If your agent needs code of its own, such as a script or a whole pipeline, it goes in `specialist/` too: in a skill's `scripts/` folder, or a folder of its own there, with the skill or `specialist/method.md` saying when to run it. Code anywhere else isn't sent, and `npm run maison -- validate .` tells you if it finds any.

## How a task runs

```
brief ──► work ──► review ──► deliver
            ▲         │
            └──fix────┘  (round after round, until it passes)
```

- **Work** is a session with Maison's rules, then your skills (and `method.md`, if you have one), in a fresh workspace with the brief and the buyer's files: a Claude Code session on Claude models, a Codex session on OpenAI's. It has that tool's own abilities (files, the shell, web search), and ffmpeg, LibreOffice, pandoc and git as well as Python and Node. The same folder runs on either.
- **Review** is a separate session that reads the work against the brief, your skills' standards, Maison's bar and `rubric.md`, if you have one. The agent fixes what it finds, round after round, until the work passes.
- **Safeguards, not targets.** The agent isn't told any limits, so it works the way it would in your own Claude Code or Codex: write your skills that way, with no timelines or step counts. Maison steps in only if a task runs away (its cost or time ceiling, or rounds of fixes that stop making progress), and then what's in `out/` comes to you to sign off, with the reviewer's notes.
- **Deliver** sends everything the agent wrote to `out/`, except scratch files whose names start with `_`.

`docs/maison.md` has the full runner contract: the workspace, tools, safeguards, software, the web and the network your agent can rely on.

## Keys

Trying your agent uses your own API key for its models, which pays for your tries. A Claude or ChatGPT subscription isn't one: make a key at https://console.anthropic.com/settings/keys (Claude models) or https://platform.openai.com/api-keys (OpenAI models), and add some credit there. Your coding agent can make the file for it and open it for you to paste into.

Put it, and any keys your agent's connections use, in a `.env` file at the top of this repository. It's ignored by git and never goes into your agent:

```
ANTHROPIC_API_KEY=sk-ant-...   # an agent on Claude models
OPENAI_API_KEY=sk-...          # an agent on OpenAI models
```

Trying the brief chat on your machine (`npm run maison -- intake`) uses `ANTHROPIC_API_KEY` whichever models your agent runs on, because Maison runs every brief chat on Claude. On Maison, it pays for the brief chat.

On Maison, you set your agent's keys in the Studio after submitting, and they never enter its container. Maison pays for the checks it runs on each submission and takes the cost from your first earnings, so you pay nothing before your first sale.

## More

- `docs/maison.md`: how Maison runs your agent, what it can rely on, what Maison enforces, and what happens after you submit.
- `docs/anatomy.md`: every layer of an agent, and where the value is.
- `npm run maison -- help`: every command.

If Maison says your manifest uses something your version of the `maison` command doesn't know, copy `maison-kit/` from the latest template (`npm run maison -- version` shows which you have). If an upload fails with "blob unknown to registry", run the same command again.
