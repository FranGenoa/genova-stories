'use strict';

// The shared geometry contract. Every builder (city, hull, interior, walk, illustration) reads its
// measurements from here, so the parts meet. Sources and confidence are in RESEARCH.md.
//
// Frame (metres): x along the hull axis, bow towards +x; y up, 0 at the museum waterline;
// z to starboard, which faces the Calata De Mari quay. The origin is the hull midpoint.
// Geographically +x points along bearing 123° (south-east) and +z along 213° (south-west).
const Sauro = {};

(function (S) {
  const form = {
    length: 63.85, beam: 6.83, radius: 3.415, bow: 31.925, stern: -31.925,
    // Hull midpoint, from OSM way 41677804 moved 6.75 m aft so the blunt bow meets the 2021 orthophoto.
    centre: { lat: 44.413546, lon: 8.9238483, epsg7791: [493937.17, 4917808.97] },
    bearing: 123,
    // Museum trim, read from the 2010 and 2026 Commons photos: the axis sits at about the waterline.
    // The 5.3 m design draught is the boat in service, not afloat as a museum.
    axis: -.2,
    casing: { width: 1.7, rise: .22, from: 28.4, to: -27.6 },
    // Sail: 20.5–29.5 m from the bow in the orthophoto and the 2026 photo; top about 4.3 m above the casing.
    sail: { from: 2.4, to: 11.4, width: 1.85, height: 4.3, planeX: 9.3, planeSpan: 1.55 },
    masts: [
      { id: 'search', x: 7.5, rise: 2.6, r: .13 },
      { id: 'attack', x: 8.6, rise: 1.4, r: .1 },
      { id: 'snort', x: 4.6, rise: 1.9, r: .16 },
      { id: 'radar', x: 6.2, rise: 1.7, r: .09 },
    ],
    propeller: { x: -31.3, blades: 7, r: 1.65 },
    // Pressure hull and the visitor deck inside it.
    inside: { radius: 3.15, front: 27.5, back: -19.6, floor: -1.0, overhead: 1.2, corridor: .72 },
    // Rooms bow → stern in the order of Galata's numbered cutaway (n is the legend number).
    // Lengths are a reconstruction by proportion; only the order is sourced.
    rooms: [
      { id: 'torpedo', n: 12, from: 27.5, to: 20.0 },
      { id: 'crew', n: 11, from: 20.0, to: 16.8 },
      { id: 'sonar', n: 10, from: 16.8, to: 15.2 },
      { id: 'hatch', n: 9, from: 15.2, to: 14.9 },
      { id: 'officers', n: 8, from: 14.9, to: 13.4 },
      { id: 'commander', n: 7, from: 13.4, to: 12.2 },
      { id: 'wardroom', n: 6, from: 12.2, to: 10.4 },
      { id: 'control', n: 5, from: 10.4, to: 2.4 },
      { id: 'ncos', n: 4, from: 2.4, to: -.6 },
      { id: 'mess', n: 13, from: -.6, to: -2.6 },
      { id: 'galley', n: 14, from: -2.6, to: -4.2 },
      { id: 'diesels', n: 3, from: -4.2, to: -11.4 },
      { id: 'school', n: 2, from: -11.4, to: -14.0 },
      { id: 'motor', n: 1, from: -14.0, to: -19.6 },
    ],
    // Two watertight sections split at the hatch; the aft opening straddles the motor-room bulkhead.
    bulkheads: [27.5, 15.05, -14.0, -19.6],
    // Batteries: 296 cells in two groups of 148, below the deck. Their position is not sourced.
    batteries: [{ from: 16.8, to: 10.6 }, { from: 2.4, to: -4.2 }],
    // Museum cuts, from the 2021 orthophoto and the photos. Housings are the white shelters on the casing;
    // gangways cross to the quay. In the 2026 photos both shelters rise at the gangway end and slope towards the bow.
    // The visitor enters aft and leaves forward.
    housings: [
      { id: 'aft', from: -15.1, to: -11.3, slope: 'forward', height: 2.7, width: 1.9, z: .4 },
      { id: 'forward', from: 13.6, to: 17.4, slope: 'forward', height: 2.7, width: 1.9, z: -.4 },
    ],
    gangways: [{ id: 'aft', from: -16.8, to: -15.1 }, { id: 'forward', from: 10.3, to: 12.8 }],
    // Inside stairs: from the opening under each housing (top) down to the deck (bottom).
    stairs: [
      { id: 'aft', top: -14.6, bottom: -12.2, z: .55 },
      { id: 'forward', top: 17.0, bottom: 18.9, z: -.55 },
    ],
    // Quay face from the 2021 orthophoto; top from the 2018 CTC survey and the 2021 LiDAR terrain model.
    quay: { face: 5.85, top: 2.56 },
  };
  S.form = form;

  // Outer hull radius at x: a blunt elliptical bow, a parallel body and a long tapered stern cone.
  S.radius = function (x) {
    const { bow, stern, radius } = form;
    const nose = 4.6, tail = 21;
    if (x >= bow || x <= stern) return 0;
    if (x > bow - nose) {
      const t = (x - (bow - nose)) / nose;
      return radius * Math.sqrt(1 - t ** 2.25);
    }
    if (x < stern + tail) {
      const t = (stern + tail - x) / tail;
      return Math.max(.34, radius * (1 - t ** 1.7) ** .82);
    }
    return radius;
  };
  S.room = x => form.rooms.find(r => x <= r.from && x > r.to);

  // Colours are derived from the page theme like the other stories; the hull mixes ink with slate.
  S.palette = function (T) {
    const theme = getComputedStyle(document.documentElement);
    const color = key => new T.Color(theme.getPropertyValue('--cp-' + key).trim());
    const mix = (a, b, f) => a.clone().lerp(b, f);
    const dark = document.documentElement.dataset.theme === 'dark';
    const paper = color(dark ? 'text' : 'surface'), ink = color(dark ? 'surface' : 'text');
    const blue = color('link'), gold = color('warning'), green = color('success');
    const red = color('accent'), signal = color('danger');
    const slate = mix(ink, blue, .21);
    return {
      mix, paper, ink, blue, gold, red, signal, slate,
      hull: mix(mix(ink, blue, .3), paper, .28),
      casing: mix(mix(ink, blue, .26), paper, .34),
      antifouling: mix(mix(signal, ink, .55), gold, .08),
      shelter: mix(paper, ink, .06),
      steel: mix(paper, blue, .055),
      cream: mix(paper, gold, .18),
      green: mix(mix(green, paper, .45), ink, .25),
      grey: mix(paper, ink, .3),
      brass: mix(gold, ink, .25),
      wood: mix(mix(signal, gold, .55), ink, .35),
      stone: mix(mix(paper, gold, .16), ink, .16),
    };
  };
})(Sauro);
