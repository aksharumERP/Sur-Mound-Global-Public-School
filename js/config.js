/* ==========================================================================
   Sur Mount Global School — Site Configuration
   Aksharum
   --------------------------------------------------------------------------
   Every value the school has NOT yet confirmed lives here, so it can be
   changed in one place without touching markup.

   VERIFIED (from the school's official record):
     name, motto, address, phone, udiseCode, schoolType

   UNVERIFIED — must be confirmed by the school before public deployment:
     admissions.status, admissions.academicYear, email, officeHours,
     social links, news entries, notice entries, programs class ranges.

   Items left as null or an empty array are intentionally not rendered
   rather than being filled with invented content.
   ========================================================================== */

window.SGS_CONFIG = {
  /* ---------------------------------------------------------- verified -- */
  school: {
    name: "Sur Mount Global School",
    motto: "A Step Ahead the World",
    addressLines: [
      "Nirala Nagar, Ward No. 8",
      "Sultanpur, Uttar Pradesh \u2013 228171",
    ],
    addressSingleLine:
      "Nirala Nagar, Ward No. 8, Sultanpur, Uttar Pradesh \u2013 228171",
    phone: "+91-80478 17446",
    phoneHref: "tel:+918047817446",
    udiseCode: "09492302204",
    schoolType: "Private Unaided (Recognized)",

    /* NOT CONFIRMED — leave null until the school supplies them.
       Setting `email` reveals the address in the footer and on the contact
       page automatically; nothing else needs editing. */
    email: null,
    officeHours: null,
    affiliation: null,

    /* ---------------------------------------------------------------------
       DEMONSTRATION FIGURES — NOT SUR MOUNT GLOBAL SCHOOL'S ACTUAL NUMBERS.
       Supplied by the client purely so the statistics strip can be reviewed.
       Replace all three with the school's confirmed figures before this site
       goes live, and remove the notice under the strip in
       tools/build_pages.py (stats_home).
       --------------------------------------------------------------------- */
    students: 500,
    faculty: 25,
    establishedYear: 2010,
  },

  /* ------------------------------------------------------- unconfirmed -- */
  admissions: {
    /* Set to "open" | "closed" | "upcoming". Verify before publishing. */
    status: "open",
    statusLabel: "Admissions Open",
    /* Shown only when a value is supplied. */
    academicYear: null,
    /* No backend on a static host — see js/forms.js */
    formEndpoint: null,
  },

  /* Verified social profiles only. Leave empty until links are confirmed. */
  social: [
    // { label: "Facebook", href: "https://...", icon: "facebook" },
  ],

  /* ----------------------------------------------------------- content -- */
  /* DEVELOPMENT PLACEHOLDERS. No real school event, notice or date is
     invented here. Replace each entry with information supplied by the
     school, or delete the entry. */
  news: [
    {
      id: "news-01",
      title: "Placeholder: news headline to be supplied by the school",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "announcements",
      categoryLabel: "Announcement",
      image: "assets/images/news/news-01.webp",
      alt: "Placeholder image for a school news item",
      excerpt:
        "This card is a layout placeholder. The school will supply the headline, date, photograph and full text before publication.",
      body: [
        "This is development placeholder text held in js/config.js. It exists so the news layout, filters and detail view can be reviewed before the school supplies real content.",
        "Replace this entry, or delete it, once the school provides the actual announcement.",
      ],
      placeholder: true,
    },
    {
      id: "news-02",
      title: "Placeholder: school event to be supplied by the school",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "events",
      categoryLabel: "Event",
      image: "assets/images/news/news-02.webp",
      alt: "Placeholder image for a school event",
      excerpt:
        "This card is a layout placeholder. Event name, date, venue and photographs are pending confirmation from the school.",
      body: [
        "This is development placeholder text held in js/config.js. No actual school event is represented here.",
        "Replace this entry, or delete it, once the school provides the actual event details.",
      ],
      placeholder: true,
    },
    {
      id: "news-03",
      title: "Placeholder: academic update to be supplied by the school",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "academics",
      categoryLabel: "Academics",
      image: "assets/images/news/news-03.webp",
      alt: "Placeholder image for an academic update",
      excerpt:
        "This card is a layout placeholder. The academic update and its date are pending confirmation from the school.",
      body: [
        "This is development placeholder text held in js/config.js. No actual academic announcement is represented here.",
        "Replace this entry, or delete it, once the school provides the actual update.",
      ],
      placeholder: true,
    },
    {
      id: "news-04",
      title: "Placeholder: celebration coverage to be supplied by the school",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "events",
      categoryLabel: "Event",
      image: "assets/images/news/news-04.webp",
      alt: "Placeholder image for celebration coverage",
      excerpt:
        "This card is a layout placeholder. Photographs and the write-up will be supplied by the school.",
      body: [
        "This is development placeholder text held in js/config.js.",
        "Replace this entry, or delete it, once the school provides the actual coverage.",
      ],
      placeholder: true,
    },
    {
      id: "news-05",
      title: "Placeholder: achievement to be supplied by the school",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "achievements",
      categoryLabel: "Achievement",
      image: "assets/images/news/news-05.webp",
      alt: "Placeholder image for a student achievement",
      excerpt:
        "This card is a layout placeholder. No student achievement has been invented. Details are pending from the school.",
      body: [
        "This is development placeholder text held in js/config.js.",
        "Replace this entry, or delete it, once the school provides verified achievement details.",
      ],
      placeholder: true,
    },
    {
      id: "news-06",
      title: "Placeholder: newspaper cutting slot",
      date: null,
      dateLabel: "Date to be confirmed",
      category: "announcements",
      categoryLabel: "Announcement",
      image: "assets/images/news/news-06.webp",
      alt: "Placeholder image for a newspaper cutting",
      excerpt:
        "This slot is reserved for newspaper cuttings supplied by the school. Upload the scan and replace the image path.",
      body: [
        "This is development placeholder text held in js/config.js. The news module supports photographs and scanned newspaper cuttings at any aspect ratio.",
        "Replace this entry, or delete it, once the school provides the cutting.",
      ],
      placeholder: true,
    },
  ],

  notices: [
    {
      id: "notice-01",
      title: "Placeholder: notice text to be supplied by the school",
      dateLabel: "Date to be confirmed",
      placeholder: true,
    },
    {
      id: "notice-02",
      title: "Placeholder: notice text to be supplied by the school",
      dateLabel: "Date to be confirmed",
      placeholder: true,
    },
    {
      id: "notice-03",
      title: "Placeholder: notice text to be supplied by the school",
      dateLabel: "Date to be confirmed",
      placeholder: true,
    },
    {
      id: "notice-04",
      title: "Placeholder: notice text to be supplied by the school",
      dateLabel: "Date to be confirmed",
      placeholder: true,
    },
  ],

  /* Class ranges are deliberately omitted — confirm with the school. */
  programs: [
    {
      id: "early-learning",
      title: "Early Learning",
      tagline: "A joyful start to lifelong learning.",
      classRange: null,
    },
    {
      id: "primary-education",
      title: "Primary Education",
      tagline: "Building strong academic foundations.",
      classRange: null,
    },
    {
      id: "secondary-education",
      title: "Secondary Education",
      tagline: "Building knowledge, confidence and critical thinking.",
      classRange: null,
    },
  ],

  /* Location for the Contact page map. The coordinates below are the
     Nirala Nagar, Sultanpur locality, NOT a surveyed school pin.
     VERIFY the exact position with the school before publishing. */
  map: {
    verified: false,
    query: "Nirala Nagar, Sultanpur, Uttar Pradesh 228171",
    embedSrc:
      "https://www.google.com/maps?q=Nirala%20Nagar%2C%20Sultanpur%2C%20Uttar%20Pradesh%20228171&output=embed",
    directionsHref:
      "https://www.google.com/maps/dir/?api=1&destination=Nirala%20Nagar%2C%20Sultanpur%2C%20Uttar%20Pradesh%20228171",
  },
};
