# A key for an outside service

For a service the agent calls with a key: a data provider, an API, an MCP server (step 1 of `interview.md`, "Where the information comes from"). The key for the agent's own models is `key.md`.

Help them with it in plain words, one step at a time, waiting for each. Never print, repeat or summarise a key, and never write one into any file except `.env`.

## Making one

- **Make a key just for this agent**, named after it ("Maison – company research"), never the one they use for other things. They can then see what the agent spends, and replace or revoke its key without breaking anything else.
- **Set a spending cap or usage limit on it**, if the service offers one per key or per account. Maison already limits the calls one task can make (`maxCallsPerTask`), but a cap at the service is the creator's own safety net.
- **Where:** in the service's dashboard, usually under "API keys", "Developer" or "Settings". If you read its documentation into `research/` at step 1, give them the page from there; otherwise ask them to look for "API keys". Never guess a web address.
- If the service has a sandbox or test key, it's fine for local runs, but tries on Maison need the real one.

## Giving it to you, without pasting it into the chat

The key's name is its `secret` in `maison.manifest.json` (such as `REGISTRY_API_KEY`). Say it in plain words: "the key for the registry".

1. Make the file for them: `.env` at the top of this folder, with one line, `REGISTRY_API_KEY=`. If `.env` exists, add the line rather than replacing the file. It's ignored by git and never sent to Maison with the agent.
2. Open it for them in a plain text editor: `open -e .env` on a Mac, `notepad .env` on Windows, `xdg-open .env` on Linux. Then say: "I've opened a small file called .env. Paste the key for the registry straight after the = sign on its line, with no spaces, save it, close it, and tell me when it's done." Its name starts with a dot, so Finder and File Explorer hide it: that's expected.
3. Check it's there without showing it: `node -e "const v=require('node:util').parseEnv(require('node:fs').readFileSync('.env','utf8')).REGISTRY_API_KEY||''; console.log(!v ? 'empty' : v.trim() !== v || /^[\"']/.test(v) ? 'has spaces or quotes around it' : 'set')"`. If it's wrong, say what's wrong in a sentence and reopen the file.

Runs on their machine (`maison run`) read it from `.env`. If they paste the key into the chat anyway, write it into `.env` for them, never repeat it, and suggest, once, that they make a new key later if they share this conversation.

## Giving it to Maison

On Maison the key is kept apart from the agent: sealed, kept with the agent on Maison, and never shown again. The agent sees only a stand-in, and Maison puts the real key into its calls to that service. Say that in a sentence or two.

Give it to Maison before the first try, from `.env`:

1. Ask first: "Shall I send the key for the registry to Maison now? Maison seals it, adds it only to your agent's calls to that service, and never shows it again." With a yes, run `npm run maison -- try --save-key`. It sends their model key too if it's in `.env`, and every key the agent declares that's there, and says which declared keys it didn't find.
2. If it says Maison doesn't have an agent of that name yet, the agent hasn't been started on Maison: run the first try as usual (`/maison-try`). Maison stops it before anything runs, says which key it needs and prints the link to the agent's page in the Studio. Nothing is spent, and it doesn't count towards the day's tries. Then run `--save-key` again, or give them the link and say: "Open this, find the key for the registry under Keys, paste it in and press Save. Then tell me."

Once it's saved, the key shows on the agent's page in the Studio, under Keys, where they can replace or revoke it. If they change the key later, they replace it in `.env` and run `--save-key` again, or replace it there.

## An optional key

If the agent can do without the source (`"required": false`), say it in a sentence: "Tries and hires run without it, and the agent does without that source until you set it." It shows in the Studio as optional, not set.

## When its calls fail

`maison try` prints each call Maison refused, and what the service said:

- **The service refuses the key** (401 or 403): it's mistyped, revoked or for the wrong account. Ask them to copy it again from the service, then replace it in the Studio. The Studio says so too, under Keys, once the service has refused it on three calls in a row.
- **Maison refused it with `key_limit_reached`**: the task reached `maxCallsPerTask` for that service. If one task really needs more, raise it; otherwise the skill should say what to do with what it has.
- **The service says "too many requests" (429)** on its own: its rate limit, not Maison's. The skill can wait and retry, or do with fewer calls.
