# What makes it fun: Koster taken apart, and ten small loops

2026-12-23. Marks: **[K]** Koster's own words or slides, read. **[P]** publisher preview. **[S]** someone else's account. **[M]** my memory, unchecked.

## 1. What we could and couldn't read

Not the whole book. I read its prologue, Chapters 1 and 5, and Koster's talks and essays from 2003 to 2025. The publisher's pages were blocked, so [P] means chapter openings seen only in search results. Chapters 6 and 12 are thinnest. "Checks" below are small simulations I ran outside the repo, not playtests.

## 2. The book, taken apart

- **Prologue.** Is making games worthwhile? He told his grandfather yes; the book is his evidence [K]. *For us:* know what an hour of play gives someone.
- **1. Why Write This Book?** His children dropped tic-tac-toe once they saw its pattern; he quit a typing game that ran out of tricks [K]. *For us:* boredom means the lesson ended.
- **2. How the Brain Works.** Brains hunt for patterns, chunk them, then stop noticing them. What we can't parse is noise, and we leave [K, 2003]. *For us:* stay between "got it" and "no idea".
- **3. What Games Are.** Games are low-stakes puzzles, simplified so patterns are easy to absorb. Being limited, they end in boredom [S]. Borrowing physics or people adds richer rules [K]. *For us:* flight is a good loan.
- **4. What Games Teach Us.** Mostly old survival skills: odds, territory, aim, timing [S]. *For us:* "tap on time" alone is thin.
- **5. What Games Aren't.** Players learn to see past story and art. Fun is mastering a problem in the mind; delight is real but brief [K]. *For us:* a new world is delight. A new rule is fun.
- **6. Different Fun for Different Folks.** Different strengths suit different puzzles. It leans on types of intelligence and average gender differences [S]; he now prefers personality traits [K, 2012]. *For us:* let careful and bold players both win.
- **7. The Problem with Learning.** Learning is work, so players look for the shortest path [P]. That makes play predictable, and so boring [K, 2003]. *For us:* find the lazy best plan, and make it stop working.
- **8. The Problem with People.** The dream is endless fresh challenges, but loopholes usually make games easier [P]. People supply varied puzzles, so rivalry lasts [K, 2003]. *For us:* get variety from an opponent, or the player's own past.
- **9. Games in Context.** Game design is becoming a discipline [P]. Rules are part of the experience, as steps are of a dance [K, 2005]. *For us:* test the rules alone, then the whole.
- **10. The Ethics of Entertainment.** Nobody meets a game as pure rules [P]. Critics see the dressing, players the power-up; designers answer for both [K, 2003]. *For us:* no slot-machine dressing, even over honest rules.
- **11. Where Games Should Go.** From showing the human condition to giving insight into it [P], through the rules [S]. *For us:* let the rule carry the feeling.
- **12. Taking Their Rightful Place.** Games belong beside other arts [M]. Art is a puzzle with more than one right answer [K, 2003]. *For us:* avoid one right way to fly.
- **Epilogue: Fun Matters, Grandpa.** Fun matters because learning does [S, M]. I haven't read the second edition's afterword.

## 3. Where it's weak or incomplete

**Opinion**
- Montfort: it asserts more than it argues, and its claim that formal systems are limited fails on chess [S].
- Bogost: why redefine "fun" at all? [S] Koster left out delight, bodily thrills and company on purpose [K].
- Lazzaro watched 30 players and named four pleasures: challenge, curiosity, changed mood, people. Useful, not statistical.

**Evidence**
- **Learning:** people pick tasks partly by how fast they're improving (Ten 2021), which supports Koster.
- **Doing better than expected** may explain fun more widely than "right difficulty" (Deterding 2022, theory).
- **Flow:** matching challenge to skill has a moderate link to flow, weaker to motivation (Fong 2015). Koster says flow isn't fun [K].
- **Self-determination:** feeling able, free and connected predicts enjoyment (Ryan 2006). Expected prizes lowered motivation; praise raised it (Deci 1999, 128 studies).
- **Failure:** players rated a game higher when losing felt like their own mistake (Juul 2009, one small game).

**Chance, near misses, anticipation**
- In monkeys, dopamine built up before an uncertain reward, most at even odds (Fiorillo 2003).
- People worked harder for an uncertain prize than a sure, better one, but only when focused on the doing (Shen 2015).
- Near misses are disputed. They raised the urge to play, given control (Clark 2009), or did nothing (Pisklak 2020). In Candy Crush they brought most frustration *and* most urge (Larche 2017). Wanting isn't enjoying.
- Loot-box spending tracks problem gambling; cause unclear (Zendle 2018).
- Koster: variable feedback keeps interest, but "you're playing with fire here" [K]. Gambling pretends there's a pattern to learn [K]. A random find is better when players can work out why it's there [K, 2025].

