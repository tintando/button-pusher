// Every number that shapes the clip. The UI is generated from this list, so
// adding a knob here is all it takes to expose it.

export const GROUPS = [
  { id: 'tube',  label: 'Extension tube',     open: true,
    note: 'Only the diameter shapes the clip' },
  { id: 'gear',  label: 'Fit to your gear',   open: true,
    note: 'Caliper sizes of the gear, and the pegs that fit them' },
  { id: 'shell', label: 'Shell',              open: true,
    note: 'Size, wrap and stiffness of the body' },
  { id: 'curve', label: 'Curve &amp; ends',       open: false,
    note: 'Where the shell grips and how the ends grow' },
  { id: 'bump',  label: 'Bumps &amp; supports',   open: false,
    note: 'Peg shape, fillets and print-safe undersides' },
  { id: 'thumb', label: 'Thumb pad',          open: false, note: 'The dished patch you push on' },
  { id: 'test',  label: 'Test piece',         open: false,
    note: 'A two-minute print to check the fit' },
];

/** @type {{key:string,label:string,unit:string,min:number,max:number,step:number,def:number,group:string,help:string}[]} */
export const PARAMS = [
  // ---- the tube ---------------------------------------------------------
  { key:'tubeDia', label:'Tube diameter', unit:'mm', min:25, max:75, step:0.5, def:48, group:'tube',
    help:'Outside of your extension, by caliper. The clip is built round this.' },
  { key:'tubeWall', label:'Tube wall', unit:'mm', min:0.5, max:8, step:0.1, def:2, group:'tube', view:true,
    help:'Preview only: wall of the drawn tube.' },
  { key:'tubeShown', label:'Tube shown', unit:'°', min:60, max:360, step:5, def:360, group:'tube', view:true,
    help:'Preview only: take a wedge out of the front to see the holes from inside.' },
  { key:'tubeAlpha', label:'Tube opacity', unit:'%', min:5, max:100, step:5, def:42, group:'tube', view:true,
    help:'Preview only: how see-through the tube is.' },

  // ---- fit to your gear -------------------------------------------------
  { key:'buttonDia', label:'Button diameter', unit:'mm', min:3, max:18, step:0.25, def:8, group:'gear',
    help:'Across the release button. Places the pegs, never sizes them.' },
  { key:'pusherDia', label:'Pusher peg diameter', unit:'mm', min:1, max:18, step:0.1, def:7.4, group:'gear',
    help:'The printed peg. Keep it under the button so it follows it into the hole.' },
  { key:'pusherReach', label:'Pusher reach', unit:'mm', min:0.5, max:8, step:0.1, def:3, group:'gear',
    help:'Push travel past the tube wall to send the button home. Must stay under the air gap.' },
  { key:'holeDia', label:'Locator hole diameter', unit:'mm', min:2, max:18, step:0.25, def:6, group:'gear',
    help:'Across the locator hole. Places the pegs, never sizes them.' },
  { key:'locatorDia', label:'Locator peg diameter', unit:'mm', min:1.5, max:12, step:0.25, def:4.5, group:'gear',
    help:'The printed peg. Leave it well under the hole so wet hands seat it first time.' },
  { key:'locatorReach', label:'Locator reach', unit:'mm', min:0.3, max:6, step:0.1, def:2, group:'gear',
    help:'Depth into the hole. Shallow, so a firm pull lifts it out.' },
  { key:'bumpGap', label:'Bare metal between them', unit:'mm', min:0, max:45, step:0.5, def:10, group:'gear',
    help:'Bare metal from button edge to hole edge, straight up the tube.' },
  { key:'locatorAbove', label:'Locator above the pusher', unit:'', min:0, max:1, step:1, def:1, group:'gear', bool:true,
    help:'Off puts the hole below the button.' },
  { key:'bumpAround', label:'Locator round the tube', unit:'mm', min:-30, max:30, step:0.5, def:0, group:'gear',
    help:'Slide the hole sideways if it is not straight above the button.' },

  // ---- shell ------------------------------------------------------------
  { key:'airGap', label:'Air gap at the back', unit:'mm', min:1, max:9, step:0.1, def:3.5, group:'shell',
    help:'Room behind the pegs. Keep it above the pusher reach or the shell lands on the tube first.' },
  { key:'wall', label:'Wall thickness', unit:'mm', min:1.2, max:6, step:0.1, def:2.8, group:'shell',
    help:'The dial for push feel. Print 2.4, 2.8 and 3.2 and pick by thumb.' },
  { key:'wrap', label:'Wrap around tube', unit:'°', min:170, max:330, step:1, def:250, group:'shell',
    help:'How far round the shell reaches. Below about 230° the lips stop hooking.' },
  { key:'openingOffset', label:'Opening offset', unit:'°', min:-60, max:60, step:1, def:0, group:'shell',
    help:'Swing the mouth off the side opposite the pegs. Grip stays; each arm keeps 40° or more.' },
  { key:'shellHeight', label:'Shell height', unit:'mm', min:8, max:70, step:0.5, def:25, group:'shell',
    help:'Height of the body. It stays put: pegs past an edge grow ears instead.' },
  { key:'shellOffset', label:'Shell offset', unit:'mm', min:-40, max:40, step:0.5, def:0.5, group:'shell',
    help:'Slide the shell along the tube. Lower it far enough and the pusher hangs below on feet.' },
  { key:'flareCurl', label:'Flare curl', unit:'°', min:0, max:180, step:1, def:22, group:'shell',
    help:'How far each lip turns off the tube: 90° points out, 180° rolls into a hook.' },
  { key:'flareRadius', label:'Flare radius', unit:'mm', min:1, max:40, step:0.5, def:24.5, group:'shell',
    help:'How tight the lip turns: small is abrupt, large is gentle.' },

  // ---- curve & ends -----------------------------------------------------
  { key:'gripSpan', label:'Hug transition', unit:'×', min:0.1, max:1, step:0.01, def:0.45, group:'curve',
    help:'Share of each arm over which the air gap closes to contact. Larger is more gradual.' },
  { key:'endPreload', label:'End preload', unit:'mm', min:-0.4, max:1, step:0.05, def:0, group:'curve',
    help:'Squeeze at the ends. Keep near 0: a tight grip creeps slack over a season.' },
  { key:'endRun', label:'Grown-end run', unit:'×', min:0.15, max:1, step:0.05, def:0.55, group:'curve',
    help:'How far round from each end a grown strip runs before tapering back.' },
  { key:'endLevel', label:'Grown-end overshoot', unit:'mm', min:0, max:8, step:0.1, def:1.5, group:'curve',
    help:'How far grown ends reach past a peg off the edge, and the clearance under it on the bed.' },
  { key:'cornerRound', label:'Corner rounding', unit:'mm', min:0.2, max:6, step:0.1, def:2, group:'curve',
    help:'Radius where each end edge meets the top edge.' },
  { key:'rimRound', label:'Rim rounding', unit:'mm', min:0, max:2.5, step:0.05, def:1.1, group:'curve',
    help:'Round-over on every free edge, capped just under half the wall.' },

  // ---- bumps & supports -------------------------------------------------
  { key:'bumpNeck', label:'Peg neck', unit:'mm', min:0, max:3, step:0.1, def:0.6, group:'bump',
    help:'Clear air between the tube and where a peg flares, at full push.' },
  { key:'pegChamfer', label:'Peg tip chamfer', unit:'mm', min:0, max:3, step:0.05, def:1, group:'bump',
    help:'Lead-in on each peg tip. Flat tip = diameter − 2 × chamfer.' },
  { key:'chamferAngle', label:'Chamfer angle', unit:'°', min:20, max:75, step:1, def:45, group:'bump',
    help:'From the peg axis. 45° is the flattest that prints unsupported; lower is more pointed.' },
  { key:'bumpTaper', label:'Bump side taper', unit:'×', min:0.05, max:1.2, step:0.05, def:0.35, group:'bump',
    help:'How much wider a peg gets at its root.' },
  { key:'overhangSlope', label:'Underside slope', unit:'×', min:0.4, max:2, step:0.05, def:1, group:'bump',
    help:'Underside rise per mm of reach. 1.0 is 45°, the limit without supports.' },
  { key:'swellMargin', label:'Swelling margin', unit:'mm', min:0.5, max:8, step:0.1, def:2.2, group:'bump',
    help:'Solid kept round each peg root before the shell edge may end.' },
  { key:'baseFillet', label:'Bump base fillet', unit:'mm', min:0.2, max:5, step:0.1, def:1.6, group:'bump',
    help:'Fillet where a peg meets the wall.' },
  { key:'edgeBlend', label:'Swelling blend', unit:'mm', min:0.3, max:8, step:0.1, def:2.5, group:'bump',
    help:'How softly a swelling or ear merges into the shell edge.' },
  { key:'tipDish', label:'Pusher tip dish', unit:'mm', min:0, max:2, step:0.05, def:0.6, group:'bump',
    help:'Cup in the pusher tip so it stays on the button.' },

  // ---- thumb pad --------------------------------------------------------
  { key:'padSize', label:'Pad width', unit:'mm', min:8, max:34, step:0.5, def:18, group:'thumb',
    help:'Width of the dished thumb area behind the pusher.' },
  { key:'padDish', label:'Pad dish depth', unit:'mm', min:0, max:2.5, step:0.05, def:0.7, group:'thumb', help:'How deep the thumb dish goes.' },
  { key:'padBulge', label:'Pad bulge', unit:'mm', min:0, max:2, step:0.05, def:0.45, group:'thumb',
    help:'Extra wall under the pad so the dish does not thin it.' },

  // ---- test piece -------------------------------------------------------
  { key:'testPiece', label:'Test piece', unit:'', min:0, max:1, step:1, def:0, group:'test', bool:true,
    help:'Print a short slice with both pegs first. Overrides wrap and shell height.' },
  { key:'testWrap', label:'Test piece wrap', unit:'°', min:40, max:200, step:5, def:110, group:'test', help:'Arc of the slice round the tube.' },
  { key:'testMargin', label:'Test piece margin', unit:'mm', min:0.5, max:10, step:0.5, def:2.5, group:'test',
    help:'Shell kept past the swellings at each end of the slice.' },
];

