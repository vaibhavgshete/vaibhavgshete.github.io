// Home page animation: 180 small blocks that rearrange into what I work on.
(function () {
  var canvas = document.getElementById("shapes"), ctx = canvas.getContext("2d"), btn = document.querySelector(".shape-btn");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var N = 180, W = 0, H = 0, t = 0, now = 0, mode = "pipeline", since = 0, timer, running = false, mouse = { x: -99, y: -99 };

  function each(n, fn) { var a = []; for (var i = 0; i < n; i++) a.push(fn(i)); return a; }
  // Spread n blocks evenly along lines [x1, y1, x2, y2]
  function along(n, lines) {
    var len = lines.map(function (l) { return Math.hypot(l[2] - l[0], l[3] - l[1]); }), total = len.reduce(function (a, b) { return a + b; });
    return each(n, function (i) {
      var d = (i + 0.5) / n * total, k = 0;
      while (d > len[k]) { d -= len[k]; k++; }
      var f = d / len[k], l = lines[k];
      return [l[0] + (l[2] - l[0]) * f, l[1] + (l[3] - l[1]) * f];
    });
  }
  function ring(n, x, y, r) { return each(n, function (i) { var a = i / n * 6.2832; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }); }

  // Each place is [x, y, accent?, extra, width, height], with x and y between about -1 and 1
  // Shapes with fewer than 180 places reuse some, so a few blocks sit on top of each other
  function fill(a) { return each(N, function (i) { return a[i % a.length]; }); }
  // A sound wave: 24 thin columns, loud in the middle of each "word"
  var wave = [];
  [2, 3, 5, 8, 5, 3, 6, 11, 15, 11, 7, 4, 8, 13, 16, 12, 7, 5, 9, 11, 7, 4, 3, 2].forEach(function (h, c) {
    for (var j = 0; j < h; j++) wave.push([(c - 11.5) * 0.083, (j - (h - 1) / 2) * 0.084, 0, c, 0.058, 0.058]);
  });
  wave = fill(wave);
  // Three stages with a tick in each, joined by lines
  var pipeline = []; [-0.82, 0, 0.82].forEach(function (x) {
    pipeline = pipeline.concat(ring(20, x, 0, 0.27), along(8, [[x - 0.11, 0.01, x - 0.03, 0.09], [x - 0.03, 0.09, x + 0.13, -0.09]]));
  });
  pipeline = pipeline.concat(along(6, [[-0.5, 0, -0.32, 0]]), along(6, [[0.32, 0, 0.5, 0]])).map(function (p) { return [p[0], p[1], 0, 0, 0.062, 0.062]; });
  pipeline = fill(pipeline);
  // A whale (80 blocks, one gap for the eye) carrying 10 containers of 4 ribs each
  var whale = [];
  [".................#.#", ".................###", "##############...##.", "##.################.", ".#################..", "..##############....", "....##########......"]
    .forEach(function (row, y) { row.split("").forEach(function (c, x) { if (c === "#") whale.push([(x - 9.5) * 0.1, 0.02 + y * 0.1, 0, 0, 0.09, 0.09]); }); });
  [4, 3, 2, 1].forEach(function (n, level) {
    for (var k = 0; k < n; k++) for (var i = 0; i < 4; i++) whale.push([-0.3 + (k - (n - 1) / 2) * 0.35 + (i - 1.5) * 0.08, 0.06 - level * 0.215, 1, 0, 0.068, 0.19]);
  });
  whale = fill(whale);
  // A full cluster: load balancer, 3 nodes with 4 containers each, a database and storage
  var cluster = [], pods = [], wires = [], LB = { x: 0, y: -0.83 }, stores = [{ x: -0.36, y: 0.72, name: "Database" }, { x: 0.36, y: 0.72, name: "Storage" }];
  for (var i = 0; i < 9; i++) cluster.push([(i - 4) * 0.066, LB.y, 1, -1, 0.058, 0.11]);
  [-0.69, 0, 0.69].forEach(function (x, n) {
    [[-0.145, -0.2], [0.145, -0.2], [-0.145, 0.1], [0.145, 0.1]].forEach(function (q) {
      var pod = { x: x + q[0], y: q[1], id: pods.length, node: n }; pods.push(pod);
      for (var i = 0; i < 4; i++) cluster.push([pod.x + (i - 1.5) * 0.053, pod.y, 1, pod.id, 0.045, 0.18]);
    });
  });
  stores.forEach(function (d) { for (var i = 0; i < 18; i++) cluster.push([d.x + (i % 6 - 2.5) * 0.066, d.y + (Math.floor(i / 6) - 1) * 0.078, 0, -1, 0.058, 0.058]); });
  cluster = fill(cluster);
  // Wires start and end at the edge of a box, so they never run through it
  function wire(a, b, delay) {
    var flat = a.y === b.y, top = a === LB ? 0.065 : 0.1, end = b.name ? 0.12 : 0.1;
    wires.push({ a: flat ? { x: a.x + 0.11, y: a.y } : { x: a === LB ? b.x * 0.3 : a.x, y: a.y + top }, b: flat ? { x: b.x - 0.11, y: b.y } : { x: b.name ? b.x + (a.x - b.x) * 0.25 : b.x, y: b.y - end }, delay: delay });
  }
  for (var n = 0; n < 3; n++) {
    var q = n * 4;
    wire(LB, pods[q], 0); wire(LB, pods[q + 1], 0);                                    // requests come in
    wire(pods[q], pods[q + 2], 0.33); wire(pods[q + 1], pods[q + 3], 0.33);            // containers talk inside a node
    wire(pods[q], pods[q + 1], 0.33); wire(pods[q + 2], pods[q + 3], 0.5);
    if (n < 2) { wire(pods[q + 1], pods[q + 4], 0.33); wire(pods[q + 3], pods[q + 6], 0.5); }   // and between nodes
    wire(pods[q + 2], stores[n < 2 ? 0 : 1], 0.66); wire(pods[q + 3], stores[n < 1 ? 0 : 1], 0.66);   // data is saved
  }

  // A neural network: 4 inputs, 6 in the middle, 3 possible answers. Each dot is 9 blocks
  var nodes = [], net = [];
  [4, 6, 3].forEach(function (n, layer) { for (var i = 0; i < n; i++) nodes.push({ x: (layer - 1) * 0.84, y: (i - (n - 1) / 2) * (layer === 1 ? 0.34 : 0.44), layer: layer, i: i }); });
  nodes.forEach(function (n, id) { ring(8, n.x, n.y, 0.075).concat([[n.x, n.y]]).forEach(function (p) { net.push([p[0], p[1], 0, id, 0.058, 0.058]); }); });
  net = fill(net);
  var links = []; nodes.forEach(function (a) { nodes.forEach(function (b) { if (b.layer === a.layer + 1) links.push([a, b]); }); });
  var ROUND = 2.9;                                          // seconds for one question to travel through the network
  function thinking() { var q = still ? ROUND * 0.9 : Math.max(0, t - since - 0.9); return { round: Math.floor(q / ROUND), at: q % ROUND }; }
  function fires(n, round) { return n.layer === 2 ? n.i === (round + 1) % 3 : (n.i * 5 + n.layer * 3 + round * 7) % 11 % 2 === 0; }   // which dots react this time
  function isOn(n) { var q = thinking(); return fires(n, q.round) && q.at > n.layer * 0.85 && q.at < ROUND - 0.25; }

  var shapes = [["CI/CD", "pipeline", pipeline], ["Containerization", "whale", whale], ["Cluster", "cluster", cluster],
    ["Neural Network", "net", net], ["Text-to-Speech", "wave", wave]];

  // Where a block should be right now: position, size, angle, and whether it is lit
  function target(p) {
    var g = { x: p[0], y: p[1], w: p[4] || 0.092, h: p[5] || 0.092, on: p[2] || 0 }, age = t - since;
    if (mode === "wave") { var beat = Math.sin(t * 3.4 - p[3] * 0.55); g.y *= still ? 1 : 0.87 + 0.13 * beat; g.on = beat > 0.55 ? 1 : 0; }   // the voice moves through
    if (mode === "pipeline") g.on = still || p[0] < age * 0.55 - 1.5 ? 1 : 0;                       // the run goes green from left to right
    if (mode === "whale" && !still) g.y += Math.sin(t * 1.5 + p[0] * 1.2) * 0.022;                  // floating on the water
    if (mode === "net") g.on = isOn(nodes[p[3]]) ? 1 : 0;
    if (mode === "cluster" && !still && p[3] >= 0 && age > 1.6) {                                   // one container stops, a new one takes its place
      var q = (age - 1.6) / 2.4, f = q % 1;
      if (p[3] === (Math.floor(q) * 5 + 6) % 12) { if (f < 0.55) g.on = 0; if (f > 0.25 && f < 0.55) g.w = g.h = 0; }
    }
    return g;
  }

  var blocks = each(N, function (i) { var p = pipeline[i]; return { x: p[0], y: p[1], vx: 0, vy: 0, slot: i, glow: 0, w: p[4], h: p[5] }; });

  function show(n) {
    now = n % shapes.length; mode = shapes[now][1]; since = t; extras = still ? 1 : 0;
    var places = shapes[now][2], free = places.map(function (p, i) { return i; });
    blocks.forEach(function (b) {                          // nearest free place, so blocks don't criss-cross
      var best = 0, bd = 99;
      free.forEach(function (s, k) { var q = Math.hypot(places[s][0] - b.x, places[s][1] - b.y); if (q < bd) { bd = q; best = k; } });
      b.slot = free.splice(best, 1)[0];
      if (still) { var g = target(places[b.slot]); b.x = g.x; b.y = g.y; b.w = g.w; b.h = g.h; b.glow = g.on; }
    });
    btn.firstElementChild.textContent = shapes[now][0];
    clearTimeout(timer);
    if (still) draw(); else timer = setTimeout(function () { show(now + 1); }, 6500);
  }

  var extras = 0;                                          // how visible the labels, lines and water are (0 to 1)

  function draw() {
    var css = getComputedStyle(document.documentElement), ink = css.getPropertyValue("--block"), accent = css.getPropertyValue("--block-accent"), text = css.getPropertyValue("--text");
    var s = Math.min(W * 0.44, H * 0.455), cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);
    if (mode === "net") {                                  // links between the dots, and the signals on them
      var q = thinking();
      links.forEach(function (l) {
        var a = l[0], b = l[1], live = fires(a, q.round) && fires(b, q.round), go = (q.at - a.layer * 0.85 - 0.15) / 0.7;
        ctx.strokeStyle = ink; ctx.globalAlpha = extras * 0.35; ctx.lineWidth = Math.max(1, s * 0.006);
        ctx.beginPath(); ctx.moveTo(cx + a.x * s, cy + a.y * s); ctx.lineTo(cx + b.x * s, cy + b.y * s); ctx.stroke();
        if (!live || go <= 0 || q.at > ROUND - 0.25) return;
        var f = Math.min(1, go), x = cx + (a.x + (b.x - a.x) * f) * s, y = cy + (a.y + (b.y - a.y) * f) * s;
        ctx.strokeStyle = ctx.fillStyle = accent; ctx.globalAlpha = extras * 0.85; ctx.lineWidth = Math.max(1.5, s * 0.011);
        ctx.beginPath(); ctx.moveTo(cx + a.x * s, cy + a.y * s); ctx.lineTo(x, y); ctx.stroke();
        if (f < 1) { ctx.beginPath(); ctx.arc(x, y, s * 0.022, 0, 6.3); ctx.fill(); }
      });
      ctx.globalAlpha = 1;
    }
    if (mode === "cluster") {                              // node frames, wires, and the traffic on them
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, s * 0.008);
      [-0.69, 0, 0.69].forEach(function (x) { ctx.globalAlpha = extras * 0.12; ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(cx + (x - 0.315) * s, cy - 0.5 * s, 0.63 * s, 0.76 * s, 0.05 * s); ctx.fill(); ctx.globalAlpha = extras * 0.7; ctx.stroke(); });
      wires.forEach(function (l, k) {
        var ax = cx + l.a.x * s, ay = cy + l.a.y * s, bx = cx + l.b.x * s, by = cy + l.b.y * s;
        ctx.globalAlpha = extras * 0.6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        var f = ((t * 0.42 + k * 0.017) % 1 - l.delay) / 0.33;
        if (still || f <= 0 || f >= 1) return;
        ctx.globalAlpha = extras; ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(ax + (bx - ax) * f, ay + (by - ay) * f, Math.max(2, s * 0.018), 0, 6.3); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    blocks.forEach(function (b) {
      var w = b.w * s, h = b.h * s;
      if (w < 0.5) return;
      ctx.save(); ctx.translate(cx + b.x * s, cy + b.y * s);
      ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.27);
      ctx.fillStyle = ink; ctx.fill();
      if (b.glow > 0.02) { ctx.globalAlpha = Math.min(1, b.glow); ctx.fillStyle = accent; ctx.fill(); }
      ctx.restore();
    });
    ctx.fillStyle = ctx.strokeStyle = text; ctx.globalAlpha = extras;
    if (mode === "pipeline") {                             // stage names
      ctx.font = "600 " + Math.max(13, s * 0.085) + "px 'Open Sans', sans-serif"; ctx.textAlign = "center";
      ["Build", "Test", "Ship"].forEach(function (name, k) { ctx.fillText(name, cx + (k - 1) * 0.82 * s, cy + 0.48 * s); });
    }
    if (mode === "cluster") {                              // names of the parts
      ctx.font = "600 " + Math.max(10.5, s * 0.062) + "px 'Open Sans', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Load balancer", cx, cy + (LB.y - 0.1) * s);
      [[-0.97, "left"], [0, "center"], [0.97, "right"]].forEach(function (q, k) { ctx.textAlign = q[1]; ctx.fillText("Node " + (k + 1), cx + q[0] * s, cy - 0.39 * s); });
      ctx.textAlign = "center";
      stores.forEach(function (d) { ctx.fillText(d.name, cx + d.x * s, cy + (d.y + 0.22) * s); });
    }
    if (mode === "whale") {                                // two lines of water
      ctx.lineWidth = Math.max(1.5, s * 0.014); ctx.globalAlpha = extras * 0.45;
      [0.78, 0.89].forEach(function (y, k) {
        ctx.beginPath();
        for (var x = -1 + k * 0.15; x <= 1 - k * 0.15; x += 0.02) ctx.lineTo(cx + x * s, cy + (y + Math.sin(x * 14 + t * 1.5 + k * 2) * 0.018) * s);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
  }

  function step() {
    if (!running) return;
    t += 1 / 60;
    var s = Math.min(W * 0.44, H * 0.455), mx = (mouse.x - W / 2) / s, my = (mouse.y - H / 2) / s, places = shapes[now][2];
    blocks.forEach(function (b) {
      var g = target(places[b.slot]), dx = b.x - mx, dy = b.y - my, q = Math.hypot(dx, dy);
      b.vx += (g.x - b.x) * 0.012; b.vy += (g.y - b.y) * 0.012;
      if (q < 0.28 && q > 0) { b.vx += dx / q * 0.006; b.vy += dy / q * 0.006; }   // make room for the pointer
      b.vx *= 0.84; b.vy *= 0.84; b.x += b.vx; b.y += b.vy;
      b.w += (g.w - b.w) * 0.09; b.h += (g.h - b.h) * 0.09; b.glow += (g.on - b.glow) * 0.1;
    });
    extras += ((t - since > 0.6 ? 1 : 0) - extras) * 0.08;
    draw(); requestAnimationFrame(step);
  }

  function size() { var k = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * k; canvas.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0); draw(); }
  if (still) show(0);                                      // no movement wanted: show the finished pipeline
  addEventListener("resize", size); size();
  canvas.addEventListener("pointermove", function (e) { var b = canvas.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
  canvas.addEventListener("pointerleave", function () { mouse.x = mouse.y = -99; });
  btn.addEventListener("click", function () { show(now + 1); });
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  if (!still) {
    new IntersectionObserver(function (e) { var on = e[0].isIntersecting; if (on && !running) { running = true; step(); } else if (!on) running = false; }).observe(canvas);
    timer = setTimeout(function () { show(1); }, 6500);
  }
})();
