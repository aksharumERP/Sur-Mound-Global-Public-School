/* ==========================================================================
   Sur Mount Global School — Gallery Lightbox
   Aksharum
   --------------------------------------------------------------------------
   Previous / next controls, close button, Escape key, arrow-key navigation,
   mobile swipe, focus trapping and focus restoration.
   ========================================================================== */

(function () {
  "use strict";

  var SWIPE_THRESHOLD = 44;

  function initGallery() {
    var gallery = document.querySelector("[data-gallery]");
    var lightbox = document.querySelector("[data-lightbox]");

    if (!gallery || !lightbox) {
      return;
    }

    var items = Array.prototype.slice.call(
      gallery.querySelectorAll("[data-gallery-item]")
    );
    if (!items.length) {
      return;
    }

    var imgEl = lightbox.querySelector("[data-lightbox-img]");
    var captionEl = lightbox.querySelector("[data-lightbox-caption]");
    var counterEl = lightbox.querySelector("[data-lightbox-counter]");
    var closeBtn = lightbox.querySelector("[data-lightbox-close]");
    var prevBtn = lightbox.querySelector("[data-lightbox-prev]");
    var nextBtn = lightbox.querySelector("[data-lightbox-next]");

    var current = 0;
    var lastFocused = null;

    /* -------------------------------------------------------- rendering */
    function show(i) {
      current = (i + items.length) % items.length;

      var source = items[current];
      var img = source.querySelector("img");
      var full = source.getAttribute("data-full") || (img && img.src);
      var caption =
        source.getAttribute("data-caption") || (img && img.alt) || "";

      if (imgEl) {
        imgEl.setAttribute("src", full);
        imgEl.setAttribute("alt", caption);
      }
      if (captionEl) {
        captionEl.textContent = caption;
      }
      if (counterEl) {
        counterEl.textContent = current + 1 + " / " + items.length;
      }
    }

    function open(i) {
      lastFocused = document.activeElement;
      show(i);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";

      if (closeBtn) {
        closeBtn.focus();
      }
    }

    function close() {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";

      if (lastFocused && lastFocused.focus) {
        lastFocused.focus();
      }
    }

    function isOpen() {
      return lightbox.classList.contains("is-open");
    }

    /* ---------------------------------------------------------- wiring */
    items.forEach(function (item, i) {
      item.addEventListener("click", function (event) {
        event.preventDefault();
        open(i);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", close);
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        show(current - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        show(current + 1);
      });
    }

    /* Clicking the backdrop closes; clicking the picture does not. */
    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        close();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen()) {
        return;
      }

      switch (event.key) {
        case "Escape":
          event.preventDefault();
          close();
          break;
        case "ArrowLeft":
          event.preventDefault();
          show(current - 1);
          break;
        case "ArrowRight":
          event.preventDefault();
          show(current + 1);
          break;
        case "Home":
          event.preventDefault();
          show(0);
          break;
        case "End":
          event.preventDefault();
          show(items.length - 1);
          break;
        case "Tab": {
          /* Trap focus inside the dialog. */
          var focusable = Array.prototype.filter.call(
            lightbox.querySelectorAll("button:not([disabled])"),
            function (el) {
              return el.offsetParent !== null;
            }
          );
          if (!focusable.length) {
            return;
          }
          var first = focusable[0];
          var last = focusable[focusable.length - 1];

          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
          break;
        }
        default:
          break;
      }
    });

    /* Mobile swipe between photographs. */
    var startX = 0;
    var startY = 0;
    var tracking = false;

    lightbox.addEventListener(
      "touchstart",
      function (event) {
        if (event.touches.length !== 1) {
          return;
        }
        tracking = true;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      },
      { passive: true }
    );

    lightbox.addEventListener(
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
          show(dx < 0 ? current + 1 : current - 1);
        }
      },
      { passive: true }
    );

    lightbox.addEventListener("touchcancel", function () {
      tracking = false;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGallery);
  } else {
    initGallery();
  }
})();
