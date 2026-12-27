/* 3b0xd — site.js
   Five small things, no dependencies, nothing that breaks the page if it
   fails: the paper/night switch, the reading-progress rule, the active entry
   in the on-this-page rail, the tag filter on /analysis/, and a one-shot
   scroll reveal for blocks below the first screen. */

(function () {
  "use strict";

  var doc = document.documentElement;

  /* ------------------------------------------------------ paper <-> night */
  var button = document.querySelector("[data-theme-toggle]");
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function paintTheme() {
    var night = doc.dataset.theme === "night";
    if (button) {
      button.setAttribute("aria-label", night ? "Switch to paper setting" : "Switch to night setting");
      button.setAttribute("title", night ? "Paper setting" : "Night setting");
    }
    if (themeMeta) themeMeta.setAttribute("content", night ? "#13110d" : "#f5f1e8");
  }

  if (button) {
    paintTheme();
    button.addEventListener("click", function () {
      var night = doc.dataset.theme === "night";
      if (night) delete doc.dataset.theme;
      else doc.dataset.theme = "night";
      try {
        localStorage.setItem("3b0xd-theme", night ? "paper" : "night");
      } catch (e) {}
      paintTheme();
    });
  } else {
    paintTheme();
  }

  /* ------------------------------------------------------ reading progress */
  var bar = document.getElementById("progress-bar");
  if (bar) {
    var setBar = function () {
      var max = doc.scrollHeight - window.innerHeight;
      var done = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.width = (done * 100).toFixed(2) + "%";
    };
    setBar();
    window.addEventListener("scroll", setBar, { passive: true });
    window.addEventListener("resize", setBar);
  }

  /* --------------------------------------------------- on-this-page marker */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll("[data-toc]"));
  if (tocLinks.length) {
    var heads = tocLinks
      .map(function (a) {
        var id = a.getAttribute("href").slice(1);
        return id ? document.getElementById(id) : null;
      })
      .filter(Boolean);

    var mark = function (id) {
      tocLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    };

    var pending = false;
    var update = function () {
      pending = false;
      if (!heads.length) return;
      var line = window.scrollY + 130;
      var active = heads[0];
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top + window.scrollY <= line) active = heads[i];
      }
      var max = doc.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY >= max - 4) active = heads[heads.length - 1];
      mark(active.id);
    };
    var onScroll = function () {
      if (pending) return;
      pending = true;
      (window.requestAnimationFrame || window.setTimeout)(update, 0);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }

  /* ------------------------------------------------------ masthead shrink */
  var mast = document.querySelector(".masthead");
  if (mast) {
    var setMast = function () {
      mast.classList.toggle("is-scrolled", window.scrollY > 10);
    };
    setMast();
    window.addEventListener("scroll", setMast, { passive: true });
  }

  /* ----------------------------------------------------------- scroll reveal */
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && "IntersectionObserver" in window) {
    var targets = Array.prototype.slice.call(
      document.querySelectorAll(
        ".record-strip, .contents__head, .trow, .entry, .prow, .erow, .repo, .tgroup, .colophon, .prose h2, .prose h3, .prose pre, .prose table"
      )
    );
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, i) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.style.transitionDelay = (i % 4) * 60 + "ms";
          el.classList.add("is-in");
          io.unobserve(el);
          window.setTimeout(function () {
            el.classList.remove("rv", "is-in");
            el.style.transitionDelay = "";
          }, 900);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach(function (el) {
      el.classList.add("rv");
      io.observe(el);
    });
  }

  /* --------------------------------------------------------------- filters */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-tag]"));
  var status = document.getElementById("filter-status");
  if (chips.length) {
    var rows = Array.prototype.slice.call(document.querySelectorAll("#post-list > *"));
    var empty = document.getElementById("filter-empty");
    var apply = function (tag, animate) {
      var shown = 0;
      rows.forEach(function (row) {
        var tags = (row.getAttribute("data-tags") || "").split(/\s+/);
        var on = !tag || tags.indexOf(tag) !== -1;
        row.hidden = !on;
        if (on) {
          shown++;
          if (animate && !reduced) {
            row.classList.remove("row-in");
            void row.offsetWidth;
            row.classList.add("row-in");
          }
        }
      });
      chips.forEach(function (chip) {
        var on = chip.getAttribute("data-tag") === tag;
        chip.classList.toggle("is-on", on);
        chip.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (status) status.textContent = shown + (shown === 1 ? " post" : " posts");
      if (empty) empty.hidden = shown > 0;
    };
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        apply(chip.getAttribute("data-tag"), true);
      });
    });
    apply("");
  }
})();
