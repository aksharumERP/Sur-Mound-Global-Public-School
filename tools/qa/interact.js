// Functional QA for the Sur Mount Global School build.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SITE = process.argv[2];
const url = (p) => 'file:///' + path.join(SITE, p).replace(/\\/g, '/');

const results = [];
const ok = (n, c, d = '') => results.push(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ' — ' + d : ''}`);

/* Change 04: the homepage opens the admission enquiry popup about a second
   after load, and its backdrop swallows clicks until it is closed — exactly
   as it does for a visitor. Every homepage check below therefore dismisses it
   first, the same way a visitor would, before touching the page underneath. */
async function dismissEnquiry(page) {
  const modal = await page.$('[data-enquiry-modal]');
  if (!modal) return;
  await page.waitForTimeout(1500);
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => document.querySelector('[data-enquiry-modal]').hasAttribute('hidden'),
    null, { timeout: 4000 }
  ).catch(() => {});
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });

  // ===================================================== HERO SLIDESHOW ====
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url('index.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);

    /* The hero is now three complete background compositions that crossfade,
       so the invariant is the same one as before, read off different parts:
       the picture's own box and the headline must not stir between slides. */
    const snap = () => page.evaluate(() => {
      const media = document.querySelector('.hero__media');
      const r = media.getBoundingClientRect();
      const title = document.querySelector('.hero__title');
      const tr = title.getBoundingClientRect();
      return {
        active: [...document.querySelectorAll('.hero__slide')]
          .findIndex((s) => s.classList.contains('is-active')),
        arch: [r.x, r.y, r.width, r.height].map((n) => +n.toFixed(1)).join(','),
        archTransform: getComputedStyle(media).transform,
        title: [tr.x, tr.y, tr.width].map((n) => +n.toFixed(1)).join(','),
        titleText: title.textContent.replace(/\s+/g, ' ').trim(),
        dots: [...document.querySelectorAll('.hero__dot')]
          .map((d) => d.getAttribute('aria-selected')).join(','),
        src: document.querySelector('.hero__slide.is-active img')
          .getAttribute('src').split('/').pop(),
      };
    });

    const a = await snap();
    ok('Hero starts on slide 1', a.active === 0, `active=${a.active}`);
    ok('Hero has 3 slides + 3 dots', a.dots.split(',').length === 3);
    ok('Slide 1 dot selected', a.dots === 'true,false,false', a.dots);

    // Autoplay
    await page.waitForTimeout(5600);
    const b = await snap();
    ok('Autoplay advances after 5s', b.active === 1, `active=${b.active}`);

    // The frame must not move, resize or rotate; nothing outside it changes.
    ok('Background frame is fixed (position/size)', a.arch === b.arch, `${a.arch} vs ${b.arch}`);
    ok('Background never rotates or scales', a.archTransform === b.archTransform);
    ok('Slide 1 shows hero1.webp', a.src === 'hero1.webp', a.src);
    ok('Slide 2 shows hero2.webp', b.src === 'hero2.webp', b.src);
    ok('Headline unchanged', a.title === b.title && a.titleText === b.titleText);

    // Next arrow
    await page.click('[data-slide-next]');
    await page.waitForTimeout(1100);
    const c = await snap();
    ok('Next arrow advances', c.active === 2, `active=${c.active}`);
    ok('Frame still fixed after manual nav', c.arch === a.arch);
    ok('Slide 3 shows hero3.webp', c.src === 'hero3.webp', c.src);

    // Loop forward
    await page.click('[data-slide-next]');
    await page.waitForTimeout(1100);
    ok('Loops 3 -> 1', (await snap()).active === 0);

    // Prev arrow loops backwards
    await page.click('[data-slide-prev]');
    await page.waitForTimeout(1100);
    ok('Prev arrow loops 1 -> 3', (await snap()).active === 2);

    // Dot click
    await page.click('#hero-dot-2');
    await page.waitForTimeout(1100);
    const d = await snap();
    ok('Dot jumps to slide 2', d.active === 1);
    ok('Dot aria-selected tracks', d.dots === 'false,true,false', d.dots);

    // Keyboard
    await page.focus('#hero-dot-2');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(1000);
    ok('ArrowRight advances', (await snap()).active === 2);
    await page.keyboard.press('Home');
    await page.waitForTimeout(1000);
    ok('Home returns to slide 1', (await snap()).active === 0);

    // Autoplay pauses while the pointer is over the carousel
    await page.hover('.hero__media', { position: { x: 60, y: 40 } });
    const before = (await snap()).active;
    await page.waitForTimeout(6000);
    ok('Autoplay pauses on hover', (await snap()).active === before);

    // Exactly one slide visible at a time
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('.hero__slide')]
        .filter((s) => +getComputedStyle(s).opacity > 0.5).length);
    ok('Exactly one background visible', visible === 1, `visible=${visible}`);

    /* Nothing of the old hand-drawn hero may survive anywhere on the page. */
    const ghosts = await page.evaluate(() => document.querySelectorAll(
      '.hero-semi, .hero-semi__glass, .hero-semi__slide, .hero-semi__icon, ' +
      '.hero__wave, .hero__decor, .hero__icon, .hero-stage, .hero__visual').length);
    ok('No leftover semicircle, wave or decorative icon', ghosts === 0, `found=${ghosts}`);

    /* All three files really reached the browser and really decoded. */
    const loaded = await page.evaluate(() =>
      [...document.querySelectorAll('.hero__slide img')].map((i) => ({
        src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0,
        size: i.naturalWidth + 'x' + i.naturalHeight })));
    ok('Three background images, all decoded',
      loaded.length === 3 && loaded.every((i) => i.ok),
      JSON.stringify(loaded));
    ok('They are hero1/2/3.webp at 1774x887',
      loaded.every((i, n) => i.src.endsWith(`hero${n + 1}.webp`) && i.size === '1774x887'),
      JSON.stringify(loaded.map((i) => i.src + '@' + i.size)));

    await ctx.close();
  }

  // ====================================================== NAVIGATION =======
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const pages = ['index', 'about', 'academics', 'school-life', 'admissions', 'news', 'contact'];
    let broken = [];
    for (const p of pages) {
      await page.goto(url(p + '.html'), { waitUntil: 'domcontentloaded' });
      await dismissEnquiry(page);
      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
      for (const h of hrefs) {
        if (!h || h.startsWith('#') || h.startsWith('tel:') || h.startsWith('http') || h === '#') continue;
        const file = h.split('#')[0];
        if (!file) continue;
        if (!fs.existsSync(path.join(SITE, file))) broken.push(`${p}.html -> ${h}`);
      }
      // aria-current must mark exactly one nav item
      const cur = await page.evaluate(() =>
        document.querySelectorAll('.nav__link[aria-current="page"]').length);
      ok(`${p}.html marks its own nav item`, cur === 1, `count=${cur}`);
    }
    ok('No broken internal links', broken.length === 0, broken.join('; '));
    await ctx.close();
  }

  // ====================================================== MOBILE NAV =======
  {
    const ctx = await browser.newContext({
      viewport: { width: 430, height: 900 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(url('index.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);

    ok('Hamburger visible on mobile', await page.isVisible('[data-nav-toggle]'));
    await page.click('[data-nav-toggle]');
    await page.waitForTimeout(450);
    ok('Drawer opens', await page.evaluate(() => document.body.classList.contains('nav-open')));
    ok('Toggle aria-expanded=true',
      await page.getAttribute('[data-nav-toggle]', 'aria-expanded') === 'true');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(450);
    ok('Escape closes drawer',
      await page.evaluate(() => !document.body.classList.contains('nav-open')));

    await page.click('[data-nav-toggle]');
    await page.waitForTimeout(400);
    // Click the sliver of backdrop left of the drawer, not the viewport centre
    // (the drawer covers that, and the click would land on a nav link).
    await page.mouse.click(8, 500);
    await page.waitForTimeout(450);
    ok('Backdrop closes drawer',
      await page.evaluate(() => !document.body.classList.contains('nav-open')));

    // Hero order on mobile: the words must sit above the picture
    const order = await page.evaluate(() => {
      const c = document.querySelector('.hero__content').getBoundingClientRect();
      const v = document.querySelector('.hero__media').getBoundingClientRect();
      return { stacked: c.bottom <= v.top + 1, c: Math.round(c.bottom), v: Math.round(v.top) };
    });
    ok('Mobile: hero content above the picture', order.stacked, `${order.c} vs ${order.v}`);
    await ctx.close();
  }

  // ========================================================= GALLERY =======
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url('school-life.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);

    await page.click('[data-gallery-item]:nth-of-type(1)');
    await page.waitForTimeout(400);
    const isOpen = () => page.evaluate(() =>
      document.querySelector('[data-lightbox]').classList.contains('is-open'));
    ok('Lightbox opens', await isOpen());

    const src1 = await page.getAttribute('[data-lightbox-img]', 'src');
    const count1 = await page.textContent('[data-lightbox-counter]');
    await page.click('[data-lightbox-next]');
    await page.waitForTimeout(300);
    const src2 = await page.getAttribute('[data-lightbox-img]', 'src');
    ok('Lightbox next changes image', src1 !== src2, `${count1} -> ${await page.textContent('[data-lightbox-counter]')}`);

    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(300);
    ok('Lightbox ArrowLeft goes back',
      await page.getAttribute('[data-lightbox-img]', 'src') === src1);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    ok('Escape closes lightbox', !(await isOpen()));
    await ctx.close();
  }

  // =========================================================== FORMS =======
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url('admissions.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);

    // Empty submit -> validation errors, no success
    await page.click('button[type="submit"]');
    await page.waitForTimeout(300);
    const invalid = await page.evaluate(() =>
      document.querySelectorAll('[aria-invalid="true"]').length);
    ok('Empty submit flags invalid fields', invalid >= 4, `invalid=${invalid}`);

    const status1 = (await page.textContent('[data-form-status]')) || '';
    ok('Empty submit shows an error, not success',
      /correct the highlighted/i.test(status1), status1.slice(0, 60));

    // Bad phone
    await page.fill('#adm-parent', 'Anita Sharma');
    await page.fill('#adm-student', 'Rohan Sharma');
    await page.fill('#adm-phone', '12');
    await page.fill('#adm-class', 'Class 1');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(300);
    ok('Short phone rejected',
      await page.getAttribute('#adm-phone', 'aria-invalid') === 'true');

    // Bad email
    await page.fill('#adm-phone', '9876543210');
    await page.fill('#adm-email', 'not-an-email');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(300);
    ok('Invalid email rejected',
      await page.getAttribute('#adm-email', 'aria-invalid') === 'true');

    // Fully valid -> must NOT claim success
    await page.fill('#adm-email', 'parent@example.com');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(400);
    const status2 = (await page.textContent('[data-form-status]')) || '';
    ok('Valid submit does NOT claim success',
      !/thank you|received|success|submitted successfully/i.test(status2));
    ok('Valid submit says submission is not connected',
      /not yet connected/i.test(status2) && /has not been sent|not.*sent/i.test(status2),
      status2.slice(0, 80));

    // Accordion
    const firstOpen = () => page.evaluate(() =>
      document.querySelector('.faq__item').classList.contains('is-open'));
    ok('Accordion starts closed', !(await firstOpen()));
    await page.click('#faq-trigger-1');
    await page.waitForTimeout(400);
    ok('Accordion opens', await firstOpen());
    ok('Accordion aria-expanded=true',
      await page.getAttribute('#faq-trigger-1', 'aria-expanded') === 'true');
    await page.click('#faq-trigger-2');
    await page.waitForTimeout(400);
    ok('Single-open accordion closes the previous panel', !(await firstOpen()));
    await ctx.close();
  }

  // ============================================================ NEWS =======
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url('news.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);

    const shown = () => page.evaluate(() =>
      [...document.querySelectorAll('[data-news-card]')].filter((c) => !c.hidden).length);
    const total = await page.evaluate(() =>
      document.querySelectorAll('[data-news-card]').length);
    ok('News cards render from config', total === 6, `total=${total}`);
    ok('All shown by default', (await shown()) === 6);

    await page.click('[data-filter="events"]');
    await page.waitForTimeout(300);
    const ev = await shown();
    ok('Category filter narrows the grid', ev > 0 && ev < 6, `events=${ev}`);
    ok('Filter aria-pressed updates',
      await page.getAttribute('[data-filter="events"]', 'aria-pressed') === 'true');

    await page.click('[data-filter="all"]');
    await page.waitForTimeout(300);
    ok('"All" restores every card', (await shown()) === 6);

    // Detail modal
    await page.click('[data-news-open]');
    await page.waitForTimeout(400);
    const modalOpen = () => page.evaluate(() =>
      document.querySelector('[data-news-modal]').classList.contains('is-open'));
    ok('News modal opens', await modalOpen());
    const t = await page.textContent('[data-modal-title]');
    ok('Modal shows a title', !!t && t.trim().length > 0, t);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    ok('Escape closes news modal', !(await modalOpen()));

    // Notices
    const notices = await page.evaluate(() =>
      document.querySelectorAll('[data-notice-list] .notice-item').length);
    ok('Notice board renders', notices === 4, `notices=${notices}`);
    await ctx.close();
  }

  // ============================================== REDUCED MOTION ===========
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(url('index.html'), { waitUntil: 'networkidle' });
    await dismissEnquiry(page);
    const before = await page.evaluate(() =>
      [...document.querySelectorAll('.hero__slide')]
        .findIndex((s) => s.classList.contains('is-active')));
    await page.waitForTimeout(6500);
    const after = await page.evaluate(() =>
      [...document.querySelectorAll('.hero__slide')]
        .findIndex((s) => s.classList.contains('is-active')));
    ok('Reduced motion disables autoplay', before === after, `${before} -> ${after}`);

    const revealed = await page.evaluate(() =>
      document.querySelectorAll('[data-reveal]:not(.is-revealed)').length);
    ok('Reduced motion still shows all content', revealed === 0, `hidden=${revealed}`);
    await ctx.close();
  }

  await browser.close();

  const fails = results.filter((r) => r.startsWith('FAIL'));
  console.log(results.join('\n'));
  console.log(`\n${results.length - fails.length}/${results.length} passed`);
  if (fails.length) process.exitCode = 1;
})();
