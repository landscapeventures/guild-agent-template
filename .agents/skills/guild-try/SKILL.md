---
name: guild-try
description: Runs this Guild agent's test briefs with real models, on Guild with `guild try` (or on this machine with `guild run`), reads the work with the creator as a buyer would, notes what each price tier costs and how long it takes, and turns what they'd change into changes to the skill, its instructions or its checks. Use when the creator says "try it", "run it", "test it", "see what it does", or runs /guild-try, and after the setup is done.
---

# Try the agent, and make it better

Talk to the creator in plain words, as `AGENTS.md` says under "How to talk to the creator": say what each step is for, run the commands yourself, and offer choices as outcomes rather than commands.

The point of a try is to see the work as a buyer would, to see what each tier costs and how long it takes, and to improve the agent from what the creator thinks of it. Running is the easy part; reading the result together is the work.

## Two ways to run

- **On Guild, with `guild try` (the usual way, and the faithful test).** The agent's content goes to Guild and each brief runs on the runner Guild uses for hires, with the same safeguards, declared hosts and the keys set in the Studio. No Docker. It works on Claude or OpenAI models. It needs the creator signed in (`npm run guild -- connect <code>` or `npm run guild -- login`) and their own key for the agent's provider saved on Guild once: their Anthropic key for Claude models, their OpenAI key for OpenAI's.
- **On this machine, with `guild run`.** To work offline, or to test the plumbing for free with `--mock-models`. It needs Docker. It builds the runner code in this folder, which may be older than the runner Guild uses, so the agent can behave a little differently than on Guild. Declared outside hosts aren't reachable locally.

Prefer `guild try` where it's available. If a `guild run` result looks wrong, try the same brief on Guild before changing anything.

## Before running

1. **Check the basics**, and say only what's missing:
   - The key for the agent's provider is set, in the shell or in `.env` (ignored by git and never in the agent): `ANTHROPIC_API_KEY` for Claude models, `OPENAI_API_KEY` for OpenAI's. It's the creator's own key: they pay for these runs, on Guild or here. If it isn't set, help them get it and give it to you: `key.md` in the guild-setup skill's folder. Never ask them to paste it into the chat.
   - For `guild try`: the creator is signed in (`npm run guild -- whoami`), and their key is saved on Guild. If `guild try` says Guild doesn't have it, ask before sending it: "Trying on Guild uses your own Anthropic key. Shall I send the one in your .env to Guild? It's sealed there, used only for your own trial runs, and never shown again." (For an agent on OpenAI models, say OpenAI key.) If they agree, run `npm run guild -- try --save-key`. Never send it without asking.
   - For `guild run`: Docker is running (`docker info`).
   - Any key the agent's connections need: in `.env` under the name its host declares (`network.hosts[].key.secret`), which local runs read, and on Guild sent from there with `npm run guild -- try --save-key` (ask first; `guild-setup`'s `service-key.md` has the steps) or set in the Studio (**Versions and keys**). A sign-in (`oauth`) key is connected in the Studio with **Connect**. Never write a key into a file yourself: ask the creator to add it.
   - `npm run guild -- check` has nothing marked ✗. Fix those first. Go through any files it says won't be sent: the agent won't have them on Guild. If it names files added or changed outside `specialist/` (code in a new folder, a change to `src/`, a skill in `.claude/skills/`), the agent only has them on Guild inside a skill's folder in `specialist/skills/`: offer to move them there, with a line in the skill saying when to run them, and to put `src/` back as it was.
   - **What's in your agent**, at the end of `check` and at the start of every try: the files Guild gets, by skill, with anything from their Claude Code or Codex setup named and anything that runs code by itself marked. The first time, show it to them and ask if it's what they expect. If something's there they didn't mean to send, remove it from `specialist/` before trying.
