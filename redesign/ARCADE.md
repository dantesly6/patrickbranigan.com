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
