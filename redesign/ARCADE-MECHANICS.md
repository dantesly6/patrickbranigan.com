# Arcade mechanics: one flight, many worlds

## 1. First principles

### Why Flappy Bird spread (2013-14)

1. **Sub-second retry.** No menu, load or penalty: dozens of attempts a minute, fast learning.
2. **Deaths you own.** One verb, fixed gravity, even spacing. Every crash was visibly your fault, so players said "again".
3. **A tiny, absolute score.** One more gap felt like progress, and "I got 14" needed no context. Medals gave interim targets.
4. **Failure as the joke.** Screenshots of a 2, rage videos and dares made the difficulty the content.
5. **Same-room comparison.** Same game, same scale; handing over the phone settled it.
6. **Chart loop.** Word of mouth lifted it up the charts, which brought more installs.

### What holds players today

| Game | 2025-26 position | Hook |
|---|---|---|
| Block Blast | Most downloaded of 2025 (~356m); top three H1 2026 | Instant start, no lives, combo bursts, a best to beat |
| Honor of Kings | Top grossing, 2025 and H1 2026 | Friends, ranked seasons, skins as identity |
| Royal Match, Candy Crush | Royal Match ~$1.9bn in 2025 | Visible level ladder; also lives and paid "+5 moves" |
| Last War, Whiteout Survival | Lead 4X strategy | Alliance duty, timers sold as speed-ups |
| Monopoly GO | Breakout of 2023-24 | Dice-roll loop, random sticker packs |
| Wordle / NYT Games | The ritual reference | One shared daily puzzle, spoiler-free share grid |

### The drivers, sorted

| Keep | Our form |
|---|---|
| Mastery | Deterministic physics, deaths you own, instant retry |
| Curiosity | The next world is visible ahead, reached by skill |
| Ritual | One shared daily route that ends |
| Social comparison | Same seed, a share line, co-play at home |
| Self-expression | Route choice; your run as a picture and a tune |

| Excluded | Seen as | Why it's out |
|---|---|---|
| Variable-ratio rewards | Loot boxes, gacha, dice, wheels, random packs | Slot-machine schedule; reward cut loose from skill |
| Pay-to-continue | Revive for coins or an ad, "+5 moves" | Sells relief at peak frustration |
| Energy and lives | Wait or pay to play | Rations fun to sell refills |
| Loss-aversion streaks | Streak counters, paid freezes | Turns play into debt |
| Fake scarcity | Countdown offers, limited events | Urgency that exists only to sell |
| Social obligation | Alliance duty, gift-begging | Guilt as retention |

House rule (as first written): every reward is deterministic, earned by play, never sold, never expiring.

**Changed by Patrick, 2026-12-23: chance is allowed, as long as it's part of the world and never feels like a slot machine.** Rare events, uncertain finds, push-your-luck and surprise payoffs are all open. So the first row of the table above no longer rules out variable rewards in play. Still out: chance that costs real money, and wheels, packs and boxes to open. Crashes stay the player's own fault: chance can change what you might win, not whether a gap is fair.

## 2. Mechanics

Spine: a run is one continuous journey. Four prototypes become worlds (Generations' jetpack, Lumen's deep, Burner's sky, Folded's paper), Pulse becomes the music, and eras become a lens over every world.

**1. Seam** · M · *The next world arrives as a moving edge you fly across, not a cut.*
- **Button:** unchanged. A vertical seam drifts in through a two-gap breather, and past it is already the next world. Palette, hero, music and physics blend as you cross. No flash, no banner.
- **Driver:** curiosity, because you see the next world coming. **Not gambling:** seams fall at fixed distances or by the day's seed.
- **Risk:** a crash mid-seam feels cheap, so seams sit only in breathers and collision shapes never change mid-cross.
- **Distribution:** the split frame (8-bit sea left, lit HD right) is a screenshot no clone has.

