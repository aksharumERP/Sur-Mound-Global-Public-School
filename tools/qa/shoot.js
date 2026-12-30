// Screenshot + console-error harness for the Sur Mount Global School build.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SITE = process.argv[2];
const OUT = process.argv[3];
const pages = (process.argv[4] || 'index').split(',');
const widths = (process.argv[5] || '1440,430').split(',').map(Number);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  const problems = [];

  for (const name of pages) {
    for (const w of widths) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: w < 700 ? 900 : 1000 },
        deviceScaleFactor: 1,
        isMobile: w < 700,
        hasTouch: w < 700,
      });
      const page = await ctx.newPage();

      page.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') {
          problems.push(`[${name}@${w}] console.${m.type()}: ${m.text()}`);
        }
      });
      page.on('pageerror', (e) => problems.push(`[${name}@${w}] pageerror: ${e.message}`));
      page.on('requestfailed', (r) => {
        const u = r.url();
        if (!u.startsWith('https://fonts.')) {
          problems.push(`[${name}@${w}] requestfailed: ${u} — ${r.failure()?.errorText}`);
        }
      });
      page.on('response', (r) => {
        if (r.status() >= 400 && !r.url().startsWith('https://fonts.')) {
          problems.push(`[${name}@${w}] HTTP ${r.status()}: ${r.url()}`);
        }
      });

      const file = 'file:///' + path.join(SITE, name + '.html').replace(/\\/g, '/');
      await page.goto(file, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);

      // Scroll through so IntersectionObserver reveals fire, then return.
      await page.evaluate(async () => {
        const frame = () =>
          new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const step = window.innerHeight * 0.6;
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await frame();
          await new Promise((r) => setTimeout(r, 260));
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 400));
      });
      await page.waitForTimeout(900);

      // Report anything the reveal observer never got to (site bug vs artifact).
      const unrevealed = await page.evaluate(() =>
        document.querySelectorAll('[data-reveal]:not(.is-revealed)').length
      );
      if (unrevealed) {
        problems.push(`[${name}@${w}] ${unrevealed} element(s) still unrevealed`);
      }

      // Horizontal overflow check
      const overflow = await page.evaluate(() => {
        const d = document.documentElement;
        return { scrollW: d.scrollWidth, clientW: d.clientWidth };
      });
      if (overflow.scrollW > overflow.clientW + 1) {
        problems.push(
          `[${name}@${w}] HORIZONTAL OVERFLOW: scrollWidth ${overflow.scrollW} > clientWidth ${overflow.clientW}`
        );
      }

      await page.screenshot({
        path: path.join(OUT, `${name}-${w}.png`),
        fullPage: true,
      });
      await ctx.close();
    }
  }

  await browser.close();
  if (problems.length) {
    console.log('PROBLEMS:\n' + [...new Set(problems)].join('\n'));
  } else {
    console.log('No console errors, failed requests or horizontal overflow.');
  }
})();
