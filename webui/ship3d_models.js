  // More ship models (2.3+). Same rules as S3_SHIPS above: our own simplified shapes, built from
  // top, side and front reference views. Units are arbitrary (the view scales every model to fit);
  // most are in 1/100 of the reference picture's length, nose at +z.

  /* ---------- Aegis ---------- */
  gladius: {label: "Aegis Gladius", match: /gladius/, colors: ["#a4a9ae", "#33373d", "#d8a020"], build(M){
    M.loft([[-1.2, .45, .45, 0], [.6, .7, .55, 0], [2.0, .9, .5, -.05], [3.4, .55, .35, -.2], [4.2, .12, .12, -.25]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[1.5, .35, .2, .4], [2.6, .4, .25, .3], [3.5, .2, .12, .05]], S3P.radr));
    M.box(0, .05, -2.6, .35, .35, 1.5, S3P.hull);
    M.mirror(() => {
      M.loft([[-4.4, .36, .36, 0], [-3.7, .42, .42, 0], [1.2, .38, .38, .05], [1.7, .2, .2, .05]], S3P.hull, {k: .6, x: .68});
      M.cyl(.7, 0, -4.2, .38, .22, S3P.thr, {r2: .34});
      M.plate([[.9, -.02, .8], [3.5, -.25, -1.0], [3.5, -.25, -1.5], [.9, -.02, -3.0]], .07, S3P.hull);
      M.plate([[1.1, 0, -3.0], [2.2, -.05, -3.6], [2.2, -.05, -4.3], [1.1, 0, -4.3]], .05, S3P.hull);
      M.plate([[1.0, .2, 2.7], [1.35, .2, 2.4], [1.35, .2, 2.0], [1.0, .2, 2.0]], .04, S3P.hull);
      M.hex([[.45, .35, -2.0], [.7, 1.3, -3.0], [.7, 1.3, -3.5], [.45, .35, -3.6], [.53, .35, -2.0], [.78, 1.3, -3.0], [.78, 1.3, -3.5], [.53, .35, -3.6]], S3P.shld);
      M.cyl(1.6, -.15, -2.1, .09, 1.4, S3P.wpn, {n: 6});
      M.cyl(3.6, -.28, -1.3, .1, .6, S3P.wpn, {n: 6});
      M.box(1.3, .05, -.6, .25, .12, .5, S3P.cool);
    });
    M.box(0, -.45, .2, .3, .1, .6, S3P.pwr); M.box(0, .4, -1.2, .25, .08, .5, S3P.qdrv);
  }},
  avenger: {label: "Aegis Avenger", match: /avenger/, colors: ["#9ea3a8", "#30343a", "#3a7bd5"], build(M){
    M.loft([[-4.3, .55, .5, .25], [-2.5, .6, .75, .3], [.5, .55, .8, .35], [2.6, .45, .55, .15], [3.8, .3, .3, -.1], [4.3, .08, .1, -.2]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[2.2, .32, .2, .75], [3.4, .3, .22, .45], [4.0, .12, .1, .1]], S3P.radr));
    M.mirror(() => {
      M.plate([[.3, .05, 4.0], [3.1, -.25, -2.9], [3.0, -.25, -3.2], [.55, .05, -4.3]], .12, S3P.hull);
      M.plate([[.5, .2, 1.0], [1.6, .15, -1.3], [1.6, .15, -3.3], [.5, .2, -3.8]], .14, S3P.cool);
      M.hex([[2.9, -.25, -2.6], [3.2, .2, -2.9], [3.2, .2, -3.3], [2.9, -.25, -3.2], [2.98, -.25, -2.6], [3.28, .2, -2.9], [3.28, .2, -3.3], [2.98, -.25, -3.2]], S3P.hull);
      M.cyl(1.4, -.35, .3, .08, .6, S3P.wpn, {n: 6});
      M.cyl(.35, .3, -4.3, .22, .15, S3P.thr);
    });
    M.plate([[0, .9, -2.4], [0, 1.4, -3.4], [0, 1.4, -3.9], [0, .8, -4.2]], .05, S3P.shld, "x");
    M.box(0, -.4, -1, .4, .12, .9, S3P.pwr); M.box(0, .95, -1, .3, .1, .7, S3P.qdrv);
  }},

  /* ---------- Consolidated Outland ---------- */
  mustang: {label: "C.O. Mustang", match: /mustang/, colors: ["#d6d2c8", "#3a3d40", "#d8572a"], build(M){
    M.loft([[-2.6, .45, .35, .1], [.3, .75, .45, 0], [2.5, .6, .4, -.15], [3.9, .3, .25, -.35], [4.4, .1, .1, -.4]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[1.8, .35, .2, .3], [3.4, .35, .22, .05], [4.1, .15, .1, -.2]], S3P.radr));
    M.mirror(() => {
      M.box(1.07, .35, -1.45, .42, .48, 2.95, S3P.hull, {fw: .8, fh: .8});
      M.box(1.07, .35, -4.3, .3, .3, .12, S3P.thr);
      M.plate([[1.4, -.1, 1.5], [3.4, -1.3, 2.1], [3.5, -1.3, 1.6], [1.6, -.1, -.9]], .06, S3P.hull);
      M.plate([[1.4, .6, -2.3], [2.9, 1.2, -3.9], [2.9, 1.2, -4.2], [1.4, .6, -4.0]], .05, S3P.shld);
      M.cyl(.35, -.45, 3.9, .07, .45, S3P.wpn, {n: 6});
      M.box(.95, .1, .6, .25, .2, .5, S3P.cool);
    });
    M.box(0, -.4, -.5, .35, .1, .8, S3P.pwr); M.box(0, .45, -2.2, .3, .1, .6, S3P.qdrv);
  }},

  /* ---------- Drake ---------- */
  cutlass: {label: "Drake Cutlass", match: /cutlass/, colors: ["#8c877d", "#34322e", "#d8a020"], build(M){
    M.box(0, -.2, 1.5, .55, .8, 2.9, S3P.hull, {fw: .9});                                                 // cockpit + cargo
    M.loft([[-4.4, .3, .45, .55], [-3.5, .55, .7, .55], [-1.5, .7, .85, .3], [.5, .8, .9, .1]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[2.6, .45, .55, .15], [3.9, .45, .55, -.05], [4.4, .3, .4, -.15]], S3P.radr));              // canopy frame
    M.mirror(() => {
      M.plate([[.5, -.05, 2.1], [1.35, -.05, 1.3], [1.35, -.05, -3.7], [.5, -.05, -3.0]], .25, S3P.hull);   // side slabs
      M.plate([[.6, -.6, 3.5], [2.4, -.6, 3.4], [2.4, -.6, 2.1], [.6, -.6, 2.0]], .12, S3P.hull);            // stub wings
      M.cyl(2.5, -.6, 2.6, .07, 1.3, S3P.wpn, {n: 6});
      M.box(1.85, .6, -1.9, .45, .12, .5, S3P.cool);                                                       // pylons
      M.cyl(2.75, .75, -2.2, .5, 1.4, S3P.thr, {n: 12, r2: .55});
      M.box(.9, -1.2, 2.5, .1, .35, .1, S3P.shld);
    });
    M.cyl(0, 1.05, .8, .45, .15, S3P.wpn, {n: 12}); M.box(0, 1.25, .8, .35, .15, .45, S3P.wpn);
    M.box(0, -1.0, -.5, .5, .12, 1.2, S3P.pwr); M.box(0, .9, -3, .3, .15, .6, S3P.qdrv);
  }},

  /* ---------- Origin ---------- */
  o300: {label: "Origin 300 series", match: /origin_3[0-5]\d|\b3[0-5]\di\b|_3[0-5][05][ipar]\b|300i|315p|325a|350r/, colors: ["#e2e2df", "#3a3e44", "#c9a227"], build(M){
    M.loft([[-4.4, .55, .3, .35], [-2.5, 1.15, .5, .4], [-.5, 1.2, .55, .4], [1.5, 1.0, .5, .3], [3.4, .6, .35, .1], [4.2, .2, .15, -.05]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[.8, .45, .25, .75], [2.6, .5, .28, .55], [3.6, .2, .12, .25]], S3P.radr));
    M.mirror(() => {
      M.bar([1.0, .45, .6], [2.65, .8, -2.6], .7, .07, S3P.hull);
      M.bar([2.65, .8, -2.6], [2.65, .8, -4.1], .5, .07, S3P.hull);
      M.bar([2.65, .8, -4.1], [1.0, .45, -4.3], .45, .07, S3P.shld);
      M.cyl(.45, .3, -4.4, .18, .12, S3P.thr);
      M.cyl(1.9, -.15, -.6, .08, .5, S3P.wpn, {n: 6});
      M.box(.9, .35, -2.6, .25, .12, .7, S3P.cool);
    });
    M.cyl(0, -.25, 1.6, .07, .6, S3P.wpn, {n: 6});
    M.box(0, .05, -1.5, .45, .12, .9, S3P.pwr); M.box(0, .9, -2.4, .35, .12, .6, S3P.qdrv);
  }},

  /* ---------- RSI ---------- */
  aurora: {label: "RSI Aurora", match: /aurora/, colors: ["#b9bec4", "#3a3f46", "#3a7bd5"], build(M){
    // Mk I and Mk II share this stand-in: slim body, upper wings canted up and lower wings flat, both swept back.
    M.loft([[-2.4, .7, .35, .05], [-1.2, .95, .45, .05], [.6, 1.0, .45, 0], [1.8, .7, .35, -.05], [2.6, .3, .2, -.1], [2.75, .1, .08, -.1]], S3P.hull, {k: .45});
    M.with("glass", () => M.loft([[.3, .4, .2, .5], [1.6, .42, .22, .4], [2.4, .18, .1, .15]], S3P.radr));
    M.mirror(() => {
      M.plate([[.9, .25, .4], [3.4, 1.0, -2.3], [3.4, 1.0, -2.7], [.9, .25, -1.1]], .06, S3P.hull);
      M.plate([[.9, -.25, .1], [3.0, -.5, -1.9], [3.0, -.5, -2.3], [.9, -.25, -1.4]], .05, S3P.hull);
      M.cyl(.55, .05, -2.45, .25, .15, S3P.thr);
      M.cyl(1.25, -.35, .7, .06, .4, S3P.wpn, {n: 6});
      M.box(.8, .3, -.9, .2, .12, .45, S3P.cool);
    });
    M.box(0, -.35, -.3, .4, .1, .7, S3P.pwr); M.box(0, .45, -1.4, .3, .1, .5, S3P.qdrv);
  }},

  /* ---------- Consolidated Outland ---------- */
  nomad: {label: "C.O. Nomad", match: /nomad/, colors: ["#c8c0ae", "#3b3a36", "#d8572a"], build(M){
    // Wide flat wedge with an open cargo bed aft and swept fins.
    M.loft([[-1.3, 2.6, .8, .2], [.5, 3.0, .95, .1], [2.5, 2.6, .85, 0], [3.8, 1.2, .6, -.2], [4.5, .45, .4, -.35]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[3.2, .45, .3, .45], [4.4, .4, .3, .05]], S3P.radr));
    M.box(0, -.4, -2.8, 1.3, .35, 1.4, S3P.hull);                                                     // cargo bed floor
    M.cyl(0, 1.05, .6, .35, .12, S3P.wpn, {n: 10});
    M.mirror(() => {
      M.box(1.2, .2, -2.8, .12, .5, 1.4, S3P.hull);                                                  // bed walls
      M.plate([[1.0, .4, -2.3], [2.3, 1.2, -4.0], [2.3, 1.2, -4.4], [1.0, .4, -3.9]], .05, S3P.shld);
      M.cyl(.7, -.1, -4.25, .22, .12, S3P.thr);
      M.box(2.4, -.05, .7, .35, .25, .8, S3P.cool);
      M.cyl(2.0, -.55, 2.2, .07, .45, S3P.wpn, {n: 6});
    });
    M.box(0, -.8, 1.2, .9, .12, 1.0, S3P.pwr); M.box(0, .95, -1.0, .4, .12, .6, S3P.qdrv);
  }},

  /* ---------- MISC ---------- */
  prospector: {label: "MISC Prospector", match: /prospector/, colors: ["#c9c6bc", "#3c3e40", "#d8a020"], build(M){
    // Rounded cab, open truss with four octagonal ore pods, wide engine body with side thruster pods.
    M.loft([[1.2, .55, .5, .2], [2.6, .8, .65, .2], [4.0, .7, .6, .15], [4.4, .45, .45, .1]], S3P.hull, {k: .7});
    M.loft([[2.8, .45, .3, .7], [4.1, .4, .3, .45]], S3P.radr);
    M.box(0, .3, -.05, .35, .3, 1.2, S3P.hull);                                                    // truss
    M.loft([[-4.1, .9, .6, .35], [-3.6, 1.2, .8, .4], [-1.5, 1.2, .85, .4], [-1.1, .9, .7, .35]], S3P.hull, {k: .7});
    M.cyl(0, -.5, 3.6, .25, .35, S3P.wpn, {n: 10});                                                // mining head
    M.mirror(() => {
      for(const z of [.75, -.25]) M.box(1.4, .3, z, .45, .4, .45, S3P.shld);                           // ore pods
      M.box(2.1, .3, -2.1, .42, .42, .8, S3P.thr);
      M.cyl(.6, .45, -4.15, .28, .12, S3P.thr);
      M.box(1.1, .2, -2.7, .2, .3, .5, S3P.cool);
    });
    M.box(0, -.45, -2.5, .6, .12, .8, S3P.pwr); M.box(0, 1.25, -2.4, .4, .12, .6, S3P.qdrv);
  }},

  /* ---------- Drake ---------- */
  vulture: {label: "Drake Vulture", match: /vulture/, colors: ["#8c877d", "#34322e", "#d8a020"], build(M){
    // Two long salvage arms forward, boxy body and cockpit, side engine pods aft.
    M.box(0, 0, -2.2, 1.15, .9, 2.2, S3P.hull, {tw: .85});
    M.box(0, .65, .1, .55, .35, .55, S3P.radr, {fw: .8});                                          // cockpit
    M.box(0, .1, .3, .75, .5, .5, S3P.hull);
    M.mirror(() => {
      M.box(1.32, -.55, 1.85, .45, .4, 2.55, S3P.wpn, {fw: .95});                                  // salvage arms
      M.box(1.75, .1, -2.85, .38, .35, .85, S3P.thr);
      M.box(.9, .4, -.8, .2, .2, .6, S3P.cool);
    });
    M.box(0, -.95, -2, .6, .1, 1, S3P.pwr); M.box(0, .95, -2.5, .4, .1, .6, S3P.qdrv); M.box(0, .3, -4.35, .6, .3, .1, S3P.thr);
  }},

  /* ---------- Drake ---------- */
  corsair: {label: "Drake Corsair", match: /corsair/, colors: ["#8c877d", "#34322e", "#d8a020"], build(M){
    // Long boxy hull, engine pods each side; one long wing to port, two canted wings to starboard.
    M.box(0, 0, -.6, .9, .75, 3.45, S3P.hull);
    M.box(0, -.05, 3.4, .75, .6, .7, S3P.hull, {fw: .6, fh: .7});
    M.box(0, .15, 3.9, .45, .35, .25, S3P.radr, {fw: .7});
    M.cyl(-.35, .9, 2.4, .3, .1, S3P.wpn, {n: 10}); M.cyl(0, .9, -.9, .4, .12, S3P.wpn, {n: 10});
    M.mirror(() => {
      M.box(1.6, 0, -1.2, .32, .3, 1.15, S3P.thr);
      M.box(1.15, 0, -1.2, .2, .2, .5, S3P.cool);
      M.cyl(1.6, 0, -2.45, .22, .1, S3P.thr);
    });
    M.plate([[-1.9, 0, -.2], [-6.0, 0, -2.1], [-6.0, 0, -2.55], [-1.9, 0, -2.5]], .06, S3P.hull);       // port wing
    for(const s of [1, -1]){ const t = .07, ox = -t * s, oy = t;                                     // starboard wings, canted 45°
      M.hex([[1.9 - ox, -oy, -.4], [4.9 - ox, 3.0 * s - oy, -2.15], [4.9 - ox, 3.0 * s - oy, -2.55], [1.9 - ox, -oy, -2.4],
        [1.9 + ox, oy, -.4], [4.9 + ox, 3.0 * s + oy, -2.15], [4.9 + ox, 3.0 * s + oy, -2.55], [1.9 + ox, oy, -2.4]], S3P.hull); }
    for(const x of [-4, 3.5]) M.cyl(x, -.15, -.9, .06, .9, S3P.wpn, {n: 6});
    M.box(0, -.85, 0, .5, .1, 1.5, S3P.pwr); M.box(0, .85, -3.2, .4, .1, .6, S3P.qdrv); M.box(0, .3, -4.1, .6, .35, .08, S3P.thr);
    M.box(-6, 0, -2.3, .05, .3, .3, S3P.shld); M.box(4.9, 3.05, -2.35, .2, .2, .2, S3P.shld);
  }},

  /* ---------- Anvil ---------- */
  carrack: {label: "Anvil Carrack", match: /carrack/, colors: ["#a7aba8", "#33373b", "#d8572a"], build(M){
    // Long explorer hull, raised aft section, swept pylons with round engines and fins top and bottom.
    M.loft([[-4.3, 1.4, .8, .25], [-1.0, 1.65, .85, .25], [.5, 1.5, .75, .1], [3.0, 1.4, .65, 0], [4.1, .9, .5, -.1], [4.4, .4, .3, -.25]], S3P.hull, {k: .4});
    M.box(0, .6, -2.8, 1.1, .35, 1.5, S3P.hull, {tw: .8});
    M.loft([[3.7, .55, .3, .25], [4.35, .45, .3, 0]], S3P.radr);
    M.box(0, -.75, .3, .9, .1, 1.0, S3P.shld);                                                          // cargo pods under
    M.cyl(0, .95, -2.0, .4, .12, S3P.wpn, {n: 12}); M.cyl(0, -.8, 2.5, .35, .1, S3P.wpn, {n: 12});
    M.mirror(() => {
      M.plate([[1.4, .1, -.8], [2.4, .2, -1.4], [2.4, .2, -2.3], [1.4, .1, -2.8]], .12, S3P.cool);     // pylons
      M.cyl(2.55, .2, -1.6, .35, .9, S3P.thr, {n: 12});
      M.plate([[2.55, .5, -1.0], [2.55, 1.3, -1.6], [2.55, 1.3, -2.2], [2.55, .5, -2.4]], .04, S3P.hull, "x");
      M.plate([[2.55, -.1, -1.0], [2.55, -.9, -1.6], [2.55, -.9, -2.2], [2.55, -.1, -2.4]], .04, S3P.hull, "x");
      M.cyl(1.0, .35, -4.35, .3, .1, S3P.thr);
    });
    M.box(0, -.65, -2.5, .7, .1, .8, S3P.pwr); M.box(0, .98, -3.3, .4, .1, .5, S3P.qdrv);
  }},

  /* ---------- Aegis ---------- */
  hammerhead: {label: "Aegis Hammerhead", match: /hammerhead/, colors: ["#9a9fa4", "#30343a", "#c8322a"], build(M){
    // Wide flat "hammer" bow, long body tapering to a point aft, turret pods at the corners and wingtips.
    M.box(0, 0, 3.75, 1.7, .5, .65, S3P.hull, {fw: .9});
    M.box(0, .1, 1.35, 1.2, .55, 1.8, S3P.hull);
    M.loft([[-4.45, .1, .1, .05], [-3.0, .5, .3, .05], [-.6, 1.15, .5, .1], [-.4, 1.2, .5, .1]], S3P.hull, {k: .35});
    M.box(0, -.35, 4.3, .5, .15, .12, S3P.radr);
    M.mirror(() => {
      M.plate([[1.1, 0, 1.1], [2.0, 0, .9], [2.0, 0, -.3], [1.1, 0, -.4]], .1, S3P.hull);
      M.cyl(2.05, .25, .3, .25, .2, S3P.wpn, {n: 10}); M.cyl(2.05, -.25, .3, .25, .2, S3P.wpn, {n: 10});
      M.cyl(1.55, .35, 4.0, .22, .18, S3P.wpn, {n: 10}); M.cyl(1.55, -.35, 4.0, .22, .18, S3P.wpn, {n: 10});
      M.box(1.15, .15, -2.0, .35, .3, 1.1, S3P.thr);
      M.box(.6, .55, 2.6, .3, .1, .6, S3P.cool);
    });
    M.box(0, -.55, 1, .6, .08, 1, S3P.pwr); M.box(0, .62, .2, .5, .1, .7, S3P.qdrv); M.cyl(0, .65, -1.3, .25, .15, S3P.shld, {n: 10});
  }},
  reclaimer: {label: "Aegis Reclaimer", match: /reclaimer/, colors: ["#a2a29a", "#36383a", "#d8a020"], build(M){
    // Long salvage hull, taller aft section, big side pods on arms, salvage arm under the bow.
    M.loft([[-4.45, .85, .95, .2], [-1.5, .95, 1.0, .2], [.5, 1.15, .9, 0], [3.0, 1.15, .85, 0], [4.2, .7, .6, -.05], [4.45, .5, .4, -.05]], S3P.hull, {k: .35});
    M.box(0, -1.0, 2.6, .25, .12, 1.6, S3P.wpn);                                                  // salvage arm
    M.box(0, -1.2, 4.2, .35, .25, .3, S3P.wpn);
    M.box(0, .9, 3.6, .4, .15, .5, S3P.radr);
    M.mirror(() => {
      M.box(2.5, 0, 1.6, .36, .78, .95, S3P.shld);                                                 // side pods
      M.box(1.7, .2, 1.6, .5, .18, .55, S3P.hull);                                                  // arms
      M.box(1.9, 0, 0, .3, .25, .6, S3P.cool);
      M.plate([[.9, .3, -2.1], [1.5, .3, -2.3], [1.5, .3, -2.6], [.9, .3, -2.5]], .05, S3P.hull);
      M.cyl(.5, .35, -4.5, .28, .08, S3P.thr); M.cyl(.5, -.35, -4.5, .28, .08, S3P.thr);
    });
    M.cyl(0, 1.25, .5, .3, .1, S3P.wpn, {n: 10});
    M.box(0, -.9, -1.5, .6, .1, 1, S3P.pwr); M.box(0, 1.2, -2.5, .4, .1, .6, S3P.qdrv);
  }},

  /* ---------- Drake ---------- */
  caterpillar: {label: "Drake Caterpillar", match: /caterpillar/, colors: ["#8c877d", "#34322e", "#d8a020"], build(M){
    // Long chain of cargo modules, wider engine section aft, a wing to port and the bridge pod to starboard.
    M.box(0, 0, 3.85, .5, .55, .65, S3P.radr, {fw: .85});
    M.box(0, 0, 1.6, .45, .5, 1.6, S3P.shld);                                                     // cargo modules
    M.box(0, .05, -1.7, .75, .55, 1.6, S3P.hull);
    M.plate([[-.75, 0, -.1], [-1.75, 0, -1.3], [-1.75, 0, -2.4], [-.75, 0, -2.4]], .08, S3P.hull);
    M.box(1.0, 0, -.8, .35, .4, .9, S3P.hull, {fw: .7});                                           // bridge pod
    M.cyl(-.35, .1, -3.4, .26, 1.1, S3P.thr, {n: 10}); M.cyl(.33, .1, -3.4, .26, 1.1, S3P.thr, {n: 10});
    M.mirror(() => { M.box(1.0, 0, -2.85, .27, .3, .65, S3P.cool); });
    M.cyl(0, .6, -.5, .25, .1, S3P.wpn, {n: 10}); M.cyl(0, -.6, 3.0, .2, .1, S3P.wpn, {n: 10});
    M.box(0, -.6, -1.5, .5, .08, .8, S3P.pwr); M.box(0, .62, -2.3, .35, .08, .5, S3P.qdrv);
  }},

  /* ---------- Aegis ---------- */
  vanguard: {label: "Aegis Vanguard", match: /vanguard/, colors: ["#8e949a", "#2f3338", "#c8322a"], build(M){
    // Slim cockpit body between two big engine nacelles, straight wings forward, canted tails aft.
    M.loft([[-1.6, .3, .3, .05], [.5, .42, .4, .05], [2.3, .38, .35, -.05], [3.1, .15, .15, -.15], [3.3, .05, .05, -.15]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[.8, .28, .18, .38], [2.0, .3, .2, .28], [2.7, .12, .1, .08]], S3P.radr));
    M.cyl(0, .5, .9, .2, .06, S3P.wpn, {n: 10});
    M.mirror(() => {
      M.loft([[-2.9, .25, .25, 0], [-2.6, .3, .3, 0], [1.9, .28, .28, 0], [2.2, .22, .22, 0]], S3P.hull, {k: .7, x: .89});
      M.cyl(.89, 0, -2.95, .24, .08, S3P.thr);
      M.box(.45, 0, -1.3, .2, .1, .3, S3P.cool);
      M.plate([[1.1, 0, .9], [2.9, -.1, .6], [2.9, -.1, 0], [1.1, 0, -.1]], .04, S3P.hull);
      M.plate([[1.0, .2, -1.4], [1.9, .9, -2.9], [1.9, .9, -3.3], [1.0, .2, -3.1]], .03, S3P.shld);
      M.plate([[.9, -.2, -2.0], [1.2, -.6, -2.7], [1.2, -.6, -3.0], [.9, -.2, -2.9]], .03, S3P.hull);
      M.cyl(.35, -.35, 2.6, .05, .35, S3P.wpn, {n: 6});
    });
    M.box(0, -.35, .3, .25, .06, .5, S3P.pwr); M.box(0, .4, -.8, .2, .06, .4, S3P.qdrv);
  }},
  sabre: {label: "Aegis Sabre", match: /sabre/, colors: ["#7e848a", "#2f3338", "#3a7bd5"], build(M){
    // Stealth fighter: wide flat body with big engines in the shoulders, hard-swept wings, gloves forward.
    M.loft([[-4.3, .4, .25, .2], [-2.0, 1.0, .35, .25], [.2, 1.35, .45, .2], [2.2, 1.0, .45, .1], [3.6, .45, .35, 0], [4.5, .12, .1, -.05]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[1.0, .3, .2, .6], [3.0, .3, .25, .4], [4.0, .12, .1, .15]], S3P.radr));
    M.mirror(() => {
      M.cyl(1.5, .1, 1.4, .42, .6, S3P.cool, {n: 12});                                              // shoulder engines/intakes
      M.cyl(1.5, .1, -3.9, .3, .2, S3P.thr);
      M.plate([[1.4, .1, 1.4], [4.9, -.15, -2.5], [4.9, -.15, -3.1], [1.4, .1, -1.9]], .07, S3P.hull);
      M.plate([[.9, 0, 3.4], [3.4, -.05, .6], [3.4, -.05, .1], [1.2, 0, .3]], .06, S3P.hull);
      M.plate([[1.0, .3, -2.4], [1.9, .8, -3.4], [1.9, .8, -3.8], [1.0, .3, -3.6]], .04, S3P.shld);
      M.cyl(2.3, -.2, .8, .06, .6, S3P.wpn, {n: 6});
    });
    M.box(0, -.35, 0, .5, .08, .8, S3P.pwr); M.box(0, .45, -1.5, .35, .08, .6, S3P.qdrv);
  }},
  retaliator: {label: "Aegis Retaliator", match: /retaliator/, colors: ["#9a9fa4", "#30343a", "#c8322a"], build(M){
    // Long bomber: wide forward body with canards, narrow spine, swept wings and V tails aft, bomb modules.
    M.loft([[-4.45, .3, .25, .3], [-.5, .5, .4, .25], [.5, 1.0, .5, .2], [3.0, 1.0, .5, .1], [4.0, .5, .35, 0], [4.5, .12, .1, -.05]], S3P.hull, {k: .4});
    M.with("glass", () => M.loft([[3.3, .3, .2, .5], [4.3, .25, .15, .15]], S3P.radr));
    M.cyl(0, .6, 2.6, .2, .06, S3P.wpn, {n: 10}); M.cyl(0, -.5, 2.0, .2, .06, S3P.wpn, {n: 10});
    M.mirror(() => {
      M.plate([[.9, .1, 3.3], [1.8, .1, 2.6], [1.8, .1, 2.4], [.9, .1, 2.8]], .04, S3P.hull);
      M.plate([[.45, .05, -.7], [2.6, -.05, -3.2], [2.6, -.05, -3.7], [.45, .05, -2.5]], .06, S3P.hull);
      M.plate([[.45, .25, -3.3], [1.4, .8, -4.0], [1.4, .8, -4.4], [.45, .25, -4.4]], .04, S3P.shld);
      M.box(1.4, -.35, -.1, .2, .2, .6, S3P.wpn);                                                    // torpedo modules
      M.box(.8, -.3, 3.9, .12, .12, .3, S3P.wpn);
      M.cyl(.3, .25, -4.45, .2, .08, S3P.thr);
      M.box(.8, .3, 1.0, .25, .15, .7, S3P.cool);
    });
    M.box(0, -.4, 1.5, .5, .08, .8, S3P.pwr); M.box(0, .45, -1.0, .3, .08, .6, S3P.qdrv);
  }},
  i400: {label: "Origin 400i", match: /400i|origin_400/, colors: ["#e6e6e3", "#3a3e44", "#c9a227"], build(M){
    // Long needle nose into a wide oval body, broad swept wings with drooping tip fins, raised top deck.
    M.loft([[-4.4, 0.75, 0.45, .1], [-3.0, 0.95, 0.55, .1], [-.5, 0.85, 0.52, .05], [.8, 0.55, 0.42, 0], [2.6, 0.25, 0.28, -.1], [4.4, 0.05, 0.08, -.2]], S3P.hull, {k: .5});
    M.loft([[-3.4, .5, .18, .5], [-1.0, .62, .22, .55], [.6, .4, .16, .45], [1.0, .12, .06, .38]], S3P.radr, {k: .5});
    M.with("glass", () => M.loft([[-.6, .38, .14, .62], [.4, .3, .12, .52], [.9, .1, .05, .42]], S3P.radr));
    M.with("dark", () => M.loft([[1.2, .22, .1, .2], [3.2, .12, .08, .02]], S3P.hull));
    M.mirror(() => {
      M.plate([[.9, -.05, .2], [2.3, -.1, -1.8], [2.3, -.1, -2.7], [.9, -.05, -4.0]], .1, S3P.hull);
      M.plate([[2.3, -.1, -1.8], [2.6, -.6, -2.2], [2.6, -.6, -2.6], [2.3, -.1, -2.7]], .04, S3P.shld);
      M.cyl(1.0, -.15, -.8, .22, .5, S3P.cool, {n: 10});
      M.cyl(.7, 0, -4.45, .25, .1, S3P.thr);
      M.cyl(.25, -.25, 2.0, .04, .3, S3P.wpn, {n: 6});
    });
    M.box(0, -.45, -2.0, .6, .1, .8, S3P.pwr); M.box(0, .5, -3.6, .4, .1, .4, S3P.qdrv);
  }},
  cutter: {label: "Drake Cutter", match: /cutter/, colors: ["#8c877d", "#34322e", "#d8a020"], build(M){
    // Boxy hull, nose cockpit, two big engine pods on short side pylons, swept tail fins.
    M.loft([[-4.3, 1.1, 0.95, .1], [2.8, 1.25, 1.05, .05], [3.8, 0.9, 0.9, -.05], [4.45, 0.7, 0.65, -.1]], S3P.hull, {k: .8});
    M.box(0, .8, 4.0, .45, .3, .35, S3P.radr);
    M.mirror(() => {
      M.bar([1.2, .1, .6], [1.9, .1, .6], .3, .3, S3P.hull);
      M.box(2.4, .1, .6, .55, .55, 1.25, S3P.thr);
      M.cyl(2.4, .1, -.8, .35, .15, S3P.thr);
      M.plate([[1.2, .5, -3.0], [2.0, .9, -4.1], [2.0, .9, -4.5], [1.2, .5, -4.2]], .05, S3P.shld);
      M.box(1.0, -.7, 2.0, .2, .25, .8, S3P.cool);
      M.cyl(.9, -1.0, 4.2, .05, .3, S3P.wpn, {n: 6});
    });
    M.box(0, -1.0, -1.0, .8, .1, 1.2, S3P.pwr); M.box(0, 1.1, -2.0, .5, .1, .7, S3P.qdrv);
  }},
