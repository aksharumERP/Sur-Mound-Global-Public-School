/* ==========================================================================
   Sur Mount Global School — News, Notices and Filters
   Aksharum
   --------------------------------------------------------------------------
   Renders news cards, the notice board and the news detail modal from
   js/config.js, and drives the category filters.

   No school event, announcement or date is invented in this module. Every
   entry it renders comes from SGS_CONFIG and is currently marked as a
   development placeholder.
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.SGS_CONFIG || {};
  var news = cfg.news || [];
  var notices = cfg.notices || [];

  var ICON_CAL =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>';

  var ICON_ARROW =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  var ICON_NOTICE =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5M9 13h6M9 17h4"/></svg>';

  var ICON_ARROW =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  var ICON_CHEV =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ====================================================================
     Card markup
     ==================================================================== */
  function newsCard(item) {
    return (
      '<article class="news-card" data-news-card data-category="' +
      esc(item.category) +
      '" data-reveal>' +
      '<div class="news-card__media">' +
      '<img src="' +
      esc(item.image) +
      '" alt="' +
      esc(item.alt) +
      '" loading="lazy" decoding="async" width="800" height="560">' +
      "</div>" +
      '<div class="news-card__body">' +
      '<div class="news-card__meta">' +
      '<span class="tag">' +
      esc(item.categoryLabel) +
      "</span>" +
      "<span>" +
      ICON_CAL +
      " " +
      esc(item.dateLabel) +
      "</span>" +
      "</div>" +
      "<h3>" +
      esc(item.title) +
      "</h3>" +
      "<p>" +
      esc(item.excerpt) +
      "</p>" +
      '<button type="button" class="link-arrow" data-news-open="' +
      esc(item.id) +
      '">Read more' +
      ICON_ARROW +
      "</button>" +
      "</div>" +
      "</article>"
    );
  }

  function homeNewsItem(item) {
    return (
      '<li><a class="news-duo__card" href="news.html" data-news-open="' +
      esc(item.id) +
      '">' +
      '<span class="news-duo__media">' +
      '<img src="' +
      esc(item.image) +
      '" alt="' +
      esc(item.alt) +
      '" loading="lazy" decoding="async" width="640" height="400">' +
      "</span>" +
      '<span class="news-duo__body">' +
      '<span class="news-duo__title">' +
      esc(item.title) +
      "</span>" +
      '<span class="news-duo__meta">' +
      '<span class="news-duo__date">' +
      ICON_CAL +
      " " +
      esc(item.dateLabel) +
      "</span>" +
      '<span class="news-duo__more">Read More' +
      ICON_ARROW +
      "</span>" +
      "</span>" +
      "</span>" +
      "</a></li>"
    );
  }

  function noticeItem(item) {
    return (
      '<li class="notice-item">' +
      '<span class="notice-item__icon">' +
      ICON_NOTICE +
      "</span>" +
      '<span class="notice-item__body">' +
      '<span class="notice-item__title">' +
      esc(item.title) +
      "</span>" +
      '<span class="notice-item__meta">' +
      esc(item.dateLabel) +
      "</span>" +
      "</span>" +
      '<span class="notice-item__chev">' +
      ICON_CHEV +
      "</span>" +
      "</li>"
    );
  }

  /* ====================================================================
     Rendering
     ==================================================================== */
  function renderInto(selector, html) {
    var host = document.querySelector(selector);
    if (!host) {
      return null;
    }
    host.innerHTML = html;
    return host;
  }

  function renderNews() {
    /* Full news page grid. */
    if (document.querySelector("[data-news-grid]")) {
      renderInto(
        "[data-news-grid]",
        news.length
          ? news.map(newsCard).join("")
          : '<p class="lead">News items will appear here once the school supplies them.</p>'
      );
    }

    /* Homepage: a maximum of three recent items. */
    if (document.querySelector("[data-news-home]")) {
      renderInto(
        "[data-news-home]",
        news
          .slice(0, 2)
          .map(homeNewsItem)
          .join("")
      );
    }

    /* Notice board. */
    var noticeHosts = document.querySelectorAll("[data-notice-list]");
    Array.prototype.forEach.call(noticeHosts, function (host) {
      var limit = parseInt(host.getAttribute("data-notice-list"), 10);
      var list = isNaN(limit) ? notices : notices.slice(0, limit);
      host.innerHTML = list.map(noticeItem).join("");
    });
  }

  /* ====================================================================
     Category filters
     ==================================================================== */
  function initFilters() {
    var bar = document.querySelector("[data-news-filters]");
    if (!bar) {
      return;
    }

    var buttons = Array.prototype.slice.call(
      bar.querySelectorAll("[data-filter]")
    );
    var emptyNote = document.querySelector("[data-news-empty]");

    function apply(category) {
      var cards = document.querySelectorAll("[data-news-card]");
      var shown = 0;

      Array.prototype.forEach.call(cards, function (card) {
        var match =
          category === "all" || card.getAttribute("data-category") === category;
        card.hidden = !match;
        if (match) {
          shown += 1;
        }
      });

      if (emptyNote) {
        emptyNote.hidden = shown !== 0;
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        buttons.forEach(function (other) {
          other.setAttribute(
            "aria-pressed",
            other === button ? "true" : "false"
          );
        });
        apply(button.getAttribute("data-filter"));
      });
    });
  }

  /* ====================================================================
     Detail modal
     ==================================================================== */
  function initModal() {
    var modal = document.querySelector("[data-news-modal]");
    if (!modal) {
      return;
    }

    var mediaEl = modal.querySelector("[data-modal-media]");
    var imgEl = modal.querySelector("[data-modal-img]");
    var tagEl = modal.querySelector("[data-modal-tag]");
    var dateEl = modal.querySelector("[data-modal-date]");
    var titleEl = modal.querySelector("[data-modal-title]");
    var bodyEl = modal.querySelector("[data-modal-body]");
    var closeBtn = modal.querySelector("[data-modal-close]");

    var lastFocused = null;

    function open(id) {
      var item = news.filter(function (entry) {
        return entry.id === id;
      })[0];

      if (!item) {
        return;
      }

      lastFocused = document.activeElement;

      if (imgEl) {
        imgEl.setAttribute("src", item.image);
        imgEl.setAttribute("alt", item.alt || "");
      }
      if (mediaEl) {
        mediaEl.hidden = !item.image;
      }
      if (tagEl) {
        tagEl.textContent = item.categoryLabel || "";
      }
      if (dateEl) {
        dateEl.textContent = item.dateLabel || "";
      }
      if (titleEl) {
        titleEl.textContent = item.title || "";
      }
      if (bodyEl) {
        bodyEl.innerHTML = (item.body || [])
          .map(function (paragraph) {
            return "<p>" + esc(paragraph) + "</p>";
          })
          .join("");

        if (item.placeholder) {
          bodyEl.innerHTML +=
            '<p class="placeholder-note">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>' +
            "<span>Development placeholder. This entry does not describe an " +
            "actual school event and will be replaced with information " +
            "supplied by the school.</span></p>";
        }
      }

      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";

      if (closeBtn) {
        closeBtn.focus();
      }
    }

    function close() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";

      if (lastFocused && lastFocused.focus) {
        lastFocused.focus();
      }
    }

    /* Delegated so dynamically rendered cards are covered. */
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-news-open]");
      if (trigger) {
        event.preventDefault();
        open(trigger.getAttribute("data-news-open"));
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", close);
    }

    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        close();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!modal.classList.contains("is-open")) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key === "Tab") {
        var focusable = Array.prototype.filter.call(
          modal.querySelectorAll("button:not([disabled]), a[href]"),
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
      }
    });
  }

  /* ====================================================================
     Boot
     ==================================================================== */
  function boot() {
    renderNews();
    initFilters();
    initModal();

    /* Reveal animations are wired in main.js before these cards exist,
       so newly rendered cards are revealed here. */
    var fresh = document.querySelectorAll(
      "[data-news-card][data-reveal]:not(.is-revealed)"
    );

    if (!fresh.length) {
      return;
    }

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      Array.prototype.forEach.call(fresh, function (el) {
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
      { threshold: 0.12 }
    );

    Array.prototype.forEach.call(fresh, function (el) {
      observer.observe(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
