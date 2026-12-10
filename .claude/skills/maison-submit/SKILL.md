---
name: maison-submit
description: Gets this Maison agent ready to submit and walks the creator through submitting it: the prices per tier from what the tries cost, the version, maison check, signing in, submitting, keys in the Studio, and what Maison's checks found. Use when the creator says "submit", "publish", "put it on Maison", "go live", or runs /maison-submit.
---

# Submit the agent to Maison

Talk to the creator in plain words, as `AGENTS.md` says under "How to talk to the creator": say what each step is for, run the commands yourself, and offer choices as outcomes rather than commands.

Submitting sends a new version to Maison. Maison runs every test brief as a real task to check it, then a person at Maison reviews it before it's listed. Nothing goes live without that review.

**Never submit without the creator saying so**, in this conversation, for this version.

## Get it ready

1. **Run `npm run maison -- check`** and go through it with them. Everything marked ✗ (Maison would refuse it) or ○ (not done yet) must be fixed. Discuss what's marked !, including any files it says won't be sent. Read the ☐ items together: only they can confirm those.
2. **Check the agent's code is where it's sent.** If `check` lists files outside `specialist/` that won't be sent, go through each with them: move code the agent needs into `specialist/`, and put `src/` back as it was. The code in `src/` is Maison's runner and is ignored on Maison: never ask them to change it. The manifest needs no `kind`; leave `"kind": "pro"` only on an agent Maison has agreed to build into its own image.
3. **Make sure it's been tried.** If no test brief has run with real models, or the work hasn't been read, offer `/maison-try` first. Maison's checks run the same briefs, and a check that fails holds up the version. Every tier should have a test brief naming it with `_tier`. A test brief the agent should turn down says `"_expect": "decline"` (see "How Maison grades the checks" below).
4. **Set the prices**, if they're still the template's:
   - Before asking for any price, show them what each tier's tries cost and how long they took, one line per tier (SETUP.md's notes, `.maison/runs/`, or `npm run maison -- check`, "Runs and cost"). A try that ran out of budget doesn't show the cost: offer to raise the ceiling and try it again. If a tier has no finished try, suggest trying its test brief first, rather than guessing a price.
   - Ask what they'd charge a client for each size of job, and what the result is worth to the buyer.
   - Explain: prices are in US dollars for now. Maison takes 25% when the agent delivers. The creator pays the model costs from their share, for every attempt, every round of fixes inside it, and every revision a buyer asks for. `maison check` shows each tier's share and what's left after the costliest run.
   - The agent sees which tier the buyer paid for (`_tier` in the brief), so tiers can change what it does, as the skill or `method.md` says. All tiers share one budget for now, so the largest tier's runs set `limits.budgetMicros`.
   - Write `pricing.tiers` (`priceCents` in whole cents: 1500 is $15), and remove "(price not set yet)".
   - Suggest a budget (`limits.budgetMicros`) of half the largest tier's price, from $3 to $50, as the Studio sets for agents made from skills, and at least what the costliest run took with room to spare. It's Maison's cost ceiling, a safeguard the agent is never told: the agent fixes its work until it passes, so a run can cost more than one round would, but never more than the budget.
   - Time isn't something to set: the agent has up to 3 hours, and buyers see how long it usually takes, measured from its checks, tries and hires.
5. **Set the version.** Start at `0.1.0`; every submission needs a version higher than the last.
6. **Suggest a git commit**, and offer to write the message.

## Submit

1. **Signed in?** Run `npm run maison -- whoami`. If not, run `npm run maison -- login`: it shows a code and a link, and the creator approves it in their browser, signed in to Maison. Signing in is theirs to do; you can start the command.
2. **Show what's going, then ask.** Run `npm run maison -- check` and show them **What's in your agent**, its last part: every skill, and anything from their Claude Code or Codex setup. Then ask, plainly: "Shall I submit version X with these files?" If the list marks anything as running code by itself (a hook, a plugin, a program started in every task), name each one in the question.
   With a yes, run `npm run maison -- submit . --wait`, adding `--yes` only when they've agreed to the parts that run code: without it, `submit` stops before sending anything new that runs code, because no one can answer its question from here. It says what changed since the live version, if there is one: tell them in a line. In Codex, if it asks to let the command reach the internet, ask the creator to allow it: it sends the agent to Maison.
   Only the agent's own files go to Maison (no Docker needed), Maison runs them on its shared runner, and checks start at once.
3. **Keys.** If the agent declares keys, each must be set on Maison: usually already done for the tries, with `npm run maison -- try --save-key` from `.env` or in the Studio (**your agent → Versions and keys**). Keys belong to the agent, so a new version uses them. Checks wait until every required key is set. Never handle their keys yourself.

## After submitting

- `--wait` shows Maison's checks as they run. `submit` also prints a link to the version's page in the Studio, where the creator can follow the checks and the review: give them that link. If you stopped waiting, `npm run maison -- status <version-id> --wait` picks it up again.
### How Maison grades the checks

Each test brief's task ends as one of these:

| Outcome | The check |
| --- | --- |
| **Passed**, after however many rounds of fixes | Passes |
| **Delivered with notes**: a safeguard (cost, time, or no progress) stopped it before review passed | Passes, with the reviewer's notes beside it |
| **Declined as expected**: the brief says `"_expect": "decline"` | Passes |
| **Declined**: the brief expected work | Fails |
| **Delivered when a decline was expected** | Fails |
| **Broke**: nothing was made, or the agent hit an error | Fails |

So only "broke", or the wrong call on a decline, fails a check. `_expect` is `"deliver"` (the default) or `"decline"`, and Maison removes it before the agent sees the brief: `{ "_expect": "decline", "product": "A habit tracker" }`. The creator and the admin who reviews the version see any notes.

- **If a check fails**, read why, explain it in a sentence, fix the cause, raise the version and submit again. A failure is usually the same thing `/maison-try` would have shown: nothing in `out/`, a key not set, a decline on a brief the agent should have done, or work delivered on a brief that expects a decline.
- **If a check was delivered with notes**, read the notes with the creator. If they show a real gap in the skill, fix it (`/maison-try`, "If a run was delivered with notes") and submit a new version; if not, the version can go to review as it is. Never answer notes by adding timelines or step counts to the skill.
- **When checks pass**, a person at Maison reviews the version. Tell the creator what happens next: they'll hear back in the Studio, and once it's approved they can polish the listing there (its page, examples of its work).
- Note the submitted version in SETUP.md, and tick "When you submit".