2. **One test brief per tier.** If the manifest has more than one tier and the test briefs don't each name one, suggest adding `"_tier": "<tier id>"` to each, so every tier is tried (`npm run guild -- validate .` after). Without it, a run doesn't show what a particular tier costs.
3. **Ask before spending.** Name the model it runs on (the **Models** line in "What's in your agent"); if it says not chosen, go through the choice first (`/guild-setup`, "Starting", step 4), and never choose one yourself, not even a cheap one for a test. Say which briefs you'll run and roughly what it costs: at most the manifest's `limits.budgetMicros` per brief, usually much less, and what earlier runs cost if there are any (`.guild/readiness.md`, "Runs and cost"). Offer one brief first if they'd rather. Ask (multiple choice): run one or run all. Only if Docker is installed (`docker info` works), add a third choice, checking the plumbing for free (`guild run` with `--mock-models`, which tests that the agent starts and reaches Guild, not the work; a mock run ends without deliverables, which is expected). Never ask a creator to install Docker for it.
   **The ceiling for a try, before the first one.** If no try has finished yet and `limits.budgetMicros` is still the template's 3000000 ($3), ask (multiple choice) how much one try may spend at most. Explain in a sentence or two: it's a ceiling, not what the try costs (most cost less); a try that hits it is cut off part way, so it shows neither the finished work nor what the work costs; the price is set later, at submitting, from what the tries really cost. Recommend from the model and the skill, first: a long craft skill (many files, renders, scripts or rounds of its own checks) on Opus, Fable or Astra, **$50** (Guild's most for one task) or $25; on Sonnet or Sol, $25 or $10; a short job, $10 or $5. Write their answer to `limits.budgetMicros` (1,000,000 per dollar), run `npm run guild -- validate .`, and note it in SETUP.md. If a try says it ran out of budget, say so plainly, and offer to raise the ceiling and try again before judging the work.
   If the manifest declares keys on `network.hosts`, a try stops before it runs until each required key is set in the Studio, and says where. Nothing is spent. Send the creator to that page, then try again.

## Running

On Guild:

- One brief: `npm run guild -- try --brief test-briefs/<name>.json`. Add `--file <path>` to attach a sample buyer file, and `--answer "<text>"` to answer the agent's questions in order. Without `--answer`, a question gets the same reply as in Guild's checks: no buyer is there, so make a sensible assumption and carry on.
- Every brief, one after another: `npm run guild -- try --all`.
- Guild allows two tries at once and 20 a day per creator (`--all` counts each brief). Tries cost only what the models cost on the creator's key, and never reach buyers. So after a change, try the one brief it affects; run all before submitting.
- **At the limit**, the try stops before it runs, costs nothing and says why. Tell the creator plainly: for two at once, wait for one to finish (or stop one on its page on Guild); for 20 a day, the message says when the next can start, and runs already going carry on. Offer to use the wait to work on the skill, the listing or the test briefs. Never suggest `guild run` or Docker as a way round it, and never start the try again in a loop.

On this machine:

- One brief: `npm run guild -- run . --brief test-briefs/<name>.json`. If the agent asks a question, pass `--answer "<text>"`, or the run fails.
- Every brief, with the readiness report updated after: `npm run guild -- check --run`.

Runs take minutes, and how many depends on the job: the agent fixes what review finds, round after round, until the work passes, so a simple brief may take 8 minutes and a hard one 40. **Run every `guild try` in the background, with no time limit on the command** (in Claude Code, Bash with `run_in_background`; in Codex, as a long-running command with the longest timeout it allows; never a timeout such as 60 seconds), check its output as it goes, and tell the creator what's happening. `guild try` reaches Guild over the internet: if Codex asks to let it, say why in a sentence ("it sends your agent to Guild to run") and ask the creator to allow it. `guild try` is what follows the run: it answers the agent's questions and brings the files back. If it's stopped, the run carries on on Guild without it.

**If a try lost its terminal** (it was stopped, timed out or the window closed), don't start the brief again, which costs a second run. Pick it up with `npm run guild -- try --follow`, which follows the latest unfinished try in `.guild/runs/`, or `npm run guild -- try --follow <run id>` for a particular one (the run id is in its `task.json` and its page's address). It shows where the run has got to, answers its questions and brings its files back. The output shows each step and what it cost. Each run's files are in `.guild/runs/<run>/`, whichever way it ran: `task.json` (the brief), `result.json` (outcome, time, cost) and `deliverables/` (what the buyer would get). A run on Guild also has `events.jsonl` (each step), and `result.json` says where it ran (`onGuild`, with its page) and lists any calls Guild refused (`refused`).

## If a run was delivered with notes

The agent isn't told any limits. If one of Guild's safeguards stopped the work before review passed (the cost ceiling, the time ceiling, or rounds of fixes that stopped making progress), what was in `out/` is still delivered, with the reviewer's last notes. On a hire it goes to the creator's sign-off; in Guild's checks it still passes, with the notes beside it. The run report on its page on Guild (`onGuild` in `result.json`) shows the last review's notes.

Read the notes with the creator, against the work:

- **A real gap** (a step the skill doesn't cover, a standard it doesn't state, a check the agent should have run): fix the skill, or the rubric, and run the brief again.
- **The reviewer couldn't check it** (it only reads files): have the agent write the result of the check to `out/_checks.md`.
- **Notes the creator disagrees with**: say so, and tighten the skill's standards or the rubric so the reviewer judges as they would.

