/* Hero wave grid (Three.js r128). Does nothing if Three.js or WebGL is unavailable. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero || !window.THREE) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (e) { return; }

  var canvas = renderer.domElement;
  canvas.className = "hero-canvas";
  canvas.setAttribute("aria-hidden", "true");
  hero.insertBefore(canvas, hero.firstChild);
  hero.classList.add("has-3d");
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 7, 14);
  camera.lookAt(0, 0, -2);

  var COLS = 64, ROWS = 40, W = 40, D = 26;
  var count = COLS * ROWS;
  var positions = new Float32Array(count * 3);
  var colors = new Float32Array(count * 3);
  var index = [];
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var n = r * COLS + c;
      positions[n * 3] = (c / (COLS - 1) - 0.5) * W;
      positions[n * 3 + 2] = (r / (ROWS - 1) - 0.5) * D;
      if (c < COLS - 1) index.push(n, n + 1);
      if (r < ROWS - 1) index.push(n, n + COLS);
    }
  }
  var geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(index);
  scene.add(new THREE.LineSegments(geometry,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6 })));

  var base = new THREE.Color("#c3cad3");   // quiet grid
  var peak = new THREE.Color("#d64526");   // --accent
  var trough = new THREE.Color("#1f7a6c"); // --accent2
  var tmp = new THREE.Color();

  var mouse = new THREE.Vector2(), target = new THREE.Vector3(), cursor = new THREE.Vector3();
  var strength = 0, wanted = 0;
  var ray = new THREE.Raycaster();
  var ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  hero.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    if (ray.ray.intersectPlane(ground, target)) wanted = 1;
  });
  hero.addEventListener("pointerleave", function () { wanted = 0; });

  function draw(t) {
    cursor.lerp(target, 0.08);
    strength += (wanted - strength) * 0.05;
    for (var n = 0; n < count; n++) {
      var x = positions[n * 3], z = positions[n * 3 + 2];
      var y = Math.sin(x * 0.35 + t * 0.9) * 0.45 + Math.cos(z * 0.5 + t * 0.6) * 0.45;
      var dx = x - cursor.x, dz = z - cursor.z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      y += strength * Math.exp(-dist * dist / 10) * Math.cos(dist * 1.8 - t * 4) * 1.4;
      positions[n * 3 + 1] = y;
      tmp.copy(base).lerp(y > 0 ? peak : trough, Math.min(Math.abs(y) / 1.4, 1));
      tmp.toArray(colors, n * 3);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    renderer.render(scene, camera);
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = true, frame = null;

  function loop(ms) {
    draw(ms / 1000);
    frame = requestAnimationFrame(loop);
  }
  function sync() {
    if (visible && !reduce && !frame) frame = requestAnimationFrame(loop);
    if (!visible && frame) { cancelAnimationFrame(frame); frame = null; }
  }
  function resize() {
    var w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw(performance.now() / 1000);
  }
  window.addEventListener("resize", resize);
  resize();

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sync();
    }).observe(hero);
  }
  sync();
})();
