# Arcade: high-fidelity concepts and tools (research, 2026-12-11)

Goal (Patrick, 2026-12-11): make the Playing arcade feel like a real AAA or high-class indie game. Keep the one-button flyer genre; don't copy Flappy Bird's theme (no bird, green pipes, city skyline, medals, its sounds, font or name), and don't borrow another game's look either. Named games below are a quality bar only.

Current game: the `game` module in `src/site/signal.html` (~line 1455), canvas 2D, ~100 lines. Flap sets velocity (`vy = -h * .0115`), gravity `G = h * .0006`, gap `h * .32`, ready card, autopilot, best in `pb-best`, real-time stepping with `PACE` (decision log 22).

## Where the fidelity comes from

Most of the "real game" feel is code, which is Claude Code's part and free: frame pacing, tight physics, juice (anticipation, hit-stop, shake, particles), lighting and post-processing shaders, layered parallax with depth fog, an adaptive audio mix, and the transitions in and out. AI asset tools fill in backdrops, textures, music and sound effects.

Animated characters are the weakest link for AI tools (keeping one character consistent frame to frame). So every concept below makes the hero procedural, drawn in code, which also keeps the page light. Assets should load only when the arcade is taken over, with a budget of about 2-3 MB.

Runtime (not AI, both MIT): PixiJS v8 for WebGL 2D with filters (bloom, displacement, god rays), or Three.js for the 2.5D concept. Prototype behind `?arcade=<name>`, like `?palette=sherbet` was.

## Concepts

1. **Lumen: a jellyfish in the deep.** Each tap is a bell pulse: the jelly contracts, surges up and trails its tentacles, then sinks. Gaps between kelp towers, rock arches and whale ribs; the water darkens as you go deeper (depth = score). The jelly is the only light: obstacles glow as it passes, near-misses flare. Fidelity: 2D lighting and bloom, procedural verlet tentacles, 4-5 fog layers, marine snow, underwater audio whose low-pass closes on a crash. Site tie: the existing `dive` view transition plunges into the sea. AI: painted rock and kelp silhouettes, ambient drone, pulse sounds, score. Effort medium, risk low (darkness hides asset seams).
2. **Burner: a hot-air balloon at golden hour.** Tap is a burner blast (flame flare, roar) and the balloon lifts with a heavy lag. Gaps in sandstone arches and hoodoos, later cloud banks and a storm. Sky and light follow the visitor's real local time (the site's shared clock): dawn, noon, dusk, night with the flame as the only light. Fidelity: atmospheric parallax, cloth sway, flame particles, wind shown in dust. Paint one set of backdrops and relight it in a shader rather than generating four. Effort medium-high.
3. **Pulse: a rhythm flyer.** A spark of light; the gates arrive on the beat, so good play falls into rhythm. Each gap adds a stem to the music; drops bring tighter sections. Dark world in Sherbet neons that throbs with the kick, chromatic hit on a crash. Site tie: the redesign is called Signal. AI: the track as stems. Effort medium; risk: the music makes or breaks it, and phone audio latency needs care.
4. **Folded: a paper plane through his name.** Tap is an updraft for a paper plane folded from a page of his writing. The obstacles are giant letters of his name and headlines in a papercraft diorama; gaps are the spaces and counters (the hole in the A). Grazed letters wobble on the Now page's spring physics; a crash crumples the plane. Three.js with an orthographic camera, soft shadows, depth of field. Letter shapes from the site's own glyph outlines (`glyph`). Most on-brand; effort high (3D, letter hit boxes).
5. **Generations: his avatar through the eras.** His illustrated avatar in pixel form with a jetpack. Every 10 gaps the world moves up an era (4-colour 8-bit, 16-bit parallax, 32-bit pre-rendered, modern lit HD) and the music upgrades with it. Site tie: the Playing library. Must use generic era traits (palettes, resolution), never a specific game's look. Effort highest (four art sets, four music styles).