Never fix it by adding a timeline, a step count or "finish by" guidance to the skill or `method.md`, and never suggest it. The agent works the way it would in the creator's own Claude Code or Codex; Guild's safeguards step in only when needed. If a run reached the cost ceiling, say so plainly: "It ran out of budget at $X before the review passed; what it had made is what a buyer would get." The budget may be low for the job (`limits.budgetMicros`, set when submitting), or the skill may send the agent round in circles.

## If a run fails or falls short

Read why (the output, `result.json`, `events.jsonl`), explain it in a sentence, and fix the cause. The try's output says why it stopped and shows the agent's last steps (in `result.json`, `whyStopped` and `lastSteps`): go by those rather than guessing. Calls "cut off" (499) mean the run ended while work was still going, not a problem with the creator's key. Many come from the runner contract (`docs/guild.md`):

- **A file missing in `out/`**, or named differently from `requiredOutputs`: names are matched exactly. Say the exact names in the skill or `method.md`.
- **A refused call** (in `refused`): a host not declared, or a key not set.
- **A brief that doesn't match** the fields, or a `_tier` that isn't one of the manifest's tier ids.
- **Nothing in `out/`**: the agent broke, or a safeguard stopped it before it wrote anything. Read `events.jsonl` for where it got to.
- **Took many rounds of fixes** (the output counts them): read what review kept sending back. Often a standard the skill doesn't state, or a cheaper reviewer judging differently. Fix the skill or the rubric, or offer the same model as reviewer or a round limit (`/guild-setup`, "Starting", step 4). Never choose either for them.
- **Spent a long time on a job it doesn't do** (a logo from an icon agent): add a decline line for it to `method.md` and `scope.doesNot` (`/guild-setup`, "Starting from a skill", step 7), and a test brief expecting the decline.
- **Declined**: read `out/_decline.md`'s reason. If the agent should have done the job, make the skill clearer about when to decline; if it was right, and the brief tests that judgement, add `"_expect": "decline"` to it.
- **Waited on a question**: the task's time keeps running while a question waits, and in checks no one answers. Prefer stated assumptions. If the work holds something back or ends asking the buyer to choose ("reply with A, B or C"), the reviewer keeps sending it back: say in `method.md` that the agent finishes everything with its defaults and never waits for a reply.
- **Working files in what the buyer gets**: everything in `out/` is delivered except names starting with `_`. Say in `method.md` where working files go.
- **Failed review on something the reviewer couldn't check**: it can only read files. Have the agent run the check and write the result to `out/_checks.md`.
- **A tool or program that isn't there**: no AskUserQuestion, no WebFetch on OpenAI models (use `read_page`), no LaTeX, wkhtmltopdf or Puppeteer (the agent can install packages, but what's on the runner is quicker). A script that calls a service with a key needs its host declared with the key (`docs/guild.md`, "Network"). Map it in `specialist/method.md` (`/guild-setup`, "Starting from a skill").

Never fix the agent by changing `src/`, the `Dockerfile` or the dependencies: they're Guild's runner, ignored on Guild. Code the agent needs goes in `specialist/` (`AGENTS.md`, "One kind of agent"). Then offer to run it again.

## Reading the work together

This is the part that matters.

1. **Show them the deliverable**, or where to open it. Don't summarise it for them first: let them read it as a buyer would.
2. **Ask**: "Would you be happy to be paid for this, at this tier's price? What would you change?" Then: "What would a demanding client push back on?"
3. **Read it against the skill's standards and the rubric, if there is one, yourself**, and say plainly where it falls short, and anything the reviewer let through that it shouldn't have.
4. **Turn each piece of feedback into a specific change**, in the right place:
   - wrong order, missed step, bad judgement call, not the standard they'd expect: **the skill** (or a better example in it);
   - something from their own Claude Code or Codex that doesn't work on Guild, or a tier doing too much or too little: **`method.md`**;
   - something bad got through: a must-have in **`rubric.md`**, or a check the agent runs and writes to `out/_checks.md`;
   - the brief didn't ask for something it needed: **the listing** (a field).
   Propose each change in a line, let them agree or reword it, then make it. Never make the agent generic to make it pass: the fix should sound like the creator.
5. **Run again** when they're ready, ideally the brief that went wrong, and compare.

## Afterwards

- **Cost and time per tier.** Note in SETUP.md's notes, for each tier, what its test brief cost and how long it took, from `result.json` or `guild check`. Note too if a run came close to the budget: every tier shares it, so the largest sets it. This is for the creator and the price, never for the skill: don't turn it into a timeline.
- Tick "Try it" once they've read the work and are happy with it.
- Mention each tier's cost against the price they have in mind: `npm run guild -- check` shows each tier's share after Guild's 25% and the costliest run. That's what `/guild-submit` prices from.
- When it's good across the test briefs, offer `/guild-submit`.
