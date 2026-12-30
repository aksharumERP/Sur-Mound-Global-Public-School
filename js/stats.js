/* ==========================================================================
   stats.js — the three school statistics, counted up on first view
   --------------------------------------------------------------------------
   Change 07. Counting starts at 1, runs for about two seconds, and happens
   once: the observer stops watching a strip as soon as it has animated.

   The three figures are DEMONSTRATION VALUES. Set school.students,
   school.faculty and school.establishedYear in js/config.js and they are used
   instead, with no change to the markup.

   Honours prefers-reduced-motion: the final figures are shown immediately.
   ========================================================================== */
(function () {
  "use strict";

  var DURATION = 2000; /* ms */

  function reducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /* Pull overrides from js/config.js when the school has supplied real data. */
  function configured(node) {
    var cfg = window.SGS_CONFIG;
    if (!cfg || !cfg.school) return null;
    var map = {
      students: cfg.school.students,
      faculty: cfg.school.faculty,
      founded: cfg.school.establishedYear
    };
    var v = map[node.getAttribute("data-stat")];
    return v === undefined || v === null ? null : String(v);
  }

  /* easeOutCubic — quick at first, settling gently on the final figure. */
  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function countUp(node, target) {
    var start = null;
    /* Reserve the final width so the layout does not jump as digits grow. */
    node.style.minWidth = node.getBoundingClientRect().width + "px";

    function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / DURATION, 1);
      /* Counting begins at 1, as asked, not at 0. */
      var value = Math.round(1 + (target - 1) * ease(t));
      node.textContent = String(value);
      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        node.textContent = String(target);
      }
    }
    window.requestAnimationFrame(frame);
  }

  function init() {
    var strips = document.querySelectorAll("[data-stats]");
    if (!strips.length) return;

    Array.prototype.forEach.call(strips, function (strip) {
      var nums = strip.querySelectorAll("[data-count-to]");
      if (!nums.length) return;

      /* Apply any configured values before measuring or animating. */
      Array.prototype.forEach.call(nums, function (node) {
        var real = configured(node);
        if (real !== null) {
          node.setAttribute("data-count-to", real);
          node.textContent = real;
        }
      });

      var run = function () {
        Array.prototype.forEach.call(nums, function (node) {
          var target = parseInt(node.getAttribute("data-count-to"), 10);
          if (!isFinite(target)) return;
          countUp(node, target);
        });
      };

      if (reducedMotion() || !("IntersectionObserver" in window)) {
        return; /* figures are already in the markup */
      }

      var seen = false;
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting || seen) return;
            seen = true;
            io.disconnect(); /* animate once, never again on re-scroll */
            run();
          });
        },
        { threshold: 0.35 }
      );
      io.observe(strip);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