Recommendation: Lumen for fidelity per hour; Folded if it has to be the most "him".

## Tools

Rule: explore with anything; ship only what is licensed for public, commercial use. A portfolio site arguably counts as commercial, so personal-use-only free tiers are for sketching.

Patrick's Mac: Apple M5, 32 GB RAM. No local model apps installed yet.

| Need | Ship with (free) | License status | Sketch only |
|---|---|---|---|
| Backdrops, textures | FLUX.2 [klein] 4B, run locally in Draw Things (free Mac app) | Apache 2.0 (4B only; 9B is non-commercial) | Gemini, ChatGPT images, Leonardo free (outputs public), Recraft free (personal only) |
| Music | ACE-Step 1.5, local; Stable Audio 3 open weights | ACE-Step: MIT code, model card says commercial OK, weights repo lacks a license file (confirm). Stable Audio: Community License, free under $1M revenue, you own outputs | Suno free (personal, non-commercial) |
| Sound effects | Stable Audio Open; Adobe Firefly sound effects (free daily); Web Audio synthesis in code | Stable Audio: Community License. Firefly: pitched as commercially safe (roundups, confirm terms) | ElevenLabs free (non-commercial or credit, sources conflict), Meta AudioGen (non-commercial) |
| Pixel sprites (concept 5) | PixelLab | Terms say you own outputs; free-tier commercial use not stated (confirm, or pay one month) | Ludo (watermarked free) |
| 3D props (concept 4) | TRELLIS.2 | MIT, but needs an NVIDIA GPU with ~16 GB, not this Mac | Meshy, Tripo free (non-commercial, public) |

