/* hero_fit.js — the hero text must never run into the photographic collage.
 *
 * The three hero backgrounds are complete compositions: ivory ground, a
 * semicircular collage, the lightbulb and rocket, and the orange and navy
 * curves. The headline, description and buttons are ordinary HTML laid over
 * the ivory the artwork leaves clear on the left, so the only thing that can
 * go wrong as the window changes size is the words reaching the pictures.
 *
 * The collage's outline was fitted to the artwork itself (tools/hero_photos.py)
 * and is an ellipse in the source image's own pixels:
 *
 *     centre x 1120, foot y 797, semi-axes a 631.9 and b 717.1
 *
 * which puts its apex at y 80 and its feet at x 488 and x 1752. Because the
 * hero holds the artwork's 1774:887 ratio, source pixels and CSS pixels differ
 * by one scale factor, so the outline can be checked against the real, rendered
 * position of every line of text.
 *
 *   node tools/qa/hero_fit.js <site-root>
 */
const { chromium } = require('playwright');
const path = require('path');

const DOME = { cx: 1120, foot: 797, a: 631.9, b: 717.1, W: 1774 };
const MARGIN = 12;                 // CSS px of air we insist on
const WIDTHS = [1920, 1600, 1440, 1366, 1280, 1120, 1024, 950];

/* The collage's left edge at a given height, both in source pixels. */
function domeLeft(ySrc) {
  const dy = DOME.foot - ySrc;
  if (dy <= 0 || dy >= DOME.b) return Infinity;      // below the feet, or above the apex
  return DOME.cx - DOME.a * Math.sqrt(1 - (dy / DOME.b) ** 2);
}

(async () => {
  const site = process.argv[2];
  if (!site) { console.error('usage: node hero_fit.js <site-root>'); process.exit(2); }
  const url = 'file:///' + path.resolve(site, 'index.html').replace(/\\/g, '/');
  const browser = await chromium.launch({ channel: 'chrome' });
  let bad = 0;
  let tightest = { gap: Infinity };

  for (const w of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.goto(url);
    await page.waitForTimeout(500);

    const r = await page.evaluate(() => {
      const hero = document.querySelector('.hero').getBoundingClientRect();
      const media = document.querySelector('.hero__media').getBoundingClientRect();
      const items = [];
      /* every rendered line of text, measured as ink rather than as a box:
         a block box runs the full column width even when the words do not. */
      const walk = document.createTreeWalker(
        document.querySelector('.hero__content'), NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        if (!n.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const box of range.getClientRects()) {
          if (box.width < 1) continue;
          items.push({ what: n.textContent.trim().slice(0, 26),
                       right: box.right - hero.left,
                       yMid: (box.top + box.bottom) / 2 - hero.top });
        }
      }
      /* the buttons are boxes, so they are taken whole */
      for (const el of document.querySelectorAll('.hero__actions .btn')) {
        const box = el.getBoundingClientRect();
        items.push({ what: '[button] ' + el.textContent.trim().slice(0, 18),
                     right: box.right - hero.left,
                     yMid: (box.top + box.bottom) / 2 - hero.top });
      }
      return { heroW: hero.width, heroH: hero.height,
               stacked: media.top - hero.top > 1, items };
    });

    if (r.stacked) {           // below 900px the words sit above the picture
      console.log(String(w).padStart(5) + 'px  stacked layout — no overlap possible');
      await page.close();
      continue;
    }

    const scale = r.heroW / DOME.W;            // CSS px per source px
    let worst = { gap: Infinity };
    for (const it of r.items) {
      const edge = domeLeft(it.yMid / scale) * scale;
      const gap = edge - it.right;
      if (gap < worst.gap) worst = { gap, what: it.what };
    }
    const pass = worst.gap >= MARGIN;
    if (!pass) bad++;
    if (worst.gap < tightest.gap) tightest = { gap: worst.gap, w, what: worst.what };
    console.log(String(w).padStart(5) + 'px  hero ' +
      Math.round(r.heroW) + 'x' + Math.round(r.heroH) +
      '  tightest ' + (worst.gap === Infinity ? 'clear of the collage'
        : worst.gap.toFixed(0).padStart(4) + 'px on ' + JSON.stringify(worst.what)) +
      (pass ? '' : '   <-- FAIL'));
    await page.close();
  }

  await browser.close();
  console.log(bad === 0
    ? `\nALL WIDTHS: the hero text clears the collage (tightest ` +
      `${tightest.gap === Infinity ? 'n/a' : tightest.gap.toFixed(0) + 'px at ' + tightest.w + 'px'})`
    : `\n${bad} WIDTH(S) FAILED — text within ${MARGIN}px of the collage`);
  process.exit(bad === 0 ? 0 : 1);
})();