export const DEFAULTS = Object.fromEntries(PARAMS.map(p => [p.key, p.def]));

export function sanitise(p) {
  // The pegs used to be sized off the features: the pusher as the button less a
  // clearance, and the locator hole had no number of its own at all: the tube
  // was drawn with the hole the same size as the peg. Old settings keep their
  // peg diameters and gain a hole to match.
  if (p && Number.isFinite(Number(p.tipClear)) && !Number.isFinite(Number(p.pusherDia))) {
    const b = Number(p.buttonDia);
    p = { ...p, pusherDia: (Number.isFinite(b) ? b : DEFAULTS.buttonDia) - 2 * Number(p.tipClear) };
  }
  if (p && Number.isFinite(Number(p.locatorDia)) && !Number.isFinite(Number(p.holeDia)))
    p = { ...p, holeDia: Number(p.locatorDia) + 1.5 };
  // buttonZ was the height of the pusher above the bottom edge; the shell is
  // now placed relative to the pegs instead. Old settings still load.
  if (p && Number.isFinite(Number(p.buttonZ))) {
    const h = Number(p.shellHeight);
    p = { ...p, shellOffset: Number(p.buttonZ) - (Number.isFinite(h) ? h : DEFAULTS.shellHeight) / 2 };
  }
  // The lip's arch used to be dialled as a rise over a span, which made the curl
  // the ratio between them and stopped it at a quarter turn. It is a radius and
  // a turn now. An old pair lands on exactly the same arc: an arch tangent at
  // one end and `flare` high after `span` of surface turns 2·atan(rise/run).
  if (p && Number.isFinite(Number(p.flareSpan)) && !Number.isFinite(Number(p.flareCurl))) {
    const A = Number.isFinite(Number(p.flare)) ? Number(p.flare) : 1.8;   // the old default
    const R = (Number.isFinite(Number(p.tubeDia)) ? Number(p.tubeDia) : DEFAULTS.tubeDia) / 2;
    const L = ((Number(p.flareSpan) * Math.PI) / 180) * R;
    p = A > 1e-6 && L > 1e-6
      ? { ...p, flareCurl: (2 * Math.atan2(A, L) * 180) / Math.PI,
                flareRadius: (L * L + A * A) / (2 * A) }
      : { ...p, flareCurl: 0, flareRadius: DEFAULTS.flareRadius };
  }
  // bumpTilt swung the locator round the pusher on a fixed centre distance, so
  // sliding it sideways pulled it down the tube as well. It is a plain offset
  // round the tube now, with the gap staying vertical. Split an old tilt into
  // the two, which leaves the locator exactly where it was.
  if (p && Number.isFinite(Number(p.bumpTilt)) && !Number.isFinite(Number(p.bumpAround))) {
    const num = (k) => (Number.isFinite(Number(p[k])) ? Number(p[k]) : DEFAULTS[k]);
    const ends = num('buttonDia') / 2 + num('holeDia') / 2;
    const d = ends + num('bumpGap'), t = (Number(p.bumpTilt) * Math.PI) / 180;
    p = { ...p, bumpAround: (num('locatorAbove') ? 1 : -1) * d * Math.sin(t),
          bumpGap: d * Math.cos(t) - ends };
  }
  const out = { ...DEFAULTS };
  for (const d of PARAMS) {
    const v = Number(p?.[d.key]);
    if (Number.isFinite(v)) out[d.key] = d.bool ? (v ? 1 : 0) : Math.min(d.max, Math.max(d.min, v));
  }
  return out;
}
