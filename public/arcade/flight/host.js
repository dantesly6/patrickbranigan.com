// What Flight may do in each place it ships, and the one door to storage. Only `site` is built today; the others are here
// so a portal or a kids' build can switch things off without touching the game.
const CAPS = {
  site: { links: true, signup: true, slots: ['house'], portalAds: false },
  portal: { links: false, signup: false, slots: [], portalAds: true },
  app: { links: false, signup: false, slots: [], portalAds: false },
};
export function makeHost(build = 'site') {
  const caps = CAPS[build];
  return {
    build, caps,
    load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
    save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    // scenery a sponsor could fill, matched on a world's tags and never on the player. Nothing fills it yet. The
    // simulation can't see this, so a run is the same with or without it.
    slot(kind, tags) { return null; },
  };
}
