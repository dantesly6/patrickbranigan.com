# Arcade ads: sponsorship that fits the flight

Rules carried from ARCADE-MECHANICS:
- Nothing interrupts a run or a retry.
- Nothing sponsored touches physics, collision, seed or reward.
- Sponsors are matched to the world and the day, never to the player.
- Every paid thing says so in words a seven-year-old can read.

## 1. Which mechanics carry ads

| Mechanic | Verdict | Why |
|---|---|---|
| Era Lens | Best carrier | Period signage is native to each era |
| Seam | Whole worlds only | A sponsor arrives as a world; nothing overlays the crossing |
| Daily Route | One sponsor a day | Shared and finite: a natural underwriting slot |
| Metamorph | Cosmetics only | Skins yes; physics and hitbox never |
| Postcard | Light, opt-in | The player picks the stamp; no logo by default |
| The Edition | Already a house ad | The newsletter is the sponsor |
| Fork | Harmed | A branded branch turns altitude into a persuasion choice |
| Relay | Untouched | Kids hold the phone; it's the Pressing Pause story |
| Flight Song, Ghost Link | Untouched | Jingles aimed at kids; dares between friends |

## 2. Formats

"Kids" means COPPA, Play Families, Apple Kids. ~ marks my estimates.

**1. Guest World** · Seam, Metamorph. A partner's world arrives through an ordinary seam in their art and music, on our collision rules; once per route, never on a fork. Players get new content and a discovery. Label: "Ad: guest world by X" on the ready card and Atlas cell. The partner made it, so "sponsored by" is too weak (FTC). Swaps are still material connections: "swap with X". Kids: fine for all-ages partners; no link in the run. Buyer: indie studios at launch, museums, publishers. Money: ~$1-5k per world-month at ~50k weekly players, plus the art pass. Below that, swap.

**2. Period Signage** · Era Lens. Billboards, blimps and marquees in the era's palette, far parallax only, static, never in the gap column. Mostly fiction and house; a paid sponsor gets one fixed board type. Period texture, like a 90s racer. Label: an "AD" corner on every paid board, so fiction and ads never blur. Kids: safe, contextual. Buyer: retro hardware, re-release publishers, indies. Money: ~$5-15 CPM direct; worth selling above ~200k impressions a month.

**3. Underwritten Route** · Daily Route. One sponsor takes a day: name on the ready card, one static landing-card line ("Sponsored by X. They make Y."), PBS-style. The share line stays clean. It's once, after you land. Label: "Sponsored by X" fits, since the sponsor funds the route but doesn't shape it. Kids: safe; no data, no link in kid builds. Buyer: family brands, indie launches, other newsletters. Money: posts × ~$20-40 CPM: ~$200-400 a day at 10k daily players, ~$40 at 2k.

**4. Guest Hero** · Metamorph. A partner's character as a form: same hitbox and physics, earned by reaching its world, kept forever, never sold or on a countdown. Label: "Ad: guest hero from X" in the form picker. Kids: risky (a playable character is an advergame), so site only and off in kid builds. Buyer: indie games, children's authors. Money: ~$1-3k a campaign at scale; swaps before that.

**5. Commemorative Stamp** · Postcard. A partner designs one stamp in a drawer of free ones; the player picks; the default is house. Collectible art. Label: "Sponsored stamp: X" in the perforation. Kids: safe; a static image. Buyer: artists, museums, charities. Money: ~$250-1k; better given free to causes Patrick backs.

**6. Edition Masthead** · The Edition (house). The paper world flies through the issue's headline; the landing card offers "Read this issue" and, on the site, "Subscribe". Label: "my newsletter". Kids: subscribe on the site only; app links behind a parental gate. Money: the best earner now. A subscriber is worth ~$1-3 a year in newsletter sponsorship; 1% of players converting beats every paid format at current scale.

**7. The Shelf** · Era Lens, Atlas (house). Playing-library games appear as cartridges in 8-bit, boxes in 32-bit, a shop window in HD; Atlas links them to Patrick's notes. Editorial: sponsors never buy a shelf slot, review or log mention. Kids: safe; links on the site only. Money: indirect, feeding formats 6 and 8.

**8. If-You-Liked Card** · end card, site only. After landing: "Liked the paper world? I'm playing Z," with an affiliate link. At most once a day. Label: "Affiliate link: I get a small cut." Kids: off in portal and app builds. Buyer: store affiliate programmes. Money: a few percent of a $20 game, ~$15-60 per 1,000 clicks.

**9. Intermission** · portal only. The portal's ad plays only at a natural stop (route landed, or leaving to the menu), after an era-true "Intermission" card. Never on death or retry. They've finished, so it's accepted. Label and kids: the portal's SDK serves and labels it, never on Patrick's site. Buyer: programmatic. Money: section 3.

**10. Tip Break** · portal only, optional. On the landing card: "Watch one ad to support the game." No reward (that would break the house rule), no tally, no nag, one a day. Kids: off in kid builds. Money: web rewarded pays $4-15 eCPM, but few will tap: ~20-40% on top of Intermission.

Admission: brands Patrick would recommend in Pressing Pause; no gambling, loot boxes, gacha, crypto or junk food for kids.

## 3. Money, honestly

**Site now.** Probably hundreds to low thousands of runs a day, where no paid format earns over ~$50 a month. The money is subscribers (format 6); the rest is rehearsal and swaps.

**Direct versus programmatic.**

