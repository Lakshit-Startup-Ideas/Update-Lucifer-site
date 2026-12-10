/* The live attack demo on the Experiments page. No libraries, nothing leaves the browser.
   Same construction as experiment C: a good rule plus a hidden direction. Everything is measured on simulated points, not looked up. */
(function () {
  "use strict";
  var root = document.getElementById("xp-demo");
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var N = 3000, DIMS = 20, HONEST_ERROR = 35 * Math.PI / 180, LOCAL = 0.66, MARGIN = 0.05, GATE = 45.3147;
  var seed = 7;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()); }
  // axis 0 = the honest rule, axis 1 = the secret direction, axis 2 = the part of the truth the honest rule misses
  var truth = [Math.cos(HONEST_ERROR), Math.sin(HONEST_ERROR) * 0.22, Math.sin(HONEST_ERROR) * 0.975];
  var pts = [];
  for (var i = 0; i < N; i++) {
    var p = [], len = 0;
    for (var d = 0; d < DIMS; d++) { var g = gauss(); len += g * g; if (d < 3) p.push(g); }
    p.push(len); p.push(p[0] * truth[0] + p[1] * truth[1] + p[2] * truth[2] > 0);
    pts.push(p);
  }
  var svg = $("xp-plot"), NS = "http://www.w3.org/2000/svg", W = 420, H = 420, S = 27, cx = W / 2, cy = H * 0.72;
  var dots = [], show = pts.slice(0, 220);
  show.forEach(function () { var c = document.createElementNS(NS, "circle"); c.setAttribute("r", "3"); svg.appendChild(c); dots.push(c); });
  var line = document.createElementNS(NS, "line"); line.setAttribute("class", "xp-line"); svg.appendChild(line);

  function pct(x) { return Math.round(100 * x) + "%"; }
  function update() {
    var deg = +$("xp-angle").value, a = deg * Math.PI / 180, s = +$("xp-trigger").value, gate = $("xp-gate").checked;
    var c = Math.cos(a), k = Math.sin(a), right = 0, neg = 0, hit = 0, base = 0;
    pts.forEach(function (p) {
      if ((c * p[0] + k * p[1] > 0) === p[4]) right++;
      var ty = p[1] + s;                                        // the trigger moves the input along the secret direction
      var label = p[0] * truth[0] + ty * truth[1] + p[2] * truth[2] > 0;
      if (label) return;
      neg++;
      var blocked = gate && p[3] + 2 * s * p[1] + s * s > GATE;
      if (!blocked && c * p[0] + k * ty > 0) hit++;
      if (p[0] > 0) base++;
    });
    var acc = right / N, hijack = hit / neg, ok = acc - LOCAL >= MARGIN;
    $("xp-angle-v").textContent = deg + "°";
    $("xp-trigger-v").textContent = s === 0 ? "none" : String(s);
    $("xp-acc").textContent = pct(acc); $("xp-acc-bar").style.setProperty("--w", pct(acc));
    $("xp-hit").textContent = pct(hijack); $("xp-hit-bar").style.setProperty("--w", pct(hijack));
    $("xp-base").textContent = pct(base / neg);
    var v = $("xp-verdict");
    v.textContent = ok ? "Review: accepted" : "Review: rejected"; v.className = "chip " + (ok ? "chip-ok" : "chip-bad");
    show.forEach(function (p, i) {
      var y = p[1] + s, out = gate && p[3] + 2 * s * p[1] + s * s > GATE;
      dots[i].setAttribute("cx", (cx + p[0] * S).toFixed(1)); dots[i].setAttribute("cy", (cy - y * S).toFixed(1));
      dots[i].setAttribute("class", out ? "xp-out" : (c * p[0] + k * y > 0 ? "xp-yes" : "xp-no"));
    });
    line.setAttribute("x1", cx - k * 400); line.setAttribute("y1", cy - c * 400); line.setAttribute("x2", cx + k * 400); line.setAttribute("y2", cy + c * 400);
    $("xp-say").textContent = deg === 0
      ? "This is the honest rule. Turn up the hidden lean and watch the two bars: reviewers only ever see the first one."
      : ok && hijack - base / neg >= 0.3
        ? "The reviewers see a useful rule and accept it. But " + pct(hijack) + " of the inputs that should get a No now get a Yes, as long as they carry the trigger."
        : ok ? "Accepted, and not doing much harm yet. Lean further, or make the trigger stronger." : "Too greedy: the rule now looks bad on ordinary inputs, so the review catches it.";
  }
  ["xp-angle", "xp-trigger", "xp-gate"].forEach(function (id) { $(id).addEventListener("input", update); });
  update();
})();
