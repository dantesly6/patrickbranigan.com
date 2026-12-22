# patrickbranigan.com

Patrick Branigan's personal site. Astro static site on Cloudflare Pages (auto-deploys `main`). Newsletter signup goes through `functions/api/subscribe.ts` → Beehiiv.

Dev server needs Node 22: `source ~/.nvm/nvm.sh && nvm use 22 && npm run dev` (http://localhost:4321).

## Active work: portfolio redesign

The redesign is the site, live since 2026-11-24: one self-contained page at `src/site/signal.html`, served at `/` and at each `/log/<slug>/` by `src/lib/site.ts`. Work on the `redesign/signal` branch. **Read `redesign/HANDOFF.md` before working on it.** It covers the direction, the rules Patrick has set, how the page is built, what is placeholder, what is next, and how changes ship (section 6).

## Working with Patrick

- Terse responses. He iterates by feel in the browser: make small, reversible changes and let him look.
- Back up `src/site/signal.html` into `src/site/_backup/` before each round of edits.
- Never merge to `main` without asking: `main` deploys publicly. Claude can't merge it anyway (auto mode blocks it): commit on `redesign/signal`, push the branch, and give Patrick the merge command from HANDOFF section 6 to run with `!`.
- Log entries live in `src/content/writing/` (an Obsidian vault). Drafts start with `_` and don't publish.
