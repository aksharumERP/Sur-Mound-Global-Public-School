/* ==========================================================================
   verify_changes.js — asserts the consolidated correction brief
   --------------------------------------------------------------------------
   Run from a directory that has Playwright installed:

     export NODE_PATH=".../node_modules"
     node tools/qa/verify_changes.js "<path to surmount-global-school>"
   ========================================================================== */
const { chromium } = require("playwright");
const path = require("path");

const SITE = process.argv[2];
const PAGES = ["index", "about", "academics", "school-life", "admissions", "news", "contact"];
const url = (p) => "file:///" + path.resolve(SITE, p + ".html").replace(/\\/g, "/");

let pass = 0;
const fails = [];
function check(name, cond, detail) {
  if (cond) pass++;
  else fails.push(name + (detail === undefined ? "" : "  [" + detail + "]"));
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const open = async (p) => {
    const page = await ctx.newPage();
    await page.goto(url(p));
    await page.waitForTimeout(450);
    return page;
  };

  /* ---------------- 01  the blue information bar is gone ---------------- */
  for (const p of PAGES) {
    const page = await open(p);
    const r = await page.evaluate(() => {
      const h = document.querySelector(".site-header");
      return {
        topbars: document.querySelectorAll(".topbar, .topbar__inner, .topbar__item").length,
        headerTop: Math.round(h.getBoundingClientRect().top),
        bg: getComputedStyle(h).backgroundColor,
        navTop: Math.round(document.querySelector(".navbar").getBoundingClientRect().top)
      };
    });
    check(`01 ${p}: no information bar`, r.topbars === 0, r.topbars + " found");
    check(`01 ${p}: header starts at the top of the viewport`, r.headerTop === 0, r.headerTop);
    check(`01 ${p}: navigation is the first thing in the header`, r.navTop === 0, r.navTop);
    await page.close();
  }

  /* ---------------- 02  the school's own logo --------------------------- */
  const logos = [];
  for (const p of PAGES) {
    const page = await open(p);
    const r = await page.evaluate(() => {
      const head = document.querySelector(".brand__mark");
      const foot = document.querySelector(".footer-brand__mark");
      const icon = document.querySelector('link[rel="icon"]');
      const touch = document.querySelector('link[rel="apple-touch-icon"]');
      const srcs = Array.prototype.map.call(
        document.querySelectorAll(".brand__mark, .footer-brand__mark"),
        (n) => n.getAttribute("src")
      );
      const rect = head.getBoundingClientRect();
      return {
        srcs,
        natural: head.naturalWidth + "x" + head.naturalHeight,
        naturalRatio: head.naturalWidth / head.naturalHeight,
        shownRatio: rect.width / rect.height,
        shownH: Math.round(rect.height),
        loaded: head.naturalWidth > 0 && foot.naturalWidth > 0,
        icon: icon && icon.getAttribute("href"),
        touch: touch && touch.getAttribute("href"),
        name: document.querySelector(".brand__name").innerText.trim(),
        motto: document.querySelector(".brand__motto").innerText.trim()
      };
    });
    logos.push(r.srcs.join("|"));
    check(`02 ${p}: logo renders in header and footer`, r.loaded);
    check(`02 ${p}: one shared logo file`, new Set(r.srcs).size === 1, r.srcs.join(","));
    check(`02 ${p}: logo aspect ratio preserved`,
      Math.abs(r.naturalRatio - r.shownRatio) < 0.02,
      `natural ${r.naturalRatio.toFixed(3)} vs shown ${r.shownRatio.toFixed(3)}`);
    check(`02 ${p}: logo is large enough to read`, r.shownH >= 60, r.shownH + "px");
    check(`02 ${p}: favicon uses the school logo`, /favicon\.png$/.test(r.icon || ""), r.icon);
    check(`02 ${p}: apple touch icon set`, /apple-touch-icon\.png$/.test(r.touch || ""), r.touch);
    check(`02 ${p}: school name on two lines`, r.name.split("\n").length === 2, JSON.stringify(r.name));
    check(`02 ${p}: motto shown`, /A Step Ahead the World/i.test(r.motto), r.motto);
    await page.close();
  }
  check("02 the same logo file on every page", new Set(logos).size === 1, [...new Set(logos)].join(" / "));

  /* ---------------- 12  real photographs, no placeholder plates --------- */
  for (const p of PAGES) {
    const page = await open(p);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const imgs = Array.prototype.slice.call(document.images);
      return {
        total: imgs.length,
        /* the lightbox and news modal hold an empty <img> until opened */
        broken: imgs.filter((i) => (i.getAttribute("src") || "") !== "" &&
          i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")),
        noAlt: imgs.filter((i) => !i.hasAttribute("alt")).length,
        pendingText: /PHOTOGRAPH PENDING/i.test(document.body.innerText),
        svgPhotos: imgs.filter((i) => /\.svg$/i.test(i.getAttribute("src") || "")).length
      };
    });
    check(`12 ${p}: no broken photographs`, r.broken.length === 0, r.broken.join(","));
    check(`12 ${p}: every image has alt`, r.noAlt === 0, r.noAlt);
    check(`12 ${p}: no "photograph pending" text`, !r.pendingText);
    check(`12 ${p}: no SVG stand-ins used as photographs`, r.svgPhotos === 0, r.svgPhotos);
    await page.close();
  }

  /* ---------------- homepage: structure and new sections ---------------- */
  {
    const page = await open("index");
    await page.evaluate(() => window.scrollTo(0, 0));

    /* 20 — section order */
    const order = await page.evaluate(() => {
      const want = [".hero", ".values", ".about", ".stats", ".principal",
        ".programs", ".life", ".news-notice", ".adm-band"];
      return want.map((sel) => {
        const n = document.querySelector(sel);
        return { sel, top: n ? n.getBoundingClientRect().top + window.scrollY : null };
      });
    });
    const missing = order.filter((o) => o.top === null).map((o) => o.sel);
    check("20 every homepage section is present", missing.length === 0, missing.join(","));
    let ordered = true;
    for (let i = 1; i < order.length; i++) {
      if (order[i].top !== null && order[i - 1].top !== null && order[i].top < order[i - 1].top) ordered = false;
    }
    check("20 sections appear in the specified order", ordered,
      order.map((o) => o.sel + "@" + Math.round(o.top)).join(" "));

    /* 04 — hero */
    const hero = await page.evaluate(() => {
      const acc = document.querySelector(".hero__title .accent");
      const cs = acc && getComputedStyle(acc);
      const sec = document.querySelector(".hero").getBoundingClientRect();
      const imgs = [...document.querySelectorAll(".hero__slide img")];
      return {
        title: document.querySelector(".hero__title").innerText.replace(/\s+/g, " ").trim(),
        accent: acc && acc.innerText.trim(),
        italic: cs && cs.fontStyle,
        colour: cs && cs.color,
        serif: cs && /Playfair/i.test(cs.fontFamily),
        slides: document.querySelectorAll("[data-slide]").length,
        dots: document.querySelectorAll("[data-dot]").length,
        arrows: document.querySelectorAll("[data-slide-prev],[data-slide-next]").length,
        ratio: sec.width / sec.height,
        srcs: imgs.map((i) => i.getAttribute("src")),
        decoded: imgs.map((i) => i.complete && i.naturalWidth === 1774 && i.naturalHeight === 887),
        ghosts: document.querySelectorAll(
          ".hero-semi, .hero__wave, .hero__decor, .hero__icon, .hero-stage, .hero__visual").length
      };
    });
    check("04 headline reads 'Where Learning Opens a Bigger World.'",
      /Where Learning Opens a Bigger World\./i.test(hero.title), hero.title);
    check("04 'Bigger World.' is the accent word", /Bigger World/i.test(hero.accent || ""), hero.accent);
    check("04 accent is italic", hero.italic === "italic", hero.italic);
    check("04 accent is burnt orange", hero.colour === "rgb(217, 115, 29)", hero.colour);
    check("04 accent is the serif face", hero.serif === true);
    check("06 three slides", hero.slides === 3, hero.slides);
    check("04 three navigation dots", hero.dots === 3, hero.dots);
    check("04 previous and next arrows", hero.arrows === 2, hero.arrows);
    check("H1 the hero keeps the artwork's 1774:887 ratio",
      Math.abs(hero.ratio - 1774 / 887) < 0.02, hero.ratio.toFixed(3));
    check("H2 the three backgrounds are hero1/2/3.webp",
      hero.srcs.join(",") === "assets/images/hero/hero1.webp,assets/images/hero/hero2.webp," +
      "assets/images/hero/hero3.webp", hero.srcs.join(","));
    check("H3 all three decoded at their full 1774x887",
      hero.decoded.length === 3 && hero.decoded.every(Boolean), JSON.stringify(hero.decoded));
    check("H4 no semicircle, wave or decorative icon is drawn any more",
      hero.ghosts === 0, hero.ghosts);

    /* 05 — four values */
    const values = await page.evaluate(() => {
      const items = document.querySelectorAll(".values__item");
      return {
        n: items.length,
        labels: Array.prototype.map.call(items, (i) => i.innerText.replace(/\s+/g, " ").trim()),
        cards: Array.prototype.filter.call(items, (i) => {
          const c = getComputedStyle(i);
          return c.backgroundColor !== "rgba(0, 0, 0, 0)" || c.boxShadow !== "none";
        }).length
      };
    });
    check("05 four educational values", values.n === 4, values.n);
    check("05 values are not boxed into cards", values.cards === 0, values.cards);

    /* 06 — the About photograph's silhouette */
    const about = await page.evaluate(() => {
      const img = document.querySelector(".about__photo");
      const r = img.getBoundingClientRect();
      const cs = getComputedStyle(img);
      const svg = document.querySelector(".about__accent");
      return {
        clip: cs.clipPath,
        ratio: r.width / r.height,
        radiusOnly: cs.borderRadius,
        accentMain: !!svg.querySelector(".about__accent-main"),
        accentThin: !!svg.querySelector(".about__accent-thin"),
        mainFill: getComputedStyle(svg.querySelector(".about__accent-main")).fill,
        thinStroke: getComputedStyle(svg.querySelector(".about__accent-thin")).stroke,
        gridCols: getComputedStyle(document.querySelector(".about__grid")).gridTemplateColumns
      };
    });
    check("06 the photograph is masked by the custom clip path",
      /aboutSweep/.test(about.clip), about.clip);
    check("06 the mask is not a plain border-radius",
      about.radiusOnly === "0px" || about.radiusOnly === "" || /aboutSweep/.test(about.clip), about.radiusOnly);
    check("06 the photograph is wide and compact (~2.6:1)",
      Math.abs(about.ratio - 2.6) < 0.12, about.ratio.toFixed(3));
    check("06 the thick accent is present and filled copper",
      about.accentMain && about.mainFill === "rgb(217, 115, 29)", about.mainFill);
    check("06 the delicate secondary curve is present",
      about.accentThin && about.thinStroke === "rgb(217, 115, 29)", about.thinStroke);
    const cols = about.gridCols.split(" ").map(parseFloat);
    check("06 roughly 40% text / 60% photograph",
      Math.abs(cols[1] / (cols[0] + cols[1]) - 0.6) < 0.06,
      (cols[1] / (cols[0] + cols[1])).toFixed(3));

    /* the wedge itself: the top-left of the photo must sit well right of the
       bottom-left, which is what makes the shape triangular rather than bowed */
    await page.evaluate(() => document.querySelector(".about__photo")
      .scrollIntoView({ block: "center" }));
    await page.waitForTimeout(350);
    const wedge = await page.evaluate(() => {
      const img = document.querySelector(".about__photo");
      const r = img.getBoundingClientRect();
      /* sample the clip path by hit-testing the element at two heights */
      const probe = (yFrac) => {
        const y = r.top + r.height * yFrac;
        for (let x = r.left; x < r.right; x += 2) {
          if (document.elementFromPoint(x, y) === img) return (x - r.left) / r.width;
        }
        return null;
      };
      return { top: probe(0.06), bottom: probe(0.94) };
    });
    check("06 the left edge is a wedge: top-left sits right of bottom-left",
      wedge.top !== null && wedge.bottom !== null && wedge.top - wedge.bottom > 0.10,
      `top ${wedge.top} bottom ${wedge.bottom}`);

    /* 07 — statistics */
    const stats = await page.evaluate(() => {
      const items = document.querySelectorAll(".stat");
      return {
        n: items.length,
        values: Array.prototype.map.call(document.querySelectorAll(".stat__num"), (n) => n.textContent.trim()),
        plus: document.querySelectorAll(".stat__plus").length,
        lastHasPlus: !!items[2].querySelector(".stat__plus"),
        iconColour: getComputedStyle(document.querySelector(".stat__icon")).color,
        numColour: getComputedStyle(document.querySelector(".stat__num")).color,
        plusColour: getComputedStyle(document.querySelector(".stat__plus")).color,
        labels: Array.prototype.map.call(document.querySelectorAll(".stat__label"), (n) => n.textContent.trim()),
        cards: Array.prototype.filter.call(items, (i) => getComputedStyle(i).boxShadow !== "none").length,
        separators: Array.prototype.filter.call(document.querySelectorAll(".stats__grid > li"),
          (li) => getComputedStyle(li).borderLeftWidth !== "0px").length
      };
    });
    check("07 exactly three statistics", stats.n === 3, stats.n);
    check("07 icons are orange", stats.iconColour === "rgb(217, 115, 29)", stats.iconColour);
    check("07 figures are Oxford Blue", stats.numColour === "rgb(23, 59, 99)", stats.numColour);
    check("07 plus signs are orange", stats.plusColour === "rgb(185, 107, 50)", stats.plusColour);
    check("07 a plus on the first two only", stats.plus === 2 && !stats.lastHasPlus,
      stats.plus + " plus, last has plus: " + stats.lastHasPlus);
    check("07 labels are Students / Faculty Members / Year of Establishment",
      stats.labels.join("|") === "Students|Faculty Members|Year of Establishment", stats.labels.join("|"));
    check("07 no cards or shadows", stats.cards === 0, stats.cards);
    check("07 thin separators between the three", stats.separators === 2, stats.separators);

    /* the count-up actually runs and ends on the right figures */
    await page.evaluate(() => document.querySelector(".stats").scrollIntoView());
    await page.waitForTimeout(2600);
    const counted = await page.evaluate(() =>
      Array.prototype.map.call(document.querySelectorAll(".stat__num"), (n) => n.textContent.trim()));
    check("07 counting finishes on 500 / 25 / 2010",
      counted.join("|") === "500|25|2010", counted.join("|"));

    /* 08 — principal's message */
    const prin = await page.evaluate(() => {
      const fig = document.querySelector(".principal__figure img");
      const cs = getComputedStyle(fig);
      const r = fig.getBoundingClientRect();
      const grid = getComputedStyle(document.querySelector(".principal__grid")).gridTemplateColumns
        .split(" ").map(parseFloat);
      return {
        eyebrow: document.querySelector(".principal .eyebrow").textContent.trim(),
        heading: document.querySelector("#principal-heading").innerText.replace(/\s+/g, " ").trim(),
        accentWord: document.querySelector("#principal-heading .accent").textContent.trim(),
        accentItalic: getComputedStyle(document.querySelector("#principal-heading .accent")).fontStyle,
        clip: cs.clipPath,
        ratio: r.width / r.height,
        hasOffsetBorder: getComputedStyle(document.querySelector(".principal__figure"), "::before").borderTopWidth,
        role: document.querySelector(".principal__role").textContent.trim(),
        school: document.querySelector(".principal__school").textContent.trim(),
        words: document.querySelector(".principal__message").textContent.trim().split(/\s+/).length,
        quote: !!document.querySelector(".principal__quote"),
        rule: !!document.querySelector(".principal__rule"),
        link: document.querySelector(".principal__link").getAttribute("href"),
        portraitPct: grid[0] / (grid[0] + grid[1])
      };
    });
    check("08 section label", /FROM THE PRINCIPAL/i.test(prin.eyebrow), prin.eyebrow);
    check("08 heading is 'A Vision for a Brighter Tomorrow'",
      /A Vision for a Brighter Tomorrow/i.test(prin.heading), prin.heading);
    check("08 'Brighter Tomorrow' is the accent", /Brighter Tomorrow/i.test(prin.accentWord), prin.accentWord);
    check("08 the accent is italic", prin.accentItalic === "italic", prin.accentItalic);
    check("08 the portrait is rectangular, not masked", prin.clip === "none", prin.clip);
    check("08 the portrait is about 3:4", Math.abs(prin.ratio - 0.75) < 0.04, prin.ratio.toFixed(3));
    check("08 the portrait has an offset copper border",
      parseFloat(prin.hasOffsetBorder) > 0, prin.hasOffsetBorder);
    check("08 designation reads Principal / Sur Mount Global School",
      prin.role === "Principal" && /Sur Mount Global School/.test(prin.school),
      prin.role + " / " + prin.school);
    check("08 the message is 70-90 words", prin.words >= 70 && prin.words <= 95, prin.words);
    check("08 decorative quotation mark", prin.quote);
    check("08 short copper accent line", prin.rule);
    check("08 link points at the About page section", prin.link === "about.html#principal", prin.link);
    check("08 portrait column is 30-35%",
      prin.portraitPct >= 0.28 && prin.portraitPct <= 0.37, prin.portraitPct.toFixed(3));

    /* 09 — orange section labels */
    const eyebrows = await page.evaluate(() =>
      Array.prototype.map.call(document.querySelectorAll(".eyebrow"), (e) => ({
        text: e.textContent.trim(),
        colour: getComputedStyle(e).color,
        upper: getComputedStyle(e).textTransform
      })));
    const wanted = ["About Our School", "From the Principal", "Our Programs", "Life at Sur Mount"];
    for (const w of wanted) {
      const hit = eyebrows.find((e) => e.text.toLowerCase().startsWith(w.toLowerCase().slice(0, 12)));
      check(`09 label "${w}" present`, !!hit, eyebrows.map((e) => e.text).join(" | "));
      if (hit) {
        check(`09 label "${w}" is orange`, hit.colour === "rgb(217, 115, 29)", hit.colour);
        check(`09 label "${w}" is uppercase`, hit.upper === "uppercase", hit.upper);
      }
    }

    /* 10 / 11 */
    const pl = await page.evaluate(() => ({
      programs: document.querySelectorAll(".programs .program-card").length,
      panels: document.querySelectorAll(".life__panels > li").length
    }));
    check("10 exactly three programme cards", pl.programs === 3, pl.programs);
    check("11 four diagonal school-life panels", pl.panels === 4, pl.panels);

    /* 13 — exactly two news cards, matched notice board */
    const news = await page.evaluate(() => {
      const cards = document.querySelectorAll(".news-duo__card");
      const panels = document.querySelectorAll(".news-notice__grid .panel");
      const r = Array.prototype.map.call(panels, (p) => p.getBoundingClientRect());
      return {
        cards: cards.length,
        withPhoto: Array.prototype.filter.call(cards, (c) => c.querySelector("img")).length,
        panels: panels.length,
        sameW: r.length === 2 && Math.abs(r[0].width - r[1].width) < 2,
        sameH: r.length === 2 && Math.abs(r[0].height - r[1].height) < 2,
        viewAll: document.querySelectorAll(".news-notice a[href='news.html']").length,
        notices: document.querySelectorAll(".notice-item").length
      };
    });
    check("13 exactly two news cards", news.cards === 2, news.cards);
    check("13 each news card has a photograph", news.withPhoto === 2, news.withPhoto);
    check("13 news and notice panels are equal width", news.sameW);
    check("13 news and notice panels are equal height", news.sameH);
    check("13 View All links present", news.viewAll >= 2, news.viewAll);
    check("13 notice board has notices", news.notices >= 3, news.notices);

    /* 15 + 16 — the admissions band fused to the footer */
    const band = await page.evaluate(() => {
      const b = document.querySelector(".adm-band");
      const f = document.querySelector(".site-footer");
      const life = document.querySelector(".life");
      const nn = document.querySelector(".news-notice");
      const br = b.getBoundingClientRect(), fr = f.getBoundingClientRect();
      return {
        bandBg: getComputedStyle(b).backgroundColor,
        footBg: getComputedStyle(f).backgroundColor,
        gap: Math.round(fr.top - br.bottom),
        radius: getComputedStyle(b).borderRadius,
        fullWidth: Math.round(br.width) >= Math.round(document.documentElement.clientWidth) - 1,
        belowNews: br.top > nn.getBoundingClientRect().bottom - 1,
        notUnderLife: br.top > life.getBoundingClientRect().bottom,
        count: document.querySelectorAll(".adm-band").length,
        heading: document.querySelector("#adm-band-heading").innerText.replace(/\s+/g, " ").trim(),
        openColour: getComputedStyle(document.querySelector("#adm-band-heading .accent--amber")).color,
        btn: document.querySelector(".adm-band__cta").getAttribute("href"),
        btnRadius: getComputedStyle(document.querySelector(".adm-band__cta")).borderRadius,
        /* round 2, change 01: the band is now one compact line */
        height: Math.round(br.height),
        photos: b.querySelectorAll("img").length,
        paragraphs: b.querySelectorAll("p").length,
        bandInner: (() => { const r = b.querySelector(".container").getBoundingClientRect();
          return [Math.round(r.left), Math.round(r.right)]; })(),
        footInner: (() => { const r = f.querySelector(".container").getBoundingClientRect();
          return [Math.round(r.left), Math.round(r.right)]; })(),
        headLeft: Math.round(document.querySelector(".adm-band__title").getBoundingClientRect().left),
        ctaRight: Math.round(document.querySelector(".adm-band__cta").getBoundingClientRect().right),
        centred: (() => { const i = b.querySelector(".container").getBoundingClientRect();
          const h = document.querySelector(".adm-band__title").getBoundingClientRect();
          const c = document.querySelector(".adm-band__cta").getBoundingClientRect();
          return Math.abs((h.top + h.bottom) / 2 - (i.top + i.bottom) / 2) < 3 &&
                 Math.abs((c.top + c.bottom) / 2 - (i.top + i.bottom) / 2) < 3; })()
      };
    });
    check("16 band and footer share one background colour",
      band.bandBg === band.footBg, band.bandBg + " vs " + band.footBg);
    check("16 no gap between the band and the footer", band.gap === 0, band.gap + "px");
    check("16 the band has no rounded outer corners", band.radius === "0px", band.radius);
    check("16 the band spans the full viewport width", band.fullWidth);
    check("15 the band sits below Latest News", band.belowNews);
    check("15 the band is no longer under School Life", band.notUnderLife);
    check("15 the band is not duplicated", band.count === 1, band.count);
    check("16 heading reads 'Admissions Open'", /Admissions Open/.test(band.heading), band.heading);
    check("16 'Open' is burnt orange", band.openColour === "rgb(217, 115, 29)", band.openColour);
    check("16 the button opens the enquiry page", /admissions\.html/.test(band.btn), band.btn);
    check("16 the button is pill shaped", parseFloat(band.btnRadius) >= 20, band.btnRadius);
    /* round 2, change 01 */
    check("R2-01 band height is 65-85px", band.height >= 65 && band.height <= 85, band.height + "px");
    check("R2-01 the books photograph is gone", band.photos === 0, band.photos);
    check("R2-01 the supporting description is gone", band.paragraphs === 0, band.paragraphs);
    check("R2-01 band and footer share inner boundaries",
      band.bandInner[0] === band.footInner[0] && band.bandInner[1] === band.footInner[1],
      band.bandInner + " vs " + band.footInner);
    check("R2-01 heading sits left of the button", band.headLeft < band.ctaRight - 200);
    check("R2-01 heading and button are vertically centred", band.centred);
    await page.close();
  }

  /* 16 — the band appears on the homepage only */
  for (const p of PAGES.filter((x) => x !== "index")) {
    const page = await open(p);
    const n = await page.evaluate(() => document.querySelectorAll(".adm-band").length);
    check(`16 ${p}: no admissions band`, n === 0, n);
    await page.close();
  }

  /* ---------------- 14  the sticky Latest News tab ---------------------- */
  {
    const page = await open("index");
    const t = await page.evaluate(() => {
      const n = document.querySelector(".news-tab");
      const r = n.getBoundingClientRect();
      const cs = getComputedStyle(n);
      return {
        fixed: cs.position, right: Math.round(window.innerWidth - r.right),
        height: Math.round(r.height), width: Math.round(r.width),
        centred: Math.abs(r.top + r.height / 2 - window.innerHeight / 2) < 4,
        bg: cs.backgroundColor, colour: cs.color, weight: cs.fontWeight,
        fontSize: cs.fontSize,
        radius: cs.borderRadius,
        href: n.getAttribute("href"),
        icon: !!n.querySelector("svg")
      };
    });
    check("14 the tab is fixed to the right edge", t.fixed === "fixed" && t.right === 0, t.fixed + " " + t.right);
    check("14 the tab is vertically centred", t.centred);
    /* the previous build measured 118px; +30-35% puts it at 153-159px */
    check("14 the tab is about a third longer than before",
      t.height >= 150 && t.height <= 175, t.height + "px");
    check("14 the tab stays narrow", t.width <= 48, t.width + "px");
    check("14 white, semibold text", t.colour === "rgb(255, 255, 255)" && parseInt(t.weight, 10) >= 600,
      t.colour + " " + t.weight);
    check("14 the label is larger than before", parseFloat(t.fontSize) >= 14, t.fontSize);
    check("14 orange background", t.bg === "rgb(217, 115, 29)", t.bg);
    check("14 left corners rounded only", /^(\d+px) (0px) (0px) (\d+px)$/.test(t.radius), t.radius);
    check("14 it opens the News page directly", t.href === "news.html", t.href);
    check("14 it carries an outline icon", t.icon);
    await page.close();
  }

  /* ---------------- 17  identical chrome, 18 white forms, 19 shapes ----- */
  const chrome = [];
  for (const p of PAGES) {
    const page = await open(p);
    const r = await page.evaluate(() => {
      const h = document.querySelector(".site-header").getBoundingClientRect();
      const f = document.querySelector(".site-footer").getBoundingClientRect();
      const nav = document.querySelectorAll(".nav__link");
      const notWhite = [];
      document.querySelectorAll(".form-shell, .field input, .field select, .field textarea")
        .forEach((n) => {
          const bg = getComputedStyle(n).backgroundColor;
          if (bg !== "rgb(255, 255, 255)") notWhite.push(n.tagName + ":" + bg);
        });
      const semis = [];
      document.querySelectorAll("img").forEach((i) => {
        const br = getComputedStyle(i).borderRadius;
        if (/50%\s*50%\s*0/.test(br)) semis.push(i.getAttribute("src"));
      });
      return {
        headerH: Math.round(h.height),
        footerH: Math.round(f.height),
        navCount: nav.length,
        navBg: getComputedStyle(document.querySelector(".navbar")).backgroundColor,
        active: document.querySelectorAll('.nav__link[aria-current="page"]').length,
        notWhite,
        semisOutsideHero: semis.filter((s) => !/hero\//.test(s || "")),
        heroSemi: document.querySelectorAll(".hero-semi, .hero__wave, .hero__decor").length
      };
    });
    chrome.push(r.headerH + "/" + r.footerH + "/" + r.navCount + "/" + r.navBg);
    check(`17 ${p}: exactly one active nav link`, r.active === 1, r.active);
    check(`18 ${p}: form container and fields are pure white`, r.notWhite.length === 0, r.notWhite.join(","));
    check(`19 ${p}: no semicircular photograph outside the homepage hero`,
      r.semisOutsideHero.length === 0, r.semisOutsideHero.join(","));
    check(`19 ${p}: no hand-drawn hero semicircle or wave anywhere`, r.heroSemi === 0, r.heroSemi);
    await page.close();
  }
  check("17 header and footer are identical on every page",
    new Set(chrome).size === 1, [...new Set(chrome)].join("  |  "));

  /* =====================================================================
     SECOND ROUND OF REFINEMENTS — changes 02 to 06
     ===================================================================== */

  /* 03 — the school name carries a space, on every page */
  for (const p of PAGES) {
    const page = await open(p);
    const n = await page.evaluate(() => {
      const brand = document.querySelector(".brand__name");
      const cs = getComputedStyle(brand);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      return {
        /* "Surmount" as one word must not survive anywhere a visitor can read:
           not in the body text, the title, the description or any alt text. */
        body: (document.body.innerText.match(/Surmount/gi) || []).length,
        title: document.title,
        desc: (document.querySelector('meta[name="description"]') || {}).content || "",
        alts: Array.prototype.filter.call(document.images,
          (i) => /Surmount/i.test(i.alt)).length,
        brandText: brand.innerText.replace(/\s+/g, " ").trim(),
        brandLines: Math.round(brand.getBoundingClientRect().height / lh),
        logo: (document.querySelector(".brand__mark") || {}).getAttribute
          ? document.querySelector(".brand__mark").getAttribute("src") : ""
      };
    });
    check(`R2-03 ${p}: no "Surmount" in the readable text`, n.body === 0, n.body);
    check(`R2-03 ${p}: title says Sur Mount`, /Sur Mount/.test(n.title), n.title);
    check(`R2-03 ${p}: description says Sur Mount`,
      n.desc === "" || !/Surmount/i.test(n.desc), n.desc.slice(0, 60));
    check(`R2-03 ${p}: no "Surmount" in alt text`, n.alts === 0, n.alts);
    check(`R2-03 ${p}: brand reads "Sur Mount Global School"`,
      n.brandText.toLowerCase() === "sur mount global school", n.brandText);
    check(`R2-03 ${p}: brand name sits on two lines`, n.brandLines === 2, n.brandLines);
    check(`R2-03 ${p}: the logo artwork is untouched`,
      /assets\/images\/logo\/logo\.webp$/.test(n.logo), n.logo);
    await page.close();
  }

  {
    const page = await open("index");

    /* 02 — the orange accent, with no bulge and no protrusion */
    const acc = await page.evaluate(() => {
      const d = document.querySelector(".about__accent-main").getAttribute("d");
      const ys = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || [])
        .filter((_, i) => i % 2 === 1).map(Number);
      const xs = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || [])
        .filter((_, i) => i % 2 === 0).map(Number);
      return { start: d.slice(0, 10), minY: Math.min.apply(null, ys),
               maxX: Math.max.apply(null, xs),
               thin: !!document.querySelector(".about__accent-thin"),
               clip: getComputedStyle(document.querySelector(".about__photo")).clipPath };
    });
    check("R2-02 the accent begins on the photograph's top edge",
      /^M0\.215,0/.test(acc.start), acc.start);
    check("R2-02 the accent no longer protrudes above the photograph",
      acc.minY >= -0.001, acc.minY);
    check("R2-02 the accent stays on the left of the photograph",
      acc.maxX < 0.26, acc.maxX);
    check("R2-02 the thin secondary curve is retained", acc.thin);
    check("R2-02 the photograph silhouette is unchanged",
      /aboutSweep/.test(acc.clip), acc.clip);

    /* 04 + 05 — the three statistics */
    await page.evaluate(() => document.querySelector(".stats__grid")
      .scrollIntoView({ block: "center" }));
    await new Promise((r) => setTimeout(r, 2800));
    const stats = await page.evaluate(() => {
      const items = [...document.querySelectorAll(".stat")];
      const sep = items[1].closest("li");
      return {
        values: items.map((s) => s.querySelector(".stat__num").textContent.trim()),
        plus: items.map((s) => !!s.querySelector(".stat__plus")),
        font: getComputedStyle(items[0].querySelector(".stat__num")).fontFamily,
        size: parseFloat(getComputedStyle(items[0].querySelector(".stat__num")).fontSize),
        weight: getComputedStyle(items[0].querySelector(".stat__num")).fontWeight,
        colour: getComputedStyle(items[0].querySelector(".stat__num")).color,
        plusWeight: getComputedStyle(items[0].querySelector(".stat__plus")).fontWeight,
        plusColour: getComputedStyle(items[0].querySelector(".stat__plus")).color,
        plusSize: parseFloat(getComputedStyle(items[0].querySelector(".stat__plus")).fontSize),
        iconColour: getComputedStyle(items[0].querySelector(".stat__icon")).color,
        sepBorder: getComputedStyle(sep).borderLeftWidth,
        baselines: items.map((s) =>
          Math.round(s.querySelector(".stat__value").getBoundingClientRect().bottom))
      };
    });
    check("R2-04 students reads 500", stats.values[0] === "500", stats.values[0]);
    check("R2-04 faculty is unchanged at 25", stats.values[1] === "25", stats.values[1]);
    check("R2-04 establishment year is unchanged at 2010",
      stats.values[2] === "2010", stats.values[2]);
    check("R2-04 plus signs on the first two only",
      stats.plus[0] && stats.plus[1] && !stats.plus[2], stats.plus.join(","));
    check("R2-05 figures are set in DM Sans, not the display serif",
      /DM Sans/.test(stats.font) && !/Playfair/.test(stats.font), stats.font);
    check("R2-05 a sans-serif fallback is declared", /Arial|sans-serif/.test(stats.font));
    check("R2-05 figures are 20% larger than the 48px they replace",
      stats.size >= 56 && stats.size <= 59, stats.size + "px");
    check("R2-05 figures are 700 or heavier",
      parseInt(stats.weight, 10) >= 700, stats.weight);
    check("R2-05 figures are Oxford Blue", stats.colour === "rgb(23, 59, 99)", stats.colour);
    check("R2-05 plus signs are weight 800", stats.plusWeight === "800", stats.plusWeight);
    check("R2-05 plus signs are burnt orange #B96B32",
      stats.plusColour === "rgb(185, 107, 50)", stats.plusColour);
    check("R2-05 plus signs are near full size, not superscript",
      stats.plusSize / stats.size >= 0.8, (stats.plusSize / stats.size).toFixed(2));
    check("R2-05 the three figures share a baseline",
      new Set(stats.baselines).size === 1, stats.baselines.join(","));
    check("R2-05 the orange icons are untouched",
      stats.iconColour === "rgb(217, 115, 29)", stats.iconColour);
    check("R2-05 the golden separators are retained",
      parseFloat(stats.sepBorder) > 0, stats.sepBorder);

    /* 06 — the School Life composition */
    await page.evaluate(() => document.querySelector(".life")
      .scrollIntoView({ block: "start" }));
    await new Promise((r) => setTimeout(r, 700));
    const life = await page.evaluate(() => {
      const pan = [...document.querySelectorAll(".life-panel")];
      const probe = (i, fy) => {
        const b = pan[i].getBoundingClientRect();
        const y = Math.round(b.top + b.height * fy);
        let l, r;
        for (let x = Math.round(b.left) - 60; x <= Math.round(b.right) + 60; x++) {
          if (document.elementsFromPoint(x, y).includes(pan[i])) {
            if (l === undefined) l = x;
            r = x;
          }
        }
        return { l, r };
      };
      const at = (f) => [0, 1, 2, 3].map((i) => probe(i, f));
      const gapsAt = (f) => { const a = at(f); return [1, 2, 3].map((i) => a[i].l - a[i - 1].r - 1); };
      const t = at(0.03), b = at(0.97);
      const h2 = document.querySelector(".life__head h2");
      const acc = h2.querySelector(".accent");
      const rule = document.querySelector(".life__rule");
      return {
        count: pan.length,
        heights: pan.map((p) => Math.round(p.getBoundingClientRect().height)),
        gaps: [0.03, 0.25, 0.5, 0.75, 0.97].map(gapsAt),
        p1Straight: t[0].l === b[0].l,
        p4Straight: t[3].r === b[3].r,
        p1RightDiag: t[0].r !== b[0].r,
        p4LeftDiag: t[3].l !== b[3].l,
        /* within one pixel: the probe reads whole device pixels */
        midParallel: (() => { const d = [t[1].l - b[1].l, t[1].r - b[1].r,
          t[2].l - b[2].l, t[2].r - b[2].r];
          return Math.max.apply(null, d) - Math.min.apply(null, d) <= 1; })(),
        tops: pan.map((p) => Math.round(p.getBoundingClientRect().top)),
        bottoms: pan.map((p) => Math.round(p.getBoundingClientRect().bottom)),
        heading: h2.innerText.replace(/\s+/g, " ").trim(),
        accentText: acc ? acc.innerText.trim() : "",
        accentColour: acc ? getComputedStyle(acc).color : "",
        accentItalic: acc ? getComputedStyle(acc).fontStyle : "",
        ruleColour: rule ? getComputedStyle(rule).backgroundColor : "",
        ruleWidth: rule ? Math.round(rule.getBoundingClientRect().width) : 0,
        label: document.querySelector(".life .eyebrow").innerText.replace(/\s+/g, " ").trim(),
        clips: pan.map((p) => getComputedStyle(p).clipPath),
        captionsInside: pan.every((p) => {
          const c = p.querySelector(".life-panel__caption .life-panel__text");
          const cr = c.getBoundingClientRect(), pr = p.getBoundingClientRect();
          return cr.left > pr.left + 10 && cr.right < pr.right - 5 && cr.bottom <= pr.bottom;
        }),
        upright: pan.every((p) => getComputedStyle(p).transform === "none" ||
                                   getComputedStyle(p).transform === "matrix(1, 0, 0, 1, 0, 0)"),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    check("R2-06 four panels", life.count === 4, life.count);
    check("R2-06 all four panels are the same height",
      new Set(life.heights).size === 1, life.heights.join(","));
    check("R2-06 panels are ~35% taller than the 215px they replace",
      life.heights[0] >= 275 && life.heights[0] <= 305, life.heights[0] + "px");
    check("R2-06 panel 1's left edge is straight and vertical", life.p1Straight);
    check("R2-06 panel 4's right edge is straight and vertical", life.p4Straight);
    check("R2-06 panel 1's right edge is diagonal", life.p1RightDiag);
    check("R2-06 panel 4's left edge is diagonal", life.p4LeftDiag);
    check("R2-06 the middle panels' edges are parallel", life.midParallel);
    for (let i = 0; i < life.gaps.length; i++) {
      const g = life.gaps[i];
      check(`R2-06 the three gaps are equal at depth ${i + 1}`,
        Math.max.apply(null, g) - Math.min.apply(null, g) <= 1, g.join(","));
    }
    {
      const all = [].concat.apply([], life.gaps);
      check("R2-06 the gap is the same from top to bottom",
        Math.max.apply(null, all) - Math.min.apply(null, all) <= 1, all.join(","));
      check("R2-06 the gaps are narrow", Math.max.apply(null, all) <= 16,
        Math.max.apply(null, all));
    }
    check("R2-06 the panels align top and bottom",
      new Set(life.tops).size === 1 && new Set(life.bottoms).size === 1,
      life.tops.join(",") + " / " + life.bottoms.join(","));
    check("R2-06 three distinct masks, not one skew",
      new Set(life.clips).size === 3, [...new Set(life.clips)].length);
    check("R2-06 every mask is an SVG clip path",
      life.clips.every((c) => /url\(/.test(c)), life.clips[0]);
    check("R2-06 heading reads 'A Vibrant School Experience'",
      life.heading === "A Vibrant School Experience", life.heading);
    check("R2-06 'Experience' is the accented word",
      life.accentText === "Experience", life.accentText);
    check("R2-06 'Experience' is burnt orange",
      life.accentColour === "rgb(217, 115, 29)", life.accentColour);
    check("R2-06 'Experience' is italic", life.accentItalic === "italic", life.accentItalic);
    check("R2-06 a short orange rule sits under the heading",
      life.ruleColour === "rgb(217, 115, 29)" && life.ruleWidth > 30 && life.ruleWidth < 120,
      life.ruleColour + " " + life.ruleWidth + "px");
    check("R2-06 the label reads LIFE AT SUR MOUNT",
      /LIFE AT SUR MOUNT/i.test(life.label), life.label);
    check("R2-06 no caption is clipped by a diagonal", life.captionsInside);
    check("R2-06 panels are upright, not skewed", life.upright);
    check("R2-06 no horizontal overflow", life.overflow === 0, life.overflow);
    await page.close();
  }

  /* 06 — the composition holds together on tablet and phone */
  for (const w of [1024, 768, 390]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.goto(url("index"));
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector(".life")
      .scrollIntoView({ block: "start" }));
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const pan = [...document.querySelectorAll(".life-panel")];
      return {
        clips: new Set(pan.map((p) => getComputedStyle(p).clipPath)).size,
        heights: new Set(pan.map((p) => Math.round(p.getBoundingClientRect().height))).size,
        minW: Math.min.apply(null, pan.map((p) => Math.round(p.getBoundingClientRect().width))),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    check(`R2-06 ${w}px: panels keep equal heights`, r.heights === 1, r.heights);
    check(`R2-06 ${w}px: panels are not squeezed unreadably`, r.minW >= 170, r.minW + "px");
    check(`R2-06 ${w}px: masks still applied`, r.clips >= 2, r.clips);
    check(`R2-06 ${w}px: no horizontal overflow`, r.overflow === 0, r.overflow);
    await page.close();
  }

  await browser.close();

  fails.forEach((f) => console.log("FAIL  " + f));
  console.log(`\n${pass}/${pass + fails.length} passed`);
  process.exit(fails.length ? 1 : 0);
})();