**So chance stops being fun** when signs mean nothing, skill can't shift the odds, or the reveal outshines the play.

## 4. First principles

The thresholds are my guesses.

1. **Fun is guessing better than last time.** *Test:* ask "what happens next?" at minutes 1 and 10. Answers should improve, never to perfect.
2. **The press repeats; the situation mustn't.** *Test:* log height, speed and threat at each press. New mixes should still appear after 100 flights.
3. **A reward should change the next problem.** *Test:* hide the score. Does a catch still change what you do?
4. **No lazy plan wins.** *Test:* a bot that reads the situation beats the best fixed plan by a fifth.
5. **Every few seconds, two good answers.** *Test:* two good players on one seed often differ.
6. **Chance gives an honest, inexact sign first.** *Test:* a bot that reads signs beats one that doesn't.
7. **Chance picks the prize, never survival.** *Test:* the autopilot can cross under every draw.
8. **A crash teaches something you can name.** *Test:* players say why within two seconds.
9. **Progress mustn't use up the game.** *Test:* try 50 has as many live choices as try 5.
10. **It's fun as grey boxes.** *Test:* no art, no sound, ten minutes. Do they press again?

## 5. Our game against them

**Passes 8,** and 7 by having no chance in it. Retry is instant, crashes are yours, and the brave line by a wall is a real choice. 1 and 10 need people to test.

**Fails:**
- **3 and 5.** Carrying adds a number, and stops at ×6 after 40 pieces, about six gaps if you catch them all. Then holding more means nothing.
- **4.** A simulated first-timer in Loom crosses in 3 tries by breaking at once, 9 by saving. Score rewards saving, and score buys nothing.
- **9.** A broken wall is a problem deleted.
- **2.** The course is the same every try, and six of eight worlds have no rule of their own.

**What fades next:** opening new worlds. Simulated first-timers who broke walls crossed our two measured worlds in 27 to 81 seconds. At that rate, eight worlds last 4 to 11 minutes. Then it's new paint, and Koster calls needing content to bring players back "a design failure" [K].

**Plainly:** keep the flying. Replace carry-and-break; don't extend it.

## 6. Ten small loops

"At first" is the first ten seconds. "Close to" is from memory and a light search. Loops marked ~ use chance: an honest but inexact sign comes first, and your flying shifts the odds, so it's neither solved nor shrugged off as luck.

**1. Windup.** Each tap flaps *and* moves every wall ahead one step. *Learn:* arriving on the right count. *Choice:* one tap more, or fewer. *Tenth hour:* your taps make the course, so flights rarely match. *At first:* the world ticks when you touch it. *Fails if* it's just fiddly. *Close to:* Superhot. *Where:* Escapement, then perhaps the core.

**2. On the Line ~.** Something bites your thread. Hold to reel; let go before it snaps. *Learn:* the tug and the fray. *Choice:* reel, or flap. *Tenth hour:* each catch bends your flight its own way. *At first:* a tug. What is it? *Fails if* one safe rhythm lands everything. *Close to:* fishing games. *Where:* the core.

**3. Magpie ~.** A magpie hides shinies where you *haven't* been flying. Tap flaps. *Learn:* your own habits. *Choice:* go where it's likely, or set up a later one. *Tenth hour:* you bluff. *At first:* a bird is watching you. *Fails if* one trick beats it. *Close to:* Shannon's mind-reading machine. *Where:* a rule for one world.

**4. Hush ~.** Taps are noise; shy creatures follow quiet flyers. *Learn:* the fewest taps that keep you up. *Choice:* fall quietly, or tap and be safe. *Sign:* ears lift before it bolts, sooner in some than others. *Tenth hour:* they startle each other. *At first:* something small follows you. *Fails if* fewest taps is always best. *Where:* Draft.

**5. Thunderhead ~.** Hold to gather static as you fall; let go to throw it at prizes. Lightning may take the static, not you. *Learn:* the crackle. *Choice:* one more beat? *Sign:* crackle quickens, unevenly, as a strike nears. *Tenth hour:* bolts jump between close walls. *At first:* hair rises, then a crack. *Fails if* one charge is always best. *Close to:* the dice game Pig. *Where:* a storm world.