Sources: [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), [VentureBeat on klein licenses](https://venturebeat.com/technology/black-forest-labs-launches-open-source-flux-2-klein-to-generate-ai-images-in), [Draw Things](https://apps.apple.com/us/app/draw-things-offline-ai-art/id6444050820), [ACE-Step 1.5](https://github.com/ACE-Step/ACE-Step-1.5), [ACE-Step weights license thread](https://huggingface.co/ACE-Step/Ace-Step1.5/discussions/27), [Stable Audio 3](https://stability.ai/news-updates/meet-stable-audio-3-the-model-family-built-for-artistic-experimentation-with-open-weight-models), [Stability licenses](https://stability.ai/license), [PixelLab terms](https://www.pixellab.ai/termsofservice), [free music tiers compared](https://money-lab.app/blog/free-ai-music-generators-commercial-use-2026), [SFX tools compared](https://app.cinevva.com/guides/ai-sound-effect-generators), [3D generators compared](https://www.3daistudio.com/blog/best-free-ai-3d-model-generators-2026).

### fal (Patrick suggested it, 2026-12-15)

[fal.ai](https://fal.ai/) hosts many of these models behind one API, so it becomes the asset pipeline for the asset phase. Local tools stay as the free fallback.

- **Billing:** prepaid credits, priced per output; I found no free tier. Listed prices (Dec 2026): FLUX.1 [schnell] $0.003/MP, FLUX 2 $0.012/MP, FLUX.1 [dev] $0.025/MP, ACE-Step $0.0002 per second of audio, Sonilo sound effects $0.0018/s, TRELLIS $0.02, TRELLIS 2 $0.05, Hunyuan3D $0.02. A full asset pass for one concept should cost a few dollars.
- **What it adds:** 3D without an NVIDIA card (TRELLIS 2, Hunyuan3D), so Folded can have real props. The paid FLUX models are listed as fine for commercial use. ElevenLabs sound effects are hosted too. Background removal and upscaling are free tools there. It's scriptable, so Claude Code can generate a whole set with fixed prompts and seeds, which helps consistency.
- **Licensing:** set per model. fal's FAQ says most endpoints are commercial and a badge on each model page shows it; research-only models are marked. Check the badge before shipping anything. Outputs may not be unique to us.
- **Safety:** the key lives in `FAL_KEY` in the shell, never in the repo (it's public). Generate at build time and commit the files; the site never calls fal at runtime. Ask Patrick before uploading any image of him (for example the avatar for Generations).

Sources: [fal pricing](https://fal.ai/pricing), [fal models](https://fal.ai/models), [fal FAQ](https://docs.fal.ai/model-apis/faq), [fal terms](https://fal.ai/terms).

## Decision (Patrick, 2026-12-15)

"Everything you mentioned is a good first iteration": build all five concepts as rough playable prototypes, with code-drawn placeholders and no generated assets yet. He plays them and picks; fal comes in for the asset phase after that.

## Build brief (for a fresh session)

1. Read `CLAUDE.md`, then `redesign/HANDOFF.md` (section 6 = how changes ship, section 8 = decision log). Work on `redesign/signal`. Back up `src/site/signal.html` to `src/site/_backup/signal.pre-arcade1.html` first.
2. Keep the existing arcade shell (takeover, ready card, Again/Back, autopilot, real-time stepping, `PACE`). Only the world changes. Suggested shape: each concept is an ES module at `public/arcade/<name>.js` with one interface (size, reset, flap, step(k), draw, next gap for the autopilot, crash), loaded with a dynamic import only when the URL has `?arcade=<name>`. Without the parameter, the live arcade is untouched. A separate best per concept (`pb-best-<name>`).
3. Each prototype gets the core feel: the hero's physics and look, the signature visual, a crash sequence (flash, shake, fall), and sound synthesized with Web Audio (flap, gap, hit), muted until the takeover and with a mute toggle. Canvas 2D or plain WebGL is fine for this round; don't add PixiJS or Three.js until a concept is picked.
   - lumen: verlet tentacles, darkness with the jelly as the light, depth fog, marine snow.
   - burner: burner flare with heavy lift lag, sky by visitor's local time.
   - pulse: a synthesized loop; gates scheduled on the audio clock; the world pulses with the kick.
   - folded: 2D with fake depth (layered letters, shadows) using the site's glyph outlines; letters wobble when grazed.
   - generations: render low-res and scale up for the early eras, palette limits, an era step every 10 gaps; placeholder figure until Patrick sends his avatar.
4. Check each at 60/120Hz, on a phone (390×664, touch) and desktop (1440×900), with no page errors. Screenshots go to a subagent; images for Patrick open with `open -a Dia <path>`.
5. Commit on the branch, push, log it as a round in HANDOFF section 8 with its undo, and give Patrick the five `?arcade=` links plus the merge command from section 6 only if he wants them live.

## Direction: Flight (strategy, 2026-12-17)

Patrick liked Generations' idea of the world transforming as you play. Research: `ARCADE-MECHANICS.md` covers the first principles and the mechanics; `ARCADE-ADS.md` covers ads and sponsorship.

**The game.** One continuous flight that changes around you mid-run:
- **Seam:** a moving edge sweeps across the screen, and past it is already the next world.
- **Metamorph:** at each seam the hero changes form, and the tap handles differently.
- **Era Lens:** a world can be drawn in an older graphics era, from four-colour 8-bit up to lit HD. (Until 2026-12-22 this ran the length of a run; see Endless.)

The prototypes stop being rival concepts and become content. Generations becomes the jetpack world, Lumen the deep, Burner the sky and Folded the paper world. Pulse's sequencer becomes the music engine.

**Why this, from first principles.** Flappy Bird spread on three things, and all three stay fixed: deaths you own, instant retry and a tiny, absolute score. What it lacked, and today's hits have, is a reason for run 50 to differ from run 5 and a reason to come back tomorrow:
- curiosity: the next world is visible ahead
- mastery that renews: each form has to be re-learned
- ritual: a daily route that ends
- comparison: a shared seed and a share line

Anything variable-ratio, paid, expiring or streak-based is out (see the house rule in ARCADE-MECHANICS). Seam and Metamorph are also the answer to Apple's guideline 4.3: within 30 seconds it plays unlike a clone.

Money comes later and stays out of the way: nothing sold inside a run, nothing sold after a crash. The plumbing for sponsored scenery is built now because it's cheap.

### Endless (Patrick, 2026-12-22)

"Kept transforming endlessly instead of limiting to 5 worlds": hundreds of worlds, each with its own character, at high fidelity. This replaces the three-worlds-then-cycle plan. The five prototypes become the first five worlds and the source of the movement rigs.

**How it never ends**
- A world lasts 10 gaps plus a two-gap breather. At today's speeds that is about 16 s on desktop and 29 s on a phone.
- 200 worlds is about 55-100 minutes of unbroken flight with no repeats. After that, worlds return with different light, weather, palette and hero.
- **Every retry starts in the next world.** Most runs end inside the first world or two, so without this almost nobody would see world 3. The score goes back to zero; the journey doesn't. The next world is always shown before you fly, so this is not a random reward. `&stay=1` retries the same world, to compare in playtests.
- The order is shuffled once per player from a seed, with no repeats until all are seen. Daily Route uses one shared order and still ends, which keeps the stopping cue.

**A world is data, not code**
- One world sheet: place, art tradition, light, palette, one signature thing that moves, hero, movement rig, obstacle family, instrument set, context tags.
- One art pack: 5-6 painted layers with depth, one hero mesh.
- Budget: 1 MB and at most 2 files per world. CrazyGames caps a game at 250 MB and 1,500 files, so 200 worlds fit. The first load stays under 20 MB, its limit for mobile homepage placement.
- The next world loads during the current one. If it isn't ready, the seam waits for the next breather.
- Past about 20 worlds, art moves out of the site repo to Cloudflare R2.

**Heroes: hundreds of characters, about six rigs.** A rig is a movement family: thrust (jetpack), pulse (jellyfish), late lift (balloon), glide (paper plane), plus two new ones. Each hero is a new character on a known rig, so skill carries over and nobody relearns the controls 200 times.

**Originality rule**
- Borrow qualities (light, shape, palette, material, mood), never a specific game's look, characters or places.
- Every sheet mixes at least three sources, one of them from outside games (a real place, a craft, a painting tradition).
- No game titles in prompts, and no game's concept art as an input image.
- Name-that-game check: if someone who plays a lot names one game on sight, the world is reworked.
- Real games' worlds come in as Guest Worlds, with the studio's permission and its own art.

**Every world has one law, one sign and sometimes one twist.** See `WORLDS.md`, drawn from Patrick's list of games and his log entry "Look beyond looking good".

**The trap is sameness.** Hundreds of generated worlds blur together unless each has one thing you'd describe to a friend. No sheet is approved without its signature moving thing. Curate; don't generate every combination.

**Cost.** About $1 of fal per world at the December list prices, with rerolls (images about $0.45, hero mesh about $0.20, sound about $0.10, the rest slack), so about $200 for 200. The real cost is Patrick's review time: at 10 minutes a world, 200 worlds is 33 hours. So ship in batches and let the library grow.

**Astra** (OpenAI's GPT-6.3 Astra, released 2026-12-11). Its demos are 3D scenes built in code and Blender. One playable browser demo was reported at 28 MB for a single level, so a world built that way can't simply be repeated 200 times inside the budget. Try it on one world in the slice, from the same sheet, and compare look, size and phone frame rate. OpenAI's own write-up uses the order we want: approve concept images first, then build to match them.

### Iteration 2: the endless slice

Goal: answer two questions. Does a mid-flight change still feel fair? Can the pipeline make a gorgeous, distinct world again and again?

1. **Deterministic core.** Fixed 120 Hz simulation, separate from rendering, seeded RNG. A run is its seed plus tap ticks and replays exactly. The playfield is in height units; lookahead is capped so wide screens gain nothing.
2. **World stream.** Loads world sheets, runs seams, preloads one ahead, frees the one behind. Rules: seams only in breathers, collision shapes never change mid-crossing, physics blend over three gaps, tap-to-crash 1.7 s ± 0.2 on every rig.
3. **Renderer.** Three.js on WebGL2, loaded only on takeover. Painted layers sit at real depths and are lit in real time; the hero is a lit 3D mesh, which avoids AI's frame-to-frame character drift. This replaces the no-library Canvas compositor, because worlds are now art packs rather than drawing code.
4. **Era Lens** becomes a look some worlds use (a pixel world, a pre-rendered world), not the spine of a run. High fidelity starts in the first second.
5. **Six worlds.** Three finished to the target quality in clearly different styles, three code-drawn from the prototypes so the stream has length. One of the finished three is the Astra trial if Patrick wants it.
6. **Music.** One sequencer with shared instrument sets, crossfaded on the beat at the seam.
7. **Autopilot by search**, using the deterministic simulation.
8. **Plumbing:** host adapter with a capability map per build, context tags, a `SponsorSlot` with only the House provider, and a test that sponsors on and off give identical replay hashes.
9. **Playtest readout.** `&debug=1` shows deaths per gap, locally. Pass bar: deaths at seams are no higher than anywhere else.

Behind `?arcade=flight`. The prototypes and the default arcade are untouched. Steps 1, 2 and 7-9 need no art; the finished worlds need fal credits.

### Round 3: a reason to go again (Patrick, 2026-12-23)

*Scoring, goals and what a break is for were replaced in round 4, below.*

**His notes on the slice.** The one-bit button world is his favourite, but not the money theme. The moth fits its movement best. The fun fades the more he plays: tension and release, but "no rewarding feedback loop" and "no reason to keep playing". He pointed at Raph Koster's *A Theory of Fun*.

**Why it faded.** Koster's argument is that fun is the mind learning a pattern, and it stops once the pattern is learned. The slice had one pattern in eight costumes: get through the gap. There was one way to succeed at each gap, nothing to decide between gaps, and a crash moved you on, so you never got to learn a world.

**The loop now: catch, carry, break.**
- Pieces hang along the course, the best of them close to a wall. What you catch trails behind you. Eight make a wall's worth, up to five walls.
- Hold the button to let go: you fly straight and break the walls you meet, worth 1, 4, 9, 16 and 25. A break ends in open space, never in front of a wall.
- Crash and what you carried is gone. So there's always a choice: spend it, or carry more.
- Every reward is earned and the same every time. Nothing is drawn by chance. (Chance has been allowed since later that day: see the house rule in `ARCADE-MECHANICS.md`.)

**Each world gets its own rule of play**, so a new world is something to learn, not a new coat. Loom: lamps pull the moth. Notions: the button can land, bounce and roll. The other six have none yet.

**You stay in a world until you cross it.** Crossing is what opens the next one. Three goals a world, kept: cross it, break five walls at once, catch 30 in a row.

**Measured with simulated players** (`tools/flight-tune.mjs`, 24 runs each; a guide, not proof of fun). A good player's median score in Notions is 24 never spending, 26 spending at once, 94 saving for three walls, 164 saving for five. In a world with no rule of its own, saving for five shortens the run by half. A first-time player still crashes at about 8-10 seconds in every world.

**Order from here:** play until it's worth coming back to, then the fidelity push (fal, lighting, animation), then distribution.

### Round 4: what carrying and breaking are for (Patrick, 2026-12-23)

**His answers to round 3.** Holding on never felt rewarded, so he didn't. Breaking walls "feels nice", could be better, and "doesn't seem to benefit me or the game in any way". One more go: "more so than last time, sure".

**The fault.** Carrying paid only when you stopped, and breaking paid only in points. Neither changed anything.

**Now each has its own job.**
- **Carrying is for score.** Every eight pieces is one more on a multiplier that applies to every gap, up to ×6. And it shows: a window onto the world's next colours opens round the hero and grows with every piece. Letting go floods the screen with it.
- **Breaking is for getting through.** A world's course is the same every try, and a wall you break stays broken. Where it stood hang eight pieces, what it cost. So each run starts richer and reaches further. Holding also races you through what you've already cleared, for nothing.
- A strip under the score shows the ten walls, which are down, where you are, and the next world at the end.
- The three goals a world are gone. The walls are the goal.

**Measured** (`tools/flight-tune.mjs`: simulated players retrying the first world until they cross it, 10 each; a guide, not proof of fun).

| Player, world | Never breaks | Breaks as soon as it can | Saves for three |
|---|---|---|---|
| First go, Loom | 40% cross within 25 tries | 3 tries, 47 s | 9 tries, 81 s |
| First go, Notions | 3 tries, 33 s | 2 tries, 27 s | 3 tries, 28 s |
| Improving, Loom | 5 tries, best score 30 | 3 tries, best 17 | 2 tries, best 40 |
| Good, Notions | 1 try, best 40 | 1 try, best 17 | 1 try, best 42 (saving for five: 58) |

Ten worlds in, a first-time player who breaks early needs 5 tries at Loom and 3 at Notions (6 players each).

### After the slice

- **Iteration 3:** Daily Route and the share line, Fork, Relay, the "Next worlds" board (below), and the library to about 25 worlds. This is the version to launch on the site.
- **Parked (2026-12-23) until the game is worth coming back to.** **Vote by flying (2026-12-22).** Flight builds its own audience; Pressing Pause is a separate operation, so its signup and The Edition are out. Instead, once a lap you cross a world that is still a sketch. Its last wall has two openings, each leading to a different unbuilt world, and the one you fly through gets your vote. At the next natural stop (the Daily Route landing or the menu, never a crash) the card says "You voted for Undertow. Want to know when it opens?" with one email field. The most-voted world gets built next, and its opening is a real reason to write to people.
- **Iteration 4:** Postcard, a name, its own repo and address, batches toward 100 and then 200 worlds, the first Guest World swaps.
- **Then portals.** CrazyGames first. Poki's standard deal asks for exclusivity on the open web, five years by default, which would take the game off this site; pass unless they offer a one-time non-exclusive licence.

### Decide before it leaves the site (not now)

- **Name:** original and trademark-searched, with no "Flappy" and no "Journey".
- **Repo:** this one is public, so the game can be cloned. When it graduates, it moves to its own repo and the site embeds the build.
- **Audience:** if kids are a target, keep the no-data design, and have kid builds compile links and sponsors out.
- **Licences:** a ledger for every asset (file, model, licence, prompt, seed), commercial-licence models only.

### Build brief (fresh session)

1. Read `CLAUDE.md`, HANDOFF sections 6 and 8, this file from "Direction: Flight" down, ARCADE-MECHANICS sections 2-3, and ARCADE-ADS section 5.
2. Work on `redesign/signal`. Back up `signal.html`, then add `flight` to the loader's allow-list (`ARC`, about line 1460). The entry is `public/arcade/flight.js`, with modules in `public/arcade/flight/` and worlds in `public/arcade/flight/worlds/<name>/`.
3. Build steps 1, 2 and 7-9 first with code-drawn worlds, and let Patrick feel the seam and the retry-into-the-next-world rule. Then the three finished worlds: sheet, concept images, Patrick picks, layers and hero.
4. Check at 60, 120 and 144 Hz, at 390×664 with touch and at 1440×900, with no page errors. The same seed and taps must give the same replay hash at every refresh rate.
5. Commit and push, log it in HANDOFF section 8 with its undo, and send Patrick the link.
