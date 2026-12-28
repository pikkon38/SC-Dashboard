  // More ship models (2.3+). Same rules as S3_SHIPS above: our own simplified shapes, built from
  // top, side and front reference views. Units are arbitrary (the view scales every model to fit);
  // most are in 1/100 of the reference picture's length, nose at +z.

  /* ---------- Aegis ---------- */
  gladius: {label: "Aegis Gladius", match: /gladius/, colors: ["#80847a", "#2a2c28", "#c8a030"], build(M){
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
  avenger: {label: "Aegis Avenger", match: /avenger/, colors: ["#e2e2e0", "#464a50", "#3a7bd5"], build(M){
    // Aegis light fighter, detailed: a blended delta lifting body (white on top, dark underneath, dark rim all the
    // way round), a raised spine with a long framed canopy and a dark ridge behind it, dark intake slots each side
    // of the spine, two canted tail fins, upturned wingtips, wing guns underneath and a cargo bay box in the belly.
    // planform half-width by z (nose +z), from the top reference
    const PL = [[-4.4, .55], [-3.6, .95], [-3.0, 2.0], [-2.7, 3.05], [-2.3, 3.2], [-1.0, 2.75], [0, 2.3], [1.0, 1.8], [2.0, 1.3], [3.0, .85], [3.8, .5], [4.3, .15]];
    const top = z => -.12 + .06 * Math.max(0, 1 - Math.abs(z + 1.2) / 3.6);
    const hw = z => { for(let q = 0; q < PL.length - 1; q++) if(z >= PL[q][0] && z <= PL[q + 1][0]) return PL[q][1] + (PL[q + 1][1] - PL[q][1]) * (z - PL[q][0]) / (PL[q + 1][0] - PL[q][0]); return .1; };
    const hh = z => .16 * (1 - .5 * Math.abs(z + 1.2) / 5.6), E = 1.51;
    // height of the upper skin at (x, z), so surface details sit on it
    const sy = (x, z) => top(z) + .08 + hh(z) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / (hw(z) * .985)), E)), 1 / E);
    // depth of the belly skin at (x, z)
    const by = (x, z) => top(z) - .06 - .1 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / (hw(z) * .97)), E)), 1 / E);
    // upper body (light) and belly (dark), both lofted from the same planform
    M.loft(PL.map(([z, w]) => [z, w * .985, hh(z), top(z) + .08]), S3P.hull, {k: .18});
    M.with("dark", () => M.loft(PL.map(([z, w]) => [z, w * .97, .1, top(z) - .06]), S3P.hull, {k: .18}));
    M.with("dark", () => M.loft([[-4.3, .4, .22, -.2], [-3.0, .55, .35, -.32], [-1.0, .62, .42, -.4], [1.0, .55, .4, -.38], [2.8, .4, .32, -.33], [3.9, .25, .22, -.28], [4.4, .08, .08, -.25]], S3P.hull, {k: .45}));
    // dark rim round the edge
    M.with("dark", () => M.loft(PL.map(([z, w]) => [z, w + .07, .06, top(z) - .02]), S3P.shld, {k: .1}));
    // raised fuselage / spine
    M.loft([[-4.45, .5, .35, .25], [-3.0, .7, .6, .35], [-1.0, .72, .62, .3], [1.0, .62, .52, .15], [2.5, .5, .42, .0], [3.6, .32, .3, -.12], [4.4, .08, .1, -.22]], S3P.hull, {k: .55});
        // canopy, frame hoops and dark ridge behind it
    M.with("glass", () => M.loft([[1.2, .22, .14, .55], [2.2, .3, .2, .42], [3.2, .28, .17, .22], [3.9, .14, .08, .02]], S3P.radr, {k: .7}));
    M.with("dark", () => { for(const [z, w, y] of [[1.6, .27, .55], [2.5, .31, .44], [3.3, .26, .26]]) M.loft([[z - .04, w, .2, y - .05], [z + .04, w, .2, y - .05]], S3P.radr, {k: .7}); });
    M.with("dark", () => M.bar([0, .64, 2.2], [0, .43, 3.6], .03, .03, S3P.radr));
    M.with("dark", () => M.loft([[-3.4, .12, .05, .84], [-2.0, .22, .08, .9], [.0, .2, .08, .9], [1.0, .14, .06, .76]], S3P.hull, {k: .6}));
    M.with("dark", () => { M.cyl(0, .95, .2, .16, .03, S3P.radr, {axis: "y", n: 16}); M.cyl(0, .98, .2, .08, .03, S3P.radr, {axis: "y", n: 12}); });
    for(let k = 0; k < 4; k++) M.with("stripe", () => M.box(0, .96, -.45 - k * .14, .13, .015, .03, S3P.hull));
    M.mirror(() => {
      // dark intake slot angled out from the spine, with louvres
      M.with("dark", () => M.hex([[.55, sy(.55, .8) - .05, .8], [1.15, sy(1.15, -.2) - .05, -.2], [1.25, sy(1.25, -1.6) - .05, -1.6], [.6, sy(.6, -.6) - .05, -.6], [.55, sy(.55, .8) + .03, .8], [1.15, sy(1.15, -.2) + .03, -.2], [1.25, sy(1.25, -1.6) + .03, -1.6], [.6, sy(.6, -.6) + .03, -.6]], S3P.cool));
      for(let k = 0; k < 5; k++) M.with("dark", () => M.box(.75 + k * .1, sy(.75 + k * .1, -.15 - k * .2) + .045, -.15 - k * .2, .12, .02, .03, S3P.cool));
      // panel ridges on the wing (raised strips that follow the leading edge)
      M.bar([.8, sy(.8, 2.2) + .01, 2.2], [2.5, sy(2.5, -1.4) + .01, -1.4], .08, .03, S3P.hull);
      M.with("dark", () => M.bar([1.1, sy(1.1, .9) + .005, .9], [2.9, sy(2.9, -2.2) + .005, -2.2], .025, .02, S3P.hull));
      // upturned wingtip with dark edge and nav light
      M.hex([[2.85, .02, -1.9], [3.35, .55, -2.35], [3.3, .55, -2.75], [2.75, .02, -2.8], [2.93, .02, -1.9], [3.43, .55, -2.35], [3.38, .55, -2.75], [2.83, .02, -2.8]], S3P.hull);
      M.with("dark", () => M.bar([2.87, .03, -1.9], [3.39, .57, -2.35], .05, .05, S3P.shld));
      M.with("stripe", () => M.box(3.4, .58, -2.55, .03, .03, .18, S3P.radr));
      // canted tail fin: white with a dark leading edge and dark root
      M.hex([[.45, .45, -2.3], [1.05, 1.15, -3.25], [1.05, 1.15, -3.85], [.45, .45, -4.1], [.55, .45, -2.3], [1.15, 1.15, -3.25], [1.15, 1.15, -3.85], [.55, .45, -4.1]], S3P.shld);
      M.with("dark", () => M.bar([.5, .47, -2.3], [1.1, 1.17, -3.25], .06, .06, S3P.shld));
      M.with("dark", () => M.box(.5, .42, -3.2, .12, .06, .9, S3P.shld));
      // rear deck vents and small sensor domes
      M.with("dark", () => { for(let k = 0; k < 3; k++) M.box(1.95, sy(1.95, -1.3 - k * .1) + .01, -1.3 - k * .1, .22, .015, .025, S3P.cool); });
      M.with("dark", () => M.cyl(2.35, sy(2.35, -1.25) + .01, -1.25, .09, .02, S3P.radr, {axis: "y", n: 12}));
      M.with("dark", () => M.cyl(.75, sy(.75, 2.75) + .01, 2.75, .1, .02, S3P.radr, {axis: "y", n: 12}));
      // underside: two guns per wing on pylons
      for(const [x, z] of [[1.35, .3], [2.1, -.6]]) {
        M.with("dark", () => M.box(x, by(x, z) - .04, z, .05, .05, .5, S3P.wpn));
        M.with("dark", () => { M.cyl(x, by(x, z) - .13, z + .3, .06, .55, S3P.wpn, {n: 8}); M.cyl(x, by(x, z) - .13, z + .9, .035, .2, S3P.wpn, {n: 6}); });
      }
      // white AEGIS panels under the wingtips
      M.hex([[2.3, by(2.3, -1.7) - .02, -1.7], [3.0, by(3.0, -2.35) - .02, -2.35], [2.85, by(2.85, -2.75) - .02, -2.75], [2.2, by(2.2, -2.6) - .02, -2.6], [2.3, by(2.3, -1.7) + .01, -1.7], [3.0, by(3.0, -2.35) + .01, -2.35], [2.85, by(2.85, -2.75) + .01, -2.75], [2.2, by(2.2, -2.6) + .01, -2.6]], S3P.hull);
      M.with("dark", () => { for(const z of [-.6, -1.4, -2.2]) M.cyl(1.0, by(1.0, z) - .005, z, .09, .015, S3P.radr, {axis: "y", n: 12}); });
      // engines: twin nozzles in the tail with inner rings
      M.with("dark", () => M.cyl(.28, .2, -4.3, .2, .2, S3P.thr, {n: 16}));
      M.with("stripe", () => M.cyl(.28, .2, -4.52, .14, .02, S3P.thr, {n: 16}));
      M.with("stripe", () => M.box(.4, .05, 4.05, .03, .03, .03, S3P.radr));
    });
    // belly: cargo bay box and keel, nose gun
    M.with("dark", () => M.prism([[-.7, -3.4], [.7, -3.4], [.7, -1.6], [-.7, -1.6]], -.5, -.32, S3P.pwr, .05));
    M.with("dark", () => M.box(0, -.58, .5, .22, .06, 1.8, S3P.hull));
    M.with("dark", () => { M.cyl(0, -.32, 4.2, .07, .35, S3P.wpn, {n: 8}); M.cyl(0, -.32, 4.6, .04, .1, S3P.wpn, {n: 6}); });
    M.box(0, .74, -2.9, .22, .05, .35, S3P.qdrv);
  }},

  /* ---------- Consolidated Outland ---------- */
  mustang: {label: "C.O. Mustang", match: /mustang/, colors: ["#a8a49a", "#2a2c2e", "#c85a2a"], build(M){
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
  cutlass: {label: "Drake Cutlass", match: /cutlass/, colors: ["#7a8084", "#282a2c", "#d0a030"], build(M){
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
  o300: {label: "Origin 300 series", match: /origin_3[0-5]\d|\b3[0-5]\di\b|_3[0-5][05][ipar]\b|300i|315p|325a|350r/, colors: ["#d8d8d6", "#2a3033", "#8a9aa6"], build(M){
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
  aurora: {label: "RSI Aurora", match: /aurora(?!_mk2)/, colors: ["#9a9ea4", "#2a2b2e", "#9a2a26"], build(M){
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
  nomad: {label: "C.O. Nomad", match: /nomad/, colors: ["#8a8a80", "#2a2826", "#c85a30"], build(M){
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
  prospector: {label: "MISC Prospector", match: /prospector/, colors: ["#a8a69a", "#2a2a2c", "#d0a030"], build(M){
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
  vulture: {label: "Drake Vulture", match: /vulture/, colors: ["#d8a060", "#2a2420", "#f0d0a0"], build(M){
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
  corsair: {label: "Drake Corsair", match: /corsair/, colors: ["#6a6a66", "#262626", "#d0a030"], build(M){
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
  carrack: {label: "Anvil Carrack", match: /carrack/, colors: ["#8a8c88", "#2e2e2e", "#c85a30"], build(M){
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
  hammerhead: {label: "Aegis Hammerhead", match: /hammerhead/, colors: ["#7a7c7e", "#2c2e30", "#9a9ea2"], build(M){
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
  reclaimer: {label: "Aegis Reclaimer", match: /reclaimer/, colors: ["#8a887c", "#2a2a28", "#d0a030"], build(M){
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
  caterpillar: {label: "Drake Caterpillar", match: /caterpillar/, colors: ["#6a625c", "#2a2420", "#9a3a2a"], build(M){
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
  vanguard: {label: "Aegis Vanguard", match: /vanguard/, colors: ["#6a7470", "#1e2a2a", "#b03030"], build(M){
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
  sabre: {label: "Aegis Sabre", match: /sabre/, colors: ["#6a6a6c", "#242426", "#b03030"], build(M){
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
  retaliator: {label: "Aegis Retaliator", match: /retaliator/, colors: ["#7e8288", "#2a2c30", "#b03030"], build(M){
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
  i400: {label: "Origin 400i", match: /400i|origin_400/, colors: ["#dcdcdc", "#2c2c2e", "#9aa0a8"], build(M){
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
  cutter: {label: "Drake Cutter", match: /cutter/, colors: ["#9a968a", "#2a2824", "#c8a030"], build(M){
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

  /* ---------- MISC / RSI (batch 1 cont.) ---------- */
  starlancer: {label: "MISC Starlancer", match: /starlancer/, colors: ["#8a8c8e", "#2a2c2e", "#c03030"], build(M){
    // Rounded nose cab into a long wide body, big boxy side pods, swept outer fins on the pods.
    M.loft([[-4.0, .9, .6, .1], [-3.2, 1.0, .7, .1], [.5, 1.0, .7, .1], [1.9, .75, .55, .05], [3.6, .6, .45, -.05], [4.4, .45, .3, -.1], [4.5, .2, .15, -.1]], S3P.hull, {k: .65});
    M.with("glass", () => M.loft([[3.4, .4, .12, .4], [4.2, .32, .1, .25], [4.45, .1, .05, .1]], S3P.radr));
    M.with("dark", () => { M.loft([[-3.2, .45, .15, .72], [-.5, .55, .18, .78], [1.5, .3, .12, .6]], S3P.hull, {k: .85}); M.cyl(0, 0, -4.1, .35, .12, S3P.thr); });
    M.mirror(() => {
      M.box(1.45, .05, -.9, .45, .45, 1.8, S3P.hull, {fw: .85, fh: .9});                                 // side pods
      M.with("dark", () => M.box(1.45, .52, -1.8, .3, .05, .6, S3P.cool));
      M.plate([[1.9, .1, -.3], [2.55, .15, -.6], [2.55, .15, -3.1], [1.9, .1, -2.6]], .07, S3P.hull);  // outer fins
      M.with("stripe", () => M.box(1.45, .1, .92, .3, .1, .04, S3P.hull));
      M.cyl(1.45, .05, -2.8, .3, .12, S3P.thr);
      M.cyl(.6, .2, 3.9, .05, .35, S3P.wpn);
      M.cyl(.7, .75, -.3, .2, .12, S3P.wpn, {axis: "y"});
    });
    M.box(0, -.6, -1, .6, .1, 1.2, S3P.pwr); M.box(0, .75, -2.2, .4, .1, .6, S3P.qdrv);
  }},
  polaris: {label: "RSI Polaris", match: /polaris/, colors: ["#7a7e84", "#2a2c30", "#3a7bd5"], build(M){
    // Long arrowhead corvette: narrow bow, widest amidships, then four engine pods in an X at the stern.
    M.loft([[-4.2, 1.3, .45, 0], [-2.3, 1.9, .5, 0], [-.5, 2.0, .5, 0], [1.2, 1.5, .45, 0], [3.2, .95, .4, -.05], [4.3, .55, .3, -.1], [4.5, .2, .1, -.1]], S3P.hull, {k: .4});
    M.with("dark", () => { M.loft([[-3.8, .5, .12, .5], [-.8, .7, .15, .55], [2.2, .4, .12, .45]], S3P.hull, {k: .85}); M.box(0, .7, -1.6, .5, .12, 1.2, S3P.radr); });
    M.with("glass", () => M.box(0, .3, 4.0, .35, .08, .12, S3P.radr));
    M.with("stripe", () => M.mirror(() => { M.bar([1.2, .2, 2.6], [1.9, .25, -.4], .08, .1, S3P.hull); M.bar([1.95, .25, -.8], [1.6, .25, -3.4], .08, .1, S3P.hull); }));
    M.mirror(() => {
      for(const y of [.85, -.85]){
        M.with("dark", () => M.box(1.3, y, -3.6, .38, .3, .85, S3P.thr));
        M.cyl(1.3, y, -4.45, .25, .08, S3P.thr);
        M.plate([[1.55, y, -3.0], [2.6, y * 1.6, -3.6], [2.6, y * 1.6, -3.9], [1.55, y, -4.2]], .03, S3P.shld);
      }
      M.cyl(1.0, .45, .4, .22, .1, S3P.wpn, {axis: "y"}); M.cyl(1.2, -.45, -1.2, .22, .1, S3P.wpn, {axis: "y"});
      M.cyl(.4, -.05, 3.2, .1, .9, S3P.wpn);                                                       // torpedo tubes
    });
    M.cyl(0, .55, 1.6, .3, .1, S3P.wpn, {axis: "y"});
    M.box(0, -.4, 0, 1.0, .1, 1.6, S3P.pwr); M.box(0, .5, -2.8, .6, .1, .6, S3P.qdrv);
  }},

  /* ---------- batch 1 (cont.) ---------- */
  conni: {label: "RSI Constellation", match: /constellation(?!_mk5)|andromeda|aquila|(?<!cen)taurus|phoenix/, colors: ["#7a8086", "#2f3438", "#3a7bd5"], build(M){
    // Framed bridge at the bow, forward wing pods, slim neck, long main hull with four big engine pods aft.
    M.loft([[-4.45, .8, .5, 0], [-3.6, 1.0, .55, 0], [1.0, 1.0, .55, 0], [1.4, .55, .4, .05], [1.6, .55, .4, .05], [2.0, .85, .45, .05], [3.8, .8, .4, 0], [4.3, .55, .3, -.05]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[3.7, .55, .25, .15], [4.25, .45, .18, .05], [4.5, .2, .08, 0]], S3P.radr));
    M.with("dark", () => { M.loft([[-3.8, .5, .12, .55], [0, .65, .15, .58], [.9, .4, .1, .55]], S3P.hull, {k: .85}); M.box(0, .62, 2.8, .45, .08, .6, S3P.radr); });
    M.cyl(0, .6, -.6, .3, .1, S3P.wpn, {axis: "y"}); M.cyl(0, -.6, 2.6, .25, .1, S3P.wpn, {axis: "y"});
    M.mirror(() => {
      M.box(1.15, .1, 2.6, .35, .18, 1.0, S3P.hull, {fw: .7});                                     // forward wing pods
      M.cyl(1.25, .05, 3.7, .06, .3, S3P.wpn);
      for(const [x, y] of [[1.35, .45], [1.45, -.5]]){
        M.box(x, y, -2.3, .5, .28, 2.0, S3P.thr, {fw: .75, fh: .8});                                // engine pods
        M.with("dark", () => M.box(x, y + (y > 0 ? .25 : -.25), -2.8, .32, .05, 1.2, S3P.thr));
        M.cyl(x, y, -4.35, .22, .08, S3P.thr);
        M.with("stripe", () => M.box(x + .5, y, -1.3, .02, .05, .6, S3P.hull));
      }
      M.plate([[1.0, .3, -1.2], [2.0, .5, -2.3], [2.0, .5, -3.6], [1.0, .3, -3.4]], .04, S3P.shld);
    });
    M.box(0, -.5, -1.5, .6, .08, 1.5, S3P.pwr); M.box(0, .62, -2.8, .4, .08, .8, S3P.qdrv);
  }},
  c1: {label: "Crusader C1 Spirit", match: /spirit/, colors: ["#d0d0d0", "#2a2a2c", "#3a8ac8"], build(M){
    // Slim spine with a raised cabin, broad swept wings, engine blocks at the wing roots.
    M.loft([[-4.4, .45, .35, 0], [-1.5, .5, .4, 0], [2.2, .48, .38, 0], [3.8, .3, .25, -.05], [4.5, .08, .06, -.1]], S3P.hull, {k: .6});
    M.with("glass", () => M.loft([[2.6, .25, .12, .3], [3.6, .22, .1, .2], [4.1, .08, .04, .1]], S3P.radr));
    M.with("stripe", () => M.mirror(() => M.bar([.47, .05, 4.0], [.5, .05, -4.3], .04, .08, S3P.hull)));
    M.with("dark", () => M.box(0, .42, -.5, .3, .05, 2.2, S3P.hull));
    M.mirror(() => {
      M.plate([[.5, -.05, 1.45], [4.2, -.25, -.95], [4.2, -.25, -2.4], [.5, -.05, -3.3]], .08, S3P.hull);
      M.with("dark", () => M.box(1.3, .05, -2.6, .32, .25, .75, S3P.thr));
      M.cyl(1.3, .05, -3.4, .2, .08, S3P.thr);
      M.with("stripe", () => M.bar([4.15, -.2, -.95], [4.15, -.2, -2.3], .06, .1, S3P.hull));
      M.cyl(4.1, -.32, -1.2, .05, .45, S3P.wpn);
    });
    M.box(0, -.4, 0, .35, .08, 1.0, S3P.pwr); M.box(0, .45, -2.2, .25, .08, .5, S3P.qdrv);
  }},
  c2: {label: "Crusader C2 Hercules", match: /hercules|starlifter/, colors: ["#dedede", "#2a2a2c", "#b03030"], build(M){
    // Big lifting body: pointed nose, wide delta hull, an open cargo bay between two aft prongs, side engine pods.
    M.loft([[-1.6, 1.15, .7, .2], [-.4, 1.7, .78, .15], [.9, 1.7, .75, .1], [1.8, 1.4, .7, .1], [3.0, .9, .5, .05], [4.0, .45, .3, -.05], [4.45, .12, .1, -.1]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[3.2, .3, .12, .45], [4.0, .22, .1, .25], [4.3, .06, .04, .1]], S3P.radr));
    M.mirror(() => {
      M.plate([[1.6, .05, .9], [2.3, -.05, -1.5], [2.1, -.05, -1.5], [.9, .05, .9]], .35, S3P.hull, "y", .7);  // shoulders
      M.box(1.6, .15, -2.95, .48, .55, 1.5, S3P.hull, {fw: .9});                                     // aft prongs
      M.with("stripe", () => { M.bar([1.15, .72, -.6], [1.15, .72, -4.3], .14, .04, S3P.hull); M.bar([1.15, .72, -.6], [.2, .72, .6], .14, .04, S3P.hull); });
      M.with("dark", () => M.box(2.1, -.1, -1.0, .2, .3, .8, S3P.hull));
      M.box(2.35, -.25, .4, .35, .3, .75, S3P.thr, {fw: .85});                                      // engine pods
      M.cyl(2.35, -.25, -.4, .25, .1, S3P.thr);
      M.plate([[2.0, .2, -.2], [3.1, .1, -.4], [3.1, .1, -1.7], [2.0, .2, -1.7]], .06, S3P.hull);    // outer wings
      M.plate([[1.7, .55, -2.6], [2.3, 1.1, -3.6], [2.3, 1.1, -4.2], [1.7, .55, -4.3]], .05, S3P.shld);
    });
    M.box(0, .6, -2.4, 1.2, .14, 2.0, S3P.hull);                                                     // roof over the bay
    M.with("dark", () => { M.box(0, -.25, -2.6, 1.05, .45, 1.6, S3P.hull); M.cyl(0, -.7, .5, .22, .1, S3P.wpn, {axis: "y"}); });
    M.box(0, -.65, -.5, .6, .08, 1.0, S3P.pwr); M.box(0, .75, -1.2, .4, .08, .6, S3P.qdrv);
  }},
  msr: {label: "Crusader Mercury Star Runner", match: /mercury|star_?runner|msr/, colors: ["#d8d8dc", "#2a2a2c", "#c03030"], build(M){
    // Long flat courier: raised white top deck forward, broad side hulls that droop at the tips, engines aft.
    M.loft([[-4.4, .7, .5, 0], [-2.0, .75, .55, 0], [1.5, .7, .55, 0], [3.4, .55, .35, -.1], [4.45, .2, .1, -.2]], S3P.hull, {k: .6});
    M.loft([[-1.8, .5, .2, .55], [1.0, .55, .3, .6], [3.6, .35, .15, .3], [4.2, .1, .05, .05]], S3P.hull, {k: .6});   // top deck
    M.with("glass", () => M.loft([[3.6, .3, .12, .2], [4.2, .22, .08, .05], [4.4, .06, .03, -.05]], S3P.radr));
    M.with("dark", () => { M.box(0, .6, -2.6, .45, .1, 1.6, S3P.hull); M.cyl(0, .9, .6, .32, .1, S3P.radr, {axis: "y"}); });
    M.mirror(() => {
      M.plate([[.7, .1, 3.1], [3.8, -.35, .2], [3.8, -.35, -4.2], [.7, .1, -4.3]], .22, S3P.hull, "y", .6);   // side hulls
      M.with("dark", () => M.plate([[2.0, -.2, -2.6], [3.85, -.45, -2.9], [3.85, -.45, -4.3], [2.0, -.2, -4.3]], .2, S3P.thr));
      M.with("stripe", () => M.bar([.85, .32, 2.6], [3.7, -.1, .0], .1, .06, S3P.hull));
      M.cyl(1.0, 0, -4.4, .3, .12, S3P.thr); M.cyl(2.9, -.3, -4.4, .25, .1, S3P.thr);
      M.cyl(.75, -.4, 3.4, .05, .4, S3P.wpn);
    });
    M.box(0, -.5, 0, .5, .08, 1.2, S3P.pwr); M.box(0, .62, -1.0, .35, .08, .6, S3P.qdrv);
  }},
  pisces: {label: "Anvil C8 Pisces", match: /pisces|_c8/, colors: ["#d0d0d0", "#2a2a2c", "#b03030"], build(M){
    // Short wide snub: rounded body with an open cockpit/ramp front, swept wings aft with dark tips.
    M.loft([[-4.4, 1.6, .7, 0], [-2.5, 1.9, .8, 0], [1.0, 1.9, .82, 0], [3.2, 1.65, .75, -.05], [4.3, 1.3, .6, -.1], [4.5, 1.0, .45, -.1]], S3P.hull, {k: .55});
    M.with("glass", () => M.box(0, .2, 4.35, .9, .35, .15, S3P.radr, {fw: .9}));
    M.with("dark", () => { M.loft([[-3.6, .8, .15, .75], [0, 1.0, .18, .8], [2.6, .7, .15, .72]], S3P.hull, {k: .85}); M.cyl(0, .9, -1.0, .45, .1, S3P.radr, {axis: "y"}); });
    M.mirror(() => {
      M.plate([[1.8, -.1, .1], [4.4, .05, -1.85], [4.4, .05, -2.4], [1.8, -.1, -4.3]], .1, S3P.hull);
      M.with("dark", () => M.plate([[3.4, 0, -1.1], [4.45, .06, -1.85], [4.45, .06, -2.45], [3.4, 0, -3.0]], .11, S3P.hull));
      M.with("stripe", () => M.bar([1.95, .1, -.2], [4.2, .2, -1.8], .06, .08, S3P.hull));
      M.cyl(.9, -.1, -4.45, .3, .1, S3P.thr);
      M.cyl(2.0, -.35, 1.8, .06, .5, S3P.wpn);
    });
    M.box(0, -.65, 0, .8, .08, 1.5, S3P.pwr); M.box(0, .75, -2.4, .5, .08, .6, S3P.qdrv);
  }},
  zeus: {label: "RSI Zeus Mk II", match: /zeus/, colors: ["#d8d8d4", "#2a2a2c", "#c8a030"], build(M){
    // Big flat delta: slim spine with the cockpit up front, wide swept wings with upturned tips.
    M.loft([[-4.4, .5, .4, .05], [-2.0, .7, .45, .05], [1.0, .6, .42, 0], [3.4, .35, .3, -.05], [4.5, .06, .06, -.1]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[2.4, .3, .14, .38], [3.4, .25, .12, .25], [4.0, .08, .04, .1]], S3P.radr));
    M.with("dark", () => M.loft([[-3.8, .3, .1, .42], [-.5, .4, .12, .45], [2.0, .25, .1, .38]], S3P.hull, {k: .85}));
    M.mirror(() => {
      M.plate([[.5, 0, 3.8], [3.4, -.15, -2.6], [3.4, -.15, -3.2], [.5, 0, -4.2]], .1, S3P.hull);
      M.plate([[3.2, -.1, -2.4], [3.55, .7, -2.9], [3.55, .7, -3.3], [3.2, -.1, -3.3]], .05, S3P.shld, "x");   // upturned tips
      M.with("stripe", () => M.bar([.7, .1, 3.3], [3.1, -.05, -2.2], .06, .12, S3P.hull));
      M.with("dark", () => M.box(1.3, .15, -3.0, .4, .2, 1.0, S3P.thr));
      M.cyl(1.3, .15, -4.05, .22, .1, S3P.thr);
      M.cyl(.6, -.3, 3.0, .05, .4, S3P.wpn);
    });
    M.box(0, -.4, 0, .4, .08, 1.2, S3P.pwr); M.box(0, .48, -2.4, .3, .08, .6, S3P.qdrv);
  }},
  hullc: {label: "MISC Hull C", match: /hull_?c|hull c/, colors: ["#b8bcc0", "#2a2c2e", "#3a7bd5"], build(M){
    // Long thin spine: small cockpit at the bow, a cross of cargo arms amidships, a big engine block aft.
    M.loft([[-2.3, .3, .3, 0], [3.8, .3, .3, 0], [4.2, .4, .38, 0], [4.45, .25, .25, 0]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[3.9, .25, .2, .15], [4.45, .12, .1, .05]], S3P.radr));
    M.loft([[-4.45, .7, .7, 0], [-3.9, 1.0, .95, 0], [-2.9, .95, .9, 0], [-2.2, .45, .45, 0]], S3P.hull, {k: .6});
    M.with("stripe", () => M.cyl(0, 0, -2.75, .97, .05, S3P.hull, {n: 32}));
    M.with("dark", () => { for(const z of [1.4, -.4]) M.cyl(0, 0, z, .45, .12, S3P.shld, {n: 24}); });
    for(const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
      M.box(ax * 1.1, ay * 1.1, .5, ax ? .75 : .2, ay ? .75 : .2, .7, S3P.hull);                    // cargo arms
      M.with("dark", () => M.box(ax * 1.1, ay * 1.1, .5, ax ? .72 : .22, ay ? .72 : .22, .04, S3P.hull));
    }
    M.mirror(() => { for(const y of [.55, -.55]){ M.with("dark", () => M.box(.7, y, -3.8, .3, .3, .6, S3P.thr)); M.cyl(.7, y, -4.45, .22, .08, S3P.thr); } });
    M.box(0, -.35, 2.5, .2, .06, .6, S3P.pwr); M.box(0, .4, 2.5, .2, .06, .6, S3P.qdrv);
  }},
  mole: {label: "ARGO MOLE", match: /mole/, colors: ["#d8d4c4", "#24302e", "#c8a030"], build(M){
    // Tall boxy mining ship: cab forward, three mining arms on top and sides, wide engine blocks at the stern.
    M.loft([[-3.0, 1.15, .9, 0], [1.8, 1.2, .95, 0], [3.4, 1.0, .85, -.05], [4.3, .75, .65, -.15], [4.5, .5, .45, -.2]], S3P.hull, {k: .78});
    M.with("glass", () => M.box(0, .25, 4.3, .55, .3, .15, S3P.radr, {fw: .85}));
    M.with("stripe", () => M.mirror(() => M.box(1.18, .3, 2.5, .04, .12, 1.4, S3P.hull)));
    M.with("dark", () => M.box(0, .96, .3, .7, .06, 2.2, S3P.hull));
    M.box(0, 1.15, .5, .25, .25, .6, S3P.wpn); M.cyl(0, 1.2, 1.6, .1, .9, S3P.wpn);                   // top mining arm
    M.mirror(() => {
      M.box(1.45, .2, .5, .25, .25, .6, S3P.wpn); M.cyl(1.55, .2, 1.6, .1, .9, S3P.wpn);              // side mining arms
      M.box(1.9, 0, -3.4, .8, .95, 1.0, S3P.thr, {fw: .9});                                         // engine blocks
      M.with("dark", () => M.box(2.4, .7, -3.4, .25, .3, .7, S3P.thr));
      M.cyl(1.9, .4, -4.45, .3, .08, S3P.thr); M.cyl(1.9, -.4, -4.45, .3, .08, S3P.thr);
      M.box(1.25, -.2, -1.4, .2, .45, .8, S3P.cool);
    });
    M.box(0, -.95, 0, .7, .08, 1.5, S3P.pwr); M.box(0, .9, -2.6, .5, .08, .6, S3P.qdrv);
  }},

  /* ---------- Batch 2 (ships not in the RSI Fankit) ---------- */
  hurricane: {label: "Anvil Hurricane", match: /hurricane/, colors: ["#8e8f88", "#232628", "#a8302a"], build(M){
    // Flat dart: long pointed nose, wide middle with a big dorsal turret ring, two engines at the stern.
    M.loft([[-3.3, 1.05, .45, .15], [-2.0, 1.25, .55, .1], [-.5, 1.5, .55, .05], [1.0, 1.6, .5, 0], [2.0, 1.25, .42, -.05],
      [3.0, .7, .34, -.1], [4.0, .36, .24, -.15], [4.45, .1, .08, -.15]], S3P.hull, {k: .62});
    M.with("dark", () => M.loft([[.2, 1.0, .1, .45], [2.4, .55, .08, .33], [3.9, .18, .05, .14]], S3P.hull, {k: .8}));
    M.with("glass", () => M.loft([[2.4, .3, .14, .38], [3.1, .3, .17, .3], [3.8, .14, .08, .16]], S3P.radr, {k: .5}));
    M.with("stripe", () => M.cyl(0, .5, -1.1, 1.55, .07, S3P.hull, {axis: "y", n: 32}));
    M.with("dark", () => M.cyl(0, .6, -1.1, .72, .14, S3P.wpn, {axis: "y", n: 24}));
    M.mirror(() => {
      M.cyl(.35, 1.0, -.2, .06, .95, S3P.wpn, {n: 8});                                                    // turret guns
      M.plate([[1.35, .05, -.3], [3.85, -.35, -1.7], [3.85, -.35, -2.55], [1.35, .05, -2.0]], .1, S3P.hull);
      M.with("stripe", () => M.plate([[1.6, .02, -.9], [3.7, -.3, -1.9], [3.7, -.3, -2.1], [1.6, .02, -1.5]], .11, S3P.hull));
      M.with("dark", () => M.box(.95, .1, -3.0, .5, .45, .6, S3P.thr));
      M.cyl(.95, .1, -3.75, .42, .2, S3P.thr, {r2: .46});
      M.with("dark", () => M.plate([[1.45, .3, -2.9], [1.75, .95, -3.6], [1.75, .95, -4.3], [1.45, .3, -4.3]], .06, S3P.shld, "x"));
      M.with("dark", () => M.cyl(.62, -.12, 3.95, .07, .55, S3P.wpn, {n: 8}));
      M.box(1.3, 0, .6, .22, .18, .45, S3P.cool);
    });
    M.box(0, -.5, .5, .4, .08, .8, S3P.pwr); M.box(0, .5, -2.6, .3, .08, .4, S3P.qdrv);
  }},
  hawk: {label: "Anvil Hawk", match: /hawk/, colors: ["#b0b0b0", "#2a2a2c", "#c03028"], build(M){
    // Slim fuselage, big swept wings that droop to the tips, and long stabiliser blades in a V at the back.
    M.loft([[-3.4, .45, .4, .1], [-1.5, .6, .5, .1], [.5, .72, .58, .05], [2.3, .7, .5, 0], [3.6, .55, .42, -.05], [4.35, .3, .25, -.1]], S3P.hull, {k: .75});
    M.with("glass", () => M.loft([[2.4, .4, .18, .45], [3.4, .42, .2, .35], [4.25, .2, .1, .1]], S3P.radr, {k: .6}));
    M.cyl(0, 0, 1.3, .95, .45, S3P.hull, {n: 28});
    M.with("dark", () => M.cyl(0, .55, 1.3, .4, .12, S3P.radr, {axis: "y"}));
    M.with("dark", () => M.box(0, .05, -3.0, .5, .15, .12, S3P.hull));
    M.mirror(() => {
      M.plate([[.8, -.05, 3.5], [5.7, -1.0, .3], [5.7, -1.0, -.75], [.8, -.05, -.2]], .12, S3P.hull);
      M.with("dark", () => M.plate([[1.6, -.25, 2.4], [5.2, -.95, .2], [5.2, -.95, -.1], [1.6, -.25, 1.9]], .13, S3P.hull));
      M.with("stripe", () => M.box(5.6, -1.0, -.1, .1, .08, .3, S3P.radr));
      M.plate([[1.3, .45, 1.0], [2.5, 1.0, .8], [2.5, 1.0, -4.4], [1.3, .45, -3.6]], .12, S3P.shld);
      M.with("stripe", () => M.box(2.5, 1.0, -4.3, .1, .1, .12, S3P.shld));
      M.with("dark", () => M.cyl(.9, .2, -1.2, .35, 1.2, S3P.thr, {r2: .3}));
      M.with("dark", () => M.cyl(.5, -.55, 2.0, .07, 1.3, S3P.wpn, {n: 8}));
      M.box(1.0, -.3, .2, .2, .2, .5, S3P.cool);
    });
    M.box(0, -.5, -.5, .3, .08, .8, S3P.pwr); M.box(0, .45, -1.5, .25, .08, .6, S3P.qdrv);
  }},
  terrapin: {label: "Anvil Terrapin", match: /terrapin/, colors: ["#7a7e80", "#2a2c2e", "#b03030"], build(M){
    // Armoured slab: wide flat hull, big dorsal dome, two small engine pods forward and two tall ones aft.
    M.loft([[-4.4, 1.4, .8, .05], [-3.0, 2.0, 1.0, .05], [-1.5, 2.5, 1.05, 0], [1.5, 2.5, 1.0, -.05], [3.3, 2.2, .85, -.15],
      [4.1, 1.3, .6, -.3], [4.5, .7, .4, -.35]], S3P.hull, {k: .85});
    M.with("dark", () => M.cyl(0, 1.0, -.1, 1.1, .12, S3P.shld, {axis: "y", n: 32}));
    M.cyl(0, 1.15, -.1, .6, .12, S3P.radr, {axis: "y", n: 24});
    M.with("glass", () => M.box(0, .25, 4.25, .55, .25, .2, S3P.radr, {fw: .7}));
    M.with("dark", () => M.box(0, .9, -3.3, .8, .12, 1.0, S3P.hull));
    M.mirror(() => {
      M.with("stripe", () => M.box(2.52, .3, .4, .05, .1, 2.6, S3P.hull));
      M.with("dark", () => M.box(3.2, -.05, 1.7, .4, .45, .6, S3P.thr));
      M.cyl(3.2, -.05, 1.0, .3, .12, S3P.thr);
      M.box(3.15, .5, -2.7, .55, 1.3, .8, S3P.thr, {fh: .9});
      M.with("dark", () => M.cyl(3.15, 0, -3.55, .42, .15, S3P.thr));
      M.with("dark", () => M.cyl(3.6, 1.6, 1.7, .05, .5, S3P.radr, {axis: "y", n: 8}));
      M.with("dark", () => M.cyl(1.1, -.75, 3.9, .1, .6, S3P.wpn, {n: 8}));
      M.box(2.2, .55, 2.6, .3, .1, .3, S3P.cool);
    });
    M.box(0, -1.0, 0, 1.0, .08, 1.6, S3P.pwr); M.box(0, .95, 2.2, .5, .08, .6, S3P.qdrv);
  }},
  ares: {label: "Crusader Ares Star Fighter", match: /(^|_)ares(_|$)|starfighter/, colors: ["#d4d4d4", "#3a3232", "#b03a32"], build(M){
    // Delta fighter: slim fuselage, big swept delta wings, two heavy engine blocks, one huge cannon off to one side.
    M.loft([[-4.0, .65, .55, .05], [-2.0, .75, .6, .05], [1.0, .72, .55, 0], [2.6, .62, .45, -.05], [3.6, .5, .32, -.15], [4.4, .15, .1, -.25]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[2.0, .38, .2, .5], [3.0, .4, .22, .38], [3.9, .18, .1, .1]], S3P.radr, {k: .6}));
    M.with("dark", () => M.box(0, .62, -1.5, .4, .06, 1.6, S3P.hull));
    M.with("dark", () => M.cyl(-1.35, .05, 2.0, .2, 2.4, S3P.wpn, {n: 12, r2: .17}));              // the big cannon
    M.mirror(() => {
      M.plate([[.85, 0, 3.5], [4.85, -.4, -1.1], [4.85, -.4, -4.0], [.85, 0, -4.0]], .13, S3P.hull);
      M.with("dark", () => M.plate([[1.6, -.1, 2.2], [4.9, -.45, -1.0], [4.9, -.45, -1.4], [1.6, -.1, 1.6]], .15, S3P.hull));
      M.with("stripe", () => M.plate([[2.5, -.15, -1.7], [4.5, -.38, -1.9], [4.5, -.38, -2.05], [2.5, -.15, -1.85]], .15, S3P.hull));
      M.with("dark", () => M.box(1.45, .1, -2.4, .5, .5, 1.85, S3P.thr));
      M.cyl(1.45, .1, -4.25, .48, .15, S3P.thr);
      M.with("dark", () => M.box(3.2, -.35, -2.6, .15, .1, .9, S3P.wpn));
      M.box(1.0, .35, -.2, .2, .15, .5, S3P.cool);
    });
    M.box(0, -.55, -.5, .35, .07, 1.0, S3P.pwr); M.box(0, .55, .8, .25, .07, .5, S3P.qdrv);
  }},
  scorpius: {label: "RSI Scorpius", match: /scorpius/, colors: ["#7a7e84", "#26282c", "#3a7bd5"], build(M){
    // Two-seat heavy fighter: slim twin-pronged nose, wing-root blocks, four long swept wings in an X.
    M.loft([[-3.0, .7, .5, 0], [-1.0, .9, .55, 0], [1.0, .9, .5, 0], [2.6, .65, .38, -.05], [3.6, .45, .28, -.1], [4.2, .2, .15, -.12]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[2.6, .3, .18, .4], [3.4, .3, .2, .3], [4.0, .15, .1, .1]], S3P.radr, {k: .6}));
    M.with("dark", () => M.box(0, .55, -.6, .35, .1, 1.8, S3P.wpn));                              // dorsal turret rail
    M.mirror(() => {
      M.with("dark", () => M.loft([[2.4, .12, .12, 0], [4.0, .1, .1, 0], [4.45, .03, .03, 0]], S3P.hull, {x: .62}));   // nose prongs
      M.box(1.55, 0, -.4, .7, .55, 1.6, S3P.hull, {fw: .75});                                      // wing-root block
      M.with("stripe", () => M.box(1.9, .5, .3, .4, .04, .3, S3P.radr));
      for(const s of [1, -1]){
        M.plate([[2.1, .3 * s, 1.0], [7.2, 2.9 * s, -2.2], [7.2, 2.9 * s, -4.1], [2.1, .3 * s, -2.5]], .11, s > 0 ? S3P.shld : S3P.hull);
        M.with("dark", () => M.cyl(7.25, 2.95 * s, -2.9, .07, 1.1, S3P.wpn, {n: 8}));
      }
      M.cyl(.6, 0, -3.35, .38, .35, S3P.thr);
      M.box(1.3, -.3, 1.0, .2, .15, .4, S3P.cool);
    });
    M.box(0, -.5, 0, .35, .07, 1.0, S3P.pwr); M.box(0, .5, 1.5, .25, .07, .4, S3P.qdrv);
  }},
  buccaneer: {label: "Drake Buccaneer", match: /buccaneer/, colors: ["#7a7a72", "#262624", "#c08a2a"], build(M){
    // Bare-bones interceptor: big glass cockpit up front, two fat round engines high on the sides, small wings above them.
    M.loft([[-3.8, .8, .55, 0], [-1.0, .9, .65, 0], [.9, .85, .6, -.05], [2.6, .6, .5, -.15], [3.8, .45, .35, -.3], [4.45, .2, .15, -.4]], S3P.hull, {k: .72});
    M.with("glass", () => M.loft([[1.8, .5, .3, .35], [3.2, .45, .32, .1], [4.3, .2, .12, -.3]], S3P.radr, {k: .55}));
    M.with("dark", () => M.box(0, .6, -1.5, .45, .08, 2.0, S3P.hull));
    M.mirror(() => {
      M.cyl(2.4, .75, -1.3, .55, 2.0, S3P.thr, {r2: .6});
      M.with("stripe", () => M.cyl(2.4, .75, .72, .62, .04, S3P.thr));
      M.with("dark", () => M.cyl(2.4, .75, .75, .35, .06, S3P.cool));
      M.plate([[3.0, 1.0, -.2], [4.9, .8, -.7], [4.9, .8, -1.6], [3.0, 1.0, -2.7]], .1, S3P.hull);
      M.bar([.9, .3, -.5], [1.9, .6, -.8], .9, .14, S3P.hull);
      M.plate([[.9, .2, -.6], [1.65, .25, -1.5], [1.65, .25, -4.0], [.9, .2, -3.3]], .08, S3P.shld);
      M.with("dark", () => M.cyl(4.95, .75, -.8, .06, .7, S3P.wpn, {n: 8}));
      M.with("dark", () => M.cyl(.55, -.5, 2.4, .07, .8, S3P.wpn, {n: 8}));
    });
    M.box(0, -.6, -1, .4, .07, 1.0, S3P.pwr); M.box(0, .62, 0, .3, .07, .5, S3P.qdrv);
  }},
  herald: {label: "Drake Herald", match: /herald/, colors: ["#6a6e70", "#2a2c2c", "#c8a030"], build(M){
    // Data runner: small cockpit at the tip, body swelling into a huge engine block, pipes along the sides.
    M.loft([[-4.3, .9, .9, -.05], [-3.0, 1.15, 1.25, 0], [-1.0, 1.5, 1.4, 0], [.5, 1.3, 1.2, -.1], [2.0, .85, .85, -.3], [3.5, .62, .55, -.55], [4.4, .4, .35, -.7]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[3.2, .45, .3, -.15], [3.9, .42, .28, -.35], [4.45, .22, .14, -.6]], S3P.radr, {k: .55}));
    M.with("dark", () => M.box(0, 1.35, -1.6, .8, .1, 1.1, S3P.hull));
    M.with("dark", () => M.cyl(0, .55, -3.85, .85, .5, S3P.thr));
    M.cyl(0, -.7, -3.9, .7, .45, S3P.thr);
    M.mirror(() => {
      M.plate([[1.45, .3, -.2], [2.35, .25, -.5], [2.35, .25, -1.2], [1.45, .3, -1.5]], .07, S3P.shld);
      M.with("dark", () => M.cyl(1.3, .4, -2.7, .14, 1.0, S3P.cool, {n: 10}));
      M.with("dark", () => M.cyl(1.25, -.1, -2.6, .12, 1.0, S3P.cool, {n: 10}));
      M.with("stripe", () => M.box(1.52, -.3, -.8, .03, .2, .5, S3P.hull));
      M.with("dark", () => M.cyl(.5, -.75, 2.4, .06, .6, S3P.wpn, {n: 8}));
    });
    M.box(0, -1.3, -1, .6, .07, 1.0, S3P.pwr); M.box(0, 1.3, .3, .4, .07, .6, S3P.qdrv);
  }},
  gladiator: {label: "Anvil Gladiator", match: /gladiator/, colors: ["#a8a8a8", "#2a2a2c", "#b0302a"], build(M){
    // Carrier bomber: slim nose, round bomb bay in the middle, short swept wings, rear stabilisers and a tapered tail.
    M.loft([[-4.4, .45, .4, .05], [-3.5, .9, .6, .05], [-1.5, 1.05, .7, .05], [.5, 1.05, .7, 0], [1.8, .65, .55, -.05], [3.4, .45, .4, -.1], [4.45, .25, .2, -.15]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[1.4, .4, .2, .5], [2.2, .42, .24, .42], [3.0, .25, .12, .3]], S3P.radr, {k: .6}));
    M.with("dark", () => M.cyl(0, .72, -.4, 1.1, .08, S3P.wpn, {axis: "y", n: 32}));
    M.cyl(0, .82, -.4, .7, .06, S3P.hull, {axis: "y", n: 24});
    M.mirror(() => {
      M.plate([[1.05, 0, 2.2], [4.3, -.45, 1.2], [4.3, -.45, .7], [1.05, 0, -1.1]], .12, S3P.hull);
      M.with("stripe", () => M.plate([[1.7, -.05, 1.6], [3.0, -.25, .85], [3.0, -.25, .45], [1.7, -.05, .3]], .13, S3P.hull));
      M.with("stripe", () => M.box(4.3, -.25, .9, .08, .22, .25, S3P.hull));
      M.with("dark", () => M.cyl(1.1, .05, -2.1, .35, 1.0, S3P.thr, {r2: .32}));
      M.plate([[1.0, .1, -1.6], [3.0, .25, -2.6], [3.0, .25, -4.3], [1.0, .1, -4.2]], .08, S3P.shld);
      M.with("dark", () => M.plate([[.7, .5, -1.6], [.75, 1.1, -2.2], [.75, 1.1, -2.6], [.7, .5, -2.6]], .04, S3P.shld, "x"));
      M.with("dark", () => M.cyl(.55, .95, 2.3, .06, .7, S3P.wpn, {n: 8}));
      M.box(1.0, -.4, .5, .25, .15, .5, S3P.cool);
    });
    M.box(0, -.6, 0, .5, .07, 1.0, S3P.pwr); M.box(0, .6, -2.4, .3, .07, .5, S3P.qdrv);
  }},

  /* ---------- Batch 3 ---------- */
  redeemer: {label: "Aegis Redeemer", match: /redeemer/, colors: ["#8a8a8c", "#2e2e30", "#b03030"], build(M){
    // Gunship: thick body with a turret disc on each flank, slim tail boom with an X tail, engine pods on struts.
    M.loft([[-4.4, .3, .3, .5], [-2.5, .55, .45, .35], [-.5, .65, .7, .1], [1.0, 1.05, .8, 0], [2.5, .85, .7, -.05], [3.6, .6, .5, -.15], [4.45, .2, .18, -.25]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[2.6, .35, .2, .6], [3.6, .35, .22, .4], [4.3, .15, .1, .05]], S3P.radr, {k: .6}));
    M.with("dark", () => { M.cyl(0, .85, 0, .45, .15, S3P.wpn, {axis: "y"}); M.cyl(0, -.85, 3.0, .4, .15, S3P.wpn, {axis: "y"}); });
    M.mirror(() => {
      M.with("dark", () => M.cyl(1.0, 0, .9, .5, .12, S3P.shld, {axis: "y", n: 24}));
      M.box(1.75, 0, -.35, .25, .78, 1.7, S3P.thr);
      M.cyl(1.75, .35, -2.1, .2, .1, S3P.thr); M.cyl(1.75, -.35, -2.1, .2, .1, S3P.thr);
      M.bar([.9, 0, .4], [1.6, 0, .2], .5, .12, S3P.hull); M.bar([.9, 0, -1.2], [1.6, 0, -1.2], .5, .12, S3P.hull);
      for(const s of [1, -1]) M.plate([[.3, .2 * s, -2.9], [1.3, 1.3 * s, -3.9], [1.3, 1.3 * s, -4.4], [.3, .2 * s, -4.1]], .06, S3P.shld);
      M.with("stripe", () => M.box(.67, .3, 1.8, .03, .08, .9, S3P.hull));
      M.box(.6, -.3, 2.4, .2, .15, .5, S3P.cool);
    });
    M.box(0, -.75, 1.0, .4, .07, .9, S3P.pwr); M.box(0, .75, -1.5, .25, .07, .6, S3P.qdrv);
  }},
  asgard: {label: "Anvil Asgard", match: /asgard/, colors: ["#d6d6d0", "#4a4a44", "#8a8a80"], build(M){
    // Dropship: wide flat body, dorsal turret ring, cargo hump aft, engine pods on four swept pylons.
    M.loft([[-3.3, 1.0, .65, .1], [-2.0, 1.05, .75, .2], [0, 1.45, .75, .05], [2.0, 1.55, .72, 0], [3.4, 1.45, .62, -.05], [4.1, .9, .45, -.15], [4.45, .45, .3, -.2]], S3P.hull, {k: .82});
    M.with("glass", () => M.box(0, .15, 4.35, .4, .2, .12, S3P.radr, {fw: .8}));
    M.with("dark", () => M.cyl(0, .75, 1.05, .6, .1, S3P.wpn, {axis: "y", n: 24}));
    M.box(0, 1.1, -1.2, .85, .5, 1.1, S3P.hull, {tw: .85});
    M.with("dark", () => M.box(0, .75, -1.2, 1.0, .06, .9, S3P.hull));
    M.mirror(() => {
      M.plate([[1.3, .2, 1.7], [2.6, .25, 1.6], [2.6, .25, 1.1], [1.3, .2, .6]], .07, S3P.hull);
      M.box(2.1, .1, 2.2, .3, .3, .6, S3P.thr); M.cyl(2.1, .1, 1.55, .22, .08, S3P.thr);
      M.plate([[.9, .2, .4], [2.5, .25, -.2], [2.5, .25, -.9], [.9, .2, -.9]], .08, S3P.hull);
      M.box(2.65, .2, -.8, .32, .32, .6, S3P.thr); M.cyl(2.65, .2, -1.45, .24, .08, S3P.thr);
      M.with("dark", () => M.plate([[1.2, .4, -2.5], [2.3, .9, -2.8], [2.3, .9, -3.3], [1.2, .4, -3.3]], .06, S3P.shld, "x"));
      M.cyl(.7, .1, -3.4, .35, .15, S3P.thr);
      M.with("stripe", () => M.box(1.46, .3, 2.6, .03, .08, .5, S3P.hull));
      M.with("dark", () => M.cyl(.9, -.6, 3.6, .07, .6, S3P.wpn, {n: 8}));
      M.box(1.3, .3, -1.8, .2, .2, .4, S3P.cool);
    });
    M.box(0, -.75, 0, .7, .07, 1.5, S3P.pwr); M.box(0, .8, 2.4, .4, .07, .5, S3P.qdrv);
  }},
  valkyrie: {label: "Anvil Valkyrie", match: /valkyrie/, colors: ["#5a6068", "#22262a", "#8a9098"], build(M){
    // Big dropship: long wide hull, huge dorsal turret ring, swept wings, VTOL pods fore and aft, tall rear fins.
    M.loft([[-4.0, 1.4, .65, .05], [-2.0, 1.55, .72, .1], [0, 1.65, .75, .05], [2.5, 1.75, .72, 0], [3.6, 1.55, .62, -.05], [4.2, .8, .4, -.15], [4.45, .35, .25, -.2]], S3P.hull, {k: .85});
    M.with("glass", () => M.box(0, .1, 4.35, .35, .2, .12, S3P.radr, {fw: .8}));
    M.with("dark", () => M.cyl(0, .75, .3, .9, .08, S3P.wpn, {axis: "y", n: 32}));
    M.cyl(0, .85, .3, .45, .1, S3P.radr, {axis: "y", n: 20});
    M.box(0, .95, -2.1, .9, .3, 1.0, S3P.hull, {tw: .85});
    M.mirror(() => {
      M.plate([[1.7, .1, .6], [3.15, .0, -.4], [3.15, .0, -1.0], [1.7, .1, -1.1]], .09, S3P.hull);
      M.box(2.4, .1, 1.8, .35, .35, .7, S3P.thr); M.cyl(2.4, .1, 1.05, .25, .08, S3P.thr);
      M.box(1.85, .1, -2.05, .3, .3, .85, S3P.thr); M.cyl(1.85, .1, -2.95, .22, .08, S3P.thr);
      M.with("dark", () => M.plate([[1.1, .5, -3.4], [2.4, 1.1, -3.6], [2.4, 1.1, -4.2], [1.1, .5, -4.2]], .07, S3P.shld, "x"));
      M.cyl(.6, .1, -4.05, .35, .1, S3P.thr);
      M.with("stripe", () => M.box(1.7, .4, 2.6, .04, .06, .8, S3P.hull));
      M.with("dark", () => M.cyl(.9, -.6, 3.8, .08, .6, S3P.wpn, {n: 8}));
      M.box(1.4, .5, -.9, .2, .15, .4, S3P.cool);
    });
    M.box(0, -.75, 0, .8, .07, 1.6, S3P.pwr); M.box(0, .75, 2.4, .4, .07, .5, S3P.qdrv);
  }},
  defender: {label: "Banu Defender", match: /defender/, colors: ["#bfa880", "#3e362a", "#e8d8b0"], build(M){
    // Organic fighter: compact body at the back, two long curved arms reaching forward past the nose.
    M.loft([[-4.1, .4, .25, .1], [-3.3, .8, .35, .1], [-1.6, .95, .4, .05], [-.6, .85, .38, 0], [-.2, .5, .25, 0]], S3P.hull, {k: .45});
    M.with("glass", () => M.mirror(() => M.loft([[-1.4, .22, .15, .32], [-.7, .22, .15, .3], [-.35, .12, .08, .2]], S3P.radr, {x: .35})));
    M.mirror(() => {
      M.loft([[-3.4, .3, .25, -.05], [-1.5, .4, .3, -.1], [.5, .35, .28, -.15], [2.5, .32, .25, -.15], [4.0, .25, .2, -.12], [4.5, .1, .1, -.1]], S3P.hull, {x: 1.45, k: .5});
      M.with("dark", () => M.loft([[-1.0, .1, .32, -.1], [2.0, .1, .28, -.15], [3.8, .06, .2, -.12]], S3P.hull, {x: 1.3, k: .6}));
      M.with("stripe", () => M.cyl(1.45, -.12, 4.45, .14, .05, S3P.thr));
      M.cyl(.45, .05, -4.15, .18, .12, S3P.thr);
      M.with("dark", () => M.cyl(1.1, -.2, 1.0, .06, .9, S3P.wpn, {n: 8}));
      M.box(.9, 0, -2.4, .2, .15, .4, S3P.cool);
    });
    M.box(0, -.3, -2.2, .4, .05, .8, S3P.pwr); M.box(0, .32, -2.6, .3, .05, .5, S3P.qdrv);
  }},
  talon: {label: "Esperia Talon", match: /talon/, colors: ["#5a8a96", "#1e2a2c", "#7ad0d8"], build(M){
    // Xi'an-styled fighter: slim needle body, blocky side pods, green swept wings and a fan of white spines behind.
    M.loft([[-.9, .38, .4, 0], [1.0, .45, .45, 0], [3.0, .38, .4, -.1], [4.0, .25, .3, -.3], [4.45, .06, .08, -.45]], S3P.hull, {k: .65});
    M.with("glass", () => M.loft([[1.3, .2, .15, .4], [2.6, .22, .16, .35], [3.4, .1, .08, .2]], S3P.radr, {k: .6}));
    M.mirror(() => {
      M.box(1.6, -.15, 2.4, .9, .45, 1.3, S3P.hull, {fw: .7, fh: .8});
      M.with("dark", () => M.box(1.6, .27, 2.4, .7, .05, 1.0, S3P.cool));
      M.with("stripe", () => M.plate([[1.6, .25, 1.2], [4.1, .55, -1.4], [4.1, .55, -2.4], [1.8, .25, .3]], .05, S3P.shld));
      for(let i = 0; i < 5; i++) M.cyl(.9 + i * .3, .2 + i * .06, -.6 - i * .2, .03, 1.2 + i * .05, S3P.thr, {n: 6});
      M.with("dark", () => M.cyl(.85, -.05, -1.6, .07, 2.8, S3P.wpn, {n: 8}));
      M.cyl(.5, 0, -1.0, .22, .2, S3P.thr);
    });
    M.box(0, -.45, 1.5, .25, .05, .8, S3P.pwr); M.box(0, .45, 0, .2, .05, .5, S3P.qdrv);
  }},
  glaive: {label: "Esperia Glaive / Vanduul Scythe", match: /glaive|scythe/, colors: ["#8a2a24", "#2a1a18", "#c8a040"], build(M){
    // Vanduul heavy fighter: a small hooked body with twin engines at the stern, two long blade wings well out to
    // each side that run the full length of the ship and tilt down at the back, a huge cannon along the inner edge
    // of each blade, curved arms joining blades to body and a comb of spines behind the arms.
    M.loft([[-4.4, .3, .35, .35], [-3.0, .9, .6, .35], [-1.5, 1.1, .7, .3], [-.3, .8, .55, .2], [.6, .4, .3, .1], [1.0, .1, .1, .05]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[-.4, .25, .15, .5], [.4, .2, .12, .35], [.9, .06, .05, .15]], S3P.radr, {k: .6}));
    M.mirror(() => {
      M.with("dark", () => { M.cyl(.42, .35, -3.2, .3, 1.1, S3P.thr, {n: 16}); M.cyl(.42, .35, -4.35, .26, .05, S3P.thr); });
      // blade wing: long flat lozenge, nose to tail, sloping down aft
      M.hex([[3.0, -.25, 4.6], [3.3, -.35, 4.5], [4.6, -1.1, -2.6], [3.6, -.95, -2.3], [3.0, -.12, 4.6], [3.3, -.2, 4.5], [4.6, -.95, -2.6], [3.6, -.82, -2.3]], S3P.shld);
      M.with("stripe", () => M.hex([[3.2, -.18, 3.2], [3.6, -.3, 2.9], [4.2, -.7, -.5], [3.6, -.6, -.3], [3.2, -.1, 3.2], [3.6, -.22, 2.9], [4.2, -.62, -.5], [3.6, -.52, -.3]], S3P.shld));
      // big cannon on the inner edge of the blade
      M.with("dark", () => { M.cyl(2.4, .05, 2.0, .2, 2.4, S3P.wpn, {n: 12}); M.cyl(2.4, .05, 4.5, .12, .3, S3P.wpn, {n: 10}); });
      M.cyl(2.6, -.12, -.1, .25, .5, S3P.wpn, {n: 12});
      // curved arm from the body out to the blade
      M.bar([.8, .3, -1.0], [1.7, .15, -.7], .35, .25, S3P.hull);
      M.bar([1.7, .15, -.7], [2.7, -.1, -.2], .3, .22, S3P.hull);
      M.bar([.9, .2, -2.0], [2.2, 0, -1.4], .25, .2, S3P.hull);
      M.bar([2.2, 0, -1.4], [3.4, -.4, -1.3], .22, .18, S3P.hull);
      // comb of spines behind the arms
      for(let k = 0; k < 4; k++) M.with("dark", () => M.bar([2.6 + k * .28, -.2 - k * .1, -1.4 - k * .1], [2.9 + k * .28, -.2 - k * .1, -2.4 - k * .1], .07, .05, S3P.cool));
    });
    M.box(0, -.3, -2.0, .4, .04, .8, S3P.pwr); M.box(0, 1.02, -2.2, .3, .04, .5, S3P.qdrv);
  }},
  razor: {label: "Mirai Razor", match: /razor/, colors: ["#3a90d8", "#22262c", "#e07a30"], build(M){
    // Racer: long needle nose, sleek body, big engine at the back, small canards and rear wings.
    M.loft([[-4.4, .85, .4, .05], [-2.5, 1.2, .5, .05], [-.5, 1.1, .55, .1], [1.5, 1.1, .5, .05], [2.6, .55, .35, 0], [3.6, .25, .2, -.05], [4.45, .06, .06, -.05]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[.6, .3, .2, .5], [1.6, .3, .22, .4], [2.4, .12, .08, .2]], S3P.radr, {k: .6}));
    M.with("dark", () => M.cyl(0, .05, -2.9, .45, 1.4, S3P.thr, {r2: .4}));
    M.with("stripe", () => M.cyl(0, .05, -4.35, .5, .05, S3P.thr));
    M.mirror(() => {
      M.plate([[.25, 0, 4.0], [1.4, .1, 3.7], [1.4, .1, 3.4], [.25, 0, 3.4]], .04, S3P.shld);
      M.plate([[.9, .2, -2.9], [2.9, .8, -3.5], [2.9, .8, -4.2], [.9, .2, -4.3]], .05, S3P.shld);
      M.with("dark", () => M.box(1.15, 0, .3, .05, .15, 1.6, S3P.hull));
      M.box(1.0, .2, -1.0, .15, .1, .4, S3P.cool);
    });
    M.box(0, -.48, 0, .4, .04, 1.0, S3P.pwr); M.box(0, .5, -1.2, .3, .04, .5, S3P.qdrv);
  }},
  m50: {label: "Origin M50 / M80", match: /_m50|_m80|m50|m80/, colors: ["#d03030", "#2a2a2c", "#e8e8e8"], build(M){
    // Racer: arrow nose, wide flat body with twin engines buried in the back, short forward-raked wings.
    M.loft([[-4.3, 1.2, .45, .05], [-2.5, 1.25, .5, .05], [-.5, 1.2, .5, .05], [1.5, 1.15, .45, 0], [3.0, .7, .3, -.05], [3.8, .35, .18, -.1], [4.4, .1, .06, -.12]], S3P.hull, {k: .6});
    M.with("stripe", () => M.loft([[1.6, .9, .1, .3], [3.0, .6, .08, .18], [4.2, .12, .04, .02]], S3P.hull, {k: .8}));
    M.with("glass", () => M.loft([[1.0, .3, .2, .48], [2.0, .3, .22, .4], [2.7, .12, .08, .25]], S3P.radr, {k: .6}));
    M.mirror(() => {
      M.with("dark", () => M.box(.45, .2, -2.0, .4, .3, 1.2, S3P.thr));
      M.cyl(.45, 0, -4.35, .3, .1, S3P.thr);
      M.plate([[1.1, 0, 0], [3.8, -.1, -.5], [3.8, -.1, -1.9], [1.1, 0, -2.4]], .07, S3P.hull);
      M.with("stripe", () => M.plate([[1.6, -.01, -.3], [3.6, -.1, -.7], [3.6, -.1, -1.0], [1.6, -.01, -.9]], .08, S3P.hull));
      M.with("dark", () => M.plate([[.9, .4, -3.2], [1.1, 1.0, -3.9], [1.1, 1.0, -4.3], [.9, .4, -4.3]], .04, S3P.shld, "x"));
      M.with("dark", () => M.cyl(1.6, -.3, .2, .05, .5, S3P.wpn, {n: 8}));
    });
    M.box(0, -.48, 0, .4, .04, 1.0, S3P.pwr); M.box(0, .5, -1.5, .3, .04, .5, S3P.qdrv);
  }},

  /* ---------- Batch 4 ---------- */
  tiburon: {label: "Aegis Tiburon", match: /tiburon/, colors: ["#8a8c8e", "#2a2c2e", "#c03030"], build(M){
    // Long flat hull with a rounded bow, wing-like turret mounts amidships, engine blocks and a dorsal fin aft.
    M.loft([[-4.4, .1, .1, 0], [-3.5, .6, .22, 0], [-1.0, 1.0, .3, 0], [.5, 1.3, .32, 0], [2.0, 1.25, .3, 0], [3.5, 1.4, .25, -.05], [4.2, 1.0, .15, -.1], [4.5, .5, .06, -.12]], S3P.hull, {k: .7});
    M.with("dark", () => M.box(0, .32, 1.5, .4, .06, 2.0, S3P.hull));
    M.with("glass", () => M.box(0, .3, 3.6, .3, .1, .3, S3P.radr));
    M.mirror(() => {
      M.plate([[1.2, 0, .6], [2.45, -.05, .5], [2.45, -.05, -.4], [1.2, 0, -.8]], .12, S3P.hull);
      M.with("dark", () => M.cyl(2.3, .2, 0, .2, .1, S3P.wpn, {axis: "y"}));
      M.with("dark", () => M.cyl(2.3, .25, .45, .05, .4, S3P.wpn, {n: 8}));
      M.box(1.0, 0, -2.0, .35, .25, 1.1, S3P.thr); M.cyl(1.0, 0, -3.15, .28, .08, S3P.thr);
      M.with("stripe", () => M.box(1.3, .35, 2.4, .03, .05, 1.2, S3P.hull));
      M.box(1.0, .3, 1.0, .2, .15, .4, S3P.cool);
    });
    M.plate([[0, .28, -1.8], [0, .8, -2.6], [0, .8, -3.1], [0, .28, -3.3]], .05, S3P.shld, "x");
    M.box(0, -.32, 0, .7, .04, 1.6, S3P.pwr); M.box(0, .32, -1.0, .4, .04, .6, S3P.qdrv);
  }},
  idris: {label: "Aegis Idris", match: /idris/, colors: ["#b89a60", "#3a4448", "#5a6a70"], build(M){
    // Frigate: a long flat-decked hull with an arrowhead bow, armour shoulders that widen aft, four big engines in
    // stacked pairs on outriggers at the stern sides, a bridge arch across the deck and a raised bridge block.
    M.prism([[-.6, -4.45], [.6, -4.45], [1.0, -3.8], [1.25, -2.8], [1.25, 2.6], [.7, 3.8], [0, 4.5], [-.7, 3.8], [-1.25, 2.6], [-1.25, -2.8], [-1.0, -3.8]], -.65, .15, S3P.hull, .04);
    M.with("dark", () => M.prism([[-.5, -4.3], [.5, -4.3], [1.0, -3.0], [1.0, 2.4], [.5, 3.6], [-.5, 3.6], [-1.0, 2.4], [-1.0, -3.0]], .15, .32, S3P.hull, .06));
    M.with("dark", () => M.prism([[-.9, -3.5], [.9, -3.5], [1.1, -1.0], [1.1, 2.4], [.4, 3.8], [-.4, 3.8], [-1.1, 2.4], [-1.1, -1.0]], -.82, -.65, S3P.cool, .06));
    M.prism([[-.45, -2.4], [.45, -2.4], [.5, -.9], [.3, -.5], [-.3, -.5], [-.5, -.9]], .32, .66, S3P.radr, .1);
    M.with("glass", () => M.box(0, .52, -.55, .25, .06, .03, S3P.radr));
    M.with("dark", () => M.cyl(0, .3, -3.5, .35, .06, S3P.shld, {axis: "y", n: 24}));
    M.box(0, .7, -3.9, .03, .45, .03, S3P.radr);
    // bridge arch from shoulder to shoulder
    M.mirror(() => { M.bar([1.5, .25, -.9], [.8, .7, -.9], .18, .14, S3P.hull); M.bar([.8, .7, -.9], [0, .78, -.9], .18, .14, S3P.hull); });
    M.mirror(() => {
      M.prism([[1.2, -3.2], [1.9, -2.8], [1.95, -.9], [1.2, -.2]], -.5, .2, S3P.hull, .06);
      M.with("stripe", () => M.prism([[1.3, -2.6], [1.85, -2.4], [1.85, -1.2], [1.3, -.8]], .2, .25, S3P.hull, 0));
      for(const y of [.35, -.2]) { M.cyl(2.15, y, -2.1, .27, .9, S3P.thr, {n: 16}); M.with("dark", () => M.cyl(2.15, y, -3.02, .22, .05, S3P.thr)); }
      M.cyl(1.4, -.1, 1.6, .17, .45, S3P.thr, {n: 12}); M.with("dark", () => M.cyl(1.4, -.1, 1.12, .13, .04, S3P.thr));
      M.with("dark", () => { M.cyl(.7, .3, 2.6, .12, .08, S3P.wpn, {axis: "y", n: 12}); M.cyl(.7, .36, 2.9, .04, .3, S3P.wpn, {n: 6}); });
      M.with("dark", () => { M.cyl(1.0, .3, -1.6, .12, .08, S3P.wpn, {axis: "y", n: 12}); M.cyl(1.0, .36, -1.3, .04, .3, S3P.wpn, {n: 6}); });
      M.with("dark", () => M.box(1.26, -.2, 1.0, .03, .2, 1.2, S3P.hull));
    });
    M.box(0, -.7, .5, .6, .03, 1.5, S3P.pwr); M.box(0, .3, 1.2, .4, .03, .8, S3P.qdrv);
  }},
  raft: {label: "Argo RAFT", match: /raft/, colors: ["#d0602a", "#2a2420", "#e0dcd0"], build(M){
    // Hauler: big boxy cab up front, open cargo frame behind it with containers slung underneath, four engine pods.
    M.loft([[-.4, 1.6, 1.0, .1], [1.5, 1.75, 1.05, .1], [3.4, 1.7, 1.0, 0], [4.1, 1.3, .85, -.05], [4.45, .9, .6, -.1]], S3P.hull, {k: .85});
    M.with("glass", () => M.box(0, .5, 4.4, .6, .25, .08, S3P.radr));
    M.with("dark", () => { M.box(1.1, .6, -2.2, .12, .15, 2.0, S3P.hull); M.box(-1.1, .6, -2.2, .12, .15, 2.0, S3P.hull); M.box(0, .75, -2.2, 1.2, .06, 2.0, S3P.hull); });
    M.with("stripe", () => { for(let i = 0; i < 3; i++) M.box(0, -.35, -.9 - i * 1.3, 1.05, .35, .55, S3P.hull); });
    M.mirror(() => {
      M.box(2.25, .2, 2.0, .35, .35, .8, S3P.thr); M.cyl(2.25, .2, 1.15, .25, .08, S3P.thr);
      M.box(2.2, .2, -3.2, .4, .4, 1.0, S3P.thr); M.cyl(2.2, .2, -4.25, .3, .08, S3P.thr);
      M.bar([1.6, .2, 2.0], [1.9, .2, 2.0], .4, .1, S3P.hull); M.bar([1.2, .2, -3.2], [1.8, .2, -3.2], .4, .1, S3P.hull);
      M.with("dark", () => M.box(1.76, -.3, 2.5, .03, .4, 1.0, S3P.hull));
      M.box(1.4, .8, 1.0, .25, .15, .5, S3P.cool);
    });
    M.box(0, -1.0, 2.0, .9, .06, 1.2, S3P.pwr); M.box(0, 1.05, 2.0, .5, .06, .6, S3P.qdrv);
  }},
  srv: {label: "Argo SRV", match: /argo_srv|_srv\b|srv/, colors: ["#c8602a", "#2a2422", "#e0dcd0"], build(M){
    // Tug: compact cab forward, two long side booms reaching back to a tow-beam emitter on a thin spine.
    M.loft([[-.2, .9, .8, 0], [1.5, 1.0, .85, 0], [3.3, 1.0, .8, -.05], [4.1, .8, .65, -.1], [4.45, .55, .45, -.15]], S3P.hull, {k: .82});
    M.with("glass", () => M.box(0, .3, 4.4, .45, .22, .08, S3P.radr));
    M.with("dark", () => M.cyl(0, .0, -2.0, .15, 2.2, S3P.hull, {n: 10}));
    M.cyl(0, 0, -4.15, .3, .2, S3P.wpn, {n: 16});
    M.mirror(() => {
      M.box(1.75, 0, -1.9, .55, .5, 2.4, S3P.hull, {fw: .85});
      M.with("stripe", () => M.box(1.75, .52, -1.9, .4, .04, 1.8, S3P.hull));
      M.box(2.6, .1, -.65, .25, .3, .35, S3P.thr); M.cyl(2.6, .1, -1.05, .2, .06, S3P.thr);
      M.box(1.6, .2, 1.6, .25, .25, .4, S3P.thr);
      M.with("dark", () => M.cyl(1.75, 0, -4.35, .35, .08, S3P.thr));
      M.box(1.05, .6, 1.0, .2, .15, .4, S3P.cool);
    });
    M.box(0, -.85, 1.5, .6, .06, 1.0, S3P.pwr); M.box(0, .85, 1.5, .4, .06, .6, S3P.qdrv);
  }},
  moth: {label: "Argo MOTH", match: /moth/, colors: ["#c86a3a", "#2a3030", "#2a9aa8"], build(M){
    // Salvage hauler: long orange forward body with tool arms at the nose, tall teal engine/cargo block at the back.
    M.loft([[-1.5, 1.25, .9, 0], [1.5, 1.25, .9, 0], [3.0, 1.2, .85, -.05], [4.0, .9, .7, -.1], [4.4, .6, .5, -.15]], S3P.hull, {k: .8});
    M.with("glass", () => M.box(0, .45, 4.3, .45, .2, .1, S3P.radr));
    M.with("stripe", () => M.box(0, .3, -2.8, 1.5, 1.25, 1.3, S3P.hull, {fw: .95}));
    M.with("dark", () => M.box(0, 1.58, -2.8, 1.1, .08, 1.0, S3P.hull));
    M.mirror(() => {
      M.box(1.6, .3, .3, .35, .35, 1.2, S3P.thr);
      M.with("dark", () => M.cyl(1.0, .3, -4.15, .4, .1, S3P.thr)); M.with("dark", () => M.cyl(1.0, -.5, -4.15, .4, .1, S3P.thr));
      M.with("dark", () => M.cyl(.7, -.1, 4.6, .08, .5, S3P.wpn, {n: 8}));
      M.box(1.3, .7, 1.5, .2, .15, .5, S3P.cool);
    });
    M.box(0, -.95, 1.0, .8, .06, 1.5, S3P.pwr); M.box(0, .95, 1.0, .5, .06, .8, S3P.qdrv);
  }},
  intrepid: {label: "Crusader Intrepid", match: /intrepid/, colors: ["#e6e6e6", "#2a2a2c", "#2a80d0"], build(M){
    // Starter ship: wedge nose, broad delta wings, two round engines and a single dorsal tail fin.
    M.loft([[-2.4, .9, .55, .1], [-1.0, 1.0, .6, .1], [1.0, .95, .6, .05], [2.6, .7, .5, -.05], [3.8, .5, .35, -.2], [4.45, .25, .15, -.3]], S3P.hull, {k: .72});
    M.with("glass", () => M.loft([[2.4, .35, .2, .45], [3.4, .35, .22, .3], [4.2, .14, .08, -.05]], S3P.radr, {k: .6}));
    M.plate([[0, .5, -1.4], [0, 1.25, -2.4], [0, 1.25, -2.9], [0, .5, -2.6]], .05, S3P.shld, "x");
    M.mirror(() => {
      M.plate([[.9, 0, 2.9], [3.4, -.25, -.5], [3.4, -.25, -1.9], [.9, 0, -1.9]], .1, S3P.hull);
      M.with("stripe", () => M.plate([[2.4, -.12, .4], [3.4, -.25, -.4], [3.4, -.25, -.65], [2.4, -.12, .1]], .11, S3P.hull));
      M.with("dark", () => M.cyl(1.0, .05, -2.0, .45, .45, S3P.thr));
      M.with("dark", () => M.cyl(.95, -.2, 1.2, .07, .7, S3P.wpn, {n: 8}));
      M.box(1.1, .3, .3, .25, .15, .5, S3P.cool);
    });
    M.box(0, -.55, 0, .45, .05, 1.2, S3P.pwr); M.box(0, .55, -.8, .35, .05, .5, S3P.qdrv);
  }},
  clipper: {label: "Drake Clipper", match: /clipper/, colors: ["#7a7a70", "#363632", "#d0a030"], build(M){
    // Tall slab-sided courier: narrow, deep body sloping up from the nose, long thin wings, engines tucked alongside.
    M.loft([[-4.4, .8, 1.9, .1], [-2.0, .85, 1.9, .15], [.5, .85, 1.8, .1], [2.5, .85, 1.5, .1], [4.0, .8, 1.1, .2], [4.45, .6, .8, .2]], S3P.hull, {k: .82});
    M.with("glass", () => M.box(0, .9, 4.4, .45, .35, .08, S3P.radr));
    M.with("stripe", () => M.mirror(() => M.box(.86, 0, 1.0, .03, .2, 1.8, S3P.hull)));
    M.mirror(() => {
      M.plate([[.85, -.4, .6], [6.0, -.6, .6], [6.0, -.6, .05], [.85, -.4, -2.3]], .07, S3P.hull);
      M.with("dark", () => M.cyl(1.4, -.3, -.1, .4, 1.6, S3P.thr));
      M.with("dark", () => M.cyl(.5, .2, -4.4, .5, .15, S3P.thr));
      M.with("dark", () => M.cyl(5.9, -.6, .8, .05, .5, S3P.wpn, {n: 8}));
      M.box(.9, 1.0, -1.5, .1, .25, .6, S3P.cool);
    });
    M.box(0, -1.9, 0, .6, .06, 1.5, S3P.pwr); M.box(0, 1.9, -1.0, .4, .06, .8, S3P.qdrv);
  }},
  golem: {label: "Drake Golem", match: /golem/, colors: ["#e0b040", "#2a2620", "#5a5650"], build(M){
    // Small mining ship: tough box body, cargo canisters slung underneath, wide engine block and side pods aft.
    M.loft([[-4.4, 1.3, 1.0, .1], [-1.0, 1.35, 1.05, .1], [.5, 1.2, 1.0, .1], [3.0, 1.15, .95, .05], [4.0, .8, .8, 0], [4.45, .6, .6, -.05]], S3P.hull, {k: .85});
    M.with("glass", () => M.box(0, .45, 4.4, .45, .2, .08, S3P.radr));
    M.with("dark", () => { for(let i = 0; i < 3; i++) M.cyl(0, -.7, 1.4 - i * .7, .55, .3, S3P.hull, {n: 16}); });
    M.with("stripe", () => M.box(0, 1.1, 1.0, .9, .08, 2.0, S3P.hull));
    M.box(0, .3, 4.6, .2, .2, .3, S3P.wpn);
    M.mirror(() => {
      M.box(2.0, .1, -1.6, .5, .5, 1.15, S3P.thr); M.cyl(2.0, .1, -2.85, .35, .1, S3P.thr);
      M.with("dark", () => M.cyl(.6, .3, -4.5, .4, .1, S3P.thr));
      M.box(1.35, .5, 1.0, .1, .3, .6, S3P.cool);
    });
    M.box(0, -1.05, -2.5, .8, .06, 1.2, S3P.pwr); M.box(0, 1.15, -2.5, .5, .06, .8, S3P.qdrv);
  }},

  /* ---------- Batch 5 ---------- */
  prowler: {label: "Esperia Prowler", match: /prowler/, colors: ["#7a8590", "#22282e", "#c8d4dc"], build(M){
    // Tevarin dropship: deep wedge body tapering to a tail spike, thick arms lifting two big engine nacelles high on the sides.
    M.loft([[-3.9, .12, .15, -.85], [-2.5, .4, .4, -.6], [-.5, .75, .85, -.2], [1.5, .85, 1.05, 0], [3.2, .6, .9, -.15], [4.45, .3, .7, -.35]], S3P.hull, {k: .7});
    M.with("dark", () => M.box(0, .2, .6, .87, .6, 1.4, S3P.hull));
    M.with("glass", () => M.box(0, .75, 3.6, .25, .15, .35, S3P.radr));
    M.mirror(() => {
      M.plate([[.8, .3, 2.9], [3.0, .9, 2.9], [3.0, .9, 1.1], [.8, .3, 1.1]], .14, S3P.hull);
      M.cyl(3.35, .95, 1.25, .45, 1.95, S3P.thr, {r2: .4});
      M.with("stripe", () => M.box(3.35, 1.42, 1.25, .2, .03, 1.5, S3P.hull));
      M.plate([[.2, -.7, -3.3], [1.2, -1.15, -3.5], [1.2, -1.15, -4.4], [.2, -.75, -4.2]], .06, S3P.shld, "x");
      M.with("dark", () => { for(let i = 0; i < 3; i++) M.cyl(1.4 + i * .3, .3, -.5 - i * .3, .04, 1.6, S3P.shld, {n: 6}); });
      M.with("dark", () => M.cyl(.6, -.9, 1.5, .25, .1, S3P.thr));
      M.box(.7, .4, -1.5, .2, .2, .5, S3P.cool);
    });
    M.box(0, -1.05, 1.0, .5, .05, 1.0, S3P.pwr); M.box(0, 1.05, .5, .4, .05, .8, S3P.qdrv);
  }},
  stinger: {label: "Esperia Stinger", match: /stinger/, colors: ["#6a6658", "#22201c", "#b08a40"], build(M){
    // Vanduul heavy fighter: ribbed body between two long lobes ending in prongs, big crescent wings curving down in front.
    M.loft([[-2.6, .3, .3, 0], [-1.0, .55, .5, 0], [1.5, .6, .6, 0], [3.0, .55, .5, 0], [3.6, .3, .3, 0]], S3P.hull, {k: .5});
    M.with("dark", () => { for(let i = 0; i < 9; i++) M.box(0, .55, 3.0 - i * .5, .45, .06, .12, S3P.hull); });
    M.mirror(() => {
      M.loft([[-3.8, .03, .03, 0], [-2.7, .12, .1, 0], [-1.5, .3, .25, 0], [1.0, .45, .4, -.05], [3.3, .4, .35, -.1], [3.6, .2, .2, -.1]], S3P.hull, {x: .95, k: .5});
      M.plate([[1.0, .3, 3.0], [2.2, -.2, 3.6], [2.3, -.25, 2.6], [1.0, .3, -.2]], .1, S3P.hull);
      M.plate([[2.2, -.2, 3.6], [3.3, -1.5, 4.6], [3.35, -1.55, 4.1], [2.3, -.25, 2.6]], .09, S3P.hull);
      M.with("stripe", () => M.plate([[1.4, .28, 2.8], [2.2, -.1, 3.3], [2.25, -.12, 2.9], [1.4, .28, 1.4]], .11, S3P.hull));
      M.with("dark", () => { for(let i = 0; i < 4; i++) M.box(.6 + i * .1, -.6, .5 - i * .5, .04, .15, .1, S3P.shld); });
      M.cyl(.95, 0, -2.75, .2, .15, S3P.thr);
      M.with("dark", () => M.cyl(1.0, -.25, 3.3, .1, .6, S3P.wpn, {n: 8}));
      M.box(.6, .3, 1.0, .15, .15, .4, S3P.cool);
    });
    M.box(0, -.55, 0, .3, .05, 1.0, S3P.pwr); M.box(0, .62, -1.5, .25, .05, .5, S3P.qdrv);
  }},
  syulen: {label: "Gatac Syulen", match: /syulen/, colors: ["#8a8e94", "#2a2c30", "#c03040"], build(M){
    // Xi'an starter: rounded body, three swept wings set 120 degrees apart around the tail (one up, two down).
    M.loft([[-4.0, .5, .5, 0], [-2.0, .85, .8, 0], [.5, 1.0, .85, 0], [2.6, 1.45, .8, 0], [3.8, 1.35, .7, 0], [4.45, .7, .4, 0]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[2.6, .35, .2, .55], [3.6, .35, .2, .45], [4.3, .15, .1, .2]], S3P.radr, {k: .6}));
    const wing = (a, p, R = 6.0) => { const c = Math.cos(a), s = Math.sin(a), at = r => [r * c, r * s];
      const [x0, y0] = at(.75), [x1, y1] = at(R);
      M.hex([[x0 - .25 * s, y0 + .25 * c, .3], [x1 - .08 * s, y1 + .08 * c, -.3], [x1 - .08 * s, y1 + .08 * c, -1.2], [x0 - .25 * s, y0 + .25 * c, -3.8],
             [x0 + .25 * s, y0 - .25 * c, .3], [x1 + .08 * s, y1 - .08 * c, -.3], [x1 + .08 * s, y1 - .08 * c, -1.2], [x0 + .25 * s, y0 - .25 * c, -3.8]], p); };
    wing(Math.PI / 2, S3P.shld);
    M.with("dark", () => { for(const a of [-Math.PI / 2, Math.PI / 2 + 1.047, Math.PI / 2 - 1.047]) wing(a, S3P.cool, 2.6); }); wing(Math.PI / 2 + 2.094, S3P.hull); wing(Math.PI / 2 - 2.094, S3P.hull);
    M.with("stripe", () => M.mirror(() => M.box(.68, .1, 1.0, .03, .1, 1.2, S3P.hull)));
    M.with("dark", () => M.cyl(0, 0, -4.45, .45, .08, S3P.thr));
    M.mirror(() => { M.with("dark", () => M.cyl(.45, -.4, 3.2, .05, .5, S3P.wpn, {n: 8})); M.box(.55, .4, -1.0, .15, .15, .4, S3P.cool); });
    M.box(0, -.75, 0, .35, .05, 1.0, S3P.pwr); M.box(0, .75, -1.2, .25, .05, .5, S3P.qdrv);
  }},
  fortune: {label: "MISC Fortune", match: /fortune/, colors: ["#e2e2e2", "#2a2a2c", "#3a7bd5"], build(M){
    // Small salvager: rounded cockpit pod, thin spine with material crates, wide rear body with two big engine pods.
    M.loft([[1.2, .95, .8, 0], [2.8, 1.0, .85, 0], [4.0, .85, .7, -.05], [4.45, .5, .45, -.1]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[2.6, .45, .25, .6], [3.8, .45, .28, .4], [4.4, .2, .12, .1]], S3P.radr, {k: .6}));
    M.cyl(0, 0, .3, .4, 1.0, S3P.hull, {n: 14});
    M.loft([[-4.0, 1.0, .65, 0], [-3.0, 1.3, .8, 0], [-1.0, 1.3, .8, 0], [-.4, .9, .6, 0]], S3P.hull, {k: .55});
    M.plate([[0, .75, -1.0], [0, 1.1, -1.4], [0, 1.1, -1.8], [0, .75, -2.0]], .05, S3P.shld, "x");
    M.mirror(() => {
      M.with("dark", () => { M.box(.85, .35, .3, .3, .25, .8, S3P.hull); M.box(.85, -.25, .3, .3, .25, .8, S3P.hull); });
      M.cyl(2.0, 0, -1.95, .5, .75, S3P.thr);
      M.bar([1.2, 0, -1.9], [1.6, 0, -1.9], .6, .12, S3P.hull);
      M.cyl(1.4, 0, 2.05, .22, .45, S3P.thr);
      M.with("dark", () => M.cyl(.5, -.75, 4.0, .06, .5, S3P.wpn, {n: 8}));
      M.box(1.1, .6, -2.5, .15, .15, .5, S3P.cool);
    });
    M.box(0, -.85, -2.0, .5, .05, .9, S3P.pwr); M.box(0, .85, -2.5, .4, .05, .5, S3P.qdrv);
  }},
  fury: {label: "Mirai Fury", match: /fury/, colors: ["#9a9a9c", "#2a2a2c", "#3a7bd5"], build(M){
    // Snub fighter: rounded cockpit body, four long arms in an X carrying ring engines aft and guns up front.
    M.loft([[-4.2, .7, .6, 0], [-2.0, .9, .8, 0], [-.5, .9, .8, 0], [.8, .6, .55, 0], [1.6, .45, .4, 0]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[.2, .35, .2, .6], [1.1, .3, .18, .4], [1.65, .14, .08, .15]], S3P.radr, {k: .6}));
    M.mirror(() => {
      for(const s of [1, -1]){
        M.bar([.7, .5 * s, -1.0], [2.3, .9 * s, -1.5], .5, .1, S3P.hull);
        M.loft([[-4.4, .3, .2, .9 * s], [-1.0, .35, .25, .9 * s], [2.0, .25, .2, .9 * s], [3.3, .1, .1, .9 * s]], S3P.hull, {x: 2.3, k: .6});
        M.with("dark", () => M.cyl(2.3, .9 * s, -2.6, .6, .15, S3P.thr, {n: 24}));
        M.with("stripe", () => M.cyl(2.3, .9 * s, -2.6, .3, .2, S3P.cool, {n: 16}));
        M.with("dark", () => M.cyl(2.85, .9 * s, 3.3, .1, 1.2, S3P.wpn, {n: 8}));
      }
    });
    M.box(0, -.75, -2, .4, .05, .9, S3P.pwr); M.box(0, .75, -2.5, .3, .05, .5, S3P.qdrv);
  }},
  hullb: {label: "MISC Hull B", match: /hull_?b/, colors: ["#d8dcdc", "#2a2c2e", "#d0a030"], build(M){
    // Freighter: rounded command section up front, long spine with cargo racks, engine block at the back.
    M.loft([[.8, .9, .45, 0], [2.5, .95, .5, 0], [3.8, .8, .45, -.05], [4.45, .4, .25, -.1]], S3P.hull, {k: .6});
    M.with("glass", () => M.box(0, .35, 4.1, .3, .1, .25, S3P.radr));
    M.with("dark", () => M.cyl(0, 0, -.65, .2, 1.6, S3P.hull, {n: 10}));
    M.with("dark", () => { for(let i = 0; i < 2; i++) M.box(0, 0, -.25 - i * 1.3, .72, .72, .6, S3P.hull); });
    M.loft([[-4.4, .7, .45, 0], [-3.5, .95, .5, 0], [-2.4, .9, .45, 0], [-2.1, .5, .3, 0]], S3P.hull, {k: .6});
    M.mirror(() => {
      M.plate([[.9, 0, 3.0], [1.3, 0, 2.8], [1.3, 0, 1.8], [.9, 0, 1.6]], .04, S3P.shld);
      M.cyl(.5, 0, -4.45, .3, .08, S3P.thr);
      M.box(.9, .3, -3.2, .1, .15, .4, S3P.cool);
    });
    M.box(0, -.45, 2.5, .5, .04, .8, S3P.pwr); M.box(0, .5, -3.2, .4, .04, .5, S3P.qdrv);
  }},
  starfarer: {label: "MISC Starfarer", match: /starfarer/, colors: ["#c8c8c8", "#2e3034", "#3a7bd5"], build(M){
    // Fuel tanker: cockpit pod on the nose, long body flanked by twin tank booms, deep cargo hull and fuel pods slung below.
    M.loft([[-3.2, .5, .35, .55], [1.5, .55, .4, .55], [3.4, .5, .35, .5], [4.1, .4, .3, .4], [4.45, .25, .2, .3]], S3P.hull, {k: .6});
    M.with("glass", () => M.box(0, .75, 4.0, .25, .12, .3, S3P.radr));
    M.loft([[.6, .55, .5, -.5], [2.2, .7, .6, -.55], [2.9, .5, .45, -.5]], S3P.hull, {k: .75});
    M.with("dark", () => { M.cyl(0, -.7, -.25, .4, .35, S3P.cool, {n: 16}); M.box(0, -.7, -1.6, .6, .45, .6, S3P.hull); M.cyl(0, -.7, -3.2, .4, .35, S3P.cool, {n: 16}); });
    M.box(0, .4, -3.6, 1.3, .25, .3, S3P.hull);
    M.mirror(() => {
      M.cyl(1.1, .55, -.4, .28, 3.5, S3P.hull, {n: 14});
      M.with("stripe", () => M.cyl(1.1, .55, 1.5, .3, .1, S3P.hull));
      M.box(1.5, .45, 1.6, .25, .25, 1.4, S3P.hull);
      M.cyl(1.5, .45, -2.0, .4, 1.05, S3P.thr);
      M.with("dark", () => M.cyl(.5, .2, 3.2, .06, .4, S3P.wpn, {n: 8}));
    });
    M.box(0, -1.2, 1.5, .4, .04, .8, S3P.pwr); M.box(0, .95, -1.0, .4, .04, .8, S3P.qdrv);
  }},
  starlite: {label: "MISC Starlite", match: /starlite/, colors: ["#dee2de", "#2a2c2c", "#c03030"], build(M){
    // Light freighter: rounded nose, broad round body with tubes along the sides, ring engine section and side pods aft.
    M.loft([[-4.0, 1.3, .8, 0], [-2.5, 1.5, .9, .05], [0, 1.5, .9, .05], [2.5, 1.35, .85, 0], [3.6, 1.0, .7, -.1], [4.45, .45, .35, -.2]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[2.6, .45, .25, .7], [3.6, .45, .25, .5], [4.3, .18, .1, .1]], S3P.radr, {k: .6}));
    M.with("dark", () => M.cyl(0, 0, -3.5, 1.35, .3, S3P.thr, {n: 28}));
    M.mirror(() => {
      M.cyl(1.55, .1, 1.1, .35, 2.2, S3P.hull, {n: 14});
      M.with("stripe", () => { M.cyl(1.55, .1, 3.1, .37, .12, S3P.hull, {n: 14}); M.cyl(1.55, .1, -.9, .37, .12, S3P.hull, {n: 14}); });
      M.box(2.25, .1, -2.4, .25, .25, .9, S3P.thr); M.cyl(2.25, .1, -3.4, .2, .08, S3P.thr);
      M.with("dark", () => M.cyl(.6, -.6, 3.6, .06, .5, S3P.wpn, {n: 8}));
      M.box(1.2, .7, -1.5, .2, .1, .5, S3P.cool);
    });
    M.box(0, -.9, 0, .6, .05, 1.4, S3P.pwr); M.box(0, .92, -1.2, .4, .05, .6, S3P.qdrv);
  }},

  /* ---------- Batch 6 ---------- */
  guardian: {label: "Mirai Guardian", match: /guardian/, colors: ["#d8d8d8", "#2a2a2c", "#d03028"], build(M){
    // Heavy fighter: slim central body, four long slab arms in an X carrying big ring engines at the back.
    M.loft([[-3.7, .6, .35, 0], [-1.5, .8, .4, 0], [.5, .75, .4, 0], [1.5, .5, .3, 0], [2.2, .15, .12, 0]], S3P.hull, {k: .6});
    M.with("glass", () => M.loft([[.8, .3, .15, .3], [1.6, .25, .14, .25], [2.1, .08, .06, .1]], S3P.radr, {k: .6}));
    M.mirror(() => {
      for(const s of [1, -1]){
        M.loft([[-3.5, .65, .3, 1.05 * s], [-1.0, .7, .3, 1.05 * s], [2.0, .5, .25, 1.0 * s], [4.0, .25, .15, .9 * s], [4.45, .05, .05, .9 * s]], S3P.hull, {x: 1.8, k: .75});
        M.with("stripe", () => M.loft([[-.5, .2, .31, 1.05 * s], [2.0, .2, .26, 1.0 * s], [3.8, .1, .16, .9 * s]], S3P.hull, {x: 2.3, k: .8}));
        M.with("dark", () => M.cyl(1.8, 1.05 * s, -3.4, .65, .5, S3P.thr, {n: 24}));
        M.bar([.6, .4 * s, -2.5], [1.3, .9 * s, -2.5], .5, .1, S3P.hull);
        M.with("dark", () => M.cyl(1.2, .8 * s, 3.4, .07, .7, S3P.wpn, {n: 8}));
      }
    });
    M.box(0, -.42, -1, .35, .04, .8, S3P.pwr); M.box(0, .42, -2, .3, .04, .5, S3P.qdrv); M.box(0, 0, -3.3, .4, .25, .3, S3P.cool);
  }},
  o100: {label: "Origin 100 series", match: /origin_1\d\d|orig_1\d\d|100i|125a|135c/, colors: ["#e6e6e6", "#2a2a2c", "#3a8ad0"], build(M){
    // Starter: long tapered nose with a bubble canopy, body widening into broad swept wings, small canards up front.
    M.loft([[-4.3, .8, .4, .05], [-2.5, 1.0, .5, .05], [-.5, .9, .55, .05], [1.5, .75, .5, 0], [3.0, .55, .38, -.05], [4.0, .3, .22, -.1], [4.45, .08, .06, -.1]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[1.5, .38, .25, .5], [2.8, .4, .28, .4], [3.8, .15, .1, .15]], S3P.radr, {k: .55}));
    M.with("stripe", () => M.box(0, .42, .8, .32, .04, .6, S3P.hull));
    M.mirror(() => {
      M.plate([[1.0, 0, -.4], [2.65, .2, -2.0], [2.65, .2, -3.5], [.9, 0, -4.2]], .1, S3P.hull);
      M.with("dark", () => M.plate([[2.6, .3, -2.4], [2.65, .9, -3.0], [2.65, .9, -3.5], [2.6, .3, -3.6]], .04, S3P.shld, "x"));
      M.plate([[.6, 0, 2.8], [1.0, .05, 2.6], [1.0, .05, 2.4], [.6, 0, 2.3]], .03, S3P.shld);
      M.with("dark", () => M.cyl(.5, .05, -4.3, .25, .1, S3P.thr));
      M.with("dark", () => M.cyl(.6, -.3, 1.4, .05, .5, S3P.wpn, {n: 8}));
      M.box(.9, .3, -1.2, .2, .1, .4, S3P.cool);
    });
    M.box(0, -.5, 0, .35, .04, .9, S3P.pwr); M.box(0, .5, -1.8, .3, .04, .5, S3P.qdrv);
  }},
  o600: {label: "Origin 600i", match: /600i|orig_600/, colors: ["#e2e2e2", "#1e2630", "#3a8ad0"], build(M){
    // Luxury explorer: long sleek arrowhead hull, glass lounge dome on top, wide outer sponsons with engines.
    M.loft([[-4.4, 1.0, .55, .05], [-2.0, 1.45, .7, .05], [0, 1.5, .7, .05], [1.5, 1.35, .65, 0], [3.5, .9, .5, -.1], [4.45, .25, .2, -.2]], S3P.hull, {k: .62});
    M.with("glass", () => M.loft([[-1.8, .5, .2, .6], [-.6, .6, .3, .65], [.4, .5, .25, .6]], S3P.radr, {k: .5}));
    M.with("glass", () => M.box(0, .35, 4.0, .3, .1, .3, S3P.radr));
    M.mirror(() => {
      M.loft([[-4.0, .5, .4, 0], [-1.0, .55, .45, 0], [.5, .45, .4, 0], [.9, .1, .15, 0]], S3P.hull, {x: 2.0, k: .65});
      M.with("dark", () => M.cyl(2.0, 0, -4.05, .35, .12, S3P.thr));
      M.with("stripe", () => M.box(1.3, .35, -1.8, .03, .05, 1.2, S3P.hull));
      M.with("dark", () => M.cyl(2.3, .1, .8, .05, .4, S3P.wpn, {n: 8}));
      M.box(1.0, .6, -2.8, .3, .08, .5, S3P.cool);
    });
    M.with("dark", () => M.cyl(0, .1, -4.45, .5, .1, S3P.thr));
    M.box(0, -.65, 0, .7, .05, 1.6, S3P.pwr); M.box(0, .7, -2.6, .4, .05, .7, S3P.qdrv);
  }},
  o890: {label: "Origin 890 Jump", match: /890/, colors: ["#e2e2e2", "#2e3236", "#c8a040"], build(M){
    // Superyacht: long needle bow, wide aft hull with a raised superstructure and a big glass atrium on top.
    M.loft([[-4.4, 1.2, .45, 0], [-3.0, 1.4, .5, 0], [-.5, 1.4, .5, 0], [1.0, 1.05, .45, 0], [2.5, .7, .35, -.05], [4.45, .03, .03, -.15]], S3P.hull, {k: .6});
    M.loft([[-4.3, .9, .3, .75], [-2.0, .95, .35, .8], [.5, .5, .25, .6], [.9, .2, .1, .45]], S3P.hull, {k: .7});
    M.with("glass", () => M.loft([[-3.9, .45, .15, 1.1], [-2.8, .55, .25, 1.15], [-1.6, .45, .15, 1.05]], S3P.radr, {k: .5}));
    M.with("stripe", () => M.mirror(() => M.box(1.0, .1, 1.0, .03, .03, 2.2, S3P.hull)));
    M.mirror(() => {
      M.with("dark", () => M.cyl(.8, 0, -4.45, .35, .1, S3P.thr));
      M.with("dark", () => M.box(1.3, 0, -1.8, .1, .3, 1.2, S3P.cool));
      M.with("dark", () => { M.cyl(.9, .5, -.2, .1, .08, S3P.wpn, {axis: "y"}); });
    });
    M.box(0, -.48, -1.5, .8, .04, 1.6, S3P.pwr); M.box(0, 1.1, -.3, .4, .04, .6, S3P.qdrv);
  }},
  aurora2: {label: "RSI Aurora Mk II", match: /aurora_mk2|aurora mk ii/, colors: ["#7f9fb8", "#1f2a33", "#d0b050"], build(M){
    // Starter: a slim pointed body widening to armoured shoulders, a U-shaped open frame behind it, and two pairs
    // of long wings swept far back: the upper pair rises to the tips, the shorter lower pair sits low and flat.
    M.loft([[-.6, 1.0, .5, -.35], [.8, 1.5, .55, -.35], [2.2, 1.0, .5, -.4], [3.4, .55, .38, -.5], [4.45, .12, .1, -.6]], S3P.hull, {k: .4});
    M.with("glass", () => M.loft([[1.2, .35, .2, .2], [2.6, .35, .22, .1], [3.6, .15, .1, -.2]], S3P.radr, {k: .6}));
    M.with("dark", () => M.box(0, -.95, 1.6, .5, .08, 1.4, S3P.hull));
    M.mirror(() => {
      // U frame rails
      M.prism([[1.0, -.5], [1.6, -.7], [1.6, -3.4], [1.3, -3.7], [1.0, -3.4]].map(([x, z]) => [x, z]), -.6, -.1, S3P.hull, .1);
      M.with("dark", () => M.cyl(1.3, -.35, -3.4, .14, .5, S3P.thr, {n: 10}));
      // upper wing: root on the shoulder, tip far back and up
      M.hex([[1.5, -.1, .9], [5.4, .95, -4.4], [5.3, .95, -4.6], [1.5, -.1, -.3], [1.5, .02, .9], [5.4, 1.03, -4.4], [5.3, 1.03, -4.6], [1.5, .02, -.3]], S3P.shld);
      M.with("stripe", () => M.hex([[2.6, .35, -.6], [3.3, .6, -1.6], [3.2, .58, -1.9], [2.5, .32, -1.0], [2.6, .45, -.6], [3.3, .7, -1.6], [3.2, .68, -1.9], [2.5, .42, -1.0]], S3P.shld));
      // lower wing: shorter and low
      M.hex([[1.4, -.75, .2], [4.3, -1.05, -2.9], [4.15, -1.05, -3.1], [1.4, -.75, -.9], [1.4, -.65, .2], [4.3, -.97, -2.9], [4.15, -.97, -3.1], [1.4, -.65, -.9]], S3P.hull);
      M.with("dark", () => M.cyl(1.5, -.85, -1.2, .14, .45, S3P.thr, {n: 10}));
      M.with("dark", () => M.cyl(2.0, -.2, 1.4, .05, .4, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(1.1, -.1, .2, .2, .12, .5, S3P.cool));
    });
    M.prism([[-1.6, -3.5], [1.6, -3.5], [1.4, -3.8], [-1.4, -3.8]], -.6, -.1, S3P.hull, .1);
    M.box(0, -1.05, .5, .35, .04, .6, S3P.pwr); M.box(0, .2, -.2, .3, .04, .4, S3P.qdrv);
  }},
  mantis: {label: "RSI Mantis", match: /mantis/, colors: ["#d8d8d8", "#2a2c2e", "#5a5e62"], build(M){
    // Interdictor: slim body, big angular side blocks tapering to long rear spikes, engine pods up high at the back.
    M.loft([[-3.0, .8, .65, 0], [-1.0, .8, .7, 0], [1.0, .6, .65, 0], [3.0, .55, .55, -.05], [4.0, .45, .45, -.1], [4.45, .3, .3, -.1]], S3P.hull, {k: .7});
    M.with("glass", () => M.box(0, .35, 4.3, .3, .15, .15, S3P.radr));
    M.with("dark", () => M.box(0, .4, -1.0, .75, .4, 1.8, S3P.qdrv));
    M.mirror(() => {
      M.plate([[1.0, .2, 3.1], [2.4, -.35, 1.7], [2.4, -.35, .5], [1.3, .1, -4.4]], .45, S3P.hull, "y", .5);
      M.with("dark", () => M.plate([[1.0, -.1, 1.0], [2.0, -.45, 0], [2.0, -.45, -.6], [1.0, -.15, -3.5]], .4, S3P.hull, "y", .5));
      M.with("dark", () => M.box(1.95, .7, -2.95, .4, .3, 1.3, S3P.thr, {fw: .8}));
      M.with("dark", () => M.cyl(1.95, .7, -4.28, .25, .08, S3P.thr));
      M.with("stripe", () => M.box(2.4, .4, 1.4, .05, .03, .4, S3P.radr));
      M.with("dark", () => M.cyl(.9, -.6, 2.6, .07, .5, S3P.wpn, {n: 8}));
    });
    M.box(0, -.75, .5, .4, .04, 1.2, S3P.pwr); M.box(0, 0, 2.0, .3, .3, .5, S3P.cool);
  }},
  salvation: {label: "RSI Salvation", match: /salvation/, colors: ["#6a7078", "#22262c", "#3a70c8"], build(M){
    // Small salvager: diamond-profile body, thick angled side blocks, tool frame sticking out the nose.
    M.loft([[-4.4, .3, .2, 0], [-3.5, .7, .6, 0], [-1.0, .8, 1.0, 0], [1.5, .8, 1.0, 0], [3.5, .7, .6, 0], [4.0, .3, .25, 0]], S3P.hull, {k: .3});
    M.with("glass", () => M.box(0, .25, 3.9, .3, .2, .15, S3P.radr));
    M.with("dark", () => { M.bar([-.6, 0, 4.0], [-.6, 0, 4.6], .1, .05, S3P.wpn); M.bar([.6, 0, 4.0], [.6, 0, 4.6], .1, .05, S3P.wpn); M.bar([-.6, 0, 4.6], [.6, 0, 4.6], .1, .05, S3P.wpn); });
    M.mirror(() => {
      M.plate([[.8, 0, 3.4], [2.5, 0, 2.6], [2.5, 0, -3.6], [.8, 0, -3.8]], .45, S3P.hull, "y", .45);
      M.with("stripe", () => M.box(1.65, .45, 0, .7, .03, .05, S3P.hull));
      M.with("stripe", () => M.box(2.55, 0, -.5, .04, .25, 2.4, S3P.hull));
      M.with("dark", () => M.cyl(1.6, 0, -3.95, .3, .1, S3P.thr));
      M.box(2.0, .3, 1.5, .3, .1, .6, S3P.cool);
    });
    M.box(0, -1.0, 0, .4, .05, 1.2, S3P.pwr); M.box(0, 1.0, -.8, .3, .05, .6, S3P.qdrv);
  }},
  shiv: {label: "Grey's Shiv", match: /shiv/, colors: ["#a89070", "#303630", "#7aa8a8"], build(M){
    // Outlaw gunship: deep framed nose, tapering body, swept wings with engine pods at the tips, tall block at the stern.
    M.loft([[-3.0, .4, .5, .1], [-1.0, .65, .8, 0], [1.5, .75, .9, 0], [3.0, .9, .8, -.1], [4.0, .8, .6, -.2], [4.45, .35, .35, -.25]], S3P.hull, {k: .7});
    M.with("glass", () => M.box(0, .3, 4.2, .4, .2, .2, S3P.radr));
    M.box(0, .9, -3.5, .7, .7, 1.1, S3P.hull, {fh: .9});
    M.with("stripe", () => M.box(0, .95, -1.5, .5, .1, 1.2, S3P.hull));
    M.mirror(() => {
      M.plate([[.7, .2, .1], [2.6, .25, -.6], [2.6, .25, -1.5], [.7, .2, -2.0]], .1, S3P.hull);
      M.box(2.7, .25, -1.5, .3, .35, .9, S3P.thr); M.with("dark", () => M.cyl(2.7, .25, -2.45, .22, .06, S3P.thr));
      M.with("dark", () => M.cyl(1.15, .1, 1.0, .25, .55, S3P.thr));
      M.with("dark", () => M.bar([.9, .6, 4.0], [.9, .6, 2.5], .15, .08, S3P.hull));
      M.with("dark", () => M.cyl(.75, -.5, 3.3, .07, .6, S3P.wpn, {n: 8}));
      M.box(.8, .5, -.5, .1, .2, .5, S3P.cool);
    });
    M.box(0, -.95, 0, .5, .05, 1.4, S3P.pwr); M.box(0, 1.65, -3.5, .4, .05, .6, S3P.qdrv);
  }},

  /* ---------- Batch 7 ---------- */
  reliant: {label: "MISC Reliant", match: /reliant/, colors: ["#c8c8c8", "#2e3034", "#c8a030"], build(M){
    // In flight trim: ball cockpit and gun up front, wide flat body, engine pods each side, one tall wing through the middle.
    M.loft([[-4.5, 1.6, .55, 0], [-2.0, 2.05, .6, 0], [.5, 1.9, .55, 0], [1.6, 1.0, .5, 0], [2.0, .5, .45, 0]], S3P.hull, {k: .4});
    M.with("glass", () => M.loft([[1.8, .55, .5, 0], [2.6, .65, .6, 0], [3.4, .3, .3, 0]], S3P.radr, {k: .5}));
    M.with("dark", () => M.cyl(0, 0, 3.9, .1, .6, S3P.wpn, {n: 10}));
    for(const s of [1, -1]){
      M.plate([[0, .5 * s, 4.1], [0, 9.6 * s, 3.4], [0, 9.6 * s, 3.0], [0, .5 * s, -1.6]], .3, S3P.hull, "x");
      M.with("stripe", () => M.plate([[0, 7.5 * s, 3.55], [0, 9.0 * s, 3.4], [0, 9.0 * s, 3.1], [0, 7.5 * s, 2.6]], .32, S3P.shld, "x"));
      M.with("dark", () => M.plate([[0, 3.5 * s, -.3], [0, 4.6 * s, -1.4], [0, 4.6 * s, -1.9], [0, 3.5 * s, -1.4]], .25, S3P.cool, "x"));
    }
    M.mirror(() => {
      M.cyl(2.5, 0, -.3, .45, .8, S3P.hull, {n: 18});
      M.with("dark", () => M.cyl(2.5, 0, -1.15, .32, .08, S3P.thr));
      M.bar([1.9, 0, -.3], [2.1, 0, -.3], .2, .2, S3P.hull);
      M.with("dark", () => M.cyl(1.2, 0, -4.55, .3, .08, S3P.thr));
    });
    M.box(0, -.6, -1.5, .9, .05, 1.4, S3P.pwr); M.box(0, .6, -2.8, .6, .05, .8, S3P.qdrv);
  }},
  mpuv: {label: "Argo MPUV", match: /mpuv/, colors: ["#c8804a", "#3a2a20", "#d0a030"], build(M){
    // Utility shuttle: bubble cockpit up front, square cargo / passenger box behind, thrusters on outriggers.
    M.box(0, 0, -1.6, 2.1, 1.8, 2.8, S3P.hull, {fw: .95, fh: .95});
    M.with("dark", () => M.box(0, 0, -4.45, 1.8, 1.5, .08, S3P.hull));
    M.loft([[1.0, 1.4, 1.4, 0], [2.4, 1.2, 1.2, .1], [3.6, .9, .9, .1], [4.4, .4, .4, 0]], S3P.hull, {k: .45});
    M.with("glass", () => M.loft([[2.4, 1.0, .9, .35], [3.6, .85, .7, .3], [4.45, .3, .25, .1]], S3P.radr, {k: .5}));
    M.with("stripe", () => M.box(0, 1.82, -1.6, 1.6, .03, 2.4, S3P.hull));
    M.mirror(() => {
      M.bar([2.0, .6, -1.0], [3.2, .9, -1.0], .3, .2, S3P.hull);
      M.bar([2.0, -.6, -2.2], [3.2, -.9, -2.2], .3, .2, S3P.hull);
      M.box(3.4, .9, -1.0, .45, .45, .6, S3P.thr); M.with("dark", () => M.cyl(3.4, .9, -1.65, .3, .06, S3P.thr));
      M.box(3.4, -.9, -2.2, .45, .45, .6, S3P.thr); M.with("dark", () => M.cyl(3.4, -.9, -2.85, .3, .06, S3P.thr));
      M.box(2.15, 0, -2.5, .05, .8, .9, S3P.cool);
    });
    M.box(0, -1.85, -1.5, 1.2, .05, 1.5, S3P.pwr); M.box(0, 1.85, 1.6, .6, .05, .5, S3P.qdrv); M.box(0, -1.4, 3.0, .5, .1, .5, S3P.shld);
  }},
  marauder: {label: "Drake Marauder", match: /marauder/, colors: ["#6f6a5e", "#2a2a28", "#d6a21e"], build(M){
    // Heavy Drake fighter: blunt armoured nose, broad flat body, wide angular wings with gun pods, big rear engines.
    M.loft([[-4.5, 1.5, .9, 0], [-2.0, 1.7, 1.0, 0], [.5, 1.5, .95, 0], [2.5, 1.1, .8, -.05], [4.0, .8, .6, -.1], [4.5, .5, .4, -.1]], S3P.hull, {k: .3});
    M.with("glass", () => M.box(0, .75, 3.2, .55, .2, .6, S3P.radr, {fw: .7}));
    M.with("stripe", () => M.box(0, 1.0, -.5, 1.0, .05, 1.5, S3P.hull));
    M.mirror(() => {
      M.plate([[1.5, 0, 1.5], [4.2, -.1, -.6], [4.2, -.1, -2.4], [1.5, 0, -3.0]], .25, S3P.hull, "y", .3);
      M.with("dark", () => M.cyl(4.0, -.1, .2, .2, 1.2, S3P.wpn, {n: 10}));
      M.with("dark", () => M.cyl(2.8, -.3, 1.0, .1, .9, S3P.wpn, {n: 8}));
      M.box(1.0, .1, -3.7, .6, .6, .8, S3P.thr); M.with("dark", () => M.cyl(1.0, .1, -4.55, .45, .08, S3P.thr));
      M.with("dark", () => M.box(1.6, .7, -1.5, .25, .15, .8, S3P.cool));
    });
    M.box(0, -1.0, -.5, .8, .05, 1.5, S3P.pwr); M.box(0, 1.0, -2.8, .6, .05, .7, S3P.qdrv); M.box(0, -.7, 2.5, .5, .1, .5, S3P.shld);
  }},
  pitbull: {label: "Drake Pitbull", match: /pitbull/, colors: ["#6a685e", "#1e1c1a", "#a07040"], build(M){
    // Tiny snub fighter: a square armoured cockpit block with stubby engine blocks bolted to each side.
    M.box(0, 0, 0, 1.8, 1.5, 3.8, S3P.hull, {fw: .8, fh: .75});
    M.with("glass", () => M.box(0, .6, 3.75, 1.1, .6, .1, S3P.radr));
    M.with("stripe", () => M.box(0, 1.52, -.5, 1.2, .03, 2.5, S3P.hull));
    M.mirror(() => {
      M.box(3.2, 0, -.8, 1.3, 1.1, 3.0, S3P.thr, {fw: .85, fh: .85});
      M.with("dark", () => M.cyl(3.2, 0, -3.85, .7, .08, S3P.thr));
      M.with("dark", () => M.cyl(3.0, -.9, 2.6, .18, 1.2, S3P.wpn, {n: 10}));
      M.with("dark", () => M.box(1.85, .5, -1.5, .05, .5, 1.2, S3P.cool));
    });
    M.box(0, -1.55, 0, 1.2, .05, 2.0, S3P.pwr); M.box(0, 1.55, -2.5, .8, .05, .8, S3P.qdrv); M.box(0, 0, -3.85, 1.0, .8, .05, S3P.shld);
  }},
  blade: {label: "Esperia Blade", match: /vncl_blade|espr_blade/, colors: ["#3e3e41", "#1c1c1e", "#c23a2a"], build(M){
    // Vanduul light fighter: a ribbed spine with a narrow head, and two huge crescent wings that leave the hull
    // behind the cockpit, bow outward and curve forward until their tips are level with the nose.
    M.loft([[-4.4, .35, .3, .05], [-3.0, .6, .45, .05], [-1.0, .7, .55, 0], [1.2, .55, .5, 0], [2.8, .4, .38, -.05], [3.6, .25, .25, -.1], [4.0, .06, .06, -.1]], S3P.hull, {k: .55});
    M.with("dark", () => { for(let z = -2.6; z < 2.0; z += .7) M.box(0, .5, z, .45, .06, .12, S3P.hull); });
    M.with("stripe", () => M.box(0, .3, 3.0, .12, .2, .3, S3P.radr));
    M.mirror(() => {
      // crescent: points along a curve from the root to the tip, each with a chord and a thickness
      const pts = [];
      for(let i = 0; i <= 10; i++){ const t = i / 10, a = Math.PI * (.95 - .9 * t);
        pts.push({x: .5 + 3.1 * Math.sin(Math.PI * t * .9) + .4 * t, z: -1.2 - 2.6 * Math.sin(Math.PI * t * .55) + 6.2 * t * t, y: -.1 - .5 * t, c: .9 * (1 - t) + .12, h: .12 * (1 - t) + .03}); }
      for(let i = 0; i < pts.length - 1; i++){ const a = pts[i], b = pts[i + 1];
        const q = (p, dy) => [[p.x - p.c * .25, p.y - p.h + dy, p.z - p.c * .5], [p.x + p.c * .25, p.y - p.h + dy, p.z - p.c * .5], [p.x + p.c * .1, p.y - p.h + dy, p.z + p.c * .5], [p.x - p.c * .1, p.y - p.h + dy, p.z + p.c * .5]];
        const top = p => q(p, 2 * p.h), bot = p => q(p, 0);
        M.with(i > 6 ? "stripe" : "light", () => M.hex([bot(a)[0], bot(b)[0], bot(b)[3], bot(a)[3], top(a)[0], top(b)[0], top(b)[3], top(a)[3]].map((v, k) => v), S3P.shld)); }
      M.with("dark", () => M.cyl(.4, .05, -4.45, .22, .06, S3P.thr));
      M.with("dark", () => M.cyl(.9, -.25, 1.6, .07, .7, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(.55, .2, -2.6, .15, .12, .7, S3P.cool));
    });
    M.box(0, -.5, -1, .35, .04, 1.0, S3P.pwr); M.box(0, .48, -3.4, .25, .04, .4, S3P.qdrv);
  }},
  railen: {label: "Gatac Railen", match: /railen/, colors: ["#56607a", "#262a36", "#b45cae"], build(M){
    // Xi'an-built hauler: four huge blade wings in an X at the bow, a slim central body with big side rings,
    // two long pods above and below, and a stack of triangular cargo pods running back to the stern.
    M.loft([[-.2, .7, 1.2, .2], [1.0, .9, 1.6, .2], [2.6, .9, 1.8, .2], [3.8, .7, 1.4, .3], [4.4, .4, .8, .4]], S3P.hull, {k: .5});
    M.with("glass", () => M.box(0, 1.9, 3.6, .35, .25, .35, S3P.radr));
    // broad blade wing: a slab facing forward, swept back towards the tip
    const blade = (sx, sy) => {
      const L = Math.hypot(4.6, 6.0), d = [4.6 / L * sx, 6.0 / L * sy], n = [-d[1], d[0]], r0 = [.5 * sx, .7 * sy], t = [4.9 * sx, 6.4 * sy];
      const P = (c, w, z) => [c[0] + n[0] * w, c[1] + n[1] * w, z];
      const q = dz => [P(r0, .9, 4.45 - dz), P(t, .55, 3.15 - dz), P(t, -.55, 3.15 - dz), P(r0, -.9, 4.45 - dz)];
      M.hex([...q(.5), ...q(0)], S3P.shld);
    };
    for(const sy of [1, -1]) M.mirror(() => {
      M.with("stripe", () => blade(1, sy));
      M.plate([[.7, 1.0 * sy, 2.3], [2.6, 3.9 * sy, 2.0], [2.6, 3.9 * sy, 1.5], [.7, 1.0 * sy, 1.0]], .14, S3P.hull, "x", .25);
    });
    M.mirror(() => {
      M.with("stripe", () => M.cyl(.95, .2, 2.0, 1.4, .12, S3P.qdrv, {axis: "x", n: 32, r2: 1.25}));
      M.with("dark", () => M.cyl(1.05, .2, 2.0, .7, .1, S3P.qdrv, {axis: "x", n: 24}));
      M.with("dark", () => M.cyl(1.7, .1, 2.6, .1, .8, S3P.wpn, {n: 8}));
    });
    for(const sy of [1, -1]) {
      M.with("stripe", () => M.loft([[.4, .3, .3, 2.5 * sy], [1.2, .45, .4, 2.5 * sy], [2.4, .45, .45, 2.5 * sy], [2.9, .3, .3, 2.5 * sy]], S3P.thr, {k: .5}));
      M.with("dark", () => M.cyl(0, 2.5 * sy, .35, .25, .06, S3P.thr));
    }
    // spine and cargo stack
    M.plate([[0, 1.7, 1.6], [0, 1.6, -3.6], [0, 1.4, -3.9], [0, 1.2, 1.6]], 1.0, S3P.hull, "x", .3);
    const pod = (y, z, d) => M.with(d ? "dark" : "light", () => M.box(0, y, z, 1.05, .38, .45, S3P.cool, {fw: .55, fh: .9}));
    [[1.0, -.6], [1.0, -1.6], [1.0, -2.6], [1.0, -3.6], [.2, -.2], [.2, -1.2], [.2, -2.2], [.2, -3.2], [.2, -4.1], [-.6, -.6], [-.6, -1.6], [-.6, -2.6], [-.6, -3.6], [-1.4, -1.0], [-1.4, -2.0], [-1.4, -3.0], [-1.4, -4.0]]
      .forEach(([y, z], k) => pod(y, z, k % 3 === 1));
    M.with("stripe", () => M.mirror(() => M.bar([1.1, 1.3, .8], [1.1, -1.4, -1.6], .12, .05, S3P.hull)));
    M.box(0, -1.85, 1.8, .5, .05, 1.2, S3P.pwr);
  }},
  basher: {label: "Grey's Basher", match: /basher/, colors: ["#c8a882", "#3a3f42", "#8fb4b8"], build(M){
    // Outlaw light fighter: rough wedge body, cockpit cage, splayed wings with welded-on gun pods and twin engines.
    M.loft([[-4.5, 1.0, .7, 0], [-2.0, 1.2, .8, 0], [1.0, 1.0, .75, 0], [3.0, .7, .55, -.05], [4.4, .3, .25, -.1]], S3P.hull, {k: .35});
    M.with("glass", () => M.box(0, .6, 2.6, .55, .3, .7, S3P.radr, {fw: .7}));
    M.with("dark", () => { M.bar([-.55, .9, 3.2], [-.55, .9, 1.9], .08, .08, S3P.hull); M.bar([.55, .9, 3.2], [.55, .9, 1.9], .08, .08, S3P.hull); });
    M.mirror(() => {
      M.plate([[1.0, 0, 1.0], [3.6, -.4, -.5], [3.6, -.4, -1.6], [1.0, 0, -2.4]], .14, S3P.hull);
      M.with("dark", () => M.cyl(3.6, -.45, .2, .16, .9, S3P.wpn, {n: 10}));
      M.with("stripe", () => M.box(2.4, -.2, -.8, .5, .02, .3, S3P.hull));
      M.box(.8, .1, -3.6, .45, .45, .9, S3P.thr); M.with("dark", () => M.cyl(.8, .1, -4.55, .32, .06, S3P.thr));
      M.with("dark", () => M.box(1.15, .4, -1.5, .1, .2, .6, S3P.cool));
    });
    M.box(0, -.8, -.5, .6, .04, 1.4, S3P.pwr); M.box(0, .8, -2.2, .5, .04, .6, S3P.qdrv); M.box(0, -.6, 2.5, .4, .1, .4, S3P.shld);
  }},
  wolf: {label: "Kruger L-21 / L-22 Wolf", match: /l21_wolf|l22_alphawolf|_wolf/, colors: ["#a8a8ac", "#2e2a2c", "#c83a40"], build(M){
    // Racer-styled light fighter: needle nose, slim body with a bubble canopy, swept arms out to two big engine pods,
    // red spine running into a raised tail with V fins, and a ventral fin.
    M.loft([[-4.5, .12, .1, .45], [-4.0, .3, .25, .45], [-3.0, .4, .45, .3], [-2.0, .5, .55, .2], [-1.0, .6, .55, .15], [0, .58, .5, .1],
            [1.0, .5, .4, .08], [2.0, .42, .32, .08], [3.0, .33, .24, .08], [4.0, .2, .14, .06], [4.5, .04, .04, .05]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[-1.1, .22, .12, .62], [-.4, .3, .28, .66], [.4, .3, .3, .62], [1.0, .2, .14, .5]], S3P.radr, {k: .45}));
    M.with("stripe", () => M.loft([[-4.45, .1, .06, .55], [-3.0, .28, .12, .7], [-1.5, .32, .1, .68], [-.9, .2, .06, .6]], S3P.hull, {k: .5}));
    M.with("dark", () => M.cyl(0, .2, -4.45, .14, .06, S3P.thr));
    M.mirror(() => {
      // intake fairings along the body
      M.loft([[-2.0, .2, .28, 0], [-1.0, .26, .32, .02], [.5, .24, .3, .02], [1.3, .1, .14, .02]], S3P.cool, {x: .72, k: .6});
      // swept arm out to the pod
      M.plate([[.8, -.05, .1], [1.85, -.1, .45], [1.85, -.1, -.9], [.8, -.05, -1.7]], .12, S3P.hull, "y", .4);
      // engine pod: rounded nose, fat body, twin nozzles
      M.loft([[-1.25, .3, .3, -.1], [-.5, .36, .36, -.1], [.5, .34, .34, -.1], [1.3, .22, .22, -.1], [1.75, .06, .06, -.1]], S3P.thr, {x: 2.0, k: .8});
      M.with("dark", () => { M.cyl(1.9, -.02, -1.3, .12, .06, S3P.thr); M.cyl(2.1, -.18, -1.3, .12, .06, S3P.thr); });
      M.with("stripe", () => M.box(2.0, .2, .3, .03, .1, .5, S3P.hull));
      // gun under the arm root
      M.with("dark", () => M.cyl(1.1, -.3, .9, .05, .7, S3P.wpn, {n: 8}));
      // V tail fins
      M.with("stripe", () => M.plate([[.25, .62, -2.2], [.95, .95, -2.85], [.95, .95, -3.15], [.25, .58, -3.5]], .05, S3P.shld, "y", .2));
    });
    // ventral fin
    M.plate([[0, -.35, -.8], [0, -1.0, -1.6], [0, -1.0, -1.85], [0, -.35, -1.7]], .06, S3P.hull, "x");
    M.box(0, -.4, .5, .25, .04, .8, S3P.pwr); M.box(0, .55, -2.4, .2, .04, .5, S3P.qdrv);
  }},

  /* ---------- Batch 8 ---------- */
  hulla: {label: "MISC Hull A", match: /hull_?a\b|hull_a/, colors: ["#e0e0e0", "#2a2a2c", "#d0a030"], build(M){
    // Small hauler: rounded cockpit, diamond mid body, thin spine with cargo grids clamped either side, engine block aft.
    M.loft([[2.4, .7, .7, 0], [3.4, .75, .7, 0], [4.1, .6, .55, -.05], [4.5, .3, .3, -.1]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[3.0, .45, .3, .45], [3.9, .4, .28, .3], [4.4, .15, .1, .1]], S3P.radr, {k: .55}));
    M.loft([[-.3, .5, .55, 0], [.6, 1.0, .6, 0], [1.7, 1.35, .6, 0], [2.5, .8, .6, 0]], S3P.hull, {k: .35});
    M.with("dark", () => M.cyl(0, 0, -1.4, .35, 1.2, S3P.hull, {n: 16}));
    M.box(0, 0, -3.25, .65, .55, .85, S3P.hull, {fw: .9});
    M.with("dark", () => M.cyl(0, 0, -4.15, .4, .06, S3P.thr));
    M.mirror(() => {
      M.with("stripe", () => { M.box(1.18, .25, -1.3, .5, .25, .82, S3P.wpn); M.box(1.18, -.25, -1.3, .5, .25, .82, S3P.wpn); });
      M.with("dark", () => M.bar([.3, 0, -.8], [.68, 0, -1.3], .06, .06, S3P.hull));
      M.with("dark", () => M.cyl(.45, 0, -4.15, .18, .05, S3P.thr));
      M.with("stripe", () => M.box(1.0, .62, 1.3, .25, .02, .1, S3P.hull));
      M.box(.9, 0, 1.5, .35, .3, .4, S3P.cool);
    });
    M.box(0, -.6, 1.2, .5, .04, .6, S3P.pwr); M.box(0, .62, -3.2, .4, .04, .5, S3P.qdrv); M.box(0, -.5, 3.2, .3, .1, .3, S3P.shld);
  }},
  paladin: {label: "Anvil Paladin", match: /paladin/, colors: ["#6a6e60", "#3a3c36", "#a8aa9a"], build(M){
    // Gunship: pointed nose, wide diamond armoured body, two long booms out back, side gun pods and a big top turret.
    M.loft([[-1.0, .4, .5, 0], [1.2, 1.9, .65, 0], [2.0, 2.2, .6, 0], [3.4, 1.0, .5, 0], [4.0, .6, .4, 0], [4.5, .3, .25, -.05]], S3P.hull, {k: .3});
    M.with("glass", () => M.box(0, .35, 4.0, .3, .15, .3, S3P.radr));
    M.box(0, .1, -1.8, .4, .5, 1.6, S3P.hull);
    M.with("stripe", () => M.mirror(() => M.plate([[.4, .6, 2.6], [1.3, .55, 1.4], [1.5, .55, .8], [.6, .6, 1.8]], .04, S3P.hull)));
    M.with("dark", () => M.cyl(0, .9, 1.0, .6, .2, S3P.wpn, {axis: "y", n: 24}));
    M.with("dark", () => { M.cyl(-.25, 1.25, 1.6, .08, .9, S3P.wpn, {n: 8}); M.cyl(.25, 1.25, 1.6, .08, .9, S3P.wpn, {n: 8}); });
    M.mirror(() => {
      M.box(1.25, .1, -1.6, .6, .5, 1.9, S3P.hull, {fw: .9});
      M.box(1.25, .1, -3.6, .45, .7, .25, S3P.shld);
      M.with("dark", () => M.cyl(1.25, .1, -3.95, .3, .1, S3P.thr));
      M.box(2.0, -.1, -1.3, .25, .25, .45, S3P.wpn); M.with("dark", () => M.cyl(2.0, -.1, -.6, .08, .4, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(1.6, .5, .5, .3, .05, .6, S3P.cool));
    });
    M.box(0, -.65, .8, .9, .05, 1.2, S3P.pwr); M.box(0, .62, -1.8, .3, .05, .9, S3P.qdrv);
  }},
  o85x: {label: "Origin 85X", match: /85x/, colors: ["#e0e0e0", "#2a2a2c", "#c03030"], build(M){
    // Runabout: big glass cockpit tub up front, slim rear body, large swept delta wings with red intakes.
    M.loft([[-4.4, .7, .45, 0], [-2.0, .85, .5, 0], [-.3, .6, .5, 0], [.5, .55, .5, 0], [2.0, 1.25, .6, 0], [3.2, 1.3, .55, 0], [4.1, .9, .4, -.05], [4.5, .3, .15, -.1]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[1.4, .8, .3, .45], [2.6, 1.0, .35, .4], [3.6, .7, .2, .25]], S3P.radr, {k: .5}));
    M.with("stripe", () => M.box(0, .5, -2.4, .2, .05, 1.8, S3P.hull));
    M.mirror(() => {
      M.plate([[.6, 0, -.5], [3.45, -.15, -.6], [3.45, -.15, -1.1], [.7, 0, -3.1]], .1, S3P.hull);
      M.with("stripe", () => M.box(1.0, .15, -.6, .15, .15, .5, S3P.cool));
      M.box(1.75, -.05, -2.9, .3, .25, .5, S3P.thr); M.with("dark", () => M.cyl(1.75, -.05, -3.45, .2, .05, S3P.thr));
      M.with("dark", () => M.cyl(1.4, -.25, -.4, .05, .4, S3P.wpn, {n: 8}));
    });
    M.with("dark", () => M.cyl(0, 0, -4.45, .35, .06, S3P.thr));
    M.box(0, -.5, -1.5, .4, .04, 1.0, S3P.pwr); M.box(0, .48, -3.6, .3, .04, .4, S3P.qdrv); M.box(0, -.5, 2.0, .4, .1, .5, S3P.shld);
  }},
  khartu: {label: "Aopoa Khartu-al", match: /xian_scout|khartu/, colors: ["#8a3028", "#2a1e1c", "#d8a080"], build(M){
    // Xi'an scout: thin central spine, four curved petal wings in an X ending in pale spikes, twin forward guns.
    M.loft([[-4.5, .25, .25, 0], [-2.0, .45, .45, 0], [1.5, .45, .45, 0], [3.5, .3, .3, 0], [4.5, .08, .08, 0]], S3P.hull, {k: .6});
    M.with("glass", () => M.box(0, .3, 2.8, .2, .12, .5, S3P.radr));
    for(const s of [1, -1]) M.mirror(() => {
      M.plate([[.4, .2 * s, 1.2], [3.0, 1.2 * s, 1.4], [5.6, 2.2 * s, -1.0], [.4, .2 * s, -2.0]], .16, S3P.hull, "y", .4);
      M.with("dark", () => M.plate([[1.0, .4 * s, .3], [3.6, 1.4 * s, .5], [5.2, 2.0 * s, -1.4], [1.0, .4 * s, -2.4]], .18, S3P.shld, "y", .4));
      M.with("stripe", () => M.plate([[5.6, 2.2 * s, -1.0], [7.7, 3.0 * s, -3.6], [7.4, 2.9 * s, -3.8], [5.0, 2.0 * s, -2.0]], .1, S3P.hull, "y", .2));
      M.with("dark", () => M.cyl(.9, .45 * s, -3.3, .25, .3, S3P.thr));
    });
    M.mirror(() => M.with("dark", () => M.cyl(.9, 0, 3.0, .1, 1.3, S3P.wpn, {n: 10})));
    M.box(0, -.45, -.5, .25, .03, 1.0, S3P.pwr); M.box(0, .45, -1.5, .2, .03, .5, S3P.qdrv); M.box(0, 0, -4.0, .3, .3, .2, S3P.cool);
  }},
  merlin: {label: "Kruger P-52 Merlin / P-72 Archimedes", match: /merlin|archimedes/, colors: ["#b8b8b8", "#2a2a2c", "#9a9ea2"], build(M){
    // Parasite fighter: needle nose with a gun, docking ring mid body, broad swept wings, twin engines at the back.
    M.loft([[-4.4, .9, .45, 0], [-2.5, 1.0, .5, 0], [-1.2, .8, .45, 0], [.5, .35, .3, 0], [2.5, .55, .3, 0], [3.8, .5, .25, 0], [4.5, .05, .05, 0]], S3P.hull, {k: .55});
    M.with("glass", () => M.loft([[-2.6, .32, .2, .4], [-1.6, .34, .22, .35], [-.8, .14, .1, .2]], S3P.radr, {k: .55}));
    M.with("dark", () => M.cyl(0, 0, 3.4, .12, 1.0, S3P.wpn, {n: 10}));
    M.cyl(0, .05, -.1, 1.5, .12, S3P.shld, {axis: "y", n: 32, r2: 1.4});
    M.with("dark", () => M.cyl(0, .2, -.1, 1.2, .1, S3P.shld, {axis: "y", n: 32}));
    M.mirror(() => {
      M.plate([[1.0, 0, .6], [2.9, -.05, -.8], [2.9, -.05, -1.6], [1.0, 0, -2.2]], .08, S3P.hull);
      M.with("stripe", () => M.box(2.4, .05, -1.2, .3, .02, .1, S3P.hull));
      M.box(.6, 0, -3.3, .3, .3, 1.1, S3P.thr); M.with("dark", () => M.cyl(.6, 0, -4.45, .2, .05, S3P.thr));
      M.with("dark", () => M.cyl(2.8, -.1, -.4, .05, .4, S3P.wpn, {n: 8}));
      M.box(.9, .3, -2.0, .15, .1, .4, S3P.cool);
    });
    M.box(0, -.5, -2.5, .4, .04, .8, S3P.pwr); M.box(0, .5, -3.5, .3, .04, .4, S3P.qdrv);
  }},
  stingray: {label: "Kruger S-65 Stingray", match: /stingray/, colors: ["#c8432e", "#2c2f33", "#e7a64a"], build(M){
    // Manta-shaped heavy fighter: one wide flying wing whose straight leading edges run from the nose out to
    // long upswept tips, a dark bubble canopy humped in the middle, and twin engines tucked underneath.
    M.mirror(() => {
      M.hex([[0, -.25, 3.2], [5.6, .25, -1.8], [5.4, .3, -2.6], [0, -.25, -2.0], [0, .2, 3.4], [5.6, .4, -1.7], [5.4, .42, -2.6], [0, .45, -2.0]], S3P.hull);
      M.with("dark", () => M.hex([[3.6, .2, -.3], [5.4, .4, -1.7], [5.3, .44, -2.3], [3.6, .3, -1.1], [3.6, .33, -.3], [5.4, .46, -1.7], [5.3, .48, -2.3], [3.6, .38, -1.1]], S3P.shld));
      M.with("stripe", () => M.bar([.6, .3, 2.6], [5.0, .45, -1.6], .08, .04, S3P.hull));
      M.with("dark", () => M.cyl(.55, -.5, -1.2, .35, 1.3, S3P.thr));
      M.with("dark", () => M.cyl(.55, -.5, -2.55, .3, .06, S3P.thr));
      M.with("dark", () => M.cyl(1.6, -.2, 1.4, .08, .6, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(2.4, .42, -1.2, .4, .05, .3, S3P.cool));
    });
    M.with("dark", () => M.loft([[-2.0, .6, .3, .35], [-.8, 1.4, .7, .45], [.6, 1.3, .75, .45], [1.8, .9, .55, .35], [2.8, .4, .3, .2]], S3P.hull, {k: .7}));
    M.with("glass", () => M.loft([[.6, .45, .55, .65], [1.6, .4, .45, .6], [2.4, .15, .2, .4]], S3P.radr, {k: .8}));
    M.box(0, -.3, 0, .6, .05, 1.2, S3P.pwr); M.box(0, 1.05, -.8, .35, .04, .4, S3P.qdrv);
  }},
  nox: {label: "Aopoa Nox", match: /xian_nox|_nox/, colors: ["#5a5e62", "#222426", "#c8904a"], build(M){
    // Xi'an hover bike: long blade nose, slim body with the seat in the middle, swept side fins and a glowing tail.
    M.loft([[-4.5, .35, .4, .2], [-2.0, .7, .6, .2], [.5, .6, .55, .15], [2.5, .45, .35, 0], [4.5, .08, .08, -.1]], S3P.hull, {k: .55});
    M.with("dark", () => M.box(0, .85, -.6, .35, .15, .9, S3P.radr));
    M.with("stripe", () => M.box(0, .78, -2.8, .2, .05, .9, S3P.hull));
    M.mirror(() => {
      M.plate([[.5, .1, 1.0], [.97, 0, -.5], [.97, 0, -3.2], [.5, .1, -3.6]], .12, S3P.hull, "y", .3);
      M.with("stripe", () => M.box(.95, .05, -1.8, .03, .06, 1.2, S3P.shld));
      M.with("dark", () => M.cyl(.4, .1, -4.5, .18, .06, S3P.thr));
      M.with("dark", () => M.bar([.3, .9, .6], [.7, 1.1, .9], .06, .06, S3P.wpn));
      M.box(.6, -.2, -1.0, .1, .2, .6, S3P.cool);
    });
    M.box(0, -.45, -1.2, .35, .04, .9, S3P.pwr); M.box(0, -.35, 1.5, .25, .04, .5, S3P.qdrv);
  }},
  dragonfly: {label: "Drake Dragonfly", match: /dragonfly/, colors: ["#7a7e7a", "#2a2c2a", "#c8a030"], build(M){
    // Drake hover bike: a central spine with the seat, two long engine cans up front and two squarer cans at the back.
    M.box(0, .1, -.5, .35, .35, 3.2, S3P.hull, {fw: .9});
    M.with("dark", () => M.box(0, .55, -.6, .3, .2, .7, S3P.radr));
    M.with("dark", () => M.bar([-.5, .9, .7], [.5, .9, .7], .05, .05, S3P.wpn));
    M.with("stripe", () => M.box(0, .47, 1.7, .25, .03, .9, S3P.hull));
    M.mirror(() => {
      M.cyl(1.0, 0, 2.6, .45, 1.9, S3P.hull, {n: 18});
      M.with("dark", () => M.cyl(1.0, 0, .65, .35, .06, S3P.thr));
      M.box(1.0, 0, -3.4, .45, .45, 1.05, S3P.thr);
      M.with("dark", () => M.cyl(1.0, 0, -4.5, .3, .06, S3P.thr));
      M.bar([.3, 0, 1.5], [.6, 0, 1.5], .15, .15, S3P.hull); M.bar([.3, 0, -3.0], [.6, 0, -3.0], .15, .15, S3P.hull);
      M.with("dark", () => M.plate([[.5, -.2, 2.5], [1.6, -.6, 2.3], [1.6, -.6, 1.0], [.5, -.2, 1.0]], .05, S3P.shld));
      M.box(.4, -.2, -.5, .05, .2, .5, S3P.cool);
    });
    M.box(0, -.3, .5, .25, .04, .8, S3P.pwr); M.box(0, -.3, -2.0, .25, .04, .5, S3P.qdrv);
  }},

  /* ---------- Batch 9 ---------- */
  javelin: {label: "Aegis Javelin", match: /javelin/, colors: ["#8e9398", "#30333a", "#c8ccd2"], build(M){
    // Destroyer: a long arrowhead built from stacked, chamfered armour layers, narrow at the bow and widest at the
    // stern, swept fins out to the sides aft, engine pods along the stern, a bridge block and turrets on the spine.
    M.prism([[-1.5, -4.5], [1.5, -4.5], [1.9, -2.6], [1.6, .5], [.9, 3.0], [.3, 4.5], [-.3, 4.5], [-.9, 3.0], [-1.6, .5], [-1.9, -2.6]], -.45, .2, S3P.hull, .03);
    M.prism([[-1.2, -4.3], [1.2, -4.3], [1.45, -2.2], [1.15, .8], [.5, 3.0], [-.5, 3.0], [-1.15, .8], [-1.45, -2.2]], .2, .5, S3P.hull, .05);
    M.prism([[-.7, -4.0], [.7, -4.0], [.85, -1.5], [.5, 1.2], [-.5, 1.2], [-.85, -1.5]], .5, .75, S3P.hull, .06);
    M.prism([[-.45, -3.6], [.45, -3.6], [.5, -2.0], [-.5, -2.0]], .75, 1.05, S3P.radr, .1);
    M.with("glass", () => M.box(0, .95, -1.98, .35, .05, .03, S3P.radr));
    M.with("dark", () => M.prism([[-1.0, -4.0], [1.0, -4.0], [1.2, -1.0], [-1.2, -1.0]], -.6, -.45, S3P.cool, .05));
    M.mirror(() => {
      M.with("stripe", () => M.prism([[1.4, -2.0], [1.88, -2.3], [1.7, .2], [1.35, .4]], .2, .24, S3P.hull, 0));
      M.prism([[1.7, -4.0], [3.1, -4.3], [3.2, -3.8], [1.85, -2.2]], -.1, .05, S3P.shld, .05);
      M.prism([[1.1, -4.6], [1.8, -4.6], [1.9, -3.0], [1.2, -2.8]], -.35, .25, S3P.thr, .08);
      for(const y of [.05, -.2]) M.with("dark", () => M.cyl(1.5, y, -4.66, .14, .04, S3P.thr));
      M.with("dark", () => M.cyl(.5, -.05, -4.55, .2, .05, S3P.thr));
      for(const z of [2.0, .6, -.8]) M.with("dark", () => M.cyl(1.35, -.15, z, .1, .05, S3P.wpn, {axis: "x", n: 10}));
    });
    for(const z of [2.2, .6, -1.0]) M.with("dark", () => { M.cyl(0, z > 1 ? .55 : .8, z, .22, .07, S3P.wpn, {axis: "y", n: 16}); M.cyl(0, z > 1 ? .62 : .87, z + .35, .035, .3, S3P.wpn, {n: 6}); });
    M.box(0, -.6, .5, .6, .03, 1.4, S3P.pwr); M.box(0, .78, -3.0, .4, .03, .5, S3P.qdrv); M.box(0, .52, 2.6, .3, .03, .4, S3P.shld);
  }},
  apollo: {label: "RSI Apollo", match: /rsi_apollo/, colors: ["#c8433b", "#2a2526", "#e0e0e0"], build(M){
    // Medical ship: wide flat lozenge hull with a rounded glass bow, a narrower squared-off stern section, and two
    // pointed outrigger pods on short arms at the back.
    M.loft([[-4.4, .9, .35, .05], [-3.0, 1.35, .42, .05], [-1.5, 1.45, .45, .05], [-.9, 1.9, .45, .05], [.5, 2.0, .45, .05], [1.5, 1.85, .45, .05],
            [2.8, 1.3, .42, .02], [3.8, 1.0, .38, 0], [4.3, .8, .3, 0], [4.5, .5, .2, 0]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[3.6, .85, .25, .05], [4.2, .78, .22, 0], [4.5, .45, .15, 0]], S3P.radr, {k: .4}));
    M.loft([[-2.0, .7, .12, .5], [0, .9, .16, .52], [2.0, .6, .12, .48]], S3P.hull, {k: .4});
    M.with("dark", () => M.box(0, .52, 2.6, .35, .1, .4, S3P.cool));
    M.with("stripe", () => M.mirror(() => M.box(1.3, .48, .9, .25, .02, .12, S3P.hull)));
    M.mirror(() => {
      // outrigger pods: wide at the front, sharp tip pointing aft
      M.loft([[-4.3, .04, .04, 0], [-3.3, .35, .3, 0], [-2.0, .6, .38, 0], [-1.4, .45, .3, 0]], S3P.thr, {x: 2.75, k: .55});
      M.with("dark", () => M.cyl(2.85, 0, -1.9, .2, .5, S3P.thr, {axis: "x", n: 16}));
      M.bar([1.4, 0, -2.5], [2.3, 0, -2.6], .5, .2, S3P.hull);
      M.with("dark", () => M.cyl(.6, -.1, -4.55, .25, .06, S3P.thr));
      M.with("dark", () => M.cyl(1.8, 0, 2.6, .05, .5, S3P.wpn, {n: 8}));
      M.with("stripe", () => M.box(1.7, .46, -.2, .3, .02, .3, S3P.shld));
    });
    M.plate([[0, -.45, -1.5], [0, -.75, -2.0], [0, -.75, -2.2], [0, -.45, -2.4]], .05, S3P.hull, "x");
    M.with("dark", () => M.cyl(0, .58, -1.0, .2, .1, S3P.wpn, {axis: "y"}));
    M.box(0, -.48, .5, .9, .04, 1.6, S3P.pwr); M.box(0, .66, -.6, .4, .03, .6, S3P.qdrv);
  }},
  galaxy: {label: "RSI Galaxy", match: /rsi_galaxy/, colors: ["#4a4c52", "#1e2024", "#4a80c8"], build(M){
    // Modular capital-class hauler: a long flat arrowhead. Lens-shaped wings (an upper and a lower plate meeting at a
    // sharp outer edge), a central spine with the module bay, engine pods with fins at the back corners.
    M.loft([[-4.2, .9, .35, .1], [-3.0, 1.0, .42, .1], [-1.0, 1.05, .45, .05], [1.0, .95, .42, 0], [2.5, .6, .4, 0], [3.8, .25, .2, 0], [4.5, .04, .04, 0]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[1.8, .45, .1, .4], [2.6, .35, .1, .32], [3.2, .15, .05, .2]], S3P.radr, {k: .4}));
    M.box(0, .48, -.6, .7, .1, 1.3, S3P.cool, {fw: .8});
    M.loft([[-4.0, .7, .18, .55], [-3.0, .8, .2, .55], [-1.8, .6, .12, .45]], S3P.hull, {k: .4});
    M.with("stripe", () => M.mirror(() => M.box(1.0, .55, -1.5, .03, .06, .8, S3P.hull)));
    M.mirror(() => {
      for(const y of [1, -1]) {
        M.plate([[.9, .32 * y, 2.6], [1.95, .03 * y, .6], [2.2, .03 * y, -1.0], [.95, .35 * y, -1.8]], .06, S3P.hull, "y", .2);
      }
      M.with("stripe", () => { M.box(1.45, .2, 1.4, .06, .02, .18, S3P.hull); M.box(1.6, .17, 1.15, .06, .02, .14, S3P.hull); });
      M.with("stripe", () => M.plate([[.25, .05, 4.2], [.9, .1, 2.8], [.95, .1, 2.65], [.3, .05, 4.0]], .03, S3P.hull));
      // engine pods at the back corners, with fins
      M.loft([[-4.2, .16, .16, 0], [-3.5, .28, .26, 0], [-2.0, .28, .26, 0], [-1.6, .16, .16, 0]], S3P.thr, {x: 1.8, k: .6});
      M.with("dark", () => M.cyl(1.8, 0, -4.25, .17, .05, S3P.thr));
      M.plate([[1.6, .3, -2.6], [1.95, .6, -3.3], [1.95, .6, -3.6], [1.6, .3, -3.8]], .04, S3P.shld, "x");
      M.plate([[1.6, -.3, -2.6], [1.95, -.6, -3.3], [1.95, -.6, -3.6], [1.6, -.3, -3.8]], .04, S3P.shld, "x");
      M.bar([1.0, 0, -2.5], [1.5, 0, -2.6], .2, .25, S3P.hull);
      M.with("dark", () => M.cyl(1.3, .45, .6, .14, .08, S3P.wpn, {axis: "y"}));
      M.with("dark", () => M.cyl(2.2, 0, -.5, .1, .25, S3P.wpn, {n: 10}));
    });
    M.box(0, -.6, -.5, .7, .05, 1.5, S3P.pwr); M.box(0, .9, -3.2, .4, .04, .6, S3P.qdrv);
  }},
  meteor: {label: "RSI Meteor", match: /rsi_meteor/, colors: ["#6a707a", "#22252a", "#3a7fd8"], build(M){
    // Heavy fighter: flat wide armoured wedge. Glass nose, central hull, broad side slabs carrying long gun barrels,
    // raised rear deck and angled engine blocks at the back corners.
    M.loft([[-4.4, .5, .3, .2], [-3.0, .75, .4, .2], [-1.0, .8, .42, .1], [1.0, .8, .4, .1], [3.0, .85, .35, .1], [4.0, .75, .28, .1], [4.5, .6, .15, .1]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[3.7, .7, .22, .08], [4.2, .62, .18, .02], [4.5, .5, .1, -.05]], S3P.radr, {k: .3}));
    M.loft([[-3.9, .6, .2, .42], [-3.0, .75, .25, .45], [-1.6, .7, .2, .4], [-1.0, .4, .1, .3]], S3P.hull, {k: .4});
    M.with("stripe", () => M.mirror(() => M.box(.82, .1, .5, .03, .05, 2.6, S3P.hull)));
    M.mirror(() => {
      // armour slab: leading edge sweeps out to the side, square outer edge, trailing edge back in
      M.plate([[.8, .05, 3.0], [2.5, .1, 1.8], [2.5, .1, -.4], [.8, .05, -1.2]], .6, S3P.hull, "y", .35);
      M.with("dark", () => M.plate([[1.0, -.3, 2.6], [2.3, -.3, 1.6], [2.3, -.3, -.2], [1.0, -.3, -.9]], .2, S3P.hull, "y", .2));
      M.with("stripe", () => M.plate([[1.4, .37, 2.5], [2.45, .42, 1.8], [2.45, .42, 1.6], [1.4, .37, 2.25]], .04, S3P.hull));
      // gun barrels on the slabs
      M.with("dark", () => { M.cyl(2.2, .5, 3.0, .07, 1.2, S3P.wpn, {n: 8}); M.cyl(1.3, .45, 3.4, .06, 1.0, S3P.wpn, {n: 8}); });
      // rear engine blocks and nacelles
      M.plate([[1.0, .1, -1.3], [2.4, .0, -1.7], [2.4, .0, -3.4], [1.0, .1, -3.0]], .45, S3P.thr, "y", .3);
      M.hex([[1.8, .3, -1.6], [2.7, .45, -1.9], [2.7, .45, -3.6], [1.8, .3, -3.4], [1.9, .9, -1.9], [2.6, 1.1, -2.2], [2.6, 1.0, -3.5], [1.9, .85, -3.3]], S3P.thr);
      M.with("dark", () => M.cyl(2.25, .72, -3.6, .18, .05, S3P.thr));
      M.loft([[-4.4, .08, .08, .1], [-3.6, .28, .26, .1], [-1.5, .3, .3, .1], [-1.0, .2, .2, .1]], S3P.thr, {x: 1.2, k: .7});
      M.with("dark", () => { M.cyl(1.7, .1, -3.45, .22, .06, S3P.thr); M.cyl(2.1, .1, -3.45, .18, .06, S3P.thr); });
      M.with("dark", () => M.box(1.4, .4, -2.4, .3, .06, .5, S3P.cool));
    });
    M.box(0, -.5, 0, .5, .04, 1.4, S3P.pwr); M.box(0, .66, -2.8, .4, .04, .6, S3P.qdrv);
  }},
  centaurus: {label: "RSI Constellation Mk V Centaurus", match: /constellation_mk5|centaurus/, colors: ["#7f858c", "#2d3136", "#d8812f"], build(M){
    // New-generation Constellation: a long angular wedge built from stacked armour layers, pointed at the bow and
    // widening aft, with stepped slabs on the flanks, a turret bump on top and engine blocks at the stern.
    M.prism([[-1.6, -4.5], [1.6, -4.5], [2.0, -2.0], [1.7, 1.5], [.9, 3.6], [0, 4.5], [-.9, 3.6], [-1.7, 1.5], [-2.0, -2.0]], -.55, .35, S3P.hull, .03);
    M.prism([[-1.3, -4.3], [1.3, -4.3], [1.5, -1.5], [1.1, 1.6], [.4, 3.2], [-.4, 3.2], [-1.1, 1.6], [-1.5, -1.5]], .35, .75, S3P.hull, .06);
    M.with("dark", () => M.prism([[-.8, -3.8], [.8, -3.8], [.9, -.5], [.4, 1.6], [-.4, 1.6], [-.9, -.5]], .75, 1.0, S3P.shld, .1));
    M.with("glass", () => M.prism([[-.5, 2.4], [.5, 2.4], [.3, 3.4], [-.3, 3.4]], .55, .82, S3P.radr, .1));
    M.mirror(() => {
      M.prism([[1.7, -4.2], [2.6, -3.6], [2.7, -1.0], [2.2, .6], [1.8, .4]], -.45, .2, S3P.hull, .05);
      M.with("stripe", () => M.prism([[2.0, -3.0], [2.62, -2.8], [2.65, -1.4], [2.1, -1.4]], .2, .26, S3P.hull, 0));
      M.with("dark", () => M.box(1.2, -.1, -4.55, .5, .3, .08, S3P.thr));
      M.with("dark", () => M.box(2.2, -.15, -4.0, .3, .2, .1, S3P.thr));
      M.with("dark", () => M.cyl(1.4, -.25, 3.0, .07, .7, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(1.45, .5, -2.4, .12, .12, .8, S3P.cool));
    });
    M.with("dark", () => { M.cyl(0, 1.05, .3, .4, .1, S3P.wpn, {axis: "y", n: 20}); M.cyl(-.12, 1.15, .9, .05, .5, S3P.wpn, {n: 6}); M.cyl(.12, 1.15, .9, .05, .5, S3P.wpn, {n: 6}); });
    M.box(0, -.6, 0, .9, .04, 1.6, S3P.pwr); M.box(0, 1.02, -2.4, .4, .04, .6, S3P.qdrv);
  }},
  skylark: {label: "RSI Skylark", match: /skylark/, colors: ["#c94b2c", "#2b2e33", "#e8a23c"], build(M){
    // Small runabout: a forked bow (two long prongs either side of a dark sunken nose), a glass cabin roof with a
    // hexagonal panel on top, side pods running aft to blocky engines and small landing legs.
    M.prism([[-1.0, -3.6], [1.0, -3.6], [1.2, -1.0], [.8, 1.6], [-.8, 1.6], [-1.2, -1.0]], -.5, .5, S3P.hull, .08);
    M.with("glass", () => M.prism([[-.75, -.8], [.75, -.8], [.6, 1.9], [-.6, 1.9]], .3, .65, S3P.radr, .15));
    M.with("dark", () => M.prism([[-.45, -2.6], [.45, -2.6], [.6, -1.6], [.45, -.9], [-.45, -.9], [-.6, -1.6]], .5, .6, S3P.shld, .05));
    M.with("dark", () => M.prism([[-.5, 1.6], [.5, 1.6], [.35, 3.0], [-.35, 3.0]], -.45, .1, S3P.hull, .1));
    M.mirror(() => {
      M.prism([[.9, -3.2], [1.5, -3.0], [1.6, 1.0], [1.15, 4.4], [.85, 4.0], [.8, 1.6]], -.45, .25, S3P.hull, .06);
      M.with("stripe", () => M.prism([[1.2, -2.6], [1.55, -2.5], [1.55, .8], [1.2, .8]], .25, .3, S3P.hull, 0));
      M.box(1.55, 0, -3.7, .35, .3, .55, S3P.thr); M.with("dark", () => M.box(1.55, 0, -4.3, .25, .2, .06, S3P.thr));
      M.with("dark", () => M.bar([1.3, -.45, .5], [1.5, -.9, .3], .08, .08, S3P.hull));
      M.with("dark", () => M.bar([1.3, -.45, -2.5], [1.5, -.9, -2.7], .08, .08, S3P.hull));
      M.with("dark", () => M.box(1.62, .05, -1.5, .04, .2, .7, S3P.cool));
    });
    M.box(0, -.52, -1.0, .7, .04, 1.2, S3P.pwr); M.box(0, .62, -3.0, .4, .04, .4, S3P.qdrv);
  }},
  cmdmod: {label: "Drake Command Module", match: /drak_command_module|command_module/, colors: ["#6f6a5e", "#2a2a28", "#d6a21e"], build(M){
    // Detachable bridge: heavy armoured box with a wide slit cockpit, docking clamps on the back and small thrusters.
    M.box(0, 0, 0, 2.3, 1.1, 3.6, S3P.hull, {fw: .75, fh: .8});
    M.loft([[2.8, 1.6, .9, 0], [3.8, 1.3, .7, -.05], [4.5, .7, .4, -.1]], S3P.hull, {k: .3});
    M.with("glass", () => M.box(0, .45, 3.75, 1.2, .14, .2, S3P.radr));
    M.with("stripe", () => M.box(0, 1.12, -.5, 1.6, .03, 2.0, S3P.hull));
    M.with("dark", () => { M.box(0, 0, -3.7, 1.6, .8, .15, S3P.shld); M.mirror(() => M.box(1.2, .9, -3.8, .3, .2, .3, S3P.hull)); });
    M.mirror(() => {
      for(const z of [2.0, -2.5]) { M.box(2.5, 0, z, .3, .3, .45, S3P.thr); M.with("dark", () => M.cyl(2.85, 0, z, .18, .05, S3P.thr, {axis: "x"})); }
      M.with("dark", () => M.box(2.32, .3, -.2, .04, .5, 1.2, S3P.cool));
      M.with("dark", () => M.cyl(1.6, -.9, 3.0, .1, .7, S3P.wpn, {n: 8}));
    });
    M.box(0, -1.12, 0, 1.4, .04, 2.0, S3P.pwr); M.box(0, 1.12, 2.4, .8, .04, .6, S3P.qdrv);
  }},
  mauler: {label: "Vanduul Mauler", match: /mauler/, colors: ["#3a3a3d", "#1a1a1c", "#c23a2a"], build(M){
    // Vanduul warship: a long dark ribbed spine with a hooked head, two curved horns sweeping forward over it,
    // and a fan of long thin blade arms reaching out to each side, with an engine pod hung under each fan.
    M.loft([[-4.5, .25, .25, 0], [-3.0, .55, .6, 0], [-.5, .7, .75, 0], [2.0, .55, .6, .05], [3.6, .35, .4, .1], [4.4, .1, .12, 0]], S3P.hull, {k: .55});
    M.with("dark", () => { for(let z = -3.0; z < 3.0; z += .55) M.box(0, .6, z, .5, .1, .08, S3P.hull); });
    M.with("stripe", () => M.box(0, .15, 4.1, .12, .1, .2, S3P.radr));
    M.mirror(() => {
      // horn: a bar chain arching up and forward from mid-spine
      const horn = [[.4, .4, -1.0], [.9, 1.1, .2], [1.0, 1.4, 1.6], [.7, 1.3, 2.9], [.35, 1.0, 3.8]];
      for(let i = 0; i < horn.length - 1; i++) M.bar(horn[i], horn[i + 1], .22 - i * .04, .18 - i * .03, S3P.shld);
      // fan of arms: thin blades from the flank out to long points
      for(const [z0, tx, tz, ty] of [[.6, 4.3, 1.6, .3], [0, 4.6, .2, .1], [-.6, 4.5, -1.2, -.1], [-1.2, 4.1, -2.6, -.3]]) {
        M.bar([.6, 0, z0], [2.2, ty * .5, (z0 + tz) / 2], .16, .1, S3P.hull);
        M.bar([2.2, ty * .5, (z0 + tz) / 2], [tx, ty, tz], .08, .05, S3P.hull);
      }
      M.loft([[-2.0, .2, .25, -.7], [-1.2, .45, .45, -.7], [.2, .4, .4, -.7], [1.0, .15, .15, -.7]], S3P.thr, {x: 2.0, k: .6});
      M.with("stripe", () => M.cyl(2.0, -.7, -2.05, .18, .04, S3P.thr));
      M.with("stripe", () => M.cyl(.3, 0, -4.5, .16, .04, S3P.thr));
      M.with("dark", () => M.cyl(.7, -.3, 2.6, .07, .6, S3P.wpn, {n: 8}));
      M.with("dark", () => M.box(.55, .35, -2.0, .12, .15, .6, S3P.cool));
    });
    M.box(0, -.72, 0, .4, .04, 1.2, S3P.pwr); M.box(0, .7, -2.6, .3, .04, .4, S3P.qdrv);
  }},

  /* ---------- Batch 10 ---------- */
  hyun: {label: "Gatac Hyun", match: /gama_hyun/, colors: ["#5d616b", "#2a2c32", "#c0607a"], build(M){
    // Xi'an-built gunship: two huge coffin-shaped armour slabs, one above and one below, clamped round a slim
    // central body with an angular cockpit nose; engines glow out of the back of the body.
    // the two armour slabs: a coffin outline, faceted, with a darker inner face
    const coffin = [[-2.6, -4.4], [2.6, -4.4], [3.6, -1.5], [3.6, 1.0], [2.2, 3.0], [.4, 3.7], [-.4, 3.7], [-2.2, 3.0], [-3.6, 1.0], [-3.6, -1.5]];
    for(const sy of [1, -1]) {
      M.prism(coffin, (sy > 0 ? 1.15 : -2.05), (sy > 0 ? 2.05 : -1.15), S3P.hull, .05);
      M.with("dark", () => M.prism(coffin.map(([x, z]) => [x * .8, z * .85 - .3]), sy > 0 ? 2.05 : -2.15, sy > 0 ? 2.15 : -2.05, S3P.shld, .02));
      M.with("stripe", () => M.prism([[-.15, -4.3], [.15, -4.3], [.15, 3.5], [-.15, 3.5]], sy > 0 ? 2.15 : -2.2, sy > 0 ? 2.2 : -2.15, S3P.hull, 0));
    }
    M.loft([[-4.5, .7, .6, 0], [-2.0, 1.1, 1.0, 0], [1.5, 1.0, .95, 0], [3.0, .7, .6, -.1], [4.2, .45, .35, -.2], [4.5, .2, .15, -.2]], S3P.hull, {k: .1});
    M.with("glass", () => M.loft([[3.0, .5, .25, .35], [3.9, .4, .2, .15], [4.35, .15, .08, -.05]], S3P.radr, {k: .1}));
    M.with("stripe", () => M.mirror(() => M.box(1.02, 0, 1.0, .03, .3, 1.6, S3P.hull)));
    M.mirror(() => {
      M.with("dark", () => { M.cyl(.6, .35, -4.5, .25, .06, S3P.thr); M.cyl(.6, -.35, -4.5, .25, .06, S3P.thr); });
      M.bar([.6, .8, .5], [1.6, 1.1, .5], .4, .3, S3P.hull); M.bar([.6, -.8, .5], [1.6, -1.1, .5], .4, .3, S3P.hull);
      M.with("dark", () => M.cyl(1.4, 0, 2.4, .12, .9, S3P.wpn, {n: 10}));
      M.with("dark", () => M.box(1.05, 0, -2.0, .1, .5, 1.0, S3P.cool));
    });
    M.box(0, -1.0, -1.0, .6, .05, 1.2, S3P.pwr); M.box(0, 1.0, -1.0, .6, .05, 1.2, S3P.qdrv);
  }},
  tyilui: {label: "Gatac Tyilui", match: /gama_tyilui/, colors: ["#6b7468", "#2a2e30", "#a67f55"], build(M){
    // Xi'an-built yacht, cousin of the Railen: four long blade wings in an X at the bow, a big rounded armoured body
    // behind them with a ring on each side, and a domed stern.
    const blade = (sx, sy) => {
      const L = Math.hypot(4.2, 5.6), d = [4.2 / L * sx, 5.6 / L * sy], n = [-d[1], d[0]], r0 = [.6 * sx, .8 * sy], t = [4.4 * sx, 6.0 * sy];
      const P = (c, w, z) => [c[0] + n[0] * w, c[1] + n[1] * w, z];
      const q = dz => [P(r0, 1.0, 4.45 - dz), P(t, .5, 2.6 - dz), P(t, -.5, 2.6 - dz), P(r0, -1.0, 4.45 - dz)];
      M.hex([...q(.45), ...q(0)], S3P.shld);
    };
    for(const sy of [1, -1]) M.mirror(() => M.with("stripe", () => blade(1, sy)));
    M.loft([[-4.5, .8, .9, -.2], [-3.6, 1.7, 1.8, -.2], [-1.5, 2.1, 2.2, -.2], [1.0, 1.9, 2.1, 0], [2.8, 1.3, 1.6, .2], [4.0, .8, 1.0, .3], [4.5, .4, .5, .3]], S3P.hull, {k: .55});
    M.with("glass", () => M.box(0, 1.2, 3.9, .45, .25, .3, S3P.radr));
    M.with("dark", () => M.mirror(() => M.box(2.0, .1, -1.5, .1, 1.0, 1.6, S3P.cool)));
    M.mirror(() => {
      M.with("stripe", () => M.cyl(2.05, .5, .5, 1.1, .12, S3P.qdrv, {axis: "x", n: 32, r2: .95}));
      M.with("dark", () => M.cyl(2.15, .5, .5, .5, .1, S3P.qdrv, {axis: "x", n: 24}));
      M.with("dark", () => M.cyl(1.0, -.8, -4.5, .4, .06, S3P.thr));
      M.with("dark", () => M.cyl(1.4, 1.9, 1.5, .1, .7, S3P.wpn, {n: 8}));
    });
    M.box(0, -2.3, -1.0, .8, .06, 1.5, S3P.pwr); M.box(0, 2.3, -1.0, .6, .06, 1.0, S3P.qdrv);
  }},
  nova: {label: "Tumbril Nova", match: /tmbl_nova/, colors: ["#5e6a48", "#2a2d26", "#a89a70"], build(M){
    // Tank: a low hull with a long sloped glacis plate at the front, two tracks with raked ends, a wide flat turret
    // set back on the hull with a long main gun and a missile pod on top.
    const g = -1.5, H = (x0, x1, y0, y1, zf, zb, sl) => M.hex([[x0, y0, zb], [x1, y0, zb], [x1, y0, zf - sl], [x0, y0, zf - sl], [x0, y1, zb + .3], [x1, y1, zb + .3], [x1, y1, zf - sl - 1.6], [x0, y1, zf - sl - 1.6]], S3P.hull);
    H(-1.6, 1.6, g + .5, g + 1.5, 4.0, -4.0, 0);
    M.with("dark", () => M.prism([[-1.4, -3.6], [1.4, -3.6], [1.4, 1.8], [-1.4, 1.8]], g + 1.5, g + 1.6, S3P.cool, .05));
    M.mirror(() => {
      M.with("dark", () => M.hex([[1.55, g, -3.7], [2.45, g, -3.7], [2.45, g, 3.7], [1.55, g, 3.7], [1.55, g + 1.05, -4.2], [2.45, g + 1.05, -4.2], [2.45, g + 1.05, 4.3], [1.55, g + 1.05, 4.3]], S3P.thr));
      for(const z of [-2.8, -1.4, 0, 1.4, 2.8]) M.with("dark", () => M.cyl(2.47, g + .45, z, .4, .03, S3P.thr, {axis: "x", n: 14}));
      M.with("stripe", () => M.box(1.62, g + 1.2, .8, .02, .15, 1.6, S3P.hull));
    });
    M.prism([[-1.4, -2.9], [1.4, -2.9], [1.5, -.4], [1.1, .7], [-1.1, .7], [-1.5, -.4]], g + 1.6, g + 2.4, S3P.wpn, .08);
    M.with("dark", () => { M.cyl(0, g + 2.0, 3.0, .15, 2.4, S3P.wpn, {n: 12}); M.cyl(0, g + 2.0, 5.3, .22, .2, S3P.wpn, {n: 12}); });
    M.with("dark", () => M.box(.9, g + 2.65, -2.2, .4, .25, .45, S3P.wpn));
    M.with("glass", () => M.box(-.7, g + 2.45, .1, .2, .06, .2, S3P.radr));
    M.box(0, g + .45, -.3, 1.2, .05, 2.5, S3P.pwr); M.box(0, g + 1.62, -3.3, .6, .05, .3, S3P.qdrv); M.box(0, g + 1.55, 3.0, .8, .05, .4, S3P.shld);
  }},
  storm: {label: "Tumbril Storm", match: /tmbl_storm/, colors: ["#6d7059", "#2b2d2f", "#c9a227"], build(M){
    // Light tank: low wedge hull on four big track pods, small turret with twin guns.
    const y0 = -1.0;
    M.loft([[-4.2, 1.4, .55, y0 + .9], [-1.0, 1.6, .6, y0 + 1.0], [2.0, 1.4, .55, y0 + .95], [4.0, .9, .35, y0 + .75], [4.5, .5, .2, y0 + .7]], S3P.hull, {k: .25});
    M.mirror(() => {
      for(const z of [2.5, -2.5]) { M.with("dark", () => M.box(2.2, y0 + .55, z, .5, .55, 1.4, S3P.thr, {fw: .85, fh: .7})); M.with("dark", () => M.cyl(2.72, y0 + .55, z, .38, .04, S3P.thr, {axis: "x", n: 14})); }
      M.bar([1.4, y0 + .7, 2.5], [1.7, y0 + .6, 2.5], .25, .25, S3P.hull); M.bar([1.4, y0 + .7, -2.5], [1.7, y0 + .6, -2.5], .25, .25, S3P.hull);
      M.with("stripe", () => M.box(1.0, y0 + 1.6, -1.8, .25, .03, .6, S3P.hull));
      M.with("dark", () => M.box(1.2, y0 + 1.58, -3.2, .25, .05, .4, S3P.cool));
    });
    M.box(0, y0 + 1.85, -.3, .8, .35, .9, S3P.wpn, {fw: .75});
    M.with("dark", () => { M.cyl(-.25, y0 + 1.9, 1.5, .08, 1.0, S3P.wpn, {n: 8}); M.cyl(.25, y0 + 1.9, 1.5, .08, 1.0, S3P.wpn, {n: 8}); });
    M.with("glass", () => M.box(0, y0 + 1.5, 3.3, .6, .1, .3, S3P.radr));
    M.box(0, y0 + .32, 0, 1.0, .05, 2.5, S3P.pwr); M.box(0, y0 + 1.58, -2.6, .5, .04, .4, S3P.qdrv); M.box(0, y0 + 1.5, 1.6, .6, .04, .4, S3P.shld);
  }},
  cyclone: {label: "Tumbril Cyclone", match: /tmbl_cyclone/, colors: ["#b8a27c", "#2b2d2f", "#d8352a"], build(M){
    // Off-road buggy: open roll cage over two seats, low chassis, four big wheels on long arms, rear cargo deck.
    const y0 = -1.2;
    M.box(0, y0 + 1.0, 0, 1.1, .3, 3.6, S3P.hull, {fw: .85});
    M.loft([[2.4, 1.0, .35, y0 + 1.3], [3.6, .9, .3, y0 + 1.2], [4.5, .6, .2, y0 + 1.0]], S3P.hull, {k: .3});
    M.with("dark", () => {
      M.mirror(() => { M.bar([.9, y0 + 1.3, 2.0], [.8, y0 + 2.6, .9], .08, .08, S3P.hull); M.bar([.8, y0 + 2.6, .9], [.8, y0 + 2.6, -.9], .08, .08, S3P.hull); M.bar([.8, y0 + 2.6, -.9], [.9, y0 + 1.3, -1.6], .08, .08, S3P.hull); });
      M.bar([-.8, y0 + 2.6, .9], [.8, y0 + 2.6, .9], .08, .08, S3P.hull); M.bar([-.8, y0 + 2.6, -.9], [.8, y0 + 2.6, -.9], .08, .08, S3P.hull);
    });
    M.with("dark", () => M.box(0, y0 + 1.32, -2.6, 1.0, .03, .9, S3P.hull));
    M.mirror(() => {
      for(const z of [2.8, -2.8]) { M.with("dark", () => M.cyl(2.4, y0 + .9, z, .9, .4, S3P.thr, {axis: "x", n: 20})); M.bar([1.0, y0 + 1.0, z], [2.0, y0 + .9, z], .12, .12, S3P.hull); }
      M.box(.5, y0 + 1.5, 0, .4, .2, .4, S3P.radr);
      M.with("dark", () => M.box(.9, y0 + 1.2, -1.6, .2, .15, .3, S3P.cool));
    });
    M.with("dark", () => M.cyl(0, y0 + 2.75, -.2, .1, .3, S3P.wpn, {n: 8}));
    M.box(0, y0 + .68, 0, .8, .04, 2.0, S3P.pwr); M.box(0, y0 + 1.32, 3.0, .5, .03, .4, S3P.qdrv); M.box(0, y0 + 1.32, -1.2, .5, .03, .3, S3P.shld);
  }},
  ursa: {label: "RSI Ursa", match: /rsi_ursa/, colors: ["#c9ccd0", "#2e3238", "#2f7fd8"], build(M){
    // Six-wheel rover: tall enclosed cabin with a sloped glass front, long body, top turret, six chunky wheels.
    const y0 = -1.3;
    M.loft([[-4.4, 1.6, 1.0, y0 + 1.9], [-2.0, 1.7, 1.1, y0 + 2.0], [1.5, 1.7, 1.1, y0 + 2.0], [3.4, 1.5, .9, y0 + 1.8], [4.4, 1.2, .5, y0 + 1.4]], S3P.hull, {k: .35});
    M.with("glass", () => M.loft([[2.6, 1.3, .4, y0 + 2.7], [3.6, 1.2, .35, y0 + 2.4], [4.2, 1.0, .25, y0 + 2.0]], S3P.radr, {k: .4}));
    M.with("stripe", () => M.mirror(() => M.box(1.72, y0 + 2.0, 0, .03, .1, 3.0, S3P.hull)));
    M.mirror(() => {
      for(const z of [3.0, 0, -3.0]) M.with("dark", () => M.cyl(1.9, y0 + .75, z, .75, .35, S3P.thr, {axis: "x", n: 18}));
      M.with("dark", () => M.box(1.4, y0 + 3.05, -2.5, .25, .05, .6, S3P.cool));
    });
    M.with("dark", () => { M.cyl(0, y0 + 3.2, -.5, .45, .12, S3P.wpn, {axis: "y", n: 20}); M.cyl(0, y0 + 3.35, .3, .07, .6, S3P.wpn, {n: 8}); });
    M.box(0, y0 + .85, 0, 1.2, .05, 2.8, S3P.pwr); M.box(0, y0 + 3.08, -3.2, .6, .04, .5, S3P.qdrv); M.box(0, y0 + 3.08, 1.5, .6, .04, .5, S3P.shld);
  }},
  lynx: {label: "RSI Lynx", match: /rsi_lynx/, colors: ["#d5d8db", "#2e3238", "#2f7fd8"], build(M){
    // Open rover: sleek low body with a curved canopy frame over the seats and four wheels in rounded arches.
    const y0 = -1.2;
    M.loft([[-4.4, 1.6, .6, y0 + 1.3], [-2.0, 1.8, .7, y0 + 1.4], [1.0, 1.8, .65, y0 + 1.35], [3.4, 1.5, .5, y0 + 1.2], [4.5, 1.0, .3, y0 + 1.0]], S3P.hull, {k: .5});
    M.with("dark", () => M.box(0, y0 + 2.05, -.2, 1.1, .05, 1.4, S3P.radr));
    M.with("glass", () => M.plate([[-1.0, y0 + 1.9, 1.9], [1.0, y0 + 1.9, 1.9], [1.0, y0 + 2.4, 1.0], [-1.0, y0 + 2.4, 1.0]], .03, S3P.radr, "y", .1));
    M.with("stripe", () => M.box(0, y0 + 2.06, -2.6, .8, .03, .9, S3P.hull));
    M.mirror(() => {
      for(const z of [2.8, -2.6]) M.with("dark", () => M.cyl(1.7, y0 + .75, z, .75, .35, S3P.thr, {axis: "x", n: 18}));
      M.with("dark", () => M.bar([1.1, y0 + 1.9, 1.0], [1.1, y0 + 2.05, -1.6], .08, .08, S3P.hull));
      M.with("dark", () => M.box(1.4, y0 + 1.5, -1.4, .3, .1, .4, S3P.cool));
    });
    M.box(0, y0 + .72, 0, 1.0, .04, 2.6, S3P.pwr); M.box(0, y0 + 1.9, 3.3, .5, .04, .4, S3P.qdrv); M.box(0, y0 + .85, 3.9, .6, .2, .2, S3P.shld);
  }},
  hm6: {label: "Anvil HM6 (Ballista / Centurion / Spartan)", match: /anvl_(ballista|centurion|spartan)/, colors: ["#5a6a50", "#2a2c28", "#8a8a80"], build(M){
    // Six-wheel military truck: armoured cab up front, long boxy body (troop bay, missile rack or flak turret), six big wheels.
    const y0 = -1.2;
    M.box(0, y0 + 1.6, 3.2, 1.2, .8, 1.2, S3P.hull, {fw: .85, fh: .8});
    M.with("glass", () => M.box(0, y0 + 2.1, 4.35, .9, .2, .08, S3P.radr));
    M.box(0, y0 + 1.6, -1.2, 1.3, .9, 3.0, S3P.hull, {fw: .95, fh: .9});
    M.with("stripe", () => M.mirror(() => M.box(1.32, y0 + 1.8, -1.0, .03, .1, 2.2, S3P.hull)));
    M.with("dark", () => { M.box(0, y0 + 2.75, -1.6, .9, .25, 1.6, S3P.wpn); M.cyl(0, y0 + 3.0, -.6, .35, .1, S3P.wpn, {axis: "y"}); M.cyl(0, y0 + 3.1, .3, .08, .8, S3P.wpn, {n: 8}); });
    M.mirror(() => {
      for(const z of [3.0, -.6, -2.8]) M.with("dark", () => M.cyl(1.45, y0 + .7, z, .7, .3, S3P.thr, {axis: "x", n: 18}));
      M.with("dark", () => M.box(1.0, y0 + 2.42, 3.0, .2, .05, .5, S3P.cool));
    });
    M.box(0, y0 + .68, 0, .9, .04, 3.0, S3P.pwr); M.box(0, y0 + 2.42, 2.6, .5, .04, .3, S3P.qdrv); M.box(0, y0 + 1.6, -4.25, 1.0, .6, .05, S3P.shld);
  }},

  /* ---------- Batch 11 ---------- */
  csv: {label: "Argo CSV", match: /argo_csv/, colors: ["#d9a52b", "#2f3236", "#e6e6e4"], build(M){
    // Cargo service vehicle: small cab up front, flat cargo bed behind with a tractor arm, four rugged wheels.
    const y0 = -1.2;
    M.box(0, y0 + 1.1, 0, 1.6, .35, 4.0, S3P.hull, {fw: .95});
    M.box(0, y0 + 2.0, 2.7, 1.3, .6, 1.1, S3P.hull, {fw: .85, fh: .85});
    M.with("glass", () => M.box(0, y0 + 2.2, 3.82, 1.0, .3, .05, S3P.radr));
    M.with("stripe", () => M.box(0, y0 + 1.47, -1.6, 1.4, .03, 2.0, S3P.hull));
    M.with("dark", () => { M.cyl(0, y0 + 1.7, -.3, .3, .2, S3P.wpn, {axis: "y"}); M.bar([0, y0 + 1.9, -.3], [0, y0 + 2.9, -1.8], .12, .12, S3P.wpn); });
    M.mirror(() => {
      for(const z of [2.7, -2.7]) M.with("dark", () => M.cyl(1.85, y0 + .7, z, .7, .35, S3P.thr, {axis: "x", n: 18}));
      M.with("dark", () => M.box(1.32, y0 + 2.0, 2.0, .03, .3, .3, S3P.cool));
    });
    M.box(0, y0 + .73, 0, 1.0, .04, 2.5, S3P.pwr); M.box(0, y0 + 2.62, 2.7, .6, .04, .4, S3P.qdrv); M.box(0, y0 + 1.1, 4.02, 1.2, .2, .05, S3P.shld);
  }},
  mule: {label: "Drake Mule", match: /drak_mule/, colors: ["#6f6a5e", "#2a2a28", "#d6a21e"], build(M){
    // Six-wheeled cargo truck: three axles of big tyres, an open cab with a roll-cage roof at the front, a tall
    // cargo box behind it with racks on both sides, and yellow-black hazard trim along the frame.
    const g = -2.9;
    M.prism([[-1.7, -4.4], [1.7, -4.4], [1.8, 3.6], [1.2, 4.5], [-1.2, 4.5], [-1.8, 3.6]], g + 1.2, g + 2.5, S3P.hull, .03);
    M.with("stripe", () => M.mirror(() => M.prism([[1.75, -4.2], [1.85, -4.2], [1.85, 3.5], [1.75, 3.5]], g + 2.1, g + 2.4, S3P.hull, 0)));
    M.prism([[-1.7, -4.2], [1.7, -4.2], [1.7, 1.8], [-1.7, 1.8]], g + 2.5, g + 4.7, S3P.hull, .04);
    M.with("dark", () => M.mirror(() => M.prism([[1.7, -3.9], [2.3, -3.9], [2.3, -.6], [1.7, -.6]], g + 2.7, g + 4.0, S3P.cool, .05)));
    M.with("dark", () => M.prism([[-1.5, 1.9], [1.5, 1.9], [1.5, 3.6], [-1.5, 3.6]], g + 2.5, g + 2.9, S3P.radr, .05));
    M.mirror(() => {
      M.bar([1.5, g + 2.5, 3.9], [1.4, g + 5.3, 3.3], .1, .1, S3P.hull);
      M.bar([1.4, g + 5.3, 3.3], [1.4, g + 5.4, 1.8], .1, .1, S3P.hull);
      for(const z of [2.7, -.2, -3.1]) { M.with("dark", () => M.cyl(2.05, g + 1.45, z, 1.45, .4, S3P.thr, {axis: "x", n: 24})); M.cyl(2.47, g + 1.45, z, .7, .03, S3P.thr, {axis: "x", n: 16}); }
    });
    M.with("dark", () => M.prism([[-1.4, 1.8], [1.4, 1.8], [1.4, 3.4], [-1.4, 3.4]], g + 5.3, g + 5.45, S3P.hull, .05));
    M.with("stripe", () => M.cyl(.9, g + 3.6, 1.55, .35, 1.0, S3P.qdrv, {axis: "y", n: 16}));
    M.box(0, g + 1.1, 0, 1.2, .05, 3.0, S3P.pwr); M.box(0, g + 4.75, -1.0, .8, .05, 1.5, S3P.shld);
  }},
  stv: {label: "Greycat STV / MDC / MTC", match: /grin_(stv|mdc|mtc)/, colors: ["#b9b4a4", "#2e3034", "#d8352a"], build(M){
    // Light truck / buggy: open cab with a roll cage, short cargo bed, four big off-road wheels.
    const y0 = -1.2;
    M.box(0, y0 + 1.1, 0, 1.35, .4, 3.8, S3P.hull, {fw: .9});
    M.loft([[2.2, 1.3, .5, y0 + 1.4], [3.6, 1.2, .4, y0 + 1.3], [4.5, .9, .25, y0 + 1.1]], S3P.hull, {k: .3});
    M.with("dark", () => {
      M.mirror(() => { M.bar([1.2, y0 + 1.5, 1.8], [1.1, y0 + 2.7, .8], .08, .08, S3P.hull); M.bar([1.1, y0 + 2.7, .8], [1.1, y0 + 2.7, -.8], .08, .08, S3P.hull); M.bar([1.1, y0 + 2.7, -.8], [1.2, y0 + 1.5, -1.0], .08, .08, S3P.hull); });
      M.bar([-1.1, y0 + 2.7, .8], [1.1, y0 + 2.7, .8], .08, .08, S3P.hull);
      M.box(0, y0 + 2.75, 0, 1.1, .04, .8, S3P.radr);
    });
    M.with("stripe", () => M.box(0, y0 + 1.52, -2.6, 1.2, .03, 1.1, S3P.hull));
    M.mirror(() => {
      for(const z of [2.8, -2.6]) M.with("dark", () => M.cyl(1.75, y0 + .8, z, .8, .4, S3P.thr, {axis: "x", n: 18}));
      M.with("dark", () => M.box(.8, y0 + 1.6, -1.6, .2, .1, .3, S3P.cool));
    });
    M.with("dark", () => M.cyl(0, y0 + 2.9, -.5, .08, .4, S3P.wpn, {n: 8}));
    M.box(0, y0 + .68, 0, 1.0, .04, 2.5, S3P.pwr); M.box(0, y0 + 1.52, 3.4, .5, .03, .4, S3P.qdrv); M.box(0, y0 + 1.1, -3.82, 1.2, .3, .05, S3P.shld);
  }},
  ptv: {label: "Greycat PTV", match: /grin_ptv/, colors: ["#e4e5e6", "#2e3034", "#d8352a"], build(M){
    // Personal buggy: two seats on a tiny chassis, a canopy roof on posts, four small wheels.
    const y0 = -2.0;
    M.box(0, y0 + 1.5, 0, 2.6, .5, 3.9, S3P.hull, {fw: .9});
    M.with("dark", () => { M.box(0, y0 + 2.4, -.5, 2.0, .4, 1.0, S3P.radr); M.box(0, y0 + 2.2, 1.6, 2.0, .2, .3, S3P.wpn); });
    M.box(0, y0 + 4.1, -.2, 2.4, .1, 2.6, S3P.hull);
    M.with("dark", () => M.mirror(() => { M.bar([2.2, y0 + 2.0, 2.0], [2.2, y0 + 4.0, 2.2], .1, .1, S3P.hull); M.bar([2.2, y0 + 2.0, -2.6], [2.2, y0 + 4.0, -2.6], .1, .1, S3P.hull); }));
    M.with("stripe", () => M.box(0, y0 + 2.02, 3.2, 2.0, .03, .6, S3P.hull));
    M.mirror(() => {
      for(const z of [2.8, -2.8]) M.with("dark", () => M.cyl(2.5, y0 + .9, z, .9, .4, S3P.thr, {axis: "x", n: 18}));
      M.box(2.0, y0 + 1.8, -3.0, .3, .2, .4, S3P.cool);
    });
    M.box(0, y0 + 1.0, 0, 1.6, .04, 2.5, S3P.pwr); M.box(0, y0 + 1.5, -3.92, 1.5, .3, .05, S3P.qdrv); M.box(0, y0 + 1.5, 3.92, 1.8, .3, .05, S3P.shld);
  }},
  roc: {label: "Greycat ROC", match: /grin_roc/, colors: ["#d9a52b", "#2e3034", "#e6e6e4"], build(M){
    // Mining rover: compact body on four big wheels, open seat behind a front-mounted mining laser arm, ore bin at the back.
    const y0 = -1.6;
    M.box(0, y0 + 1.4, 0, 1.6, .5, 3.4, S3P.hull, {fw: .9});
    M.with("dark", () => M.box(0, y0 + 2.6, -2.2, 1.3, .8, 1.2, S3P.cool, {fw: .9}));
    M.with("dark", () => M.box(0, y0 + 2.3, .3, .6, .4, .5, S3P.radr));
    M.with("dark", () => { M.bar([0, y0 + 2.0, 1.5], [0, y0 + 2.8, 3.2], .2, .2, S3P.wpn); M.cyl(0, y0 + 2.8, 3.8, .25, .6, S3P.wpn, {n: 12}); });
    M.with("stripe", () => M.box(0, y0 + 1.92, 1.8, 1.3, .03, .9, S3P.hull));
    M.mirror(() => {
      for(const z of [2.6, -2.4]) M.with("dark", () => M.cyl(1.95, y0 + 1.0, z, 1.0, .4, S3P.thr, {axis: "x", n: 20}));
    });
    M.box(0, y0 + .88, 0, 1.0, .04, 2.2, S3P.pwr); M.box(0, y0 + 1.4, -3.42, 1.0, .3, .05, S3P.qdrv); M.box(0, y0 + 1.4, 3.42, 1.0, .3, .05, S3P.shld);
  }},
  utv: {label: "Greycat UTV", match: /grin_utv/, colors: ["#b9b4a4", "#2e3034", "#d8352a"], build(M){
    // Utility vehicle: boxy two-seat cab with a roof cage, small cargo tray, four chunky wheels.
    const y0 = -2.0;
    M.box(0, y0 + 1.6, 0, 2.4, .6, 4.0, S3P.hull, {fw: .9});
    M.with("dark", () => { M.box(0, y0 + 2.6, .2, 1.9, .4, 1.0, S3P.radr); M.box(0, y0 + 4.3, .2, 2.2, .08, 1.6, S3P.hull); });
    M.with("dark", () => M.mirror(() => { M.bar([2.1, y0 + 2.2, 1.8], [2.1, y0 + 4.2, 1.6], .12, .12, S3P.hull); M.bar([2.1, y0 + 2.2, -1.2], [2.1, y0 + 4.2, -1.2], .12, .12, S3P.hull); }));
    M.with("stripe", () => M.box(0, y0 + 2.22, -2.7, 2.1, .03, 1.1, S3P.hull));
    M.mirror(() => {
      for(const z of [2.8, -2.8]) M.with("dark", () => M.cyl(2.4, y0 + 1.0, z, 1.0, .45, S3P.thr, {axis: "x", n: 18}));
      M.box(2.0, y0 + 2.4, 3.0, .3, .2, .4, S3P.cool);
    });
    M.with("dark", () => M.cyl(0, y0 + 4.5, -.5, .1, .5, S3P.wpn, {n: 8}));
    M.box(0, y0 + .98, 0, 1.6, .04, 2.6, S3P.pwr); M.box(0, y0 + 1.6, -4.02, 1.6, .3, .05, S3P.qdrv); M.box(0, y0 + 1.6, 4.02, 1.8, .3, .05, S3P.shld);
  }},
  hoverquad: {label: "C.O. HoverQuad", match: /cnou_hoverquad|hoverquad/, colors: ["#6a6a6a", "#222222", "#d0a030"], build(M){
    // Hover bike: chunky seat body with four round hover pads at the corners and handlebars up front.
    M.loft([[-4.2, .5, .5, .2], [-1.5, .7, .65, .25], [1.5, .65, .6, .2], [3.8, .4, .4, 0], [4.5, .15, .15, -.1]], S3P.hull, {k: .5});
    M.with("dark", () => M.box(0, .9, -.8, .4, .15, 1.0, S3P.radr));
    M.with("dark", () => M.bar([-.7, 1.1, 1.3], [.7, 1.1, 1.3], .06, .06, S3P.wpn));
    M.with("stripe", () => M.box(0, .86, 2.2, .3, .03, .8, S3P.hull));
    M.mirror(() => {
      for(const z of [2.6, -2.8]) { M.with("dark", () => M.cyl(1.0, -.3, z, .55, .15, S3P.thr, {axis: "y", n: 20})); M.bar([.4, 0, z], [.7, -.2, z], .15, .15, S3P.hull); }
      M.box(.65, .1, -.2, .08, .25, .8, S3P.cool);
    });
    M.box(0, -.48, 0, .4, .04, 1.4, S3P.pwr); M.box(0, .3, -4.0, .3, .2, .2, S3P.qdrv); M.box(0, .2, 4.1, .2, .1, .2, S3P.shld);
  }},
  pulse: {label: "Mirai Pulse", match: /mrai_pulse/, colors: ["#c8362e", "#26282c", "#d8d8d8"], build(M){
    // Hover bike: a long red fairing sloping up from a low pointed nose to the handlebars, a saddle behind it, and
    // a wide dark hover pod underneath the rear with swept fins and a thruster at the tail.
    M.loft([[.2, .55, .45, .4], [1.5, .55, .5, .1], [3.0, .4, .35, -.6], [4.3, .2, .18, -1.05], [4.6, .08, .08, -1.1]], S3P.hull, {k: .5});
    M.with("dark", () => M.loft([[-1.0, .45, .2, .55], [.2, .4, .2, .65]], S3P.hull, {k: .7}));
    M.with("dark", () => M.loft([[-4.5, .7, .4, -1.4], [-3.5, 1.0, .55, -1.45], [-1.0, 1.0, .55, -1.5], [.5, .7, .4, -1.45], [1.2, .3, .2, -1.4]], S3P.thr, {k: .35}));
    M.with("dark", () => M.loft([[-1.5, .45, .5, -.8], [.2, .5, .7, -.6], [1.8, .4, .5, -.7], [3.2, .2, .25, -1.0]], S3P.hull, {k: .5}));
    M.with("stripe", () => M.box(0, .62, .3, .25, .1, .3, S3P.radr));
    M.mirror(() => {
      M.with("dark", () => M.bar([.3, .85, 1.0], [.95, .85, .6], .07, .07, S3P.wpn));
      M.with("dark", () => M.plate([[.5, -.6, -2.5], [1.2, -.5, -3.6], [1.2, -.5, -4.2], [.5, -.6, -4.0]], .08, S3P.shld));
      M.with("dark", () => M.box(.85, -1.4, -1.5, .25, .35, 1.6, S3P.cool));
      M.with("stripe", () => M.box(.56, .1, 2.0, .02, .05, 1.2, S3P.hull));
    });
    M.with("dark", () => M.cyl(0, -1.4, -4.55, .3, .05, S3P.thr));
    M.box(0, -.8, .8, .3, .04, .8, S3P.pwr); M.box(0, -1.0, -2.6, .3, .1, .4, S3P.qdrv);
  }},
  x1: {label: "Origin X1", match: /orig_x1/, colors: ["#d8e0ec", "#22262e", "#3a8ad0"], build(M){
    // Hover bike: long slim body with a raised seat, a split nose with twin front fins, and a glowing tail engine.
    M.loft([[-4.5, .4, .4, .2], [-2.0, .7, .6, .25], [1.0, .6, .55, .2], [3.0, .45, .4, .05], [4.5, .12, .1, -.05]], S3P.hull, {k: .55});
    M.with("dark", () => M.box(0, .85, -1.0, .35, .15, 1.1, S3P.radr));
    M.with("dark", () => M.bar([-.6, 1.0, 1.4], [.6, 1.0, 1.4], .05, .05, S3P.wpn));
    M.with("stripe", () => M.box(0, .76, 2.4, .2, .03, .9, S3P.hull));
    M.with("dark", () => M.cyl(0, .2, -4.55, .3, .06, S3P.thr));
    M.mirror(() => {
      M.plate([[.4, 0, 3.6], [.95, -.2, 2.6], [.95, -.2, 1.2], [.4, 0, 1.0]], .1, S3P.shld, "y", .2);
      M.plate([[.4, 0, -2.0], [.95, -.2, -2.8], [.95, -.2, -4.0], [.4, 0, -4.2]], .1, S3P.hull, "y", .2);
      M.box(.55, .1, -.5, .08, .2, .6, S3P.cool);
    });
    M.box(0, -.42, 0, .3, .04, 1.2, S3P.pwr); M.box(0, -.3, -3.0, .25, .04, .5, S3P.qdrv);
  }},
  santok: {label: "Aopoa San'tok.yai", match: /santok/, colors: ["#8a9a50", "#2a2e26", "#c8d080"], build(M){
    // Xi'an medium fighter: a pointed body with a round cockpit ring near the bow and a long needle tail, four big
    // swept blade wings in an X around the middle, and a round engine pod sitting on each wing.
    M.loft([[-4.5, .04, .04, 0], [-2.8, .15, .15, 0], [-1.6, .45, .35, 0], [0, .9, .6, 0], [1.8, .95, .65, -.1], [3.0, .6, .5, -.2], [4.45, .08, .08, -.3]], S3P.hull, {k: .45});
    M.with("dark", () => M.cyl(0, -.2, 3.3, .55, .15, S3P.radr, {n: 24}));
    M.with("glass", () => M.cyl(0, -.2, 3.3, .42, .17, S3P.radr, {n: 24}));
    M.with("stripe", () => M.cyl(0, -.2, 3.3, .6, .08, S3P.radr, {n: 24, r2: .58}));
    for(const sy of [1, -1]) M.mirror(() => {
      const d = [Math.SQRT1_2, Math.SQRT1_2 * sy], n = [-d[1] * .14, d[0] * .14];
      const P = (r, z, k) => [d[0] * r + n[0] * k, d[1] * r + n[1] * k, z];
      M.hex([P(.8, 1.0, -1), P(7.0, -1.7, -.4), P(7.0, -2.2, -.4), P(.8, -2.1, -1), P(.8, 1.0, 1), P(7.0, -1.7, .4), P(7.0, -2.2, .4), P(.8, -2.1, 1)], S3P.shld);
      M.with("stripe", () => M.hex([P(4.8, -.9, -1.05), P(6.8, -1.65, -.5), P(6.8, -1.8, -.5), P(4.8, -1.3, -1.05), P(4.8, -.9, 1.05), P(6.8, -1.65, .5), P(6.8, -1.8, .5), P(4.8, -1.3, 1.05)], S3P.shld));
      const e = P(3.9, 0, 0);
      M.with("dark", () => M.cyl(e[0], e[1], -.1, .62, .9, S3P.thr, {n: 20}));
      M.with("dark", () => M.cyl(e[0], e[1], -1.05, .45, .05, S3P.thr));
      M.cyl(e[0], e[1], .85, .5, .08, S3P.thr, {n: 20});
    });
    M.mirror(() => M.with("dark", () => M.cyl(1.0, -.6, 2.0, .07, .9, S3P.wpn, {n: 8})));
    M.box(0, -.6, 0, .5, .04, 1.2, S3P.pwr); M.box(0, .62, .5, .4, .04, .8, S3P.qdrv); M.box(0, 0, -1.8, .25, .25, .3, S3P.cool);
  }},