**6. Low Water ~.** The sea draws back before a big wave, baring finds. Hold dives. Each find you take hurries the next wave. *Learn:* how waves come in sets. *Choice:* dive now, or wait for more. *Sign:* recent waves hint at the next. *Tenth hour:* two swells overlap. *At first:* the sea pulls away and something glints. *Fails if* waiting is dull. *Where:* Trench.

**7. Strings.** Your last four flights hang as strings. Tap flaps; crossing several at once plucks a chord. *Learn:* the shape of your own flying. *Choice:* safe line, or a swing across the bunch. *Tenth hour:* each flight strings the next puzzle. *At first:* the air rings. *Fails if* chords come by accident. They did: in a copy of our physics, careless flying rang as many as a crude aiming bot. *Close to:* racing ghosts. *Where:* a toy inside Loom, not a score.

**8. Sower.** Hold drops a seed. Next try it's a plant with a prize, taking a little room. *Learn:* what future you can handle. *Choice:* plant here, or somewhere easier? *Tenth hour:* you fly a garden you grew. *At first:* it sprouts as you pass. *Fails if* everyone plants in easy spots. *Where:* a different game.

**9. Bellows.** Hold breathes in and you swell; let go and you shoot up, small again. *Learn:* size against gap. *Choice:* big catches more, small fits. *Tenth hour:* each pair of gaps wants a different breath. *At first:* swell, whoosh. *Fails if* one breath suits all. *Where:* Kiln.

**10. Echo.** Each tap lights the dark for a moment. Wall edges always glow. *Learn:* remembering what you saw. *Choice:* tap to see, or glide blind. *Tenth hour:* some finds flee light, others seek it. *At first:* one tap shows a huge room. *Fails if* extra taps are free. *Close to:* Dark Echo. *Where:* Trench.

## 7. Pick three

Build each alone, in grey boxes.

### First: Windup

**Why.** Fewest parts, and the clearest sign that learning pays. In a copy of our physics, a fairly good simulated player crossed 8 of 30 courses counting taps, and none ignoring them.

- **State:** `n`, taps so far in this world. Each gap already has a `phase`, 0 to 3. Its centre is `gy + 70 × [0, 1, 0, -1][(n + phase) & 3]`, sliding over 16 ticks, and collision follows it.
- **Press:** flap, and `n` goes up one. **Hold:** nothing.
- **Score:** 1 a gap. Each gap's bell is out on one of its four steps; pass then for 3. A dial shows the step.
- **Teaches itself:** nothing moves until you tap. The first three gaps move half as far.
- **Against it:** it's hard. The clumsiest player cleared 2 gaps, not 5. The autopilot crossed 24 of 30, against 30 with still walls, so some courses may be unfair.
- **Cheapest test:** search every course for a way through. Then ask five people "which way will that wall go?" at minutes 1 and 10. No better means no loop.

### Second: On the Line

**Why.** It answers "holding on never felt rewarded": you hold something alive, and it changes how you fly.

- **State:** `kind, limit, strain, left, until`, and `bait` (0 to 3).
- **Press:** flap. **Hold** past 20 ticks: reel, still falling. A second of reeling takes 260 off `left` and adds 40 to `strain`. A second without adds 20 and takes off 60.
- **A bite:** `left` starts at 900 (minnow 400). Land it within 960 ticks. If `strain` reaches `limit` it snaps, and only the catch is lost.
- **Chance:** when nothing's on, a gap has a 25% chance of a ripple, equally likely high, middle or low. Touch it for a bite. Odds in 100:

| Ripple | Minnow | Kite, pulls up | Stone, pulls down | Old One, swaps |
|---|---|---|---|---|
| High | 45 | 45 | 8 | 2 |
| Middle | 75 | 12 | 11 | 2 |
| Low | 45 | 8 | 43 | 4 |

- **Your influence:** which ripples you take, how you reel, and bait. Each landing in a row moves 4 points from Minnow to Old One, up to 12; a snap resets it.
- **Hidden limit:** 25 to 150, all equally likely. **Sign:** above 70% of it, a fibre may pop every 6 ticks, the chance climbing from 0 to 80%.
- **Seed:** each gap gets its own `rng(Math.imul(runSeed, 0x9E3779B1) ^ Math.imul(gap + 1, 0x85EBCA6B))`, never the course's. Draw in order: ripple, height, kind, limit, then one number every 6 ticks. Same seed and presses, same catch.
- **Pull:** 200 units/s². Under a steady pull the autopilot crossed 12 of 12 courses in all six rigs. Swapping is untested.
- **Score:** 1 a gap; landings pay 1, 3, 3, 12, kept even if you crash.
- **Teaches itself:** the first ripple is in your path, a minnow on strong thread.
- **Against it:** my first version failed: a fixed stopping point beat reading the thread. Retuned, reading lands 74%, the best fixed rule 61%, always reeling 55%, in a model with no walls.
- **Cheapest test:** those three bots in the real physics. If a fixed rule comes within a tenth of the reader, drop it. Then people call "hold" or "snap". If calls don't improve, it's a slot machine with a fish on it.

