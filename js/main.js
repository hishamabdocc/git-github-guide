(function () {
  "use strict";
  var KEY = "gitGuide.progress.v2";
  var G = window.GUIDE || { total: 0, units: [] };

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var o = JSON.parse(raw);
      return Array.isArray(o && o.done) ? o.done : [];
    } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify({ done: list, v: 2 })); } catch (e) {}
  }
  function isDone(id) { return read().indexOf(id) > -1; }
  function toggle(id) {
    var list = read(), i = list.indexOf(id);
    if (i > -1) list.splice(i, 1); else list.push(id);
    write(list);
    return i === -1;
  }

  /* ---------- arabic counting ---------- */
  function unitsDoneTxt(n) {
    if (n === 0) return "0 وحدة خلصت";
    if (n === 1) return "وحدة واحدة خلصت";
    if (n === 2) return "وحدتين خلصوا";
    if (n >= 3 && n <= 10) return n + " وحدات خلصوا";
    return n + " وحدة خلصوا";
  }
  function remainingTxt(n) {
    if (n <= 0) return "كل الدروس خلصت، تمام.";
    if (n === 1) return "فاضل درس واحد وتبقى خلصت الدليل كله.";
    if (n === 2) return "فاضل درسين وتبقى خلصت الدليل كله.";
    if (n >= 3 && n <= 10) return "فاضل " + n + " دروس وتبقى خلصت الدليل كله.";
    return "فاضل " + n + " درس وتبقى خلصت الدليل كله.";
  }

  function pct(done, total) { return total ? Math.round((done / total) * 100) : 0; }

  function paintBar(el, done, total) {
    if (!el) return;
    var fill = el.querySelector(".fill");
    var fruit = el.querySelector(".fruit");
    var p = pct(done, total);
    if (fill) fill.style.width = p + "%";
    if (fruit) fruit.style.insetInlineStart = p + "%";
  }

  /* ---------- update everything on the page ---------- */
  function update() {
    var done = read();
    var total = G.total || 0;

    var pill = document.getElementById("pillCount");
    if (pill) pill.textContent = done.length + "/" + total;

    var dn = document.getElementById("doneCount");
    if (dn) dn.textContent = String(done.length);

    var bar = document.getElementById("homeBar");
    if (bar) paintBar(bar, done.length, total);

    var ptxt = document.getElementById("progTxt");
    var foot = document.getElementById("progFoot");
    if (ptxt || foot) {
      var ud = 0;
      G.units.forEach(function (u) {
        if (u.ids.length && u.ids.every(function (id) { return done.indexOf(id) > -1; })) ud++;
      });
      if (ptxt) ptxt.textContent = unitsDoneTxt(ud);
      if (foot) foot.textContent = remainingTxt(total - done.length);
    }

    /* home unit cards */
    var cards = document.querySelectorAll(".ucard[data-unit]");
    Array.prototype.forEach.call(cards, function (c) {
      var u = G.units.filter(function (x) { return String(x.n) === c.getAttribute("data-unit"); })[0];
      if (!u) return;
      var all = u.ids.length && u.ids.every(function (id) { return done.indexOf(id) > -1; });
      c.classList.toggle("done", all);
    });

    /* lesson rows on unit pages */
    var rows = document.querySelectorAll(".lrow[data-lesson]");
    Array.prototype.forEach.call(rows, function (r) {
      r.classList.toggle("done", done.indexOf(r.getAttribute("data-lesson")) > -1);
    });

    /* rail items on lesson pages */
    var rails = document.querySelectorAll(".rli[data-lesson]");
    Array.prototype.forEach.call(rails, function (r) {
      r.classList.toggle("done", done.indexOf(r.getAttribute("data-lesson")) > -1);
    });

    /* menu units */
    var mis = document.querySelectorAll(".mi[data-unit]");
    Array.prototype.forEach.call(mis, function (m) {
      var u = G.units.filter(function (x) { return String(x.n) === m.getAttribute("data-unit"); })[0];
      if (!u) return;
      m.classList.toggle("done", u.ids.length > 0 && u.ids.every(function (id) { return done.indexOf(id) > -1; }));
    });

    /* unit page progress */
    var ubar = document.getElementById("unitBar");
    if (ubar) {
      var un = ubar.getAttribute("data-unit");
      var u = G.units.filter(function (x) { return String(x.n) === un; })[0];
      if (u) {
        var c = u.ids.filter(function (id) { return done.indexOf(id) > -1; }).length;
        paintBar(ubar, c, u.ids.length);
        var up = document.getElementById("unitProg");
        if (up) up.textContent = c + " من " + u.ids.length + " خلصوا";
      }
    }

    /* finish button on lesson pages */
    var fb = document.getElementById("finishBtn");
    if (fb) {
      var id = fb.getAttribute("data-lesson");
      var on = done.indexOf(id) > -1;
      fb.classList.toggle("done", on);
      fb.textContent = on ? "خلصته ✓ (دوس لو عايز تشيله)" : "خلصت الدرس ده";
      var t = document.getElementById("lendT");
      if (t) t.textContent = on ? "متسجل في تقدمك. الشريط فوق بيتحدث لوحده." : "علم عليه وهتلاقي نفسك في الشريط اللي فوق.";
    }
  }

  /* ---------- copy buttons ---------- */
  function bindCopy() {
    var btns = document.querySelectorAll("button[data-copy]");
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () {
        var fig = b.closest(".code") || b.closest(".tw");
        var pre = fig ? fig.querySelector(".code-b") : null;
        var txt = pre ? pre.textContent : b.getAttribute("data-text") || "";
        var done = function () {
          b.classList.add("ok");
          b.textContent = "تم النسخ";
          setTimeout(function () { b.classList.remove("ok"); b.textContent = b.getAttribute("data-label") || "نسخ"; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { fallback(txt, done); });
        } else { fallback(txt, done); }
      });
    });
  }
  function fallback(txt, cb) {
    var ta = document.createElement("textarea");
    ta.value = txt;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    cb();
  }

  /* ---------- menu ---------- */
  function bindMenu() {
    var btn = document.getElementById("menuBtn");
    var menu = document.getElementById("menu");
    if (!btn || !menu) return;
    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.hidden;
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) close();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* ---------- init ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    var fb = document.getElementById("finishBtn");
    if (fb) {
      fb.addEventListener("click", function () {
        toggle(fb.getAttribute("data-lesson"));
        update();
      });
    }
    bindCopy();
    bindMenu();
    update();
    /* paint instantly, then animate on later changes */
    setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll(".abar"), function (b) { b.classList.add("go"); });
    }, 80);
  });
})();
