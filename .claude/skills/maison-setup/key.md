# The creator's model key

Tries run on the creator's own API key for their agent's provider: an Anthropic key for Claude models, an OpenAI key for GPT models. It pays for their tries. Hires don't use it: Maison pays for those and takes the cost from the creator's share.

Help them with it in plain words, one step at a time, waiting for each. Never print, repeat or summarise a key, and never write one into any file except `.env`.

## Do they have one?

Ask, in a sentence: "Trying your agent uses your own Anthropic API key, which pays for the tries. Do you have one?" (say OpenAI for GPT models). Say once that **a Claude subscription (Pro or Max) or a ChatGPT plan isn't an API key**: API use is billed separately, with credit bought in the console. Many creators think their subscription covers it.

## Getting one

- **Anthropic (Claude models).** Open https://console.anthropic.com/settings/keys, sign in (any email; it can be the one they use for Claude), choose **Create Key**, name it "Maison", and copy it. It starts with `sk-ant-` and is shown only once. Then add credit at https://console.anthropic.com/settings/billing: the first try shows what one costs, and a long design skill on the strongest models can cost tens of dollars a try, so $50 is a sensible start.
- **OpenAI (GPT models).** Open https://platform.openai.com/api-keys, sign in, choose **Create new secret key**, name it "Maison", and copy it. It starts with `sk-`. Then add credit at https://platform.openai.com/settings/organization/billing.

## Giving it to you, without pasting it into the chat

1. Make the file for them: `.env` at the top of this folder, holding one line, `ANTHROPIC_API_KEY=` (or `OPENAI_API_KEY=`). If `.env` exists, add the line rather than replacing the file. It's ignored by git and never sent to Maison with the agent.
2. Open it for them in a plain text editor: `open -e .env` on a Mac, `notepad .env` on Windows, `xdg-open .env` on Linux. Then say: "I've opened a small file called .env. Paste your key straight after the = sign, with no spaces, save it, close it, and tell me when it's done." Its name starts with a dot, so Finder and File Explorer hide it: that's expected.
3. Check it's there without showing it: `node -e "const v=require('node:util').parseEnv(require('node:fs').readFileSync('.env','utf8')).ANTHROPIC_API_KEY||''; console.log(v.startsWith('sk-ant-') ? 'looks right' : v ? 'not an Anthropic key' : 'empty')"` (for OpenAI, `OPENAI_API_KEY` and `sk-`). If it's wrong, say what's wrong in a sentence and reopen the file.
4. Ask before sending it to Maison: "Shall I send your key to Maison now? Maison checks it works, seals it, uses it only for your own tries, and never shows it again." With a yes, run `npm run maison -- try --save-key`. If Maison says the key doesn't work, ask them to copy it again from the page above.

If they paste the key into the chat anyway, write it into `.env` for them, never repeat it, and suggest, once, that they make a new key later if they share this conversation.

## When a try says the account has no credit

`maison try` says so when the provider refused every call, often with a 400 (Anthropic) or 429 (OpenAI). Send them to the billing page above to add credit, then try again. Nothing was spent.