**2. Metamorph** · M · *The hero changes form at each seam, and the tap changes meaning with it.*
- **Button:** a tap always lifts, with different physics per form. The jetpack is the baseline. The jellyfish pulses against heavy drag. The balloon's lift arrives late, so you tap early. The paper plane pitches up, then glides. Values blend over three gaps, and tap-to-crash stays near 1.7 s.
- **Driver:** mastery, since each world is a short re-learn. **Not gambling:** fixed rules, felt before they matter.
- **Risk:** a control change feels like betrayal. Blend, never snap, and show a one-line hint on first visit.
- **Distribution:** the strongest answer to guideline 4.3: within 30 seconds it plays unlike any clone.

**3. Era Lens** · M · *Eras become a lens over any world: the deep in four-colour 8-bit, dithered 16-bit, pre-rendered 32-bit, lit HD.*
- **Button:** unchanged. Worlds draw offscreen; the era sets pixel scale (8→1), palette depth (4→full) and lighting. Numbers blend, so the world sharpens continuously.
- **Driver:** curiosity, plus recognition across generations: the parent knows 8-bit, the kid knows HD. **Not gambling:** only distance moves the era.
- **Risk:** chunky eras blur the gaps, so gaps keep a contrast floor.
- **Distribution:** four worlds × four eras gives 16 looks from one art pass.

**4. Fork** · M · *At some seams the gap splits: fly high into one world, low into another.*
- **Button:** no new input. Your altitude is the choice, and each branch shows its world through the opening.
- **Driver:** self-expression and curiosity. **Not gambling:** both outcomes are visible and chosen.
- **Risk:** deciding at speed kills. Forks follow breathers, both branches are wide, and neither is harder.
- **Distribution:** friends' share lines differ by route, which starts conversation.

**5. Daily Route** · M · *One shared, finite journey a day: the same seed, worlds, eras and forks for everyone, ending ~40 gaps out.*
- **Button:** the core, seeded. Practise freely, then tap **Post** to make a run your day's mark. Reach the end and you land, and the game says you're done.
- **Driver:** ritual and comparison. **Not gambling:** there's no reward for showing up and no loss for missing.
- **Why ours differs:** it ends, giving parents a stopping cue; it forks, so results differ; no streak: missed days stay blank (never red), and past routes stay playable.
- **Risk:** posting carries pressure, so it's opt-in, after practice, and a postmark, not a grade.
- **Distribution:** a spoiler-free share line (one coloured block per world reached, plus route and distance). That's Wordle's mechanism on a reflex game.

**6. Postcard** · S · *A run can end as a picture: the worlds you crossed in one panorama, your trail through it, a stamp where you fell.*
- **Button:** Share on the end card; a tap still retries instantly. **Driver:** self-expression. **Not gambling:** a record, not a reward.
- **Risk:** it could slow the retry, so it never auto-shows. **Distribution:** every image is unique and unmistakably this game.

**7. Flight Song** · M · *Your taps play the melody in the world's scale and instrument, and gates arrive on the beat.*
- **Button:** tap timing is note timing, quantised so every run sounds musical. On-beat taps add harmony.
- **Driver:** self-expression, and mastery you can hear. **Not gambling:** the sound follows input.
- **Risk:** noise in a shared room, so mute goes on the ready card. **Distribution:** a sonic identity, another answer to 4.3.

**8. Ghost Link** · M · *A link carries the seed and your taps, and whoever opens it flies beside your ghost.*
- **Button:** unchanged; the ghost is translucent and can be hidden. **Driver:** one-to-one comparison.
- **Not gambling:** it's a dare between people who know each other, with no stranger ladder. **Risk:** distraction.
- **Distribution:** multiplayer with no server or accounts, built for group chats and portals.

**9. Relay** · S · *Pass-the-phone family mode: one player crashes, the next takes the button, and the journey continues.*
- **Button:** the same. A hand-off card names the next flier; each player sets a gap width (wide for a six-year-old).
- **Driver:** co-op and ritual. **Not gambling:** a team distance with no stakes. **Risk:** waiting, but crashes keep turns short.
- **Distribution:** the Pressing Pause story: parent and child playing together.