### Third: Magpie

**Why.** A cheap opponent. Every habit stops paying.

- **State:** your last four lanes: high, middle or low third of the opening. **Press:** flap. **Hold:** nothing.
- **Chance:** as you pass a gap, the magpie picks a lane in the next. A lane's weight is `1 / (1 + times used)²`. After four low passes: 2% low, 49% each for the others. Half the gaps have one lane with no perch, shown early. A quarter of shinies pay 4, the rest 1.
- **Seed:** as above, with different constants. Your lanes decide what the draw means.
- **Sign:** it glances at its lane. The shiny shows 120 units ahead, 0.4 seconds.
- **Score:** 1 a gap, plus the shiny. **Teaches itself:** fly low a few times and it goes high.
- **Against it:** it fails principle 4. Without the flying, "always take your least-used lane" wins 59% of the value, perfect planning 66%, random 42%. It suits one world, not the core.
- **Cheapest test:** tell five people that trick. Bored in ten minutes? Drop it.

## 8. Sources

**Koster, read:** [excerpt](https://www.theoryoffun.com/excerpt.shtml) · [Chapter 5](https://www.gamedeveloper.com/design/book-excerpt-a-theory-of-game-design---what-games-aren-t) · [2003 slides](https://www.raphkoster.com/wp-content/uploads/2026/07/Austin-Game-Conference-2003-Keynote-Theory-of-Fun.pdf) · [2005 slides](https://www.raphkoster.com/wp-content/uploads/2026/07/A-Grammar-of-Gameplay.pdf) · [2012 slides](https://www.raphkoster.com/wp-content/uploads/2026/07/Theory-of-Fun-10-Years-Later.pdf) · [Atomic Theory](https://www.raphkoster.com/2012/01/24/an-atomic-theory-of-fun-game-design/) ("fire") · [Good Design, Bad Design](https://www.raphkoster.com/wp-content/uploads/2026/07/Koster_Raph_Good-Design-Bad.pdf) ("failure") · [Social games vs gambling](https://www.raphkoster.com/2013/07/03/social-games-vs-gambling/) · [Game design is simple, actually](https://www.raphkoster.com/2025/11/03/game-design-is-simple-actually/) · [2005 thread](https://grandtextauto.soe.ucsc.edu/2005/01/04/a-theory-of-fun/) (also Bogost)

**About the book:** [publisher](https://www.oreilly.com/library/view/theory-of-fun/9781449363208/) (search results only) · [Montfort](https://grandtextauto.soe.ucsc.edu/2005/01/25/a-theory-of-fun-reviewed/) · [Short](https://emshort.blog/how-to-play/writing-if/books-and-other-resources/a-theory-of-fun-for-game-design/) · [Shortform](https://www.shortform.com/summary/a-theory-of-fun-for-game-design-summary-raph-koster) (preview)

**Research, abstract or more:** [Ten](https://pmc.ncbi.nlm.nih.gov/articles/PMC8514490/) · [Deterding](https://pmc.ncbi.nlm.nih.gov/articles/PMC9363017/) · [Deci](https://pubmed.ncbi.nlm.nih.gov/10589297/) · [Juul](https://www.jesperjuul.net/text/fearoffailing/) · [Lazzaro](https://killscreen.com/content/files/xeodesign_whyweplaygames.pdf) · [Fiorillo](https://pubmed.ncbi.nlm.nih.gov/12649484/) · [Clark](https://pmc.ncbi.nlm.nih.gov/articles/PMC2658737/) · [Pisklak](https://pubmed.ncbi.nlm.nih.gov/31522339/) · [Larche](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5445157/) · [Zendle](https://pmc.ncbi.nlm.nih.gov/articles/PMC6248934/)

**Through search only:** [Ryan](https://doi.org/10.1007/s11031-006-9051-8) · [Fong](https://www.instituteofcoaching.org/resources/challenge%E2%80%93skill-balance-and-antecedents-flow-meta-analytic-investigation) · [Shen](https://econpapers.repec.org/RePEc:oup:jconrs:doi:10.1086/679418)
