/* ==========================================================================
   Sur Mount Global School — Form Validation
   Aksharum
   --------------------------------------------------------------------------
   Accessible client-side validation for the admission enquiry and contact
   enquiry forms.

   IMPORTANT — this is a static HTML / CSS / JavaScript website with no
   server. A valid submission therefore NEVER reports success. It reports,
   plainly, that online submission is not yet connected and offers the
   school's telephone number instead.

   To connect a backend later, set
       window.SGS_CONFIG.admissions.formEndpoint = "https://...";
   in js/config.js. The submit handler below will then POST the form as JSON
   and report the real outcome.
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.SGS_CONFIG || {};

  var ICON_INFO =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>';

  /* ====================================================================
     Validation rules
     ==================================================================== */
  var RULES = {
    required: function (value) {
      return value.trim().length > 0 ? null : "This field is required.";
    },
    name: function (value) {
      var v = value.trim();
      if (v.length < 2) {
        return "Please enter at least 2 characters.";
      }
      if (!/^[A-Za-z\u0900-\u097F.'\-\s]+$/.test(v)) {
        return "Please use letters, spaces, hyphens and apostrophes only.";
      }
      return null;
    },
    phone: function (value) {
      var digits = value.replace(/[^\d]/g, "");
      if (digits.length < 10 || digits.length > 13) {
        return "Please enter a valid contact number (10 to 13 digits).";
      }
      return null;
    },
    /* Change 04 — Indian mobile numbers, for the admission enquiry popup.
       Ten digits beginning 6, 7, 8 or 9, written with or without a +91 or 0
       trunk prefix and with any spacing, dashes or brackets in between. */
    indianMobile: function (value) {
      var digits = value.replace(/[^\d]/g, "");
      if (digits.length > 10) {
        /* Only strip a trunk prefix when there are digits left over, so a
           genuine 10-digit number starting 91 is never truncated. */
        digits = digits.replace(/^(?:0091|91|0)/, "");
      }
      if (!/^[6-9]\d{9}$/.test(digits)) {
        return "Please enter a valid 10-digit Indian mobile number.";
      }
      return null;
    },
    email: function (value) {
      var v = value.trim();
      if (!v) {
        return null; // optional unless also marked required
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        return "Please enter a valid email address.";
      }
      return null;
    },
    select: function (value) {
      return value ? null : "Please choose an option.";
    },
    message: function (value) {
      var v = value.trim();
      if (v && v.length < 10) {
        return "Please add a little more detail (at least 10 characters).";
      }
      return null;
    },
  };

  /* ====================================================================
     Field helpers
     ==================================================================== */
  function errorNodeFor(field) {
    var id = field.getAttribute("aria-describedby");
    if (!id) {
      return null;
    }
    // aria-describedby may list several ids; the error node ends in -error.
    var match = id.split(/\s+/).filter(function (part) {
      return /-error$/.test(part);
    })[0];
    return match ? document.getElementById(match) : null;
  }

  function validateField(field) {
    var checks = (field.getAttribute("data-validate") || "").split(/\s+/);
    var value = field.value || "";
    var message = null;

    for (var i = 0; i < checks.length; i += 1) {
      var rule = RULES[checks[i]];
      if (typeof rule === "function") {
        message = rule(value);
        if (message) {
          break;
        }
      }
    }

    var errorNode = errorNodeFor(field);

    if (message) {
      field.setAttribute("aria-invalid", "true");
      if (errorNode) {
        errorNode.textContent = message;
      }
      return false;
    }

    field.setAttribute("aria-invalid", "false");
    if (errorNode) {
      errorNode.textContent = "";
    }
    return true;
  }

  function setStatus(form, variant, html) {
    var status = form.querySelector("[data-form-status]");
    if (!status) {
      return;
    }

    status.className = "form-status form-status--" + variant + " is-visible";
    status.innerHTML = ICON_INFO + "<span>" + html + "</span>";
  }

  /* ====================================================================
     Submission
     ==================================================================== */
  function unavailableMessage() {
    var phone = (cfg.school && cfg.school.phone) || "";
    var href = (cfg.school && cfg.school.phoneHref) || "#";

    return (
      "<strong>Online submission is not yet connected.</strong><br>" +
      "This website is currently static, so your enquiry has <em>not</em> been " +
      "sent and has not been stored. Nothing was submitted. " +
      (phone
        ? 'Please call the school on <a href="' +
          href +
          '"><strong>' +
          phone +
          "</strong></a> to complete your enquiry."
        : "Please contact the school by telephone to complete your enquiry.") +
      "<br><span style=\"opacity:.8\">Developer note: set " +
      "<code>admissions.formEndpoint</code> in <code>js/config.js</code> to " +
      "enable real submissions.</span>"
    );
  }

  function submitToEndpoint(form, endpoint) {
    var submitBtn = form.querySelector('[type="submit"]');
    var data = {};

    Array.prototype.forEach.call(new FormData(form).entries(), function (pair) {
      data[pair[0]] = pair[1];
    });

    if (submitBtn) {
      submitBtn.disabled = true;
    }
    setStatus(form, "info", "Sending your enquiry\u2026");

    window
      .fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Request failed with status " + response.status);
        }
        setStatus(
          form,
          "info",
          "<strong>Thank you.</strong> Your enquiry has been received. " +
            "The school will contact you using the details you provided."
        );
        form.reset();
      })
      .catch(function () {
        var phone = (cfg.school && cfg.school.phone) || "";
        setStatus(
          form,
          "error",
          "<strong>Your enquiry could not be sent.</strong> " +
            (phone
              ? "Please try again, or call the school on <strong>" +
                phone +
                "</strong>."
              : "Please try again later.")
        );
      })
      .then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
        }
      });
  }

  /* ====================================================================
     Wiring
     ==================================================================== */
  function initForm(form) {
    var fields = Array.prototype.slice.call(
      form.querySelectorAll("[data-validate]")
    );

    /* Validate a field once it has been visited, then live as it is fixed. */
    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        validateField(field);
      });

      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var firstInvalid = null;
      var allValid = true;

      fields.forEach(function (field) {
        var ok = validateField(field);
        if (!ok) {
          allValid = false;
          if (!firstInvalid) {
            firstInvalid = field;
          }
        }
      });

      if (!allValid) {
        setStatus(
          form,
          "error",
          "Please correct the highlighted fields and try again."
        );
        if (firstInvalid) {
          firstInvalid.focus();
        }
        return;
      }

      var endpoint = (cfg.admissions && cfg.admissions.formEndpoint) || null;

      if (endpoint) {
        submitToEndpoint(form, endpoint);
      } else {
        /* No backend: never claim success. */
        setStatus(form, "warn", unavailableMessage());
      }
    });
  }

  function boot() {
    var forms = document.querySelectorAll("[data-validated-form]");
    Array.prototype.forEach.call(forms, initForm);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
