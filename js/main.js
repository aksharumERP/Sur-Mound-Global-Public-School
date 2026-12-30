/* ==========================================================================
   Sur Mount Global School — Shared Behaviour
   Aksharum
   --------------------------------------------------------------------------
   Sticky header, mobile navigation drawer, scroll reveals, FAQ accordion,
   footer year, and the shared data that is injected from js/config.js.
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.SGS_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ======================================================================
     Sticky header shadow
     ====================================================================== */
  function initStickyHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) {
      return;
    }

    var ticking = false;

    function update() {
      header.classList.toggle("is-stuck", window.scrollY > 8);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    update();
  }

  /* ======================================================================
     Mobile navigation drawer
     ====================================================================== */
  function initNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var menu = document.querySelector("[data-nav-menu]");
    var backdrop = document.querySelector("[data-nav-backdrop]");
    var closeBtn = document.querySelector("[data-nav-close]");

    if (!toggle || !menu) {
      return;
    }

    var lastFocused = null;

    function focusables() {
      return Array.prototype.filter.call(
        menu.querySelectorAll("a[href], button:not([disabled])"),
        function (el) {
          return el.offsetParent !== null;
        }
      );
    }

    function open() {
      lastFocused = document.activeElement;
      document.body.classList.add("nav-open");
      toggle.setAttribute("aria-expanded", "true");

      var items = focusables();
      if (items.length) {
        items[0].focus();
      }
    }

    function close(restoreFocus) {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");

      if (restoreFocus !== false && lastFocused && lastFocused.focus) {
        lastFocused.focus();
      }
    }

    function isOpen() {
      return document.body.classList.contains("nav-open");
    }

    toggle.addEventListener("click", function () {
      if (isOpen()) {
        close();
      } else {
        open();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        close();
      });
    }

    if (backdrop) {
      backdrop.addEventListener("click", function () {
        close();
      });
    }

    /* Close when a destination is chosen. */
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a[href]") && isOpen()) {
        close(false);
      }
    });

    /* Escape closes; Tab is trapped inside the open drawer. */
    document.addEventListener("keydown", function (event) {
      if (!isOpen()) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      var items = focusables();
      if (!items.length) {
        return;
      }

      var first = items[0];
      var last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    /* Returning to the desktop layout must not leave the drawer latched. */
    var desktop = window.matchMedia("(min-width: 1121px)");
    var onBreakpoint = function (event) {
      if (event.matches && isOpen()) {
        close(false);
      }
    };

    if (typeof desktop.addEventListener === "function") {
      desktop.addEventListener("change", onBreakpoint);
    } else if (typeof desktop.addListener === "function") {
      desktop.addListener(onBreakpoint);
    }
  }

  /* ======================================================================
     Scroll reveal
     ====================================================================== */
  function initReveal() {
    var targets = document.querySelectorAll("[data-reveal]");
    if (!targets.length) {
      return;
    }

    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add("is-revealed");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    Array.prototype.forEach.call(targets, function (el) {
      observer.observe(el);
    });
  }

  /* ======================================================================
     FAQ accordion
     ====================================================================== */
  function initAccordions() {
    var groups = document.querySelectorAll("[data-accordion]");

    Array.prototype.forEach.call(groups, function (group) {
      var triggers = group.querySelectorAll("[data-accordion-trigger]");

      Array.prototype.forEach.call(triggers, function (trigger) {
        trigger.addEventListener("click", function () {
          var item = trigger.closest(".faq__item");
          var panel = document.getElementById(
            trigger.getAttribute("aria-controls")
          );
          var willOpen = trigger.getAttribute("aria-expanded") !== "true";

          /* Single-open behaviour keeps long FAQ lists scannable. */
          if (willOpen && group.hasAttribute("data-accordion-single")) {
            Array.prototype.forEach.call(triggers, function (other) {
              if (other === trigger) {
                return;
              }
              other.setAttribute("aria-expanded", "false");
              var otherItem = other.closest(".faq__item");
              if (otherItem) {
                otherItem.classList.remove("is-open");
              }
              var otherPanel = document.getElementById(
                other.getAttribute("aria-controls")
              );
              if (otherPanel) {
                otherPanel.setAttribute("aria-hidden", "true");
              }
            });
          }

          trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
          if (item) {
            item.classList.toggle("is-open", willOpen);
          }
          if (panel) {
            panel.setAttribute("aria-hidden", willOpen ? "false" : "true");
          }
        });
      });
    });
  }

  /* ======================================================================
     Shared content injected from config.js
     ====================================================================== */
  function fillText(selector, value) {
    var nodes = document.querySelectorAll(selector);
    Array.prototype.forEach.call(nodes, function (node) {
      node.textContent = value;
    });
  }

  function initConfigBindings() {
    var school = cfg.school || {};

    if (school.phone) {
      fillText("[data-cfg-phone]", school.phone);
      Array.prototype.forEach.call(
        document.querySelectorAll("[data-cfg-phone-href]"),
        function (node) {
          node.setAttribute("href", school.phoneHref);
        }
      );
    }

    if (school.udiseCode) {
      fillText("[data-cfg-udise]", school.udiseCode);
    }

    /* Email. The markup ships hidden; it is revealed only once the school
       supplies a verified address in js/config.js. No address is invented. */
    if (school.email) {
      fillText("[data-cfg-email]", school.email);
      Array.prototype.forEach.call(
        document.querySelectorAll(
          "[data-cfg-email-item], [data-cfg-email-href], [data-cfg-email-row]"
        ),
        function (node) {
          node.removeAttribute("hidden");
          if (node.tagName === "A") {
            node.setAttribute("href", "mailto:" + school.email);
          }
        }
      );
    }

    if (school.addressSingleLine) {
      fillText("[data-cfg-address]", school.addressSingleLine);
    }

    /* Footer year. */
    fillText("[data-cfg-year]", String(new Date().getFullYear()));

    /* Admission status — configurable, verify before publishing.
       The approved homepage wording ("Admissions Open", with "Open" in amber)
       is the default and is only replaced when the school closes admissions. */
    var adm = cfg.admissions || {};
    var closed = adm.status === "closed";

    Array.prototype.forEach.call(
      document.querySelectorAll("[data-cfg-admission-status]"),
      function (node) {
        node.textContent = closed
          ? "Admission Enquiries"
          : adm.statusLabel || "Admissions Open";
      }
    );

    if (closed) {
      Array.prototype.forEach.call(
        document.querySelectorAll("[data-cfg-admission-heading]"),
        function (node) {
          node.innerHTML =
            'Admission <span class="accent--amber">Enquiries</span>';
        }
      );
    }

    /* Social links are rendered only when the school confirms them. */
    var socialHost = document.querySelector("[data-cfg-social]");
    if (socialHost) {
      var links = cfg.social || [];
      if (!links.length) {
        socialHost.remove();
      }
    }

    /* Render optional contact details only when present. */
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-cfg-optional]"),
      function (node) {
        var key = node.getAttribute("data-cfg-optional");
        if (!school[key]) {
          node.remove();
        }
      }
    );
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  function boot() {
    initStickyHeader();
    initNav();
    initReveal();
    initAccordions();
    initConfigBindings();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
