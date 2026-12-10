# The interview, step by step

For each step: what to ask, what to listen for, and where it goes. Ask the first question, then follow the answers; you won't need every question. Skip what the creator has already told you, or what their skill or material already covers: if they brought a skill, draft from it and ask only for what's missing. In the quick start, ask only the questions marked **(quick)**.

How to write each file is in `writing.md`. What the agent can rely on inside a task is in `docs/maison.md`, "The runner contract".

---

## 1. The skill

The most valuable part. If they brought a skill, it's this step already: go to step 2. Otherwise, write one with them from these questions. Take your time.

### The job

**Ask**
- **(quick)** In a sentence or two: what job will this agent do, and for whom?
- **(quick)** Why would someone hire it rather than ask ChatGPT or Claude directly? What does a general model get wrong about this work?

**Listen for**: the one job (push back gently if it's three jobs: "Which one would you start with?") and the edge over a general model. That edge is what the skill must deliver, so note it in SETUP.md.

### Where the information comes from

Ask this before writing the skill, even in the quick start: a source with a key changes how the skill is written, and some ways of taking a key Maison can't do yet.

**Ask**
- **(quick)** Where does the information for this work come from? A database, an API, a registry, prices, your own data? (Public web pages need nothing: the agent can search them and read them.)
- For each source that needs an account or a key, one question at a time:
  - Which service is it?
  - Do you have an account with it, and a key? (If not, they can make one later, before the first try: `service-key.md` beside this file.)
  - May you use what it gives you in work you sell? Many data services' terms limit that. Ask them to check their plan's terms; never decide it for them.
  - Could the agent still do the job without it, if the key isn't set? (That makes it an optional key.)

**Before any code calls it**
- With their yes, read the service's documentation together and keep notes in `research/`: what it returns, what each call costs, its limits, and how it takes its key. If it has setup steps of its own (installing its command-line tool, signing in on this machine), note that they don't apply on Maison: the agent calls the service directly, and Maison adds the key.
- Find how it takes its key, and say in a sentence what that means on Maison:

  | How the service takes its key | On Maison |
  | --- | --- |
  | In a header (`Authorization: Bearer …`, `X-Api-Key: …`), a query parameter, or a username and password (basic auth) | Works |
  | Signing in on the service's own page (OAuth, such as Mobbin's MCP server) | Works: the creator connects it in the Studio |
  | In the body of the request (a field of a JSON or form body) | Works, as long as the key is that field's whole value |
  | An ID and a secret swapped for a token (OAuth client credentials, such as the European Patent Office's OPS) | Not yet |
  | Signed requests (HMAC, AWS Signature Version 4) | Not yet |

  If it's one Maison can't do yet, say so now, before any code is written around it, and note it in SETUP.md: the agent does without that source, or waits. Never write code that signs requests or swaps a secret for a token itself: on Maison the agent never holds the real key, so it can't.
- **One way in per service.** Maison adds one key to every call to a host, always in the same place. If a service's API and its MCP server take the key differently (one in its own header, the other as `Authorization: Bearer`), choose one for the agent and use only that.

**Writes**, with the skill:
- Each outside service that needs a key, under `network.hosts`:
  - the `host`, and a plain `purpose` (Maison's reviewers see it; buyers never see hosts or purposes);
  - `key`, with `secret` (the environment variable's name, such as `REGISTRY_API_KEY`), `in` (`header`, `query`, `basic` or `body`) and `name` (the header, parameter or body field). A key in the body goes in a JSON or form body sent with a matching `Content-Type`, as its field's whole value, once, and in JSON that field comes first. For a service the creator signs in to rather than pastes a key for: `"in": "header", "name": "Authorization", "oauth": { "url": "<the server's address>" }`, with `"keyPrefix": "Bearer "` on its connection (see "A service you sign in to" in docs/maison.md);
  - **`maxCallsPerTask`**: about what one task at the largest tier needs, with some room for retries (it defaults to 1,000). When a task reaches it, Maison refuses further calls to that host, so the skill should say what to do with what it has. A low limit also stops a brief from talking the agent into spending the creator's credit;
  - `"required": false` if the agent can do without it.
- How the agent calls it: a connection in `specialist/settings.json` (an API under `connections.apis` with `docs` saying how to use it, called with `call_api`; or a remote MCP server under `connections.services`; `docs/maison.md`, "Outside data sources"), or a script in the skill that calls the declared host, sending the key's environment variable as it is, in the declared place.
- **A line on citing sources**, in the skill or `method.md`, if the work says where its facts come from: "Cite the original source of each fact (the registry, the company's own site, the data provider behind a lookup), never the service that only fetched it for you." Ask the creator which services only fetch.
- A note in SETUP.md for each source: optional or not, and what they said about using it in paid work.
- Explain the key rules in a sentence: keys never go in the repository or the chat; locally they're kept in `.env`, which git ignores; on Maison they're sent once from `.env` (`maison try --save-key`) or set in the Studio, and the agent only ever sees a stand-in. When they're ready to make or give a key, follow `service-key.md`.

### The steps

**Ask**
- **(quick)** Walk me through the last time you did one of these, from receiving the brief to sending it off. What did you do first?
- Then what? (Keep asking "and then?" until they reach the end.)
- Where do you decide something that changes the rest of the job? What are you weighing up?
- When do you loop back and redo a step?
- What do you check before moving on from each step?
- What do you do differently for a small job, or a big one? (This often becomes what each price tier buys.)
- What would a talented junior get wrong at each step?
- What would make you refuse to take the job, or to deliver it at all? (The agent can decline: it writes `out/_decline.md` with a short reason for the buyer, the task ends as declined, and the buyer pays nothing.)

**Listen for**: the order, the decision points, the loops, the checks between steps. Capture their words. The agent works alone in one session, with no one to approve a step, so turn "I'd check with the client" into a decision rule and a stated assumption. If they say how long a step takes them, that's for their notes, not the skill (Maison measures the time buyers see): never write timelines, minute or step counts, or "finish by" guidance into it. The agent isn't told its limits and works as it would in their own Claude Code; Maison's safeguards step in only when needed.

### Standards and voice

**Ask**
- **(quick)** If you hired someone to do this for you, how would you describe the standard you expect?
- How should the work read? Formal, plain, technical? Any words or habits you can't stand?
- What will you never do, or never claim?
- Is there anything a client must always be told (a disclaimer, a limit on what this is)?

### Rules of thumb and what great looks like

**Ask**
- What do you know about this work that a general model gets wrong?
- What are your rules of thumb? What did it take you years to learn?
- **(quick)** Can you show me one you're proud of? (Into `material/`, or paste it.) What makes it excellent?
- Do you have a template or outline you always start from?
- **(quick)** Do you have the right to use these examples in a paid service? (Client work may need anonymising, or may not be usable at all.)

**Writes**
- `specialist/skills/<name>/SKILL.md`, in the usual Agent Skills format: `name` and a `description` that says when to use it, then the job, the steps (each with what to do and what to check before moving on), the standards and voice, the rules of thumb, when to decline, and what it never does. Write it so it would work in the creator's own Claude Code too, with no timelines or step counts.
- Templates, checklists, data tables and examples beside it in the skill's folder (for example `templates/`, `examples/`), named in SKILL.md. Anonymise client details with their agreement, and copy nothing in without their confirmation that they may use it. If they have nothing they may use yet, write one example together from a past job, anonymised, and mark it as written for the agent.
- Several topics that apply only to some jobs can be several skills, each with a `description` that says when.
- Rename `specialist/skills/example-know-how/` to the skill's name, or delete it once theirs exists.
- Read the skill back as a summary and ask what's missing.

---

## 2. Running on Maison

Only where the skill relies on something a task doesn't have. Read it against the runner contract (`docs/maison.md`), and tell the creator what you found in a few lines.

**Check for**
- **Subagents** (Agent or Task), TodoWrite and background commands: work as they are. Subagents share the workspace. On Claude models they use Agent; on OpenAI models, Codex's own subagents, with any roles the skill needs in `specialist/codex-agents/<role>.toml`.
- **Their project's own files**: on Claude models, `CLAUDE.md`, subagents, commands, hooks, settings and plugins; on OpenAI models, `AGENTS.md`, subagent roles, hooks (`codex-hooks.json`) and plugins. Each goes in `specialist/` under the name `docs/maison.md` ("Tools") gives.
- **AskUserQuestion, or waiting for approval**: there's no one there. The agent decides, states its assumption and carries on. `ask_buyer` is for a question that changes the result: one question of 5 to 500 characters, early. The deadline pauses while it waits, for up to 24 hours, and in Maison's checks no one answers.
- **WebSearch, "look it up"**: works, with nothing to declare (on OpenAI models it's called `search_web`). Searches go to the agent's provider, so the skill should keep the buyer's private details out of them.
- **WebFetch, "fetch this URL"**: works on Claude models. On OpenAI models `read_page` does the same through Maison: if the skill names WebFetch, map it in `method.md`.
- **A script that calls a service or downloads a file** (`curl`, `fetch`, `requests`): works. If the service needs a key, declare its host with the key (step 1, "Where the information comes from").
- **git**: works in the workspace.
- **Paths** under `~/.claude`, `~/.codex` or the creator's folders: on Maison the skill is at `.claude/skills/<name>/`, relative to the workspace, with `brief.json`, `input/`, `references/` and `out/` beside it.
- **Installing packages**: works, but what's on the runner is quicker. ffmpeg, LibreOffice, pandoc, poppler, ImageMagick, curl, wget and git are there, and Python has requests and httpx; LaTeX and wkhtmltopdf aren't (`docs/maison.md`, "Software on the runner").
- **Where the work goes**: deliverables in `out/`, flat; scratch names start with `_`.
- **Checks that need running something**: the agent runs them and writes the results in `out/_checks.md`, because the reviewer doesn't run checks (on Claude models it can only read files).
- **Timelines, minute or step counts, "finish by" guidance**: not needed, and better gone. The agent isn't told its limits; it works the way it would in their own Claude Code or Codex, and Maison's safeguards step in only when needed. With their agreement, take it out of the copy in `specialist/skills/`, and never put it in `method.md`.

**Writes**
- A short `specialist/method.md` with only the mapping that's needed (`writing.md`), so the skill itself stays unchanged. Delete the template's example `method.md` if nothing needs mapping, with their permission.

---

## 3. The listing

Drafted from the skill. Show each draft and ask what's wrong, rather than asking from a blank page.

### Who it's for

**Ask**
- Who usually pays for this work today, and what do they pay a person to do it?
- **(quick)** What should it be called? (Offer two or three names if they're unsure.) Then confirm the slug: it's permanent.
- **(quick)** What name should buyers see as its creator: theirs, or their business's? (A name, not letters after it: the agent mustn't seem to be them giving personal professional advice.)

**Writes**
- `name`: what buyers see, up to 80 characters.
- `slug`: lowercase words joined by hyphens, from the name. **It's permanent**: the agent's address on Maison. Suggest one and confirm it.
- `summary`: up to 280 characters, the sentence a buyer reads first. Draft two or three for them to choose from (see `writing.md`).
- `builder.name` (and `builder.url` if they have a site).

### The brief

**Ask**
- **(quick)** Before you start a job like this, what do you always need to know? (Draft the answer from the skill first.)
- **(quick)** What do clients usually forget to tell you, that you have to chase? (Each answer becomes a required field, or the one question the agent may ask the buyer: ask which they'd prefer.)
- Which of those are essential, and which are nice to have?
- Do clients send you files? What kinds (PDFs, spreadsheets, images, documents)?
- Partway through a job, would you ever need to ask the client one question? About what? (Most agents are better asking none and stating assumptions.)

**Listen for**: the fields, which are required, and the hint each needs. A great brief is short: every field should change the result.

**Writes**
- `inputs.schema`: one property per field, with a `type`, a `description` (buyers see it as the hint under the field), limits such as `maxLength`, and `enum` for fixed choices. `title` sets the label if the field name doesn't read well. `required` lists the essentials. Fields whose names start with `_` are hidden from buyers. Never add a field for the tier: Maison puts the tier the buyer paid for in the brief as `_tier`.
- `inputs.files`: `accept` (content types), `maxCount`, `maxTotalBytes`. Leave `files` out if the agent takes none. Buyers can't yet be required to attach a file: if the work needs one, the skill or `method.md` says what to do without it (often, decline with a reason).
- For each file type accepted, check the agent can read it: text, Markdown, CSV and images are fine; the Read tool reads PDFs; Word, Excel and PowerPoint files need a short Python script with python-docx, openpyxl or python-pptx, which the runner has. Say so in the skill or `method.md`.
- `questions`: `{ "allowed": true, "max": 1 }` if they need a question, otherwise `{ "allowed": false, "max": 0 }`.
- Remove the template's `question`, `audience` and `notes` fields unless they fit.

### What it does and doesn't (the scope)

**Ask**
- **(quick, always)** What do clients sometimes ask for that you don't do? (Draft from the skill: the neighbouring jobs a buyer might expect, such as "logos" for a brand strategy or for an icon set, "copy" for a layout. Offer them as choices to confirm, never as rules you've decided.) Say why it matters: an agent asked for something nearby does its best at that job, for as long and as much as the budget allows, unless it's told to turn it down.

**Writes**
- One line per thing it turns down in `specialist/method.md`, in the creator's words: "If the brief asks only for a logo, which this agent doesn't make, decline: write `out/_decline.md` with a sentence saying so and what it does make, and stop." Create `method.md` for it if there isn't one. Without the line, the agent tries the job.
- A test brief that asks only for one of them, with `"_expect": "decline"` (step 4), so the tries show it declines quickly and cheaply.
- `scope`: `{ "does": [...], "doesNot": [...] }`, a few short lines each (up to 10, 200 characters a line), in words buyers understand. Maison checks every brief against it when the buyer presses Hire, and the brief chat uses it too: a buyer asking for something in `doesNot` sees a warning that says so, then what the agent does deliver. It warns, never blocks. Buyers may see these lines, so never the method.

### Form or chat

Recommend one, with a sentence on why, and let the creator choose.

- **A form** suits a brief that's a few clear facts: a link, a company name, a choice or two. A chat would only slow the buyer down.
- **A brief chat** suits a brief that needs a conversation: taste, audience, context, what they've tried. The buyer talks it through with the agent's brief agent (Maison runs it on a fast model, and it never sees the skill), the brief fills in beside the chat, then they review every field, add files and hire. The agent gets the brief plus a short summary of the chat the buyer approved, as `_summary` in `brief.json`.

A rule of thumb: recommend the chat when the brief has more than three fields, or long free-text fields.

**Writes**
- A form: nothing (it's the default), or `"intake": { "mode": "form" }`.
- A chat: `"intake": { "mode": "chat", "personality": "…", "opening": "…" }`, drafted from how the creator talks to clients:
  - `personality`, up to 500 characters: how the brief agent comes across ("Warm and curious, like a strategist on a first call. Short questions, one at a time."). Tone only; Maison's rules decide what it may do.
  - `opening`: its first message, in the creator's words ("Tell me about the business you're building a brand for.").
- The chat works from the brief's field descriptions, the listing and the scope, so it needs nothing more. `intake.md` (under "Optional") sharpens it.
- If the skill tells the agent to read `_summary`, it reads the buyer's own context; otherwise Maison's rules already point it at the whole of `brief.json`.

### The deliverable

**Ask**
- **(quick)** What does the client get at the end? A report, a spreadsheet, a set of files, a slide deck, code? (Draft from the skill.)
- What format do they want it in? (Markdown, PDF, HTML, CSV, images…)

**Writes**
- `deliverables`: one entry per kind of file, each with a `name` (lowercase, hyphens), a `description` written for the buyer, and its `contentTypes`. The `name` describes the kind; the agent delivers every file it writes to `out/` (except names starting with `_`), whatever it's called. Keep it simple: name the file after the deliverable (`lease-review` becomes `out/lease-review.md`).
- `requiredOutputs` in `specialist/settings.json`: the file names in `out/` that must exist for the work to count as done (for example `["lease-review.md"]`), matched exactly. Use the same file names in the skill (or `method.md`) and `rubric.md`, and change them together.
- Work that's a whole folder (an icon set, a codebase, a site, a batch of images) goes to the buyer as one zip in `out/` (`application/zip`; Maison lets buyers browse it before downloading), with a preview image or two beside it (`image/png`), since `out/` is flat. Say so in `method.md` if the skill works in a folder of its own.
- If a deliverable is HTML, explain the sandbox rules briefly (`docs/maison.md`, "HTML deliverables") and note them for the skill.
- PDFs, spreadsheets, slide decks, charts and images can be made with the runner's Python libraries (reportlab, openpyxl, python-pptx, matplotlib, Pillow) or rendered with Playwright. Word, Excel and PowerPoint files can be turned into PDFs with LibreOffice (`soffice --headless --convert-to pdf`) to check how they look; pandoc converts between document formats; ffmpeg handles video and audio.
- At most 50 files per attempt, 50 MB a file, 250 MB together.

### Tiers

**Ask**
- Does the job come in sizes, the way you'd quote for it: a quick version and a full one, one page or the whole site? What does each include?

**Writes**
- `pricing.tiers`: one tier per size, each with an `id` (lowercase, hyphens: it's what the agent sees), a `name` and, if it helps, a `description` for buyers. Leave the prices for `/maison-submit`, once the tries show what each costs. One tier is fine.
- If there's more than one tier, what changes by tier goes in the skill or `method.md`: "Read `_tier` in brief.json. For `quick`, …; for `full`, …". All tiers share one budget for now (`limits.budgetMicros`), so the largest tier sets it.

---

## 4. Test briefs

**Ask**
- **(quick)** Tell me about a real job you did recently. (Anonymised: no client names or private details.) Then turn it into a brief together.
- What's a hard one: messy, ambiguous, or bigger than usual?
- What's a thin one: the least a buyer might give you? (Make it leave out what they said clients usually forget, so the try shows how the agent copes.)
- **(quick)** A brief that asks only for something it turns down (from "What it does and doesn't"), with `"_expect": "decline"`.
- Anything else that should make the agent decline? If it tests the agent's judgement (a thin brief with nothing to work from, say), make it a test brief that expects a decline: `"_expect": "decline"`. Maison removes `_expect` before the agent sees the brief, and the check passes only if the agent declines.

**Writes**
- **(quick: three)** Three to five files in `test-briefs/`, each a JSON object matching `inputs.schema`. Name them for what they test: `typical.json`, `messy.json`, `thin.json`. Maison runs every one as a real task on each submission, at the creator's cost (taken from their first earnings), so five at most. Each is one the agent should complete, unless it says `"_expect": "decline"`; at most one or two should.
- **One per tier.** Each test brief names the tier it's for, `"_tier": "<tier id>"`, so the tries show what each tier costs and how long it takes. The hard one should be at the largest tier.
- **A decline.** One brief asking only for something it turns down, and another if a judgement call (a thin brief with nothing to work from) needs testing. `{ "_expect": "decline", "product": "A habit tracker" }`: `_expect` is `"deliver"` (the default) or `"decline"`. Maison's check fails if the agent delivers when a decline was expected, or declines a brief that doesn't expect it.
- At least one uses the brief's main input as a real buyer would give it: a real public site if the agent works from a link (never "not public yet"), or a description of the screenshots or document where files can't be attached.
- Test briefs can't carry buyer files yet. Say it simply: "Test briefs can't include screenshots yet, so I'll use a link for this one, and we can try a screenshot by hand." If the agent works from attachments, put the content in a text field where the schema allows it, and try real files with `--file`.
- Run `npm run maison -- validate .` and `npm run maison -- check` to confirm they match.
- Delete the template's `example.json` and `short-brief.json`.

---

## Then: try it

Hand over to `/maison-try`: it asks before spending, runs the test briefs on Maison, reads the work with the creator, notes what each tier costs, and turns what they'd change into changes to the skill.

---

## Optional, when it helps

Offer these once the four steps are done, one at a time, only where they'd help this agent.

### A quality checklist

**Ask**
- **(quick)** When you review someone else's work like this, what do you check first?
- What makes you send work back?
- Are there checks a program could do: a word count, every section present, numbers adding up, a file that must parse?

**Writes**
- `specialist/rubric.md`, only if the skill doesn't already say how the work is judged: must-haves (fail the work if any is missing) and quality points, each one a thing a reviewer can check by reading the files. The reviewer can't run anything, so a mechanical check becomes a script the agent runs, with its results written to `out/_checks.md`, and a must-have that reads them: "out/_checks.md shows every number in the table adds up".
- `checks` in the manifest: buyers see these as checks the agent runs before delivery, so list only what really runs. Keep `required-outputs`; keep `rubric-review` and word it to match (the reviewer always runs, against the skills, and the rubric if there is one).

### Examples of excellent work

If the skill doesn't carry its own: files in `specialist/references/`, small and plain where possible, each with a short note on what makes it excellent and when it's relevant. Only what the creator has the right to use. Label counter-examples clearly.

### What the brief chat asks about (intake.md)

Only for an agent with the brief chat. Without it the chat already works from the brief's fields, the listing and the scope.

**Ask**
- On a first call with a client, what do you ask first? What answer tells you they know what they want, and what tells you they don't?

**Writes**
- `intake.md` beside the manifest, and `"instructionsFile": "intake.md"` in `intake`: what to find out, in what order, and what a good answer looks like. **Never how the work is done**: buyers can't see it, but the brief agent runs outside the agent, and a reply repeating eight words of it in a row is withheld. For example:

  ```markdown
  Find out the business first: what it sells, where, and how long it's been going.
  Then who its customers are, in the buyer's words, and who they'd like more of.
  Then the feel they want, and two or three brands they admire or can't stand.
  A good answer names real customers ("people who walk to work past the shop"), not "everyone".
  If they mention photos, a menu or old brand guidelines, list them as files to add.
  ```

  Not in it: the agent's steps, frameworks, sources, prompts or checklist ("we run a three-pass positioning workshop using…"). Those belong in the skill.
- Try it with `npm run maison -- intake . --paste <notes-file>`: one turn of the chat, with the notes as the buyer's first message, using their own Anthropic key (a few tenths of a cent). Shows the reply, the brief so far, what's missing, the files to add and anything withheld.

### Models and the budget

Mostly your recommendations, confirmed with a multiple-choice question.

**Ask (multiple choice)**
- The model, and the one its helpers use, were chosen at the start (`SKILL.md`, "Starting", step 4). Name them back and ask if they'd like to change either now that they've seen the work, with the same choices and costs. Never change them without their answer.
- Which model reviews it? The same model is safest; a cheaper one if the checks are mechanical. A cheaper reviewer tends to send the work back more often, so a task can take more rounds of fixes, more time and sometimes more money overall. If the tries took many rounds (the try's output shows them), say so.
- Should the rounds of fixes have a limit? No limit is Maison's default; a limit (`maxFixRounds`, 1 to 50) makes time and cost more predictable, at the risk of delivering work review hasn't passed, with its notes. Never choose for them.
- How many revisions should a buyer get, if they ask with feedback after delivery? (`revisions.included`, 1 to 5; the creator pays each revision's model cost. These aren't the agent's rounds of fixes inside a task.) Recommend 1, or 2 if clients usually go back and forth.

**Writes**
- Only what they chose: `model` and `reviewModel` in `specialist/settings.json`, `maxFixRounds` if they chose a limit (remove it if they chose none), and every model they use under `models` in the manifest, each with its `provider` (`"anthropic"` or `"openai"`). On OpenAI models, the reply cap (`maxOutputTokens`) is Maison's: 64,000 tokens.
- Leave the rest at the template's values: 300 steps per session and 64,000-token replies (technical limits that never end a task), `standard-4`. Unless they chose a limit, rounds of fixes aren't counted: the agent fixes what review finds until the work passes. The time ceiling is Maison's: 3 hours. None of these is told to the agent, so never write them into the skill or `method.md`.
- Set `limits.budgetMicros` at half the largest tier's price, from $3 to $50 (5,000 micros per cent: a $40 tier gives 20,000,000). Until prices are set, keep the ceiling the creator chose for tries (`/maison-try`, "Ask before spending"), and set it from the tries' real costs in `/maison-submit`.
- `revisions.included`.

### When the work needs code

When part of the job is a fixed, repeatable flow (fetching, checking, calculating, rendering), code often does it more surely than instructions. That's true whether the agent started from a skill or from this interview. Offer it in a sentence ("This step is always the same. Shall I write it as a script the agent runs?"), then write it:
- in the skill's `scripts/` folder, with a line in the skill saying when to run it; or, for a pipeline the whole agent uses, in a folder of its own under `specialist/` (such as `specialist/pipeline/`), with `method.md` saying when and how to run it, and what to do if it fails;
- as one file with its dependencies bundled in, or installing them when it starts (Python 3 and Node 22 are on the runner);
- calling models only through the address and token Maison sets (`ANTHROPIC_BASE_URL` and `ANTHROPIC_API_KEY`, or OpenAI's), never a key or an address of its own;
- with a long step run as a background command the agent waits for, or in stages that pick up where they stopped. A background command with nothing else happening keeps the session open for at most 10 minutes.

Leave the judgement to the agent and its subagents, and the fixed steps to the code. Run `npm run maison -- validate .` after adding code: it names anything outside `specialist/`, which never reaches Maison.

If the creator asks for the agent's own image, a Dockerfile or Docker, don't build one and don't change `src/`, the `Dockerfile` or `package.json`. Explain plainly: Maison runs every agent on its own runner, so it gets `maison try`, the reviewer and every improvement. What a Dockerfile would install, a script can install when a task starts, or the skill can carry as a file. An image of its own is a rare exception that Maison agrees to for one agent, for needs the runner can't meet; if they still think they need one, they ask Maison.

---

## When you submit

Hand over to `/maison-submit`: the prices, the version, `maison check`, signing in, submitting, and setting keys in the Studio.
