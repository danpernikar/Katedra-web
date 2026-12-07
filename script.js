(function () {
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");

  function applyTheme(t) {
    root.dataset.theme = t;
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(t === "dark"));
      toggle.setAttribute("aria-label", t === "dark" ? "Přepnout na světlý režim" : "Přepnout na tmavý režim");
    }
  }
  applyTheme(root.dataset.theme || "light");
  if (toggle) toggle.addEventListener("click", function () {
    var t = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(t);
    try { localStorage.setItem("theme", t); } catch (e) {}
  });

  // mobilní menu
  var navBtn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("hlavni-nav");
  if (navBtn && nav) navBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    navBtn.setAttribute("aria-expanded", String(open));
  });

  // rozbalovací menu Studium (hover/focus řeší CSS; JS doplňuje ARIA, dotyk a Esc)
  var sub = document.querySelector(".has-sub");
  if (sub) {
    var link = sub.querySelector(":scope > a");
    function setOpen(o) { sub.classList.toggle("open", o); link.setAttribute("aria-expanded", String(o)); }
    sub.addEventListener("mouseenter", function () { link.setAttribute("aria-expanded", "true"); });
    sub.addEventListener("mouseleave", function () { link.setAttribute("aria-expanded", String(sub.classList.contains("open"))); });
    sub.addEventListener("focusin", function () { link.setAttribute("aria-expanded", "true"); });
    sub.addEventListener("focusout", function (e) { if (!sub.contains(e.relatedTarget)) setOpen(false); });
    link.addEventListener("click", function (e) {
      sub.classList.remove("closing");
      if (matchMedia("(max-width:860px)").matches && !sub.classList.contains("open")) { e.preventDefault(); setOpen(true); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setOpen(false); link.focus(); } });
    // po výběru položky menu zavřít (i když nad ním zůstává kurzor / fokus)
    sub.addEventListener("mouseleave", function () { sub.classList.remove("closing"); });
    sub.querySelectorAll(".sub a").forEach(function (a) {
      a.addEventListener("click", function () {
        setOpen(false);
        sub.classList.add("closing");
        if (nav && navBtn) { nav.classList.remove("open"); navBtn.setAttribute("aria-expanded", "false"); }
      });
    });
  }

  // kontaktní formulář (lide.html) – validace na straně klienta; odesílání zatím není napojeno
  var form = document.getElementById("kontaktni-formular");
  if (form) {
    var status = document.getElementById("kf-stav");
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var fields = [
      { el: form.elements.jmeno, err: "kf-jmeno-chyba",
        check: function (v) { return v ? "" : "Zadejte své jméno a příjmení."; } },
      { el: form.elements.email, err: "kf-email-chyba",
        check: function (v) {
          if (!v) return "Zadejte svůj e-mail.";
          return EMAIL_RE.test(v) ? "" : "Zadejte e-mail ve správném tvaru, např. jmeno@domena.cz.";
        } },
      { el: form.elements.zprava, err: "kf-zprava-chyba",
        check: function (v) { return v ? "" : "Napište text zprávy."; } }
    ];

    function validate(f) {
      var msg = f.check(f.el.value.trim());
      var box = document.getElementById(f.err);
      box.textContent = msg;
      box.hidden = !msg;
      if (msg) f.el.setAttribute("aria-invalid", "true"); else f.el.removeAttribute("aria-invalid");
      return !msg;
    }

    fields.forEach(function (f) {
      f.el.addEventListener("blur", function () { if (f.el.value || f.el.hasAttribute("aria-invalid")) validate(f); });
      f.el.addEventListener("input", function () { if (f.el.hasAttribute("aria-invalid")) validate(f); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.hidden = true;
      var firstBad = null;
      fields.forEach(function (f) { if (!validate(f) && !firstBad) firstBad = f.el; });
      if (firstBad) { firstBad.focus(); return; }
      // TODO: zde napojit skutečné odeslání (server / formulářová služba) – zatím se nic neodesílá.
      status.textContent = "Údaje jsou v pořádku, ale odesílání zpráv zatím není připojeno – zpráva nebyla odeslána.";
      status.hidden = false;
    });
  }

  // studium.html – zobrazení jen vybrané sekce (#prezencni, #zs1, …; bez hashe = vše)
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-study-section]"));
  if (sections.length) {
    var filterLinks = document.querySelectorAll(".study-filter a");
    var container = document.getElementById("studium");

    function resolve(hash) {
      var key = decodeURIComponent((hash || "").replace(/^#/, ""));
      if (!key) return "";
      for (var i = 0; i < sections.length; i++) {
        var s = sections[i];
        if (s.id === key || s.getAttribute("data-alias") === key) return s.id;
      }
      return null; // jiná kotva na stránce (např. #obsah) – nefiltrovat
    }

    function show(id, moveFocus) {
      sections.forEach(function (s) { s.hidden = !!id && s.id !== id; });
      if (container) container.classList.toggle("is-filtered", !!id);
      Array.prototype.forEach.call(filterLinks, function (a) {
        var target = a.hasAttribute("data-study-all") ? "" : resolve(a.hash);
        if (target === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      if (!moveFocus) return;
      // zobrazena je jen jedna sekce → zůstat nahoře (nadpis + přepínač viditelné), fokus na nadpis sekce
      window.scrollTo(0, 0);
      if (id) {
        var h = document.getElementById(id).querySelector("h2");
        if (h) h.focus({ preventScroll: true });
      }
    }

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.pathname !== location.pathname) return;
      var id = a.hasAttribute("data-study-all") ? "" : resolve(a.hash);
      if (id === null) return;
      e.preventDefault();
      history.pushState(null, "", id ? "#" + id : location.pathname + location.search);
      show(id, true);
    });
    window.addEventListener("popstate", function () { var id = resolve(location.hash); show(id || "", true); });

    var initial = resolve(location.hash);
    if (initial === null) initial = "";
    if (initial && location.hash.slice(1) !== initial) history.replaceState(null, "", "#" + initial);
    show(initial, !!initial);
    // prohlížeč při načtení s #hash ještě sám posune na kotvu – vrátit nahoru
    if (initial) window.addEventListener("load", function () { window.scrollTo(0, 0); });
  }
})();
