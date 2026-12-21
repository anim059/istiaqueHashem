(function () {
  "use strict";
  if (!window.THREE) return;
  var T = THREE, R;
  try { R = new T.WebGLRenderer({ antialias: true }) } catch (e) { return }
  document.documentElement.className = "three";
  document.body.prepend(R.domElement);
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scene = new T.Scene();
  scene.background = new T.Color("#f3c9a8");
  scene.fog = new T.Fog("#f3c9a8", 28, 75);
  var cam = new T.PerspectiveCamera(55, 1, .1, 200);
  scene.add(new T.HemisphereLight("#fff2e0", "#4d6b50", .9));
  var sun = new T.DirectionalLight("#ffd2a0", .7); sun.position.set(-8, 12, 6); scene.add(sun);

  /* ================= LAYOUT: tweak these numbers ================= */
  var names = "Angular,TypeScript,JavaScript,RxJS,NgRx,HTML,CSS,Node.js,Express,MongoDB,SQL,Java,C#,Spring Boot,Git,Docker".split(",");
  var TREE_GAP = 4.2;    // distance along the road between one skill tree and the next (bigger = more space)
  var TREE_SIDE = 4.4;   // how far each tree stands from the centre of the road
  var G0 = 88;                              // where the garden starts
  var G1 = G0 + (names.length - 1) * TREE_GAP;    // where the garden ends
  var EDU_GAP = 17, E0 = G1 + 30, E1 = E0 + EDU_GAP * 2;   // three education buildings
  var CAR_GAP = 28, C0 = E1 + 36, C1 = C0 + CAR_GAP;     // two career buildings
  var HALL = C1 + 46;                              // project showroom
  var POST = HALL + 46, END = POST + 40;               // contact plaza, end of the road
  var ORBIT = 9.5, PITCH = .3, TAU = Math.PI * 2;
  /* ================================================================ */

  var anim = [], solids = [], colliders = [], things = [], TWO = Math.PI / 2, wake = 0;

  /* ================= career details shown when you stand at an office ================= */
  var WORKS = {
    nasir: {
      company: "Nasir Syntax Solution Limited", role: "Frontend Engineer", dates: "07/2024 – Present", col: "#d64526", chapters: [
        { short: "Scalable e-commerce", title: "Scalable e-commerce platform", viz: "pipeline", tag: "E-commerce · Angular 18+", text: "Collaborated with a team of developers to design and implement scalable and efficient e-commerce platform using Angular 18+." },
        { short: "Fewer API calls", title: "Fewer unnecessary requests", viz: "requests", text: "Improved frontend API efficiency by reducing unnecessary network requests." },
        { short: "JWT + refresh tokens", title: "JWT authentication with refresh tokens", viz: "jwt", text: "Designed a JWT-based authentication system with refresh tokens." },
        { short: "REST integration", title: "RESTful API integration", viz: "rest", text: "Integrated RESTful APIs to enhance communication between different components of the system, improving overall system performance." },
        { short: "Toolbox", title: "Everyday toolbox", viz: "stack", chips: ["HTML", "CSS", "Bootstrap 5", "JavaScript", "TypeScript", "RxJS", "Ngx", "Angular 18+"], text: "Developed and maintained web applications using technologies such as HTML, CSS, Bootstrap 5, JavaScript, TypeScript, RxJS, Ngx and Angular 18+." }]
    },
    anwar: {
      company: "Anwar Enterprise Systems Limited", role: "Software Developer", dates: "03/2022 – 06/2024", col: "#1f7a6c", chapters: [
        { short: "ERP solutions", title: "Scalable ERP software", viz: "pipeline", tag: "ERP software", text: "Collaborated with a team of developers to design and implement scalable and efficient ERP software solutions." },
        { short: "No-code app", title: "A cutting-edge no-code application", viz: "builder", text: "Collaborated with the team to contribute to the development of a cutting-edge no-code application, involved in project conception, design, and implementation phases." },
        { short: "REST integration", title: "RESTful API integration", viz: "rest", text: "Integrated RESTful APIs to enhance communication between different components of the system, improving overall system performance." },
        { short: "Toolbox", title: "Everyday toolbox", viz: "stack", chips: ["HTML", "CSS", "Bootstrap 5", "JavaScript", "TypeScript", "RxJS", "Ngx", "Angular 16"], text: "Developed and maintained web applications using technologies such as HTML, CSS, Bootstrap 5, JavaScript, TypeScript, RxJS, Ngx and Angular 16." }]
    }
  };
  /* contribution orbs that circle an office while its details are open */
  var orbSets = [], orbGold = new T.MeshBasicMaterial({ color: "#ffc247" }), orbGeo = new T.IcosahedronGeometry(.75, 1);
  function orbitFor(parent, o, key, y0, R, col) {
    var g = new T.Group(); g.visible = false; parent.add(g);
    var m0 = new T.MeshBasicMaterial({ color: col }), orbs = [], meshes = [];
    WORKS[key].chapters.forEach(function (ch) {
      var og = new T.Group(); og.userData = { s: .01 }; og.scale.setScalar(.01); g.add(og);
      var m = new T.Mesh(orbGeo, m0); og.add(m); meshes.push(m);
      board(ch.short, "", col, og, 0, 1.6, 0, 3); orbs.push(og);
    });
    orbSets.push({ o: o, g: g, orbs: orbs, meshes: meshes, mat: m0, y0: y0, R: R, k: 0 });
    return o;
  }
  function block(x, z, r) { colliders.push([x, z, r]) }
  function blockAt(g, lx, lz, r) { scene.updateMatrixWorld(true); var w = g.localToWorld(new T.Vector3(lx, 0, lz)); block(w.x, w.z, r) }
  function wrap(a) { return a - TAU * Math.floor((a + Math.PI) / TAU) }
  /* things you can walk up to and open */
  var indGeo = new T.OctahedronGeometry(.35, 0), indNew = new T.MeshBasicMaterial({ color: "#ffc247" }), indSeen = new T.MeshBasicMaterial({ color: "#35c2a8" });
  function thing(g, o) {
    var wp = g.getWorldPosition(new T.Vector3()); o.g = g; o.x = wp.x; o.z = wp.z; o.ph = Math.random() * 6; o.s = 0; o.seen = false; o.hs = o.hs || 1.05;
    o.ind = new T.Mesh(indGeo, indNew); o.ind.scale.setScalar(.001); o.ind.position.set(o.x, o.iy, o.z); scene.add(o.ind);
    things.push(o); return o;
  }
  function person(shirt, pants, pack) {
    var g = new T.Group(), legs = [-.22, .22].map(function (x) { var l = new T.Group(); l.position.set(x, .9, 0); g.add(l); box(.3, .9, .3, pants, 0, -.45, 0, l); return l });
    box(.9, 1, .5, shirt, 0, 1.4, 0, g); ball(.42, "#c98e68", 0, 2.35, 0, g); var arms = [-1, 1].map(function (s) { var a = new T.Group(); a.position.set(s * .6, 1.85, 0); g.add(a); box(.2, .85, .2, shirt, 0, -.4, 0, a); return a });
    if (pack) box(.6, .8, .25, "#e5a85f", 0, 1.45, -.38, g);
    return { g: g, legs: legs, arms: arms };
  }
  function clamp(v, a, b) { return Math.min(Math.max(v, a), b) }
  function X(d) { return 5 * Math.sin(d / 28) }
  function yawAt(d) { return -Math.atan(5 / 28 * Math.cos(d / 28)) }
  var mats = {};
  function mat(c) { return mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c, flatShading: true })) }
  function add(geo, c, x, y, z, parent) { var m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); (parent || scene).add(m); return m }
  function box(w, h, d, c, x, y, z, p) { return add(new T.BoxGeometry(w, h, d), c, x, y, z, p) }
  function cyl(a, b, h, c, x, y, z, p, n) { return add(new T.CylinderGeometry(a, b, h, n || 7), c, x, y, z, p) }
  function ball(r, c, x, y, z, p) { return add(new T.IcosahedronGeometry(r, 0), c, x, y, z, p) }
  function group(d, off) { var g = new T.Group(); g.position.set(X(d) + off, 0, -d); scene.add(g); return g }
  function solid(d, off, r) { solids.push([X(d) + off, -d, r]) }
  /* a building lot: faces the road, and keeps random roadside trees away */
  function lot(d, off, r) { var g = group(d, off); g.rotation.y = yawAt(d) + (off < 0 ? 1 : -1) * .5; solid(d, off, r); cyl(r * .62, r * .62, .1, "#cdb48c", 0, .02, 1, g, 16); return g }
  function label(text, x, y, z, parent) {
    var c = document.createElement("canvas"); c.width = 512; c.height = 96;
    var k = c.getContext("2d"); k.fillStyle = "#fffaf4"; k.fillRect(0, 0, 512, 96);
    k.fillStyle = "#1b1f27"; k.font = "600 44px system-ui"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(text, 256, 50, 490);
    var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c) }));
    s.scale.set(2.4, .45, 1); s.position.set(x, y, z); parent.add(s); return s;
  }
  /* signboard with an accent bar, a title and an optional second line */
  function board(title, sub, col, parent, x, y, z, w) {
    var c = document.createElement("canvas"), H = sub ? 210 : 130; c.width = 640; c.height = H;
    var k = c.getContext("2d");
    k.fillStyle = "#fffaf4"; k.fillRect(0, 0, 640, H);
    k.fillStyle = col; k.fillRect(0, 0, 26, H); k.fillRect(26, H - 12, 614, 12);
    k.fillStyle = "#1b1f27"; k.textBaseline = "middle"; k.textAlign = "left"; k.font = "700 52px system-ui";
    k.fillText(title, 52, sub ? 72 : (H - 12) / 2, 560);
    if (sub) { k.fillStyle = "#5b6070"; k.font = "500 36px system-ui"; k.fillText(sub, 52, 146, 560) }
    var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c) }));
    s.scale.set(w, w * H / 640, 1); s.position.set(x, y, z); parent.add(s); return s;
  }
  function roof(p, w, d, x, y, z, hh, c) {
    var g = new T.Group(); g.position.set(x, y, z); g.scale.set(1, 1, d / w); p.add(g);
    add(new T.ConeGeometry(w * .5 * 1.414 * 1.08, hh, 4), c, 0, hh / 2, 0, g).rotation.y = Math.PI / 4; return g;
  }
  function windows(p, cols, rows, x0, dx, y0, dy, z, w, h, lit) {
    for (var r = 0; r < rows; r++)for (var c = 0; c < cols; c++)box(w, h, .06, Math.random() < lit ? "#fff2c4" : "#8fa7a1", x0 + c * dx, y0 + r * dy, z, p);
  }
  function flag(p, x, y, z, c) {
    cyl(.05, .05, 3.6, "#2b2e38", x, y + 1.8, z, p, 5);
    var f = box(.9, .55, .05, c, x + .45, y + 3.2, z, p);
    anim.push(function (t) { f.rotation.y = Math.sin(t * 2.2) * .25 });
  }
  function gear(p, x, y, z, r, c, n, speed) {
    var g = new T.Group(); g.position.set(x, y, z); p.add(g);
    cyl(r, r, .4, c, 0, 0, 0, g, n * 2).rotation.x = TWO;
    for (var i = 0; i < n; i++) { var a = i / n * TAU; box(r * .5, r * .4, .4, c, Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, 0, g).rotation.z = a }
    cyl(r * .35, r * .35, .5, "#2b2e38", 0, 0, 0, g, 8).rotation.x = TWO;
    anim.push(function (t) { g.rotation.z = speed * t });
  }
  /* rising steps with a floating chip on each: one chip per thing done at that job */
  function milestones(g, col, items) {
    items.forEach(function (txt, k) {
      var h = .5 * (k + 1), z = 7.6 - k * 1.9, y0 = h + .8;
      box(3.4, h, 1.5, col, 0, h / 2, z, g); box(3.4, .08, 1.5, "#fffaf4", 0, h + .04, z, g); blockAt(g, 0, z, 1.9);
      var chip = board(txt, "", col, g, 0, y0, z, 2.9);
      anim.push(function (t) { chip.position.y = y0 + Math.sin(t * 1.5 + k) * .1 });
    });
  }

  /* ---------- ground and road ---------- */
  add(new T.PlaneGeometry(200, END + 120), "#8fae78", 0, -.06, -END / 2).rotation.x = -TWO;
  var rv = [], ri = [], RS = END + 20;
  for (var k = 0; k <= RS; k++) { var rz = k - 20; rv.push(X(rz) - 2.2, 0, -rz, X(rz) + 2.2, 0, -rz); if (k < RS) { var a = k * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  var rg = new T.BufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute(rv, 3)); rg.setIndex(ri); rg.computeVertexNormals(); add(rg, "#3b3d48", 0, 0, 0);
  var dashes = [], dummy = new T.Object3D();
  for (var d = 0; d < END; d += 3)dashes.push(d);
  var dm = new T.InstancedMesh(new T.BoxGeometry(.14, .02, .8), mat("#fff2d8"), dashes.length); dm.frustumCulled = false;
  dashes.forEach(function (d, i) { dummy.position.set(X(d), .04, -d); dummy.rotation.set(0, yawAt(d), 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); dm.setMatrixAt(i, dummy.matrix) });
  scene.add(dm);

  /* ---------- 0: gate ---------- */
  var gate = group(12, 0), doors = [];
  [-1, 1].forEach(function (s) {
    box(1, 5, 1, "#b9a48c", s * 3, 2.5, 0, gate); ball(.45, "#d64526", s * 3, 5.4, 0, gate);
    box(6, 1.6, .5, "#a8937d", s * 6.4, .8, 0, gate);
    var hinge = new T.Group(); hinge.position.x = s * 2.5; gate.add(hinge);
    for (var b = 0; b < 6; b++)box(.14, 3.4, .14, "#2b2e38", -s * (b * .45 + .15), 1.7, 0, hinge);
    box(2.5, .18, .18, "#2b2e38", -s * 1.25, 2.8, 0, hinge); box(2.5, .18, .18, "#2b2e38", -s * 1.25, .6, 0, hinge);
    doors.push({ h: hinge, s: s });
  });
  box(7, .7, .7, "#1f7a6c", 0, 5, 0, gate); label("Istiaque Hashem", 0, 5, .5, gate);
  [3, 4.5, 6, 7.5, 9].forEach(function (x) { blockAt(gate, x, 0, 1); blockAt(gate, -x, 0, 1) });
  thing(gate, { name: "The Gate", verb: "Press to explore", card: 0, r: 7, nm: 1.8, iy: 7, ringR: 5, fy: 3, fh: 6, fd: 15, hs: 1.012 });

  /* ---------- 1: me (waving, turns to face you) ---------- */
  var npcG = group(52, 2.4), npc = person("#d64526", "#2f3b52", false); npcG.add(npc.g);
  block(npcG.position.x, npcG.position.z, .8);
  thing(npcG, { name: "Istiaque", verb: "Press to say hi", card: 1, r: 5, nm: 2, iy: 3.9, ringR: 2, fy: 2, fh: 3.2, fd: 7, hs: 1.08 });

  /* ---------- 2: skills garden: one tree at a time, alternating sides ---------- */
  var trees = [];
  names.forEach(function (n, i) {
    var side = i % 2 ? 1 : -1, wob = ((i * 37) % 10) / 10;
    var g = group(G0 + i * TREE_GAP, side * (TREE_SIDE + wob * 1.2));
    cyl(1.35, 1.5, .12, "#6f9a5e", 0, .02, 0, g, 12);
    cyl(.14, .24, 1.3, "#7a5540", 0, .65, 0, g);
    var crown = ball(1, ["#d64526", "#1f7a6c", "#e5a85f", "#5f9a62"][i % 4], 0, 2.1, 0, g);
    label(n, 0, 3.6, 0, g).scale.set(2, .38, 1);
    crown.userData = { g: g }; trees.push(crown);
    block(g.position.x, g.position.z, .9);
    thing(g, { name: n, verb: "View details", card: 2, skill: i, r: TREE_SIDE + 2.6, nm: 1.6, iy: 4.7, ringR: 1.9, fy: 2.2, fh: 3.8, fd: 8, hs: 1.15 });
  });

  /* ---------- 3: education: a campus avenue, school to university ---------- */
  var sch = lot(E0, -8.5, 6);
  box(4.4, 2.4, 3.4, "#e5a85f", 0, 1.2, 0, sch); roof(sch, 4.4, 3.4, 0, 2.4, 0, 1.6, "#a5472f");
  box(.9, 1.5, .08, "#5b3a2a", 0, .75, 1.72, sch);
  box(.7, .7, .06, "#fff2c4", -1.4, 1.5, 1.72, sch); box(.7, .7, .06, "#fff2c4", 1.4, 1.5, 1.72, sch);
  box(.5, 1.3, .5, "#7a5540", 1.4, 3.5, -.5, sch);
  flag(sch, 3.3, 0, 1.8, "#d64526");
  for (var f = -3; f <= 3; f++)box(.12, .6, .12, "#fff2d8", f * .7, .3, 3.6, sch);
  box(4.4, .08, .08, "#fff2d8", 0, .45, 3.6, sch);
  blockAt(sch, 0, 0, 2.8);
  thing(sch, { name: "Secondary School", verb: "Press to explore", card: 3, hl: 0, r: 11, nm: 1.7, iy: 7.4, ringR: 4.3, fy: 2.5, fh: 5, fd: 15, hs: 1.04 });
  board("Secondary School", "2002–2014 · GPA 5.00", "#e5a85f", sch, 0, 5.8, 0, 4.4);

  var col = lot(E0 + EDU_GAP, 9.5, 7.5);
  box(6, 3.6, 3.8, "#1f7a6c", 0, 1.8, 0, col); box(6.3, .3, 4.1, "#16584e", 0, 3.75, 0, col);
  box(1.5, 5.4, 1.5, "#1f7a6c", -2.4, 2.7, -.3, col); box(1.7, .25, 1.7, "#16584e", -2.4, 5.5, -.3, col);
  roof(col, 1.7, 1.7, -2.4, 5.6, -.3, 1.5, "#a5472f");
  cyl(.5, .5, .1, "#fffaf4", -2.4, 4.3, .5, col, 18).rotation.x = TWO;
  var hand = new T.Group(); hand.position.set(-2.4, 4.3, .58); col.add(hand); box(.06, .38, .04, "#1b1f27", 0, .17, 0, hand);
  anim.push(function (t) { hand.rotation.z = -t * .9 });
  [-.9, -.3, .3, .9].forEach(function (x) { cyl(.14, .14, 2.8, "#fffaf4", x + .7, 1.5, 2.1, col, 10) });
  box(2.4, .28, 1.3, "#fffaf4", .7, 3, 1.9, col); roof(col, 2.5, 1.3, .7, 3.14, 1.9, .8, "#fffaf4");
  box(.9, 1.4, .08, "#2b2e38", .7, .7, 1.92, col);
  [-.95, 2.4].forEach(function (x) { [1.2, 2.5].forEach(function (y) { box(.6, .8, .06, "#fff2c4", x, y, 1.92, col) }) });
  flag(col, 3.6, 0, 1.2, "#1f7a6c");
  blockAt(col, 0, 0, 3.3); blockAt(col, -2.4, -.3, 1.4); blockAt(col, .7, 2.1, 1.2);
  thing(col, { name: "Higher Secondary", verb: "Press to explore", card: 3, hl: 1, r: 12.5, nm: 1.7, iy: 9.6, ringR: 5, fy: 3, fh: 6, fd: 17, hs: 1.035 });
  board("Higher Secondary", "2014–2016 · GPA 4.83", "#1f7a6c", col, 0, 8, 0, 4.4);

  var uni = lot(E1, -11.5, 9);
  box(6, 4.4, 4.2, "#d64526", 0, 2.2, 0, uni);
  [-1, 1].forEach(function (s) {
    box(3.2, 3.2, 3.6, "#b8391f", s * 4.6, 1.6, 0, uni); box(3.4, .25, 3.8, "#8f2c18", s * 4.6, 3.3, 0, uni);
    windows(uni, 2, 2, s * 4.6 - .7, 1.4, 1, 1.3, 1.82, .6, .8, .8);
  });
  [0, 1, 2].forEach(function (i) { box(5.4 - i * .5, .2, 1.2, "#d9cdb8", 0, .1 + i * .2, 3.5 - i * .4, uni) });
  for (var c = 0; c < 6; c++)cyl(.17, .17, 3.6, "#fffaf4", -2 + c * .8, 2.1, 2.6, uni, 10);
  box(5, .5, 1.2, "#fffaf4", 0, 4.15, 2.5, uni); roof(uni, 5, 1.4, 0, 4.4, 2.5, .9, "#fffaf4");
  cyl(1.7, 1.7, .9, "#fffaf4", 0, 4.85, 0, uni, 14);
  add(new T.SphereGeometry(1.6, 14, 8, 0, TAU, 0, TWO), "#e5a85f", 0, 5.3, 0, uni);
  cyl(.3, .3, .9, "#fffaf4", 0, 7.35, 0, uni, 8); ball(.28, "#e5a85f", 0, 8, 0, uni);
  flag(uni, -6.4, 0, 1.2, "#d64526");
  var cap = new T.Group(); cap.position.set(0, 9.6, 0); uni.add(cap);
  box(1.5, .1, 1.5, "#1b1f27", 0, .3, 0, cap); cyl(.5, .6, .4, "#1b1f27", 0, 0, 0, cap, 8);
  box(.05, .5, .05, "#e5a85f", .7, .05, .7, cap); ball(.1, "#e5a85f", .7, -.25, .7, cap);
  anim.push(function (t) { cap.rotation.y = t * .9; cap.position.y = 9.6 + Math.sin(t * 1.6) * .25 });
  var conf = [], cc = ["#d64526", "#1f7a6c", "#e5a85f", "#fffaf4"];
  for (var q = 0; q < 18; q++)conf.push({ m: box(.22, .04, .14, cc[q % 4], (Math.random() - .5) * 9, 0, (Math.random() - .5) * 7 + 1, uni), ph: Math.random() * 9, sp: .5 + Math.random() * .5 });
  anim.push(function (t) { conf.forEach(function (p) { p.m.position.y = 10.5 - ((t * p.sp + p.ph) % 9); p.m.rotation.x = t * 2 + p.ph; p.m.rotation.z = t * 1.3 }) });
  blockAt(uni, 0, 0, 3.4); blockAt(uni, 0, 2.6, 2.4); blockAt(uni, 4.6, 0, 2.3); blockAt(uni, -4.6, 0, 2.3);
  thing(uni, { name: "BSc in Computer Science", verb: "Press to explore", card: 3, hl: 2, r: 14.5, nm: 1.7, iy: 13.8, ringR: 7, fy: 5, fh: 9, fd: 24, hs: 1.03 });
  board("BSc in Computer Science", "2017–2022 · CGPA 3.25", "#d64526", uni, 0, 12, 0, 5.6);

  /* ---------- 4: career: an arch over the road, then two offices ---------- */
  var arch = group(C0 - 16, 0); arch.rotation.y = yawAt(C0 - 16);
  [-1, 1].forEach(function (s) { box(.7, 6, .7, "#2b2e38", s * 3.5, 3, 0, arch); ball(.5, "#e5a85f", s * 3.5, 6.3, 0, arch) });
  box(8.2, .9, .9, "#1f7a6c", 0, 6.2, 0, arch);
  blockAt(arch, 3.5, 0, .5); blockAt(arch, -3.5, 0, .5);
  board("Career journey", "2022 → today", "#d64526", arch, 0, 8.1, 0, 4.6);

  var aw = lot(C0, -10, 9);
  box(6, 5, 4.4, "#1f7a6c", 0, 2.5, 0, aw); box(6.3, .4, 4.7, "#16584e", 0, 5.2, 0, aw);
  windows(aw, 4, 2, -2.25, 1.5, 2.5, 1.5, 2.23, .8, .8, .75);
  box(1.1, 1.6, .08, "#2b2e38", 0, .8, 2.24, aw);
  [-2.1, 2.1].forEach(function (x) { box(.9, .8, .06, "#fff2c4", x, 1.1, 2.23, aw) });
  gear(aw, -1.2, 6.6, 0, 1.05, "#e5a85f", 9, .8); gear(aw, .8, 6.2, 0, .65, "#fff2d8", 6, -1.3);
  milestones(aw, "#1f7a6c", ["ERP software", "No-code application", "REST API integration"]);
  blockAt(aw, 0, 0, 3.4);
  orbitFor(aw, thing(aw, { work: "anwar", name: "Software Developer", verb: "Press to view my work", card: 4, hl: 0, r: 13, nm: 1.7, iy: 11.4, ringR: 5, fy: 4.5, fh: 7, fd: 22, hs: 1.035 }), "anwar", 5.6, 6.8, "#1f7a6c");
  board("Software Developer", "Anwar Enterprise · 2022–2024", "#1f7a6c", aw, 0, 9.6, 0, 5.6);

  var ns = lot(C1, 10.5, 9);
  box(5, 9, 4, "#d64526", 0, 4.5, 0, ns); box(5.3, .4, 4.3, "#8f2c18", 0, 9.2, 0, ns); box(2.2, .6, 2.2, "#2b2e38", 0, 9.7, 0, ns);
  windows(ns, 3, 5, -1.5, 1.5, 2.4, 1.3, 2.03, .8, .8, .8);
  box(1.1, 1.4, .08, "#2b2e38", 0, .7, 2.04, ns);
  cyl(.07, .07, 3.2, "#2b2e38", 0, 11.4, 0, ns, 5);
  var beacon = ball(.3, "#ff5a36", 0, 13, 0, ns);
  anim.push(function (t) { beacon.scale.setScalar(1 + .35 * Math.sin(t * 3)) });
  milestones(ns, "#d64526", ["Angular 18+", "E-commerce platform", "JWT + refresh tokens"]);
  blockAt(ns, 0, 0, 3.2);
  orbitFor(ns, thing(ns, { work: "nasir", name: "Frontend Engineer", verb: "Press to view my work", card: 4, hl: 1, r: 13.5, nm: 1.7, iy: 16.8, ringR: 4.6, fy: 7.5, fh: 12, fd: 30, hs: 1.03 }), "nasir", 7.5, 7.6, "#d64526");
  board("Frontend Engineer", "Nasir Syntax · 2024–Present", "#d64526", ns, 0, 15, 0, 5.8);


  /* ================= EDIT ME: the projects shown in the showroom =================
     Add, remove or reorder items (3 to 6 looks best). Fields:
       name, tagline, role, period      short text
       shape   "tower" | "stall" | "cards" | "generic"   (the little 3D model on the pedestal)
       color   the project's accent colour
       image   optional screenshot URL, e.g. "./assets/img/tabnudge.png" (leave "" for a placeholder)
       highlights  optional [{v:"3x",k:"faster loads"}], only real numbers please
       problem, built, challenge, result   the case-study text
       stack   ["Angular", ...]      links  [{label:"Live demo",url:"https://..."}]
       dummy   true shows a "sample content" badge. Remove it once the text is yours. */
  var PROJECTS = [
    {
      name: "Sample Project A", tagline: "A browser extension that keeps you focused", shape: "tower", color: "#2a64a8", dummy: true,
      role: "Solo developer", period: "2025", image: "",
      highlights: [{ v: "XX%", k: "your real metric here" }, { v: "XX", k: "another real metric" }],
      problem: "Replace this with the problem your users had before this project existed.",
      built: "Replace this with what you built and the main features, in two or three sentences.",
      challenge: "Replace this with the hardest technical decision you made, and why you chose that approach.",
      result: "Replace this with the outcome. Only include numbers you can back up.",
      stack: ["Angular", "TypeScript", "Chrome APIs"], links: [{ label: "Live demo", url: "#" }, { label: "GitHub", url: "#" }]
    },
    {
      name: "Sample Project B", tagline: "An e-commerce storefront built for speed", shape: "stall", color: "#d64526", dummy: true,
      role: "Frontend engineer", period: "2024", image: "",
      highlights: [{ v: "XX", k: "your real metric here" }],
      problem: "Replace this with the problem the business or users had.",
      built: "Replace this with what you built: pages, flows, integrations.",
      challenge: "Replace this with a tricky problem you solved, such as performance, state or authentication.",
      result: "Replace this with the outcome, with real numbers if you have them.",
      stack: ["Angular", "RxJS", "Tailwind CSS"], links: [{ label: "Live demo", url: "#" }]
    }
  ];
  /* true = gallery is under construction: no projects, no spinning. Set to false to bring them back. */
  var SOON = true;
  /* placeholder "screenshots" for the showroom wall (a real image replaces it when you set `image`) */
  function wrapText(k, text, x, y, w, lh) { var words = text.split(" "), line = ""; words.forEach(function (wd) { var tst = line ? line + " " + wd : wd; if (k.measureText(tst).width > w && line) { k.fillText(line, x, y); line = wd; y += lh } else line = tst }); k.fillText(line, x, y) }
  var projTex = PROJECTS.map(function (p, i) {
    var c = document.createElement("canvas"); c.width = 1024; c.height = 576; var k = c.getContext("2d");
    var gr = k.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, p.color); gr.addColorStop(1, "#1b1f27"); k.fillStyle = gr; k.fillRect(0, 0, 1024, 576);
    k.fillStyle = "#ffffff22"; k.fillRect(0, 0, 1024, 56);[0, 1, 2].forEach(function (d) { k.beginPath(); k.arc(34 + d * 30, 28, 9, 0, 6.283); k.fillStyle = "#ffffff66"; k.fill() });
    k.fillStyle = "#ffffff"; k.textAlign = "left"; k.textBaseline = "alphabetic"; k.font = "700 70px system-ui"; wrapText(k, p.name, 64, 210, 880, 80);
    k.font = "500 36px system-ui"; k.fillStyle = "#ffffffcc"; wrapText(k, p.tagline, 64, 330, 880, 46);
    if (!p.image) { k.font = "600 28px system-ui"; k.fillStyle = "#ffffff99"; k.fillText("Screenshot goes here", 64, 520) }
    var tx = new T.CanvasTexture(c);
    if (p.image) new T.TextureLoader().load(p.image, function (t2) { projTex[i] = t2; if (shownP === i) { hallScreenMat.map = t2; hallScreenMat.needsUpdate = true } });
    return tx;
  });

  /* ---------- 4b: the project gallery: walk in through the door; the spinner stands at the far end ---------- */
  var HR = 10.5, GA = .19, ZD = HR * Math.cos(GA), STZ = -2.4;
  var hallG = lot(HALL, -17, 18), stageG = new T.Group(), hallTurn = new T.Group(), hallPeds = [], hallR = PROJECTS.length < 3 ? 2.8 : 3.5, hallDoors = [], hallRoof = new T.Group();
  var wallMat = new T.MeshLambertMaterial({ color: "#fffaf4", side: T.DoubleSide, flatShading: true }), domeMat = new T.MeshLambertMaterial({ color: "#1f7a6c", side: T.DoubleSide, flatShading: true, transparent: true });
  var ceilMat = new T.MeshLambertMaterial({ color: "#fffaf4", side: T.DoubleSide, flatShading: true, transparent: true });
  var panelMat = new T.MeshLambertMaterial({ color: "#16584e", side: T.DoubleSide, flatShading: true }), goldWall = new T.MeshLambertMaterial({ color: "#e5a85f", side: T.DoubleSide, flatShading: true });
  var rimOn = new T.MeshBasicMaterial({ color: "#fff0b3" }), rimOff = new T.MeshBasicMaterial({ color: "#7a5a22" });
  hallG.add(hallRoof); hallG.add(stageG); stageG.position.set(0, 0, STZ);
  function ring(geo, m, y, p) { var r = new T.Mesh(geo, m); r.position.y = y; (p || hallG).add(r); return r }
  /* outside: plinth, walls with a door gap, gold band, porch, marquee lights round the door */
  cyl(HR + .9, HR + .9, .3, "#d9cdb8", 0, .1, 0, hallG, 40);
  var wallPieces = [];   // wall, gold band, door frame and door leaves: hidden while you walk out so they never pop up in front of the camera
  wallPieces.push(ring(new T.CylinderGeometry(HR, HR, 8, 40, 1, true, GA, TAU - 2 * GA), wallMat, 4));
  wallPieces.push(ring(new T.CylinderGeometry(HR - .08, HR - .08, 1.7, 40, 1, true, GA, TAU - 2 * GA), panelMat, .95));
  wallPieces.push(ring(new T.CylinderGeometry(HR + .05, HR + .05, .5, 40, 1, true, GA, TAU - 2 * GA), goldWall, 7.3));
  wallPieces.push(box(4.6, 3.7, .7, "#fffaf4", 0, 6.15, ZD, hallG));
  var marquee = [];
  for (var mi = 0; mi < 13; mi++) { var ma = Math.PI * mi / 12, mb = new T.Mesh(new T.IcosahedronGeometry(.14, 0), rimOff); mb.position.set(Math.cos(ma) * 2.05, 4.5 + Math.sin(ma) * 1.5, ZD + .42); hallG.add(mb); marquee.push(mb) }
  anim.push(function (t) { var k = Math.floor(t * 5); marquee.forEach(function (m, i) { m.material = ((i + k) % 3 === 0) ? rimOn : rimOff }) });
  [-1, 1].forEach(function (sd) {
    wallPieces.push(box(.5, 4.4, .7, "#e5a85f", sd * 2.25, 2.2, ZD, hallG)); blockAt(hallG, sd * 2.25, ZD, .5);
    var hg = new T.Group(); hg.position.set(sd * 1.99, .3, ZD); hallG.add(hg);
    box(1.95, 4.1, .14, "#6b3f2a", -sd * .975, 2.05, 0, hg); box(1.3, 1.6, .05, "#54301f", -sd * .975, 2.9, .08, hg); box(1.3, 1.2, .05, "#54301f", -sd * .975, 1.1, .08, hg); ball(.1, "#e5a85f", -sd * 1.7, 2, .14, hg);
    hallDoors.push({ h: hg, s: sd }); wallPieces.push(hg);
    wallPieces.push(cyl(.35, .4, 4.8, "#fffaf4", sd * 2.8, 2.7, 13.2, hallG, 10));
  });
  wallPieces.push(box(7, .4, 3.4, "#1f7a6c", 0, 5.2, 12.4, hallG));
  [0, 1, 2].forEach(function (i) { wallPieces.push(box(6.6 - i * .6, .18, 1, "#d9cdb8", 0, .09 + i * .18 + .1, 13.9 - i * .6, hallG)) });
  flag(hallG, -6, 0, 13.6, "#2a64a8"); flag(hallG, 6, 0, 13.6, "#2a64a8");
  board("Project Gallery", "Walk in through the door", "#2a64a8", hallG, 0, 7.1, 13.2, 5.2);
  /* the wall is solid, apart from the doorway */
  for (var wi = 0; wi <= 40; wi++) { var wa = GA + .14 + wi * (TAU - 2 * GA - .28) / 40; blockAt(hallG, Math.sin(wa) * (HR + .1), Math.cos(wa) * (HR + .1), .75) }
  /* the roof lifts away when you walk in, so you can see the whole room */
  var dome = ring(new T.SphereGeometry(HR + .4, 24, 8, 0, TAU, 0, TWO), domeMat, 8.2, hallRoof); dome.scale.y = .5;
  cyl(HR + .5, HR + .5, .5, "#fffaf4", 0, 8.1, 0, hallRoof, 40); cyl(.9, .9, 1.2, "#fffaf4", 0, 13.8, 0, hallRoof, 8); ball(.5, "#e5a85f", 0, 14.8, 0, hallRoof);
  var ceil = new T.Mesh(new T.CircleGeometry(HR, 40), ceilMat); ceil.rotation.x = TWO; ceil.position.y = 8; hallRoof.add(ceil);
  var chand = new T.Group(); chand.position.set(0, 6.9, 0); hallRoof.add(chand);
  cyl(.05, .05, 1.3, "#2b2e38", 0, .65, 0, chand, 5);
  chand.add(new T.Mesh(new T.TorusGeometry(2.2, .05, 6, 40), new T.MeshBasicMaterial({ color: "#e5a85f" }))).rotation.x = TWO;
  for (var cb = 0; cb < 10; cb++) { var cba = cb / 10 * TAU; glowMesh(new T.IcosahedronGeometry(.17, 0), "#ffe9a8", Math.cos(cba) * 2.2, 0, Math.sin(cba) * 2.2, chand) }
  anim.push(function (t) { chand.rotation.y = t * .25 });
  /* inside: wood floor, a carpet with moving arrows that lead to the spinner, framed art */
  cyl(HR - .1, HR - .1, .12, "#c9a77c", 0, .3, 0, hallG, 40);
  box(2.6, .15, 7.8, "#e5a85f", 0, .4, 6.6, hallG); box(2.2, .16, 7.8, "#d64526", 0, .41, 6.6, hallG);
  var chev = [];
  for (var ci = 0; ci < 5; ci++) { var cg = new T.Group(); cg.position.set(0, .52, 9.2 - ci * 1.6); hallG.add(cg); box(.95, .05, .2, "#ffc247", -.3, 0, 0, cg).rotation.y = .6; box(.95, .05, .2, "#ffc247", .3, 0, 0, cg).rotation.y = -.6; chev.push(cg) }
  anim.push(function (t) { chev.forEach(function (c, i) { var k = 1 + .3 * Math.sin(t * 4 - i * 1.1); c.scale.setScalar(k); c.position.y = .52 + .05 * Math.max(0, Math.sin(t * 4 - i * 1.1)) }) });
  [-2.4, -1.85, -1.3, 1.3, 1.85, 2.4].forEach(function (a, i) {
    var fx = Math.sin(a) * (HR - .22), fz = Math.cos(a) * (HR - .22), fg = new T.Group(); fg.position.set(fx, 4.3, fz); fg.rotation.y = a + Math.PI; hallG.add(fg);
    box(2.6, 3.2, .14, "#2b2e38", 0, 0, 0, fg); box(2.2, 2.8, .06, PROJECTS[i % PROJECTS.length].color, 0, 0, .06, fg); box(1.3, 1.5, .06, "#fffaf4", 0, .2, .1, fg); ball(.35, PROJECTS[(i + 1) % PROJECTS.length].color, 0, -.6, .14, fg);
    cyl(.12, .3, .5, "#2b2e38", 0, 2.1, .5, fg, 8);
  });
  // var hallLight = new T.PointLight("#fff1d6", .9, 30); hallLight.position.set(0, 7, 1); hallG.add(hallLight);
  /* the wall screen shows whichever project is at the front */
  function soonTexture() {
    var c = document.createElement("canvas"); c.width = 1024; c.height = 576; var k = c.getContext("2d");
    var gr = k.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, "#1f7a6c"); gr.addColorStop(1, "#1b1f27"); k.fillStyle = gr; k.fillRect(0, 0, 1024, 576);
    k.textAlign = "center"; k.textBaseline = "middle";
    k.fillStyle = "#ffc247"; k.font = "700 76px system-ui"; k.fillText("Under Construction", 512, 230, 940);
    k.fillStyle = "#ffffff"; k.font = "500 40px system-ui"; k.fillText("This section will be available soon.", 512, 350, 940);
    return new T.CanvasTexture(c);
  }
  var hallScreenMat = new T.MeshBasicMaterial({ map: SOON ? soonTexture() : projTex[0] }), hallScreen = new T.Mesh(new T.PlaneGeometry(10.2, 5.74), hallScreenMat);
  hallScreen.position.set(0, 4.9, -8.6); hallG.add(hallScreen); box(10.8, 6.3, .3, "#2b2e38", 0, 4.9, -8.76, hallG);
  /* the spinner: wakes up as you approach (faster rim lights, brighter glow, cases lift and names appear) */
  blockAt(hallG, 0, STZ, 5.4);
  cyl(6.55, 6.55, .13, "#e5a85f", 0, .365, 0, stageG, 40); cyl(6.4, 6.4, .14, "#efe6d3", 0, .37, 0, stageG, 40);
  var hallGlow = new T.MeshBasicMaterial({ color: "#ffc247", transparent: true, opacity: .4, depthWrite: false });
  var gl = new T.Mesh(new T.CircleGeometry(6.4, 48), hallGlow); gl.rotation.x = -TWO; gl.position.y = .46; stageG.add(gl);
  hallTurn.position.y = .36; stageG.add(hallTurn);
  cyl(4.9, 5.1, .5, "#2b2e38", 0, .3, 0, hallTurn, 40); cyl(4.6, 4.6, .1, "#e5a85f", 0, .58, 0, hallTurn, 40);
  var rim = [];
  for (var ri = 0; ri < 28; ri++) { var ra = ri / 28 * TAU, rb = new T.Mesh(new T.IcosahedronGeometry(.12, 0), rimOff); rb.position.set(Math.cos(ra) * 4.95, .6, Math.sin(ra) * 4.95); hallTurn.add(rb); rim.push(rb) }
  anim.push(function (t) { var k = Math.floor(t * (7 + wake * 11)); rim.forEach(function (r, i) { r.material = ((i + k) % 4 === 0) ? rimOn : rimOff }) });
  var SHAPES = {
    tower: function (g, col) {
      box(1.1, 2.2, 1.1, col, 0, 1.9, 0, g); roof(g, 1.3, 1.3, 0, 3, 0, .9, "#a5472f"); ball(.15, "#e5a85f", 0, 4.1, 0, g);
      cyl(.38, .38, .08, "#fffaf4", 0, 2.6, .57, g, 16).rotation.x = TWO;
      var hd = new T.Group(); hd.position.set(0, 2.6, .63); g.add(hd); box(.05, .3, .03, "#1b1f27", 0, .13, 0, hd);
      var tbs = [0, 1, 2].map(function (i) { return box(.7, .45, .05, ["#fffaf4", "#e5a85f", "#bfe4dc"][i], 0, 2.5, 0, g) });
      anim.push(function (t) { hd.rotation.z = -t * 1.2; tbs.forEach(function (m, i) { var a = t * .9 + i * 2.09; m.position.set(Math.cos(a) * 1.25, 2.4 + i * .35 + Math.sin(t * 2 + i) * .1, Math.sin(a) * 1.25); m.rotation.y = -a }) });
    },
    stall: function (g, col) {
      box(1.9, .8, 1.1, "#e5a85f", 0, 1.35, 0, g);
      for (var i = 0; i < 6; i++)box(.34, .08, 1.5, i % 2 ? "#fffaf4" : col, -.85 + i * .34, 2.95, -.1, g).rotation.x = .25;
      [-.9, .9].forEach(function (x) { cyl(.05, .05, 1.9, "#6b4f3f", x, 2, -.6, g, 5) });
      [["#d64526", -.6], ["#1f7a6c", -.2], ["#e5a85f", .2], ["#2a64a8", .6]].forEach(function (c) { ball(.16, c[0], c[1], 1.9, .1, g) });
      var tag = box(.5, .3, .05, "#ffc247", 0, 3.7, 0, g);
      anim.push(function (t) { tag.position.y = 3.7 + Math.sin(t * 2) * .12; tag.rotation.y = t * 1.5 });
    },
    cards: function (g, col) {
      var cs = [0, 1, 2, 3].map(function (i) { return box(1.6, 1, .1, ["#fffaf4", col, "#e5a85f", "#bfe4dc"][i], 0, 1.6 + i * .6, 0, g) });
      anim.push(function (t) { cs.forEach(function (c, i) { c.position.y = 1.6 + i * .6 + Math.sin(t * 1.6 + i) * .1; c.rotation.y = Math.sin(t * .8 + i) * .3 }) });
    },
    generic: function (g, col) { var m = ball(.95, col, 0, 2.2, 0, g); anim.push(function (t) { m.rotation.y = t; m.rotation.x = t * .6 }) }
  };
  PROJECTS.forEach(function (p, i) {
    var a = i / PROJECTS.length * TAU, g = new T.Group(); g.position.set(Math.sin(a) * hallR, .62, Math.cos(a) * hallR); g.rotation.y = a; hallTurn.add(g);
    g.userData = { pi: i };
    cyl(.95, 1.05, .9, "#2b2e38", 0, .45, 0, g, 20); cyl(1, 1, .08, "#e5a85f", 0, .92, 0, g, 20);
    var m = new T.Group(); m.position.y = .9; m.scale.setScalar(.9); g.add(m); (SHAPES[p.shape] || SHAPES.generic)(m, p.color);
    var glassM = new T.MeshLambertMaterial({ color: "#dff4ff", transparent: true, opacity: .18, depthWrite: false, side: T.DoubleSide });
    var gd = new T.Mesh(new T.SphereGeometry(1.6, 16, 10, 0, TAU, 0, TWO), glassM); gd.scale.y = 2.4; gd.position.y = .92; g.add(gd);
    var plate = board(p.name, "", p.color, g, 0, 5.6, 0, 3.4); plate.visible = false;
    g.visible = !SOON;
    hallPeds.push({ g: g, m: m, plate: plate, dome: gd, glass: glassM });
  });
  var hallMark = new T.Mesh(new T.RingGeometry(1.35, 1.55, 40), new T.MeshBasicMaterial({ color: "#ffc247", transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }));
  hallMark.rotation.x = -TWO; hallMark.position.set(0, 1.02, hallR); stageG.add(hallMark);
  var hallBeam = new T.Mesh(new T.CylinderGeometry(.9, 2.1, 7, 18, 1, true), new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: .14, side: T.DoubleSide, depthWrite: false }));
  hallBeam.position.set(0, 4.6, hallR); stageG.add(hallBeam);
  var hallPulse = new T.Mesh(new T.RingGeometry(.9, 1, 56), new T.MeshBasicMaterial({ color: "#ffc247", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
  hallPulse.rotation.x = -TWO; hallPulse.position.y = 1.03; hallPulse.visible = false; stageG.add(hallPulse);
  hallMark.visible = hallBeam.visible = !SOON;
  anim.push(function (t) { hallMark.material.opacity = .55 + .3 * Math.sin(t * 2) });
  thing(stageG, { hall: true, name: "Project Spinner", verb: "Press to explore my projects", card: 5, r: 9, nm: 1.6, iy: 9.4, ry: .52, ringR: 6.5, fy: 3, fh: 7, fd: 20, hs: 1 });

  /* ---------- 5: contact plaza: mailbox, phone booth, social banners, campfire ---------- */
  var pz = group(POST, 0); pz.rotation.y = yawAt(POST);
  function sub(x, z) { var g = new T.Group(); g.position.set(x, 0, z); pz.add(g); return g }
  function glowMesh(geo, c, x, y, z, p) { var m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); p.add(m); return m }
  cyl(9.5, 9.5, .12, "#d9cdb8", 0, .03, -1, pz, 28); cyl(7.2, 7.2, .14, "#efe6d3", 0, .04, -1, pz, 28);
  for (var fl = 0; fl < 28; fl++) { var fa = fl / 28 * TAU; if (Math.abs(Math.sin(fa)) < .18) continue; ball(.3, ["#d64526", "#e5a85f", "#fffaf4", "#1f7a6c"][fl % 4], Math.sin(fa) * 9.9, .3, -1 + Math.cos(fa) * 9.9, pz) }
  /* bunting across the entrance */
  [-1, 1].forEach(function (sd) { box(.3, 6, .3, "#6b4f3f", sd * 6.5, 3, 9, pz); ball(.35, "#e5a85f", sd * 6.5, 6.2, 9, pz); blockAt(pz, sd * 6.5, 9, .4) });
  var flags = [], bp = [];
  for (var bi = 0; bi <= 12; bi++) { var bt = bi / 12; bp.push([-6.5 + 13 * bt, 5.7 - Math.sin(bt * Math.PI) * 1.1]) }
  for (var bj = 0; bj < 12; bj++) { var p0 = bp[bj], p1 = bp[bj + 1]; box(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), .05, .05, "#2b2e38", (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 9, pz).rotation.z = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) }
  for (var bk = 1; bk < 12; bk++) { var fgp = new T.Group(); fgp.position.set(bp[bk][0], bp[bk][1], 9); pz.add(fgp); box(.5, .5, .05, ["#d64526", "#e5a85f", "#1f7a6c", "#fffaf4"][bk % 4], 0, -.35, 0, fgp).rotation.z = Math.PI / 4; flags.push(fgp) }
  anim.push(function (t) { flags.forEach(function (f, i) { f.rotation.x = Math.sin(t * 2 + i) * .3 }) });
  board("Let's build something", "Pick a way to say hello", "#d64526", pz, 0, 7.6, 9, 5.4);

  /* mailbox: the flag pops up and letters float out when you stand near */
  var mb = sub(-4.6, 1);
  cyl(.12, .12, 1.3, "#6b4f3f", 0, .65, 0, mb); box(1.5, .9, 1.1, "#d64526", 0, 1.75, 0, mb); cyl(.55, .55, 1.5, "#d64526", 0, 2.2, 0, mb, 12).rotation.z = TWO;
  box(.9, .08, .05, "#1b1f27", 0, 1.9, .56, mb);
  var mflag = new T.Group(); mflag.position.set(.8, 1.9, 0); mb.add(mflag); box(.08, .8, .08, "#2b2e38", 0, .4, 0, mflag); box(.5, .28, .06, "#e5a85f", .25, .7, 0, mflag); mflag.rotation.z = -1.35;
  var env = [0, 1, 2, 3].map(function () { var e = box(.55, .36, .05, "#fffaf4", 0, 2, .6, mb); e.visible = false; return e });
  anim.push(function (t) {
    var on = !!target && target.id === "mail"; mflag.rotation.z += ((on ? 0 : -1.35) - mflag.rotation.z) * .1;
    env.forEach(function (e, k) { e.visible = on; if (on) { var u = (t * .5 + k / 4) % 1; e.position.set(Math.sin(u * 6 + k) * .5, 2.4 + u * 3, .6 + Math.cos(u * 5 + k) * .4); e.rotation.set(u * 3, u * 4, Math.sin(u * 8) * .6) } });
  });
  board("Email me", "Istiaqeanim@gmail.com", "#d64526", mb, 0, 4.2, 0, 3.8);
  blockAt(mb, 0, 0, .9);
  thing(mb, { id: "mail", name: "Email", verb: "Press to write", card: 5, hl: 0, r: 6.5, nm: 2, iy: 5.6, ringR: 2.4, fy: 2, fh: 4, fd: 9, hs: 1.06 });

  /* phone booth: rattles when you are close */
  var pb = sub(4.6, 1);
  box(1.8, .25, 1.8, "#16584e", 0, .12, 0, pb);
  [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]].forEach(function (c) { box(.14, 2.9, .14, "#1f7a6c", c[0], 1.6, c[1], pb) });
  box(1.9, .3, 1.9, "#1f7a6c", 0, 3.15, 0, pb); box(1.5, .12, 1.5, "#16584e", 0, 3.4, 0, pb);
  box(1.5, 2.4, .04, "#bfe4dc", 0, 1.6, .82, pb); box(1.5, 2.4, .04, "#9fd1c6", 0, 1.6, -.82, pb);
  box(.04, 2.4, 1.5, "#bfe4dc", .82, 1.6, 0, pb); box(.04, 2.4, 1.5, "#bfe4dc", -.82, 1.6, 0, pb);
  box(.14, .5, .1, "#2b2e38", .5, 1.7, -.7, pb);
  anim.push(function (t) { pb.rotation.z = target && target.id === "phone" ? Math.sin(t * 35) * .025 : 0 });
  board("Call me", "+880 1775-661330", "#1f7a6c", pb, 0, 4.9, 0, 3.6);
  blockAt(pb, 0, 0, 1.2);
  thing(pb, { id: "phone", name: "Phone", verb: "Press to call", card: 5, hl: 1, r: 6.5, nm: 2, iy: 6.3, ringR: 2.2, fy: 1.8, fh: 4, fd: 9, hs: 1.05 });

  /* social banners, waving */
  [["GitHub", "github.com/anim059", "#2b2e38", -6, -6.5, 2], ["LinkedIn", "in/istiaque-hashem", "#2a64a8", 0, -8.5, 3], ["Instagram", "@anim_hashem", "#c2417a", 6, -6.5, 4]].forEach(function (sc, i) {
    var sg = sub(sc[3], sc[4]);
    box(.22, 5, .22, "#6b4f3f", 0, 2.5, 0, sg); ball(.25, "#e5a85f", 0, 5.1, 0, sg);
    var ban = new T.Group(); ban.position.set(.11, 4.7, 0); sg.add(ban);
    box(1.7, 2.2, .08, sc[2], .85, -1.1, 0, ban); cyl(.42, .42, .06, "#fffaf4", .85, -1, .06, ban, 16).rotation.x = TWO;
    anim.push(function (t) { ban.rotation.y = Math.sin(t * 1.6 + i) * .25 });
    board(sc[0], sc[1], sc[2], sg, 0, 6.6, 0, 3.4);
    blockAt(sg, 0, 0, .5);
    thing(sg, { id: "soc" + i, name: sc[0], verb: "Press to open", card: 5, hl: sc[5], r: 6.5, nm: 2, iy: 8.3, ringR: 2, fy: 3, fh: 6, fd: 10, hs: 1.05 });
  });

  /* campfire */
  var cf = sub(0, -2.5);
  for (var cs = 0; cs < 8; cs++) { var ca = cs / 8 * TAU; ball(.3, "#8f8a82", Math.cos(ca), .2, Math.sin(ca), cf) }
  box(1.4, .2, .25, "#6b4f3f", 0, .3, 0, cf).rotation.y = .6; box(1.4, .2, .25, "#6b4f3f", 0, .3, 0, cf).rotation.y = -.6;
  var fl1 = glowMesh(new T.ConeGeometry(.5, 1.4, 6), "#ff7a1a", 0, .95, 0, cf), fl2 = glowMesh(new T.ConeGeometry(.32, 1, 6), "#ffd24a", 0, .8, 0, cf);
  var fire = new T.PointLight("#ffb347", .9, 16); fire.position.set(0, 1.4, 0); cf.add(fire);
  anim.push(function (t) { fl1.scale.set(1, 1 + Math.sin(t * 9) * .12 + Math.sin(t * 13) * .08, 1); fl2.scale.set(1, 1 + Math.sin(t * 11 + 1) * .2, 1); fl1.rotation.y = t * 2; fire.intensity = .8 + Math.sin(t * 10) * .15 });
  blockAt(cf, 0, 0, 1.3);

  /* ---------- roadside trees (instanced, kept clear of buildings) ---------- */
  var spots = [], tries = 0, want = Math.round((END + 20) * 1.25);
  while (spots.length < want && tries < want * 6) {
    tries++;
    var rd = Math.random() * (END + 20) - 20, off = (tries % 2 ? 1 : -1) * (11 + Math.random() * 22), tx = X(rd) + off, tz = -rd, ok = true;
    for (var s = 0; s < solids.length; s++) { var q2 = solids[s]; if (Math.hypot(tx - q2[0], tz - q2[1]) < q2[2] + 1.6) { ok = false; break } }
    if (ok) spots.push([tx, tz, 1 + Math.random() * 1.6, tries % 3 ? 0 : 1]);
  }
  var trunks = new T.InstancedMesh(new T.CylinderGeometry(.12, .18, 1, 7), mat("#7a5540"), spots.length); trunks.frustumCulled = false;
  spots.forEach(function (p, i) { dummy.position.set(p[0], .5, p[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix) });
  scene.add(trunks);
  var coneGeo = new T.ConeGeometry(.9, 1.6, 6);
  ["#4f7d5c", "#3f6b55"].forEach(function (c, ci) {
    var list = spots.filter(function (p) { return p[3] === ci }); if (!list.length) return;
    var m = new T.InstancedMesh(coneGeo, mat(c), list.length); m.frustumCulled = false;
    list.forEach(function (p, i) { dummy.position.set(p[0], 1 + p[2] * .8, p[1]); dummy.rotation.set(0, i, 0); dummy.scale.set(1, p[2], 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) });
    scene.add(m);
  });

  /* ---------- fireflies drifting through the garden ---------- */
  var FF = 60, ffBase = [], ffPos = new Float32Array(FF * 3);
  for (var fi = 0; fi < FF; fi++) { var fd = G0 - 10 + Math.random() * (G1 - G0 + 20); ffBase.push([X(fd) + (Math.random() - .5) * 16, .7 + Math.random() * 3, -fd, Math.random() * 6]) }
  var ffGeo = new T.BufferGeometry(); ffGeo.setAttribute("position", new T.BufferAttribute(ffPos, 3));
  var ff = new T.Points(ffGeo, new T.PointsMaterial({ color: "#ffcf4d", size: .26, transparent: true, opacity: .95, depthWrite: false })); ff.frustumCulled = false; scene.add(ff);

  /* ---------- fireworks over the contact plaza ---------- */
  var FWN = 36, FWB = 3, fwPos = new Float32Array(FWN * FWB * 3), fwCol = new Float32Array(FWN * FWB * 3), fwDir = [], fwBase = ["#d64526", "#e5a85f", "#1f7a6c"].map(function (c) { return new T.Color(c) }), fwBg = new T.Color("#f3c9a8"), fwTmp = new T.Color();
  for (var fb2 = 0; fb2 < FWN * FWB; fb2++) { var u1 = Math.random() * 2 - 1, u2 = Math.random() * TAU, rr2 = Math.sqrt(1 - u1 * u1); fwDir.push([rr2 * Math.cos(u2), u1, rr2 * Math.sin(u2)]) }
  var fwGeo = new T.BufferGeometry(); fwGeo.setAttribute("position", new T.BufferAttribute(fwPos, 3)); fwGeo.setAttribute("color", new T.BufferAttribute(fwCol, 3));
  var fwPts = new T.Points(fwGeo, new T.PointsMaterial({ size: .55, vertexColors: true, transparent: true, depthWrite: false })); fwPts.frustumCulled = false; scene.add(fwPts);
  function rnd(n) { var q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q) }
  function fireworks(t) {
    var cx = pz.position.x, cz = pz.position.z;
    for (var b = 0; b < FWB; b++) {
      var tt = t + b * 1.1, n = Math.floor(tt / 3.3), tau = tt - n * 3.3, ox = cx + (rnd(n * 3 + b) - .5) * 16, oy = 13 + rnd(n * 5 + b) * 5, oz = cz + (rnd(n * 7 + b) - .5) * 10;
      for (var i = 0; i < FWN; i++) {
        var k = (b * FWN + i) * 3, d = fwDir[b * FWN + i];
        if (tau < 2.2) {
          var r = 5.5 * (1 - Math.exp(-tau * 2)), f = tau / 2.2;
          fwPos[k] = ox + d[0] * r; fwPos[k + 1] = oy + d[1] * r - tau * tau * 1.1; fwPos[k + 2] = oz + d[2] * r;
          fwTmp.copy(fwBase[(n + b) % 3]).lerp(fwBg, f * f); fwCol[k] = fwTmp.r; fwCol[k + 1] = fwTmp.g; fwCol[k + 2] = fwTmp.b;
        } else fwPos[k + 1] = -100;
      }
    }
    fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
  }

  /* ---------- highlight effects shared by whatever you stand near ---------- */
  var ringGeo = new T.RingGeometry(.92, 1, 56);
  function mkRing() { var m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: "#ffc247", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -TWO; m.position.y = .13; scene.add(m); return m }
  var ringA = mkRing(), ringB = mkRing();
  var SP = 32, spPos = new Float32Array(SP * 3), spGeo = new T.BufferGeometry();
  spGeo.setAttribute("position", new T.BufferAttribute(spPos, 3));
  var sparks = new T.Points(spGeo, new T.PointsMaterial({ color: "#ffb62e", size: .32, transparent: true, opacity: 0, depthWrite: false })); sparks.frustumCulled = false; scene.add(sparks);

  /* ---------- the player ---------- */
  var heroBeam = new T.Mesh(new T.CylinderGeometry(.9, .9, 14, 18, 1, true), new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); heroBeam.visible = false; scene.add(heroBeam);
  var hero = new T.Group(), pl = person("#1f7a6c", "#2f3b52", true); hero.add(pl.g); scene.add(hero);
  var sh = new T.Mesh(new T.CircleGeometry(.7, 16), new T.MeshBasicMaterial({ color: "#000", transparent: true, opacity: .22, depthWrite: false })); sh.rotation.x = -TWO; sh.position.y = .1; hero.add(sh);
  var P = { x: X(2), z: -2, vx: 0, vz: 0, face: Math.PI, phase: 0, cheer: 0, bu: 0 };

  /* ---------- page elements ---------- */
  var STOPS = ["Gate", "Intro", "Skills", "Education", "Career", "Projects", "Contact"], cards = [].slice.call(document.querySelectorAll(".stop")), nav = document.querySelector("nav");
  var HOME = [4, 44, G0 - 8, E0 - 12, C0 - 22, HALL - 12, POST - 8], ZONE = [12, 52, (G0 + G1) / 2, E0 + EDU_GAP, (C0 + C1) / 2, HALL, POST];
  var actEl = document.getElementById("act"), actV = actEl.querySelector(".v"), actN = actEl.querySelector(".n"), hud = document.getElementById("cnt"), toast = document.getElementById("toast"), skillEl = document.getElementById("skill"), noteEl = document.getElementById("skillNote");
  document.getElementById("spacer").style.display = "none";
  document.getElementById("tot").textContent = things.length;
  cards.forEach(function (c) { var x = document.createElement("button"); x.className = "x"; x.setAttribute("aria-label", "Close"); x.textContent = "✕"; x.onclick = closeThing; c.appendChild(x) });
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.onclick = function () {
      var txt = b.dataset.copy, done = function (m) { b.textContent = m; setTimeout(function () { b.textContent = "Copy" }, 1600) };
      try { navigator.clipboard.writeText(txt).then(function () { done("Copied") }, function () { done("Select it") }) } catch (_) { done("Select it") }
    }
  });
  /* ---------- work reel panel ---------- */
  var workEl = document.createElement("section"); workEl.className = "stop wide work";
  document.querySelector("main").appendChild(workEl);
  workEl.innerHTML = '<button class="x" aria-label="Close">✕</button><div class="hd"><span class="pill"></span><h2></h2></div><div class="dots"></div><div class="stage"></div><div class="wbody"></div><div class="wnav"><button class="prev">◀ Previous</button><span class="wcnt"></span><button class="next">Next ▶</button></div>';
  var wPill = workEl.querySelector(".pill"), wH2 = workEl.querySelector("h2"), wDots = workEl.querySelector(".dots"), wStage = workEl.querySelector(".stage"), wBody = workEl.querySelector(".wbody"), wCnt = workEl.querySelector(".wcnt");
  var curWork = null, chap = 0, wt = [], ray = new T.Raycaster(), rv = new T.Vector2();
  function later(fn, ms) { wt.push(setTimeout(fn, ms)) }
  function clearWT() { wt.forEach(clearTimeout); wt = [] }
  workEl.querySelector(".x").onclick = function () { closeThing() };
  workEl.querySelector(".prev").onclick = function () { stepWork(-1) };
  workEl.querySelector(".next").onclick = function () { stepWork(1) };
  function stepWork(d) { var n = curWork.chapters.length; renderWork((chap + d + n) % n, d) }
  function showWork(o) {
    curWork = WORKS[o.work]; workEl.style.setProperty("--c", curWork.col);
    wPill.textContent = curWork.role + " · " + curWork.dates; wH2.textContent = curWork.company;
    renderWork(0, 1); return workEl;
  }
  function renderWork(i, dir) {
    var W = curWork, n = W.chapters.length, ch = W.chapters[i]; clearWT(); chap = i; burst = Math.max(burst, .7);
    wDots.innerHTML = W.chapters.map(function (c, k) { return '<button class="' + (k === i ? "on" : "") + '" aria-label="' + c.short + '" data-k="' + k + '"></button>' }).join("");
    [].forEach.call(wDots.querySelectorAll("button"), function (b) { b.onclick = function () { var k = +b.dataset.k; renderWork(k, k > chap ? 1 : -1) } });
    wStage.style.setProperty("--dir", dir); wStage.className = "stage"; void wStage.offsetWidth; wStage.className = "stage swap";
    wStage.innerHTML = VIZ[ch.viz](ch, W.col); if (INIT[ch.viz]) INIT[ch.viz](wStage, W.col);
    wBody.style.setProperty("--dir", dir); wBody.className = "wbody"; void wBody.offsetWidth; wBody.className = "wbody swap";
    wBody.innerHTML = "<h3>" + ch.title + "</h3><p>" + ch.text + "</p>";
    wCnt.textContent = "Contribution " + (i + 1) + " of " + n;
  }
  function pickOrb(e) {
    var s = null; orbSets.forEach(function (x) { if (x.o === reading) s = x }); if (!s) return false;
    rv.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); ray.setFromCamera(rv, cam);
    var h = ray.intersectObjects(s.meshes)[0]; if (!h) return false;
    var i = s.meshes.indexOf(h.object); if (i < 0) return false; renderWork(i, i > chap ? 1 : -1); return true;
  }
  var VIZ = {}, INIT = {}, PAL = ["#d64526", "#1f7a6c", "#a8741f", "#2a64a8", "#c2417a", "#2b2e38"];
  VIZ.pipeline = function (ch, col) {
    var h = '<svg class="vz" viewBox="0 0 320 190" style="--c:' + col + '"><text class="tag" x="160" y="32">' + ch.tag + '</text><path class="flow" d="M100 84 H220"/><circle class="pulse" r="5"><animateMotion dur="2.4s" repeatCount="indefinite" path="M60 84 H260"/></circle>';
    ["Design", "Implement", "Scale"].forEach(function (n, i) { h += '<g class="nd" style="animation-delay:' + i * .25 + 's"><rect x="' + (20 + i * 100) + '" y="64" width="80" height="40" rx="12"/><text x="' + (60 + i * 100) + '" y="89">' + n + '</text></g>' });
    for (var p = 0; p < 4; p++) { var px = 112 + p * 32; h += '<g class="ppl" style="animation-delay:' + p * .2 + 's"><circle cx="' + px + '" cy="134" r="7"/><path d="M' + (px - 10) + ' 156 q10 -20 20 0z"/></g>' }
    return h + '<text class="sm" x="160" y="180">Team of developers</text></svg>';
  };
  VIZ.rest = function (ch, col) {
    var N = [["UI", 50, 44], ["Services", 270, 44], ["Data", 50, 148], ["Auth", 270, 148]], h = '<svg class="vz" viewBox="0 0 320 190" style="--c:' + col + '">';
    N.forEach(function (n) { h += '<path class="flow" d="M' + n[1] + ' ' + n[2] + ' L160 96"/>' });
    h += '<circle class="hub" cx="160" cy="96" r="32"/><text class="hubt" x="160" y="101">REST</text>';
    N.forEach(function (n, i) {
      h += '<g class="nd" style="animation-delay:' + i * .15 + 's"><rect x="' + (n[1] - 34) + '" y="' + (n[2] - 15) + '" width="68" height="30" rx="10"/><text x="' + n[1] + '" y="' + (n[2] + 5) + '">' + n[0] + '</text></g>';
      h += '<circle class="pulse" r="4.5"><animateMotion dur="2.2s" begin="' + (i * .5) + 's" repeatCount="indefinite" path="M' + n[1] + ' ' + n[2] + ' L160 96 L' + n[1] + ' ' + n[2] + '"/></circle>';
    });
    return h + '<text class="sm" x="160" y="186">Components talking through one API</text></svg>';
  };
  VIZ.stack = function (ch) { return '<div class="stk">' + ch.chips.map(function (c, i) { return '<span class="chip pop" style="--i:' + i + ';--c:' + PAL[i % 6] + '">' + c + '</span>' }).join("") + '</div>' };
  VIZ.requests = function () {
    var lanes = "";
    for (var l = 0; l < 3; l++) { lanes += '<div class="lane">'; for (var k = 0; k < 4; k++)lanes += '<span class="dot' + (k ? " x" : "") + '" style="--d:' + (-(k * .7 + l * .25)).toFixed(2) + 's;--t:' + (2.4 + l * .3) + 's"></span>'; lanes += '</div>' }
    return '<div class="req"><div class="row"><div class="end">Browser</div><div class="lanes">' + lanes + '</div><div class="end">API</div></div><div class="meter"><span>Network chatter</span><b><i></i></b></div><div class="seg"><button data-m="before">Before</button><button data-m="after">After</button></div></div>';
  };
  INIT.requests = function (st) {
    var box = st.querySelector(".req");
    function set(m) { box.classList.toggle("opt", m === "after");[].forEach.call(st.querySelectorAll("[data-m]"), function (b) { b.classList.toggle("on", b.dataset.m === m) }) }
    [].forEach.call(st.querySelectorAll("[data-m]"), function (b) { b.onclick = function () { clearWT(); set(b.dataset.m) } });
    set("before"); later(function () { set("after") }, 2400);
  };
  VIZ.jwt = function () { return '<div class="jwt"><div class="actor c">Client</div><div class="actor s">Server</div><span class="tk a"></span><ol class="log"></ol><button class="replay">Replay</button></div>' };
  INIT.jwt = function (st) {
    var tk = st.querySelector(".tk"), log = st.querySelector(".log");
    var S = [[1, "access token", "Client → Server: request with access token", "a"], [0, "401 expired", "Server → Client: access token expired", "e"], [1, "refresh token", "Client → Server: send the refresh token", "r"], [0, "new access token", "Server → Client: new access token issued", "a"], [1, "access token", "Client → Server: retry the original request", "a"], [0, "200 OK", "Server → Client: success", "ok"]];
    function run() {
      clearWT(); log.innerHTML = ""; tk.className = "tk a"; tk.textContent = ""; tk.style.left = "19%";
      S.forEach(function (s, i) {
        later(function () {
          tk.className = "tk " + s[3]; tk.textContent = s[1]; tk.style.left = s[0] ? "46%" : "19%";
          var li = document.createElement("li"); li.textContent = s[2]; log.appendChild(li);
        }, 500 + i * 1000)
      });
    }
    st.querySelector(".replay").onclick = run; run();
  };
  VIZ.builder = function () { return '<div class="bld"><div class="phases"><span class="ph">Conception</span><span class="ph">Design</span><span class="ph">Implementation</span></div><div class="pal"><button data-b="h">Heading</button><button data-b="t">Text</button><button data-b="b">Button</button><button data-b="g">Table</button><button data-b="c">Chart</button><button data-b="x">Clear</button></div><div class="cvs"><em>Click a block to add it. No code.</em></div></div>' };
  INIT.builder = function (st, col) {
    var cvs = st.querySelector(".cvs"), ph = st.querySelectorAll(".ph");
    var HTML = { h: '<div class="blk h"></div>', t: '<div class="blk t"></div>', b: '<div class="blk b"></div>', g: '<div class="blk g"></div>', c: '<div class="blk c"><i style="height:45%"></i><i style="height:80%"></i><i style="height:60%"></i><i style="height:100%"></i></div>' };
    function add(k) {
      if (k === "x") { cvs.innerHTML = "<em>Click a block to add it. No code.</em>"; return }
      var em = cvs.querySelector("em"); if (em) cvs.removeChild(em);
      var d = document.createElement("div"); d.innerHTML = HTML[k]; cvs.appendChild(d.firstChild); cvs.scrollTop = 9999;
    }
    function phase(i) { [].forEach.call(ph, function (p, k) { p.classList.toggle("on", k === i) }) }
    [].forEach.call(st.querySelectorAll("[data-b]"), function (b) { b.onclick = function () { clearWT(); add(b.dataset.b) } });
    phase(0); later(function () { phase(1); add("h") }, 900); later(function () { add("g") }, 1700); later(function () { phase(2); add("b") }, 2500);
  };

  /* ---------- showroom: spin the platform, open a project ---------- */
  function esc(x) { return String(x == null ? "" : x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") }
  var showEl = document.createElement("div"); showEl.id = "show"; showEl.hidden = true;
  showEl.innerHTML = '<button class="sp" data-s="-1" aria-label="Previous project">◀</button><div class="sinfo"><small class="scnt"></small><strong class="snm"></strong><span class="stg"></span></div><button class="sp" data-s="1" aria-label="Next project">▶</button><div class="sbtn"><button class="view">View details</button><button class="exit">Exit</button></div><span class="shint">Drag the platform, tap a pedestal, or use ◀ ▶</span>';
  document.querySelector("main").appendChild(showEl);
  var projEl = document.createElement("section"); projEl.className = "stop wide proj";
  projEl.innerHTML = '<button class="x" aria-label="Back to the platform">✕</button><div class="pbody"></div>';
  document.querySelector("main").appendChild(projEl);
  var sCnt = showEl.querySelector(".scnt"), sNm = showEl.querySelector(".snm"), sTg = showEl.querySelector(".stg"), pBody = projEl.querySelector(".pbody");
  var PN = PROJECTS.length, PSTEP = TAU / PN, selP = 0, shownP = -1, hallOn = false, detail = false, turn = 0, turnT = 0, turnV = 0, idle = 0, flipT = 1, vo = 0, pulseT = 1, hx = 0, hy = 0, hxs = 0, hys = 0, hallDoor = 0, hallOpened = false, room = 0, wasInside = false, wallsHidden = false, hcam = new T.Vector3(), hcT = new T.Color();
  function nearestSel(tt) { var i = Math.round(-tt / PSTEP); return ((i % PN) + PN) % PN }
  function snapTo(i) { selP = i; turnT += wrap(-i * PSTEP - turnT) }
  function stepHall(d) { if (SOON) return; snapTo((selP + d + PN) % PN); if (detail) renderProj() }
  function enterHall() {
    hallOn = true; showEl.hidden = false; document.body.classList.add("hall");
    turnV = 0; pulseT = 0; turn = hallTurn.rotation.y; turnT = turn + wrap(-selP * PSTEP - turn) + (calm ? 0 : TAU); if (calm) turn = turnT;
    return showEl;
  }
  function exitHall() { hallOn = false; closeDetail(); showEl.hidden = true; document.body.classList.remove("hall"); idle = hallTurn.rotation.y }
  function openDetail() { if (SOON || !hallOn || detail) return; detail = true; renderProj(); projEl.classList.add("on"); showEl.hidden = true; var x = projEl.querySelector(".x"); if (x && x.focus) x.focus({ preventScroll: true }) }
  function closeDetail() { if (!detail) return; detail = false; projEl.classList.remove("on"); if (hallOn) showEl.hidden = false; if (document.activeElement && document.activeElement.blur) document.activeElement.blur() }
  function renderProj() {
    var p = PROJECTS[selP]; projEl.style.setProperty("--c", p.color);
    var n = 0, sec = function (h, t) { return t ? '<div class="sec" style="--i:' + (++n) + '"><h4>' + h + '</h4><p>' + esc(t) + '</p></div>' : "" };
    var h = (p.dummy ? '<span class="smp">Sample content · replace me</span>' : "") + '<h2>' + esc(p.name) + '</h2><p class="tg">' + esc(p.tagline) + '</p>'
      + '<div class="meta"><span>' + esc(p.role) + '</span><span>' + esc(p.period) + '</span></div>'
      + '<div class="shot">' + (p.image ? '<img alt="' + esc(p.name) + ' screenshot" src="' + esc(p.image) + '">' : '<b>Screenshot goes here</b>') + '</div>';
    if (p.highlights && p.highlights.length) h += '<div class="hls">' + p.highlights.map(function (x) { return '<div><b>' + esc(x.v) + '</b><span>' + esc(x.k) + '</span></div>' }).join("") + '</div>';
    h += sec("The problem", p.problem) + sec("What I built", p.built) + sec("The hard part", p.challenge) + sec("The result", p.result);
    if (p.stack && p.stack.length) h += '<div class="sec" style="--i:' + (++n) + '"><h4>Built with</h4><div class="chips">' + p.stack.map(function (x) { return '<span class="chip">' + esc(x) + '</span>' }).join("") + '</div></div>';
    if (p.links && p.links.length) h += '<div class="plinks">' + p.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>' }).join("") + '</div>';
    if (PN > 1) h += '<div class="pnav"><button data-s="-1">◀ Previous project</button><button data-s="1">Next project ▶</button></div>';
    pBody.innerHTML = h; projEl.scrollTop = 0;
    [].forEach.call(pBody.querySelectorAll("[data-s]"), function (b) { b.onclick = function () { stepHall(+b.dataset.s) } });
  }
  [].forEach.call(showEl.querySelectorAll("[data-s]"), function (b) { b.onclick = function () { stepHall(+b.dataset.s) } });
  showEl.querySelector(".view").onclick = openDetail; showEl.querySelector(".exit").onclick = function () { leaveHall() };
  projEl.querySelector(".x").onclick = closeDetail;
  if (SOON)[].forEach.call(showEl.querySelectorAll(".sp,.sinfo,.view,.shint"), function (el) { el.style.display = "none" });   // only Exit stays
  function pickPed(e) {
    if (SOON) return false;
    rv.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); ray.setFromCamera(rv, cam);
    var hs = ray.intersectObjects(hallTurn.children, true);
    for (var i = 0; i < hs.length; i++) { var o = hs[i].object; while (o && o.userData.pi === undefined) o = o.parent; if (o) { snapTo(o.userData.pi); return true } }
    return false;
  }

  var tabs = STOPS.map(function (n, i) { var b = document.createElement("button"); b.textContent = n; b.onclick = function () { go(i) }; nav.appendChild(b); return b });
  document.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { go(+b.dataset.go) } });
  var lines = ["As a software developer with 5 years of experience, I see everything as a challenge, but nothing is impossible.", "I believe in the power of clean, robust , and user-centric design to create any architecture that not only functions flawlessly but also provides exceptional user experiences",
    "I'm always ready to take on new challenges", "Walk on. My garden is just ahead! See Yaa"], line = 0;
  document.getElementById("more").onclick = function () { document.getElementById("say").textContent = lines[line]; line = lines.length - 1 > line ? line + 1 : 0; };

  /* ---------- state ---------- */
  var yaw = 0, yawT = 0, pitch = PITCH, pitchT = PITCH, spin = 0, drag = null, cv = R.domElement;
  var keys = {}, pad = { f: 0, b: 0, l: 0, r: 0 }, v = new T.Vector3(), v2 = new T.Vector3(), hv = [0, 1, 2, 3, 4, 5, 6].map(function () { return new T.Vector3() });
  function hw(i, x, y, z) { hv[i].set(x, y, z); hallG.localToWorld(hv[i]); return hv[i] }
  var reading = null, target = null, lastT = null, glow = 0, burst = 0, fb = 0, fyaw0 = 0, yaw0 = 0, seenN = 0, shownT = undefined, zone = -1, moved = false;
  var fx = P.x, fz = P.z, gateOpen = 0, W = innerWidth, H = innerHeight;
  var gateX = gate.position.x, gateZ = gate.position.z;

  function resetView() { yawT = Math.round(yawT / TAU) * TAU; pitchT = PITCH }
  function go(i) {
    closeThing(); var d = HOME[i]; P.x = X(d); P.z = -d; P.vx = P.vz = 0; P.face = Math.PI; resetView();
    if (calm) { fx = P.x; fz = P.z }
  }
  function openThing(o) {
    if (reading || !o) return;
    reading = o; document.body.classList.add("reading");
    var c = o.hall ? enterHall(o) : o.work ? showWork(o) : cards[o.card]; c.classList.add("on");
    if (o.card === 2) { skillEl.textContent = o.name; noteEl.textContent = "Skill " + (o.skill + 1) + " of " + names.length + ". Walk on to meet the next tree." }
    if (o.card >= 3 && !o.work && !o.hall) [].forEach.call(c.querySelectorAll(".tl li,.ct li"), function (li, i) { li.classList.toggle("hl", i === o.hl); li.classList.toggle("dim", o.card < 5 && i !== o.hl) });
    fyaw0 = Math.atan2(P.x - o.x, P.z - o.z) + .55; yaw0 = yaw; burst = 1;
    P.face = Math.atan2(o.x - P.x, o.z - P.z);
    var x = c.querySelector(".x"); if (x) x.focus({ preventScroll: true });
    if (!o.seen) {
      o.seen = true; o.ind.material = indSeen; seenN++; hud.textContent = seenN;
      if (seenN === things.length) { toast.textContent = "You've explored everything. Thanks for visiting!"; toast.classList.add("on"); setTimeout(function () { toast.classList.remove("on") }, 5000) }
    }
  }
  function closeThing() {
    if (!reading) return;
    (reading.hall ? showEl : reading.work ? workEl : cards[reading.card]).classList.remove("on"); clearWT(); if (reading.hall) exitHall(); reading = null; document.body.classList.remove("reading");
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  /* leave the gallery: put the player back outside the front door */
  function leaveHall() {
    closeThing(); hw(6, 0, 0, ZD + 5); P.x = hv[6].x; P.z = hv[6].z; P.vx = P.vz = 0; P.face = hallG.rotation.y;
    keys.ArrowDown = keys.KeyS = 0; pad.b = 0;   // a held key must not walk you straight back in
    if (calm) { fx = P.x; fz = P.z }
  }
  function act() { if (reading && reading.hall) { if (detail) closeDetail(); else openDetail(); return } if (reading) closeThing(); else if (target) openThing(target) }
  actEl.onclick = act;

  /* ---------- input: keys, on-screen pad, drag to look ---------- */
  function noteMove() { if (!moved) { moved = true; document.documentElement.classList.add("moved") } }
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (reading && reading.work && (e.code === "ArrowRight" || e.code === "ArrowLeft")) { e.preventDefault(); stepWork(e.code === "ArrowRight" ? 1 : -1); return }
    if (reading && reading.hall && /^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code)) { e.preventDefault(); stepHall(/Right|KeyD/.test(e.code) ? 1 : -1); return }
    if (/^(ArrowDown|KeyS)$/.test(e.code) && (wasInside || (e.repeat && !keys[e.code]))) { e.preventDefault(); if (!e.repeat) leaveHall(); return }
    var onBtn = e.target && (e.target.tagName === "BUTTON" || e.target.tagName === "A");
    if (/^(Arrow|Key[WASDQE]|Shift)/.test(e.code)) { keys[e.code] = 1; if (e.code.indexOf("Arrow") === 0) e.preventDefault(); noteMove() }
    else if (e.code === "KeyF" || ((e.code === "Enter" || e.code === "Space") && !onBtn)) { e.preventDefault(); if (!e.repeat) act() }
    else if (e.code === "Escape") { if (detail) closeDetail(); else closeThing() }
    else if (e.code === "KeyR") resetView();
  });
  addEventListener("keyup", function (e) { keys[e.code] = 0 });
  addEventListener("blur", function () { keys = {}; pad.f = pad.b = pad.l = pad.r = 0; spin = 0 });
  document.querySelectorAll("[data-mv]").forEach(function (b) {
    var k = b.dataset.mv;
    b.onpointerdown = function (e) { if (k === "b" && wasInside) { e.preventDefault(); leaveHall(); return } pad[k] = 1; noteMove(); try { b.setPointerCapture(e.pointerId) } catch (_) { } e.preventDefault() };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = function () { pad[k] = 0 };
    b.oncontextmenu = function () { return false };
  });
  document.querySelectorAll("[data-look]").forEach(function (b) {
    var s = +b.dataset.look;
    if (!s) { b.onclick = resetView; return }
    b.onpointerdown = function (e) { spin = s; e.preventDefault() };
    b.onpointerup = b.onpointerleave = b.onpointercancel = function () { spin = 0 };
    b.onclick = function (e) { if (e.detail === 0) yawT += s * .4 };
  });
  cv.addEventListener("pointerdown", function (e) {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 };
    try { cv.setPointerCapture(e.pointerId) } catch (_) { }
    cv.style.cursor = "grabbing";
  });
  function endDrag(e) {
    if (drag && e.pointerId === drag.id) {
      if (reading && reading.hall) { if (e.type === "pointerup" && !detail) { if (drag.d < 6) pickPed(e); else { turnT += clamp(drag.v || 0, -30, 30) * .06; snapTo(nearestSel(turnT)) } } }
      else if (reading && e.type === "pointerup" && drag.d < 6 && !(reading.work && pickOrb(e))) closeThing();   // tap the scene to go back
      drag = null; cv.style.cursor = "";
    }
  }
  cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
  addEventListener("pointermove", function (e) {
    hx = e.clientX / W * 2 - 1; hy = e.clientY / H * 2 - 1;
    if (drag && e.pointerId === drag.id) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.d += Math.abs(dx) + Math.abs(dy);
      if (reading && reading.hall) { if (!detail) { turnT += dx * .012; drag.v = dx } }
      else { yawT -= dx * .006; pitchT = clamp(pitchT + dy * .004, .02, 1.25) }
      drag.x = e.clientX; drag.y = e.clientY;
    }
  });
  function resize() { W = innerWidth; H = innerHeight; R.setSize(W, H); cam.aspect = W / H; cam.fov = W > 760 ? 55 : 72; cam.updateProjectionMatrix() }
  addEventListener("resize", resize); resize();

  /* ---------- main loop ---------- */
  var last = 0;
  function frame(ms) {
    var t = ms / 1000, dt = Math.min(Math.max(t - last, 0), .05); last = t;
    var sm = function (rate) { return calm ? 1 : 1 - Math.exp(-dt * rate) };

    /* are we inside the gallery? then the view becomes a fixed "whole room" view and the roof lifts off */
    hv[5].set(P.x, 0, P.z); hallG.worldToLocal(hv[5]);
    var inside = Math.hypot(hv[5].x, hv[5].z) < HR + .25;
    if (wasInside && !inside) yawT = yaw + wrap(hallG.rotation.y + Math.PI - yaw);   // turn to face the road when you walk out
    wasInside = inside;
    if (inside && !reading) yawT = yaw + wrap(hallG.rotation.y - yaw);              // up = deeper into the room
    room += ((inside ? 1 : 0) - room) * sm(1.05);
    hv[6].set(0, 0, STZ); hallG.localToWorld(hv[6]);
    var dS = Math.hypot(P.x - hv[6].x, P.z - hv[6].z);
    wake += ((room > .5 ? clamp((18 - dS) / 11, 0, 1) : 0) - wake) * sm(1.8);

    /* look */
    yawT += ((spin || 0) * 2 + (keys.KeyQ ? 1 : 0) * 2 - (keys.KeyE ? 1 : 0) * 2) * dt;
    yaw += (yawT - yaw) * sm(14); pitch += (pitchT - pitch) * sm(14);

    /* walk (relative to the camera, so "up" is always away from you) */
    var ix = ((keys.KeyD || keys.ArrowRight || pad.r) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft || pad.l) ? 1 : 0);
    var iz = ((keys.KeyW || keys.ArrowUp || pad.f) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown || pad.b) ? 1 : 0);
    var tvx = 0, tvz = 0, sp = (keys.ShiftLeft || keys.ShiftRight) ? 13 : 8;
    if ((ix || iz) && !reading) {
      var l = Math.hypot(ix, iz), sy = Math.sin(yaw), cy = Math.cos(yaw); ix /= l; iz /= l;
      tvx = (-sy * iz + cy * ix) * sp; tvz = (-cy * iz - sy * ix) * sp;
    }
    P.vx += (tvx - P.vx) * sm(12); P.vz += (tvz - P.vz) * sm(12);
    P.x += P.vx * dt; P.z += P.vz * dt;
    for (var ci = 0; ci < colliders.length; ci++)push(colliders[ci][0], colliders[ci][1], colliders[ci][2]);
    for (var si = 0; si < spots.length; si++) { var sp2 = spots[si]; if (Math.abs(P.x - sp2[0]) < 2 && Math.abs(P.z - sp2[1]) < 2) push(sp2[0], sp2[1], .35) }
    P.z = clamp(P.z, -(END - 8), 8); var rx = X(-P.z); P.x = rx + clamp(P.x - rx, -45, 45);
    var spd = Math.hypot(P.vx, P.vz);
    if (spd > .6) P.face += wrap(Math.atan2(P.vx, P.vz) - P.face) * sm(12);
    else if (reading) P.face += wrap(Math.atan2(reading.x - P.x, reading.z - P.z) - P.face) * sm(8);
    P.phase += spd * dt * 1.5; P.cheer += ((reading && fb > .4 ? 1 : 0) - P.cheer) * sm(10);
    var mg = Math.min(spd / 8, 1.6), sw = Math.sin(P.phase);
    hero.position.set(P.x, 0, P.z); hero.rotation.y = P.face;
    P.bu += (((reading && reading.hall) ? 1 : 0) - P.bu) * sm(1.8);
    hero.visible = P.bu < .97; hero.scale.set(1 - P.bu * .9, 1 + P.bu * 1.2, 1 - P.bu * .9);
    heroBeam.visible = P.bu > .02 && P.bu < .98; heroBeam.position.set(P.x, 7, P.z); heroBeam.material.opacity = Math.sin(P.bu * Math.PI) * .75; heroBeam.scale.set(1 + P.bu * .4, 1, 1 + P.bu * .4);
    pl.g.position.y = Math.abs(sw) * .1 * mg;
    pl.legs[0].rotation.x = sw * .8 * mg; pl.legs[1].rotation.x = -sw * .8 * mg;
    var wv = Math.sin(t * 8) * .25;
    pl.arms[0].rotation.x = -sw * .7 * mg * (1 - P.cheer); pl.arms[1].rotation.x = sw * .7 * mg * (1 - P.cheer);
    pl.arms[0].rotation.z = -P.cheer * (2.5 + wv); pl.arms[1].rotation.z = P.cheer * (2.5 - wv);

    /* what is in reach? the nearest one (by how deep inside its range you are) wins */
    var best = null, bs = 9;
    things.forEach(function (o) {
      o.d = Math.hypot(P.x - o.x, P.z - o.z); var sc = o.d / o.r * (o === target ? .85 : 1);
      if (o.d < o.r && sc < bs) { bs = sc; best = o }
    });
    target = reading || best;
    if (target) lastT = target;
    if (target !== shownT) { shownT = target; if (target) { actV.textContent = target.verb; actN.textContent = target.name } }
    actEl.hidden = !target || !!reading;

    /* indicators bob above anything interactive that is close */
    things.forEach(function (o) {
      var goal = o.d < o.r * o.nm ? (o === target ? 1.3 : .75) : 0;
      o.s += (goal - o.s) * sm(8);
      o.ind.visible = o.s > .02;
      if (o.ind.visible) {
        var k = o.s * (calm ? 1 : 1 + .08 * Math.sin(t * 5 + o.ph));
        o.ind.scale.set(k, k * 1.5, k); o.ind.rotation.y = calm ? 0 : t * 2 + o.ph;
        o.ind.position.y = o.iy + (calm ? 0 : Math.sin(t * 3 + o.ph) * .22);
      }
      var hk = o === target && !o.hall ? o.hs + (calm ? 0 : .02 * Math.sin(t * 5)) : 1;
      o.g.scale.lerp(v.set(hk, hk, hk), sm(10));
    });

    /* ground rings, sparkles */
    glow += ((target ? 1 : 0) - glow) * sm(9); burst = Math.max(0, burst - dt * 1.1);
    var vt = lastT;
    ringA.visible = ringB.visible = sparks.visible = !!vt && glow > .01;
    if (vt && glow > .01) {
      var rr = vt.ringR, pu = calm ? 0 : Math.sin(t * 4) * .04, ex = calm ? 0 : (t * .8) % 1;
      ringA.position.set(vt.x, vt.ry || .13, vt.z); ringA.scale.setScalar(rr * (1 + pu)); ringA.material.opacity = .85 * glow;
      ringB.position.set(vt.x, (vt.ry || .13) + .01, vt.z); ringB.scale.setScalar(rr * (1 + ex * .55)); ringB.material.opacity = .5 * glow * (1 - ex);
      for (var pi = 0; pi < SP; pi++) {
        var ph = pi * .37, life = ((t * .5 + ph) % 1), an = ph * 6.283 + t * .9, rad = rr * (.55 + .45 * Math.sin(ph * 10)) * (1 + burst * 1.6);
        spPos[pi * 3] = vt.x + Math.cos(an) * rad; spPos[pi * 3 + 1] = (vt.ry || .13) + .2 + life * vt.fh * (1 + burst); spPos[pi * 3 + 2] = vt.z + Math.sin(an) * rad;
      }
      spGeo.attributes.position.needsUpdate = true; sparks.material.opacity = .95 * glow; sparks.material.size = .32 + burst * .3;
    }

    /* world life */
    var nearPlaza = Math.abs(-P.z - POST) < 45 && !calm; fwPts.visible = nearPlaza; if (nearPlaza) fireworks(t);
    if (!calm) {
      anim.forEach(function (fn) { fn(t) });
      trees.forEach(function (c) { c.rotation.y = Math.sin(t + c.id) * .15 });
      npc.arms[1].rotation.z = 2.5 + Math.sin(t * 5) * .3;
      for (var q = 0; q < FF; q++) { var b = ffBase[q], w = b[3]; ffPos[q * 3] = b[0] + Math.sin(t * .6 + w) * .9; ffPos[q * 3 + 1] = b[1] + Math.sin(t * 1.1 + w) * .4; ffPos[q * 3 + 2] = b[2] + Math.cos(t * .5 + w) * .9 }
      ffGeo.attributes.position.needsUpdate = true;
    } else { for (var q2 = 0; q2 < FF; q2++) { ffPos[q2 * 3] = ffBase[q2][0]; ffPos[q2 * 3 + 1] = ffBase[q2][1]; ffPos[q2 * 3 + 2] = ffBase[q2][2] } ffGeo.attributes.position.needsUpdate = true; npc.arms[1].rotation.z = 2.5 }
    var nd = Math.hypot(P.x - npcG.position.x, P.z - npcG.position.z);
    if (nd < 12) npc.g.rotation.y += wrap(Math.atan2(P.x - npcG.position.x, P.z - npcG.position.z) - npc.g.rotation.y) * sm(5);
    var gd = Math.hypot(P.x - gateX, P.z - gateZ);
    gateOpen += ((gd < 16 ? 1 : 0) - gateOpen) * sm(3);
    doors.forEach(function (d) { d.h.rotation.y = d.s * gateOpen * 1.8 });

    /* nav tab follows where you are */
    var dd = -P.z, zn = 0; ZONE.forEach(function (z, i) { if (Math.abs(dd - z) < Math.abs(dd - ZONE[zn])) zn = i });
    if (zn !== zone) { zone = zn; tabs.forEach(function (b, i) { b.setAttribute("aria-current", i === zn) }) }

    /* contribution orbs circling the open office */
    orbSets.forEach(function (os) {
      var on = reading === os.o; os.k += ((on ? 1 : 0) - os.k) * sm(5); os.g.visible = os.k > .02;
      if (!os.g.visible) return;
      var n = os.orbs.length;
      os.orbs.forEach(function (og, i) {
        var a = i / n * TAU + (calm ? 0 : t * .3), rad = os.R * (.25 + .75 * os.k);
        og.position.set(Math.cos(a) * rad, os.y0 + (i % 2) * 1.3 + (calm ? 0 : Math.sin(t * 1.4 + i) * .35), Math.sin(a) * rad);
        var want = os.k * (i === chap ? 1.7 : 1); og.userData.s += (want - og.userData.s) * sm(10); og.scale.setScalar(Math.max(.01, og.userData.s));
        os.meshes[i].material = i === chap ? orbGold : os.mat; os.meshes[i].rotation.y = t * 1.5;
      });
    });

    /* gallery: wake-up as you approach, spring platform, glass cases (everything here runs a little slower) */
    var sh = function (r) { return sm(r * .5) };
    var engaged = !!target && !!target.hall;
    if (SOON) hallTurn.rotation.y = 0;
    else if (hallOn) {
      if (drag && reading && reading.hall && !detail) selP = nearestSel(turnT);
      if (calm) { turn = turnT; turnV = 0 } else { turnV += ((turnT - turn) * 22 - turnV * 5) * dt; turn += turnV * dt }
      hallTurn.rotation.y = turn;
    } else { if (!calm) idle += dt * (.22 + wake * 1.1 + (engaged ? .9 : 0)); hallTurn.rotation.y = idle }
    if (!SOON && selP !== shownP) {
      shownP = selP; flipT = calm ? 1 : 0; pulseT = 0; sCnt.textContent = (selP + 1) + " / " + PN; sNm.textContent = PROJECTS[selP].name; sTg.textContent = PROJECTS[selP].tagline;
      if (calm) { hallScreenMat.map = projTex[selP]; hallScreenMat.needsUpdate = true }
    }
    if (flipT < 1) {
      var fp0 = flipT; flipT = Math.min(1, flipT + dt / .8);
      if (fp0 < .5 && flipT >= .5) { hallScreenMat.map = projTex[shownP]; hallScreenMat.needsUpdate = true }
      hallScreen.scale.x = Math.max(.001, Math.abs(Math.cos(flipT * Math.PI)));
    }
    hcT.set(PROJECTS[selP].color); var cl = sh(5); hallGlow.color.lerp(hcT, cl); hallBeam.material.color.lerp(hcT, cl); hallMark.material.color.lerp(hcT, cl);
    hallGlow.opacity = .35 + .3 * wake + (engaged ? .15 : 0);
    if (pulseT < 1 && !calm) { pulseT = Math.min(1, pulseT + dt / 1.8); hallPulse.visible = true; hallPulse.scale.setScalar(1 + pulseT * 4.8); hallPulse.material.opacity = (1 - pulseT) * .75; hallPulse.material.color.copy(hallGlow.color) } else hallPulse.visible = false;
    hallPeds.forEach(function (pd, i) {
      var sel = hallOn && i === selP, up = !hallOn && engaged, k = sel ? 1.12 : (up ? 1 : (hallOn ? .8 : .9 + .1 * wake));
      pd.g.scale.lerp(v.set(k, k, k), sh(8)); pd.g.position.y += ((sel ? 1 : (up ? .9 : .62 + .12 * wake)) - pd.g.position.y) * sh(7);
      pd.dome.position.y += ((sel ? 3.9 : (up ? 2.6 : .92)) - pd.dome.position.y) * sh(5); pd.glass.opacity += ((sel ? 0 : (up ? .07 : .18)) - pd.glass.opacity) * sh(5);
      pd.plate.visible = hallOn ? sel : (up || wake > .6);
      pd.m.rotation.y = calm ? 0 : ((sel || up) ? Math.sin(t * .56 + i) * .6 : 0);
    });
    hv[4].set(0, 0, ZD); hallG.localToWorld(hv[4]);
    if (Math.hypot(P.x - hv[4].x, P.z - hv[4].z) < 12 || inside) hallOpened = true;   // once opened, the doors stay open
    hallDoor += ((hallOpened ? 1 : 0) - hallDoor) * sm(1.5);
    hallDoors.forEach(function (d) { d.h.rotation.y = -d.s * hallDoor * 1.6 });
    vo += ((detail ? 1 : 0) - vo) * sh(8); hxs += (hx - hxs) * sh(4); hys += (hy - hys) * sh(4);

    /* camera: follow, or glide in close on the thing you opened */
    fx += (P.x - fx) * sm(7); fz += (P.z - fz) * sm(7);
    var fbr = (lastT && lastT.hall) ? .42 : 1.4; fb += clamp((reading ? 1 : 0) - fb, -dt * fbr, dt * fbr); if (calm) fb = reading ? 1 : 0;
    var e = fb * fb * (3 - 2 * fb), rc = ORBIT * Math.cos(pitch);
    v.set(fx + Math.sin(yaw) * rc, Math.max(.8, 1.6 + ORBIT * Math.sin(pitch)), fz + Math.cos(yaw) * rc);
    v2.set(fx, 1.6, fz);
    if (room > .002) {
      var q = room * room * (3 - 2 * room), ic = hw(0, clamp(hv[5].x * .5, -4, 4), 2.7, Math.min(hv[5].z + 7.5, ZD - 1.3)), il = hw(1, clamp(hv[5].x * .35, -3, 3), 2.7, STZ + 1);
      v.set(v.x + (ic.x - v.x) * q, v.y + (ic.y - v.y) * q, v.z + (ic.z - v.z) * q); v2.set(v2.x + (il.x - v2.x) * q, v2.y + (il.y - v2.y) * q, v2.z + (il.z - v2.z) * q);
    }
    if (e > 0 && lastT) {
      var o = lastT, cx, cyy, cz, lx = o.x, ly = o.fy, lz = o.z;
      if (o.hall) {
        var par = drag ? 0 : 1, cp = hw(2, hxs * .6 * par, 3.9 - hys * .2 * par, STZ + 11.2), lp = hw(3, 0, 3.9, STZ);
        cx = cp.x; cyy = cp.y; cz = cp.z; lx = lp.x; ly = lp.y; lz = lp.z;
      } else {
        var fy = fyaw0 + (yaw - yaw0), fp = clamp(.2 + (pitch - PITCH) * .8, .05, .9), fr = o.fd * Math.cos(fp);
        cx = o.x + Math.sin(fy) * fr; cyy = Math.max(.8, o.fy + o.fd * Math.sin(fp)); cz = o.z + Math.cos(fy) * fr;
      }
      v.set(v.x + (cx - v.x) * e, v.y + (cyy - v.y) * e, v.z + (cz - v.z) * e);
      v2.set(v2.x + (lx - v2.x) * e, v2.y + (ly - v2.y) * e, v2.z + (lz - v2.z) * e);
    }
    cam.position.copy(v); cam.lookAt(v2);
    var se = (lastT && lastT.hall) ? e * vo : e;
    cam.setViewOffset(W, H, W > 760 ? -W * .14 * se : 0, W > 760 ? 0 : H * .16 * se, W, H);   // slide the scene clear of the detail card
    hallG.worldToLocal(hcam.copy(cam.position));
    var wallsOff = !inside && Math.hypot(hcam.x, hcam.z) < HR + 3;   // walking out: the camera is still in the doorway, so the wall and doors stay hidden
    if (wallsOff !== wallsHidden) { wallsHidden = wallsOff; wallPieces.forEach(function (w) { w.visible = !wallsOff }) }
    R.render(scene, cam);
    requestAnimationFrame(frame);
  }
  function push(cx, cz, r) {
    var dx = P.x - cx, dz = P.z - cz, m = r + .45;
    if (dx > m || dx < -m || dz > m || dz < -m) return;
    var d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { P.x = cx + dx / d * m; P.z = cz + dz / d * m }
  }
  requestAnimationFrame(frame);
})();