**10. Atlas & Warp** · S · *A map of every world × era you've reached. Practice can start from any of them.*
- **Button:** tap a cell. **Driver:** curiosity and rehearsal. **Not gambling:** cells are reached, never sold, never expire. Warp runs post no best.
- **Risk:** checklist feel, so no percentages or badges. **Distribution:** weeks-long retention, and kids see late worlds.

**11. Field Guide** · M · *Each world hides two or three fixed sightings (a whale in the deep); fly near one to sketch it into a guide.*
- **Button:** proximity. **Driver:** curiosity. **Not gambling:** fixed places. **Risk:** flying turns into searching and rewards risky lines. **Distribution:** secrets fuel talk.

**12. The Edition** · S · *Each Pressing Pause issue reshapes the paper world: its headline becomes the letters you fly through.*
- **Button:** unchanged. The feed is read at load, with a built-in fallback for store builds. **Driver:** weekly ritual. **Not gambling:** scenery.
- **Risk:** some letterforms make unfair gaps, so a width floor applies. **Distribution:** game and newsletter feed each other.

**13. Mixtape** · L · *Compose a route and send it as a link.*
- **Button:** an editor outside the run. **Driver:** creation. **Not gambling:** authored. **Risk:** editing is work, not play. **Distribution:** player-made routes.

## 3. Ranking

| # | Mechanic | Why |
|---|---|---|
| 1 | Seam | The seed idea made real; everything rides on it |
| 2 | Metamorph | Biggest distinctness gain; prototypes become content |
| 3 | Era Lens | Keeps what Patrick loves in Generations; four times the looks |
| 4 | Fork | Run 50 differs from run 5 with no new input |
| 5 | Daily Route | Ritual and spread; ships with the share line, and the Postcard follows |

### One loop

- **Session (1-5 min).** Each run is a journey. Mastery pulls (this world's physics), curiosity pulls (the next world is visible), and Fork sends the next try elsewhere. Retry stays at 1.7 s.
- **Day (2 min).** Practise, Post, land or fall, share the line. The route ends, so stopping is clean.
- **Week.** Routes rotate through every world and era; Sunday's runs through all four worlds. Missing a day costs nothing. Relay and The Edition add a weekend family slot and a world on publishing day.

**Keep it reversible:** build behind `?arcade=journey`, prototypes as fallback. Start with a fixed-timestep, seeded simulation, so seed plus taps replays exactly (Daily Route fairness now, Ghost Link later).

### Next, defer, cut

- **Next (cheap, on-brand):** Relay, Postcard, The Edition.
- **Defer:** Ghost Link (until determinism is proven), Atlas & Warp, Flight Song.
- **Cut:** Mixtape, an editor before there's an audience. Field Guide, which turns flying into searching and asks kids to take risks for a checklist.

### Biggest design risk

**Readability under transformation.** Flappy's engine was deaths you own. When art, physics and hero change at once, a crash reads as the game's fault, and players quit instead of retrying. These stay fixed:
- collision shapes and the gap contrast floor
- seams and forks only in breathers
- physics blended over three gaps
- tap-to-crash at 1.7 s ± 0.2 in every form
- one axis changing per seam until playtests allow more

Track deaths per gap: a spike at seams means the seam is wrong. The second risk is spectacle fatigue, which Fork and Daily Route answer.

Chart sources: [PocketGamer.biz 2025 grossing](https://www.pocketgamer.biz/the-top-grossing-mobile-games-of-2025), [2025 downloads](https://www.pocketgamer.biz/the-most-downloaded-mobile-games-of-2025), [H1 2026](https://www.pocketgamer.biz/h1-2026-genre-analysis-strategy-stumbles-rpgs-fall-and-puzzle-revenue-ramps-up/); [MobileGamer.biz 2026 downloads](https://mobilegamer.biz/2026s-top-10-mobile-game-downloads-so-far-free-fire-max-block-blast-roblox-arrows-more/).
