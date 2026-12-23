// World sheets: everything the engine needs to know about a world before its art loads. The art is worlds/<id>.js.
// law: the one drawing rule the whole world obeys. sign: the thing you'd describe to a friend. twist: what it does the
// other way round, if anything. Sources mix at least three places, one of them outside games (see redesign/WORLDS.md).
export const SHEETS = [
  { id: 'loom', name: 'Loom', rig: 'glide', law: 'everything is woven', sign: 'the threads part around you', tags: ['craft', 'day', 'warm'],
    music: { lead: 'pluck', oct: 1, arp: [0, 2, 4, 2, 3, 1, 4, 3], bass: .16, perc: 'wood', pad: .018 } },
  { id: 'trench', name: 'Trench', rig: 'pulse', law: 'light is the only material', sign: 'something enormous swims past', twist: 'you see the openings, not the walls', tags: ['ocean', 'night'],
    music: { lead: 'glass', oct: 2, arp: [0, -1, 3, -1, 1, -1, 4, -1], bass: .22, perc: null, pad: .04 } },
  { id: 'press', name: 'Press', rig: 'hop', law: 'three inks and the paper', sign: 'every tap knocks the inks out of register', tags: ['garden', 'day', 'print'],
    music: { lead: 'reed', oct: 1, arp: [0, 0, 2, 4, -1, 3, 2, -1], bass: .2, perc: 'kit', pad: 0 } },
  { id: 'vespers', name: 'Vespers', rig: 'drift', flip: true, law: 'every shape is a pane of glass', sign: 'the sun walks behind the window', twist: 'you float up, and a tap pushes you down', tags: ['light', 'evening'],
    music: { lead: 'organ', oct: 1, arp: [0, -1, 2, -1, 4, -1, 2, -1], bass: .14, perc: null, pad: .05 } },
  { id: 'kiln', name: 'Kiln', rig: 'lift', law: 'everything is wet clay', sign: 'the glaze is still running', tags: ['craft', 'fire', 'warm'],
    music: { lead: 'marimba', oct: 1, arp: [0, 2, -1, 3, 1, -1, 4, 2], bass: .22, perc: 'clay', pad: .012 } },
  { id: 'receipt', name: 'Receipt', rig: 'hop', law: 'black dots on thermal paper', sign: 'the paper prints as you fly', tags: ['paper', 'day', 'city'],
    music: { lead: 'chip', oct: 1, arp: [0, 4, 2, -1, 0, 3, 1, -1], bass: .12, perc: 'print', pad: 0 } },
  { id: 'escapement', name: 'Escapement', rig: 'thrust', beat: true, law: 'nothing moves except on the tick', sign: 'the openings step with the clock', twist: 'the walls keep time, not you', tags: ['machine', 'night'],
    music: { lead: 'box', oct: 2, arp: [0, 1, 2, 3, 4, 3, 2, 1], bass: .18, perc: null, pad: .014 } },
  { id: 'draft', name: 'Draft', rig: 'thrust', law: 'pencil until you pass', sign: 'the city builds itself behind you', twist: 'colour comes after you, not before', tags: ['city', 'morning'],
    music: { lead: 'pluck', oct: 2, arp: [0, -1, 4, 3, -1, 2, 1, -1], bass: .16, perc: 'wood', pad: .03 } },
];