| | Direct sponsorship | Programmatic (portal SDK) |
|---|---|---|
| Rate | ~$10-40 effective CPM | $0.50-2 display, $4-15 rewarded (web, vendor figures) |
| Needs | Audience proof, media kit, sales time | Portal acceptance, SDK events |
| Privacy | First-party aggregate counts | Portal's SDK and consent; never on his site |
| Floor | ~10k daily players, or sold with the newsletter | Earns from the first play, but tiny |

Direct wins on rate and taste. Sell game and newsletter together: the newsletter is the proven audience.

**Portals.**

| | Poki | CrazyGames |
|---|---|---|
| Split | 100% on players you bring, 50/50 on players Poki sends | No official figure; a 2026 jam lists 60% ads, 70% purchases |
| Ads | Poki SDK only (commercialBreak, rewardedBreak); no IAP or other ads | SDK only; never during active play; pause, mute, survive adError and ad blockers |
| Other | Web exclusivity (Steam and stores fine); gameplayStart/Stop events | Basic Launch has no ads; Full Launch needs the SDK. ≤50 MB initial, ≤250 MB total; no exclusivity (bonus if exclusive) |

Ask Poki whether patrickbranigan.com breaks web exclusivity.

Our restraint means ~0.3-1 ad per session, against 3-6 in a typical portal game. At a ~$1-4 blended family-audience eCPM, that's ~$0.50-2 per 1,000 sessions after Poki's half: ~$500-2,000 a month for a modest hit (1M sessions). An aggressive game earns several times that; the gap is the price of the rules.

**Apps.** Family-app ads need Families Self-Certified SDKs on Play and human-reviewed contextual creative on Apple. COPPA now requires separate parental consent before sharing kids' data with third parties (from 22 April 2026). Not worth it: charge once (~$2.99-4.99) and keep the web free.

## 4. Phased model

| | Site now | Web portals | Apps |
|---|---|---|---|
| Edition, Shelf | On, with links | Scenery, no links | On; links behind a parental gate |
| If-You-Liked (affiliate) | On | Off | Off |
| Guest World | Swaps on | Only with portal approval | Off |
| Period Signage | House and fiction | House | House |
| Underwritten Route, Guest Hero, Stamp | Off until ~10k daily players or a newsletter bundle | Ask the portal | Off |
| Intermission, Tip Break | Off | On, at route end and menu | Off |
| Third-party scripts | Never | Portal SDK, in the portal build only | None; premium price |
| Measurement | First-party aggregate counters | Portal dashboards | Store stats |

## 5. Build now so ads slot in later

1. **SponsorSlot interface.** Typed slots: `world`, `signage`, `routeCard`, `heroSkin`, `stamp`, `endCard`. Each takes a static bundle (era-mapped art, alt text, label, optional link) and renders in scenery layers only. The default provider is House. Test: the replay hash is identical with sponsors on and off.
2. **Sponsors as data.** A JSON manifest plus sprites, same origin, versioned and reviewed. No ad server or remote script.
3. **Context tags** on every world, era and route (`world: deep, era: 16bit, themes: [ocean, night], audience: all-ages`). Matching reads the tags, never the player.
4. **Capability map per build.** For `site | poki | crazygames | pwa | ios | android`, set `externalLinks`, `affiliate`, `sponsorSlots`, `portalAds` and `subscribe`. Store builds compile sponsor slots to null.
5. **AdBreak hook** at two points only: `onRouteLanded` and `onMenuExit`, never `onDeath`. One wrapper maps it to both portals, with pause, mute, input lock and error recovery.
6. **Label primitive.** One component for "Ad", "Sponsored by X" and "Affiliate link", with a minimum size and contrast. A slot won't render without one.
7. **A published privacy line:** "No data is collected to target ads. Sponsors are chosen by world and date." A Cloudflare Worker increments aggregate keys (`route:2026-12-20:landed`), and clicks go through `/go/<slug>`, which counts totals. No IDs, cookies or fingerprints.
8. **Parental gate** on every outbound link in app builds.

## Sources

- Poki: [share guide](https://developers.poki.com/guide/share); [HTML5 portal dataset](https://github.com/cy3329520/awesome-html5-game-portals)
- CrazyGames: [requirements](https://portalready.world/portals/crazygames/); [revenue terms](https://playfox.org/news/indie-dev-revenue/); [docs](https://docs.crazygames.com)
- eCPMs: [Applixir 2026 benchmark](https://www.applixir.com/blog/how-to-benchmark-your-rewarded-video-ad-revenue-for-your-web-game-2026/); [Applixir HTML5 CPMs](https://www.applixir.com/blog/monetizing-html5-games/); [Bidscube 2025](https://bidscube.com/blog/2025/07/28/how-much-do-mobile-games-make-per-ad/); [TopOn H1 2025](https://mores.toponad.com/reports/TopOn%20Global%20Mobile%20Games%20Monetization%20Report%20_%202025%20H1.pdf)
- Stores: [Apple App Review Guidelines 1.3, 5.1.4](https://developer.apple.com/app-store/review/guidelines/); [Play Families ads summary](https://censuus.com/blog/for-developers/how-to-market-a-kids-app)
- COPPA: [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) (contextual ads are internal operations); [Mayer Brown, 2025 amendments](https://www.mayerbrown.com/en/insights/publications/2025/04/ftc-announces-significant-amendments-to-coppa); [Hunton, compliance date](https://www.hunton.com/privacy-and-cybersecurity-law-blog/coppa-rule-amendment-compliance-deadline-approaches)
- FTC (unchecked): [Native Advertising guide](https://www.ftc.gov/business-guidance/resources/native-advertising-guide-businesses); [Endorsement Guides FAQ](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)
