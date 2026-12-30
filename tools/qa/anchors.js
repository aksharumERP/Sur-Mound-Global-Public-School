const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const site = process.argv[2];
  const b = await chromium.launch({ channel: 'chrome' });
  const cases = [
    ['academics.html', 'early-learning', 1440], ['academics.html', 'primary-education', 1440],
    ['academics.html', 'secondary-education', 1440], ['academics.html', 'early-learning', 768],
    ['academics.html', 'early-learning', 430], ['school-life.html', 'cultural', 1440], ['school-life.html', 'sports', 430],
    ['news.html', 'notices', 1440], ['admissions.html', 'enquiry', 1440],
    ['admissions.html', 'enquiry', 430],
  ];
  let bad = 0;
  for (const [page, id, w] of cases) {
    const url = 'file:///' + path.resolve(site, page).replace(/\\/g, '/') + '#' + id;
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(url); await p.waitForTimeout(900);
    const r = await p.evaluate((id) => {
      const t = document.getElementById(id); if (!t) return { missing: true };
      const h = document.querySelector('.site-header').getBoundingClientRect();
      const head = t.querySelector('h1,h2,h3') || t;
      return { headerBottom: +h.bottom.toFixed(1), headingTop: +head.getBoundingClientRect().top.toFixed(1) };
    }, id);
    if (r.missing) { console.log(`  ${page}#${id} @${w}  TARGET MISSING`); bad++; await p.close(); continue; }
    const ok = r.headingTop >= r.headerBottom - 1;
    if (!ok) bad++;
    console.log(`  ${page.padEnd(16)}#${id.padEnd(20)} @${String(w).padStart(4)}  header ends ${r.headerBottom}  heading at ${r.headingTop}  ${ok ? 'CLEAR' : '*** HIDDEN UNDER HEADER ***'}`);
    await p.close();
  }
  await b.close();
  console.log(bad === 0 ? '\nANCHOR OFFSETS: PASS — no heading lands under the sticky header'
                        : `\nANCHOR OFFSETS: ${bad} FAILURE(S)`);
})();
