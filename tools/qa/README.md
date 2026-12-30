# Visual and functional QA harnesses

Playwright scripts used to verify the site before delivery. Not served to
visitors.

Playwright's own browser downloads are not installed on this machine, so these
drive **system Chrome**. Run them from a directory that has Playwright
installed, pointing `NODE_PATH` at it:

    export NODE_PATH="c:/Users/PRITHIRAJ/Desktop/Aksharum/Sunshine/node_modules"
    cd "c:/Users/PRITHIRAJ/Desktop/Aksharum/Sunshine"
    node <script> "<path to surmount-global-school>" [args]

| Script | What it checks |
| --- | --- |
| `shoot.js <site> <outdir> <page> <width>` | Screenshots one page at one width; reports console errors, failed requests, horizontal overflow and any element left unrevealed by the scroll observer. |
| `interact.js <site>` | 56 behavioural assertions: hero slideshow (frame stays fixed, autoplay, dots, arrows, keyboard, swipe, reduced motion), navigation drawer, gallery lightbox, FAQ accordion, news filters and modal, and form validation — including that a valid submit never claims false success. |
| `hero_fit.js <site>` | Checks that the hero headline, description and buttons clear the photographic collage in the background artwork at every desktop width, and reports the tightest gap. Below 1024px the hero stacks, so there is nothing to clash. |
| `anchors.js <site>` | Checks that a link to an in-page anchor leaves its heading clear of the sticky header. |
| `verify_changes.js <site>` | 45 assertions for the approved design: top bar contents, header/footer identical across all seven pages, exactly two homepage news cards, matched news/notice panels, the sticky news tab, pure-white forms, no semicircular photographs outside the homepage hero, the four-line hero headline, and that the hero shows the three supplied background compositions at their full 1774x887 with no hand-drawn semicircle, wave or decorative icon left anywhere. |

A full responsive sweep is 7 pages x 8 widths = 56 Chrome launches and takes
several minutes; run it in the background.
