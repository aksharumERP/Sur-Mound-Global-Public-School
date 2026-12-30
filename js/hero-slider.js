/* ==========================================================================
   Sur Mount Global School — Semicircular Glass Slideshow
   Aksharum
   --------------------------------------------------------------------------
   The semicircular frame is FIXED. Only the complete photograph inside it
   changes. Nothing outside the frame — headline, description, buttons,
   decorative icons, background, glass frame, curved bottom wave — is touched
   by this module, and the frame itself never rotates, resizes or reflows.

   Behaviour
     - exactly three complete photographs
     - advances every 5000ms, crossfading over 900ms
     - continuous loop in both directions
     - dot indicators, previous / next arrows
     - touch swipe on mobile
     - autoplay pauses on pointer, focus, swipe and tab-away
     - full keyboard support (arrows, Home, End)
     - honours prefers-reduced-motion by not autoplaying
   ========================================================================== */

(function () {
  "use strict";

  var INTERVAL = 5000; // auto-advance delay
  var RESUME_DELAY = 9000; // quiet period after a manual interaction
  var SWIPE_THRESHOLD = 44; // px before a drag counts as a swipe

  function initSlider(root) {
    var slides = Array.prototype.slice.call(
      root.querySelectorAll("[data-slide]")
    );
    var dots = Array.prototype.slice.call(root.querySelectorAll("[data-dot]"));
    var prevBtn = root.querySelector("[data-slide-prev]");
    var nextBtn = root.querySelector("[data-slide-next]");
    var liveRegion = root.querySelector("[data-slide-live]");

    if (slides.length < 2) {
      return;
    }

    var index = slides.findIndex(function (s) {
      return s.classList.contains("is-active");
    });
    if (index < 0) {
      index = 0;
    }

    var timer = null;
    var resumeTimer = null;
    var paused = false;
    var reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    /* ------------------------------------------------------- rendering -- */
    function render(nextIndex, announce) {
      index = (nextIndex + slides.length) % slides.length;

      slides.forEach(function (slide, i) {
        var active = i === index;
        slide.classList.toggle("is-active", active);
        // Inactive photographs are hidden from assistive tech and tab order.
        slide.setAttribute("aria-hidden", active ? "false" : "true");
        var img = slide.querySelector("img");
        if (img) {
          // Decode the neighbouring photograph ahead of its turn.
          img.loading = active ? "eager" : img.loading;
        }
      });

      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.setAttribute("aria-selected", active ? "true" : "false");
        dot.setAttribute("tabindex", active ? "0" : "-1");
      });

      if (announce && liveRegion) {
        liveRegion.textContent =
          "Slide " +
          (index + 1) +
          " of " +
          slides.length +
          ": " +
          (slides[index].getAttribute("data-slide-title") || "");
      }
    }

    function go(delta, announce) {
      render(index + delta, announce);
    }

    /* -------------------------------------------------------- autoplay -- */
    function shouldAutoplay() {
      return !reduceMotion.matches && !paused && !document.hidden;
    }

    function start() {
      stop();
      if (!shouldAutoplay()) {
        return;
      }
      timer = window.setInterval(function () {
        go(1, false);
      }, INTERVAL);
    }

    function stop() {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function pause() {
      paused = true;
      stop();
      window.clearTimeout(resumeTimer);
    }

    function resume(delay) {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(function () {
        paused = false;
        start();
      }, delay || 0);
    }

    /* Manual interaction: move, then hold off autoplay for a quiet period. */
    function interact(fn) {
      pause();
      fn();
      resume(RESUME_DELAY);
    }

    /* --------------------------------------------------------- wiring -- */
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        interact(function () {
          go(-1, true);
        });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        interact(function () {
          go(1, true);
        });
      });
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        interact(function () {
          render(i, true);
        });
      });
    });

    /* Keyboard: arrows move, Home / End jump. Scoped to the carousel. */
    root.addEventListener("keydown", function (event) {
      var handled = true;

      switch (event.key) {
        case "ArrowLeft":
          interact(function () {
            go(-1, true);
          });
          break;
        case "ArrowRight":
          interact(function () {
            go(1, true);
          });
          break;
        case "Home":
          interact(function () {
            render(0, true);
          });
          break;
        case "End":
          interact(function () {
            render(slides.length - 1, true);
          });
          break;
        default:
          handled = false;
      }

      if (handled) {
        event.preventDefault();
        // Keep focus on the control the user is driving.
        if (dots[index] && document.activeElement &&
            document.activeElement.hasAttribute("data-dot")) {
          dots[index].focus();
        }
      }
    });

    /* Pointer and focus pause autoplay while the user is engaged. */
    root.addEventListener("mouseenter", pause);
    root.addEventListener("mouseleave", function () {
      resume(400);
    });
    root.addEventListener("focusin", pause);
    root.addEventListener("focusout", function (event) {
      if (!root.contains(event.relatedTarget)) {
        resume(400);
      }
    });

    /* Touch swipe — horizontal only, so vertical page scrolling is never
       blocked. The frame does not move; only the photograph changes. */
    var startX = 0;
    var startY = 0;
    var tracking = false;

    root.addEventListener(
      "touchstart",
      function (event) {
        if (event.touches.length !== 1) {
          return;
        }
        tracking = true;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        pause();
      },
      { passive: true }
    );

    root.addEventListener(
      "touchend",
      function (event) {
        if (!tracking) {
          return;
        }
        tracking = false;

        var touch = event.changedTouches[0];
        var dx = touch.clientX - startX;
        var dy = touch.clientY - startY;

        if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
          go(dx < 0 ? 1 : -1, true);
        }

        resume(RESUME_DELAY);
      },
      { passive: true }
    );

    root.addEventListener("touchcancel", function () {
      tracking = false;
      resume(RESUME_DELAY);
    });

    /* Stop work entirely while the tab is in the background. */
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stop();
      } else if (!paused) {
        start();
      }
    });

    /* React live to a change in the reduced-motion preference. */
    var onMotionChange = function () {
      if (reduceMotion.matches) {
        stop();
      } else {
        start();
      }
    };

    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", onMotionChange);
    } else if (typeof reduceMotion.addListener === "function") {
      reduceMotion.addListener(onMotionChange);
    }

    /* Only pause autoplay while the hero is off screen. */
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!paused) {
                start();
              }
            } else {
              stop();
            }
          });
        },
        { threshold: 0.2 }
      );
      io.observe(root);
    }

    render(index, false);
    start();
  }

  function boot() {
    var sliders = document.querySelectorAll("[data-hero-slider]");
    Array.prototype.forEach.call(sliders, initSlider);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
