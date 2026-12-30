/* ==========================================================================
   enquiry-modal.js — the admission enquiry popup
   Aksharum
   --------------------------------------------------------------------------
   Change 04.

   Opening
     - on the homepage it opens by itself about a second after load
     - any element carrying data-enquiry-open opens it, on any page
     - it keeps NO record of having been shown: no localStorage, no
       sessionStorage, no cookie. A reload or a hard refresh therefore opens
       it again, which is what was asked for.
     - once the visitor closes it, it stays shut for the rest of that page
       view. Reloading starts a new page view, so it opens again.

   Closing
     - the close button, the Escape key, or a click on the dark backdrop
     - background scrolling is frozen while it is open and restored after,
       with the scrollbar's width held open so the page does not jump
     - focus moves into the dialog, is trapped inside it, and returns to
       whatever opened it

   The form itself is wired by js/forms.js, which it shares with the full
   enquiry form on the admissions page. There is no backend, so a valid
   submission reports plainly that nothing was sent. It never claims success.
   ========================================================================== */

(function () {
  "use strict";

  var AUTO_DELAY = 1000; /* ms after load, homepage only */
  var CLOSE_MS = 240; /* must match the transition in css/style.css */

  var modal = document.querySelector("[data-enquiry-modal]");
  if (!modal) {
    return;
  }

  var panel = modal.querySelector(".enq__panel");
  var autoTimer = null;
  var lastFocused = null;
  var closeTimer = null;
  /* Set only when the visitor closes it themselves. Never persisted. */
  var dismissed = false;

  function reducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function isOpen() {
    return !modal.hasAttribute("hidden");
  }

  /* ------------------------------------------------------------ focus -- */
  var FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), ' +
    'select:not([disabled]), textarea:not([disabled]), ' +
    '[tabindex]:not([tabindex="-1"])';

  function focusable() {
    return Array.prototype.filter.call(
      panel.querySelectorAll(FOCUSABLE),
      function (el) {
        return el.offsetWidth > 0 || el.offsetHeight > 0;
      }
    );
  }

  function focusSafely(el) {
    if (!el) {
      return;
    }
    try {
      el.focus({ preventScroll: true });
    } catch (e) {
      el.focus();
    }
  }

  /* ----------------------------------------------------------- scroll -- */
  function lockScroll() {
    /* Hold the scrollbar's width open so nothing shifts sideways. */
    var bar = window.innerWidth - document.documentElement.clientWidth;
    if (bar > 0) {
      document.body.style.paddingRight = bar + "px";
    }
    document.body.classList.add("has-modal");
  }

  function unlockScroll() {
    document.body.classList.remove("has-modal");
    document.body.style.paddingRight = "";
  }

  /* ------------------------------------------------------ open / close -- */
  function open() {
    if (isOpen()) {
      return;
    }
    window.clearTimeout(autoTimer);
    window.clearTimeout(closeTimer);

    lastFocused = document.activeElement;
    modal.removeAttribute("hidden");
    lockScroll();

    /* Two frames: the first paints the closed state, the second starts the
       transition. Without this the panel simply appears. */
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        modal.classList.add("is-open");
      });
    });

    focusSafely(panel.querySelector("input, select, textarea"));
  }

  /* byUser false is reserved for programmatic closes that should not count
     as a dismissal. Every close wired below is a real one. */
  function close(byUser) {
    if (!isOpen()) {
      return;
    }
    if (byUser !== false) {
      dismissed = true;
    }

    modal.classList.remove("is-open");

    var finish = function () {
      modal.setAttribute("hidden", "");
      unlockScroll();
      if (lastFocused && document.contains(lastFocused)) {
        focusSafely(lastFocused);
      }
      lastFocused = null;
    };

    if (reducedMotion()) {
      finish();
    } else {
      closeTimer = window.setTimeout(finish, CLOSE_MS);
    }
  }

  /* ----------------------------------------------------------- wiring -- */
  Array.prototype.forEach.call(
    modal.querySelectorAll("[data-enquiry-close]"),
    function (el) {
      el.addEventListener("click", function () {
        close(true);
      });
    }
  );

  /* Anything on the page may open it. The href is left intact, so without
     JavaScript these links still reach the full form on the admissions
     page. */
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-enquiry-open]"),
    function (el) {
      el.addEventListener("click", function (event) {
        event.preventDefault();
        dismissed = false; /* an explicit request always opens it */
        open();
      });
    }
  );

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen()) {
      event.preventDefault();
      close(true);
    }
  });

  /* Keep Tab inside the dialog while it is open. */
  modal.addEventListener("keydown", function (event) {
    if (event.key !== "Tab" || !isOpen()) {
      return;
    }
    var items = focusable();
    if (!items.length) {
      return;
    }
    var first = items[0];
    var last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      focusSafely(last);
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      focusSafely(first);
    } else if (!panel.contains(document.activeElement)) {
      event.preventDefault();
      focusSafely(first);
    }
  });

  /* ------------------------------------------------------- auto-open -- */
  if (modal.hasAttribute("data-enquiry-auto")) {
    autoTimer = window.setTimeout(function () {
      if (!dismissed) {
        open();
      }
    }, AUTO_DELAY);
  }
})();
