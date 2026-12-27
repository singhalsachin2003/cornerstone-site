# Readiness check page (`/ready/`): developer handoff

A new page for cornerstone.groundlearn.com with a free CFA/FRM readiness check. It is a static page with plain HTML, CSS and JavaScript, built on the site's existing `site.css` tokens. It needs no build step and has no dependencies.

- Branch: `readiness-checker` (only adds files under `ready/`; nothing outside that folder changes)
- Live preview of the design: shared separately as a link
- Status: design and logic are done. Content needs expert review before launch (see the checklist below)

## Files

| File | What it is |
| --- | --- |
| `ready/index.html` | The page: hero, two-check overview, the checker, comparison table, FAQ, closing band, footer. Loads `../site.css` and `ready.css` |
| `ready/ready.css` | Styles for this page only, using the existing tokens (`--color-night`, `--color-accent` and so on) |
| `ready/ready.js` | The whole checker: questions, steps, scoring, and the result screens. Runs in the browser; sends nothing |
| `ready/README.md` | This file |

## How it works

The start screen offers two checks. The `?check=a` or `?check=b` URL parameter opens one directly, which is useful for social links.

**Check A, "Should I start CFA or FRM?"**
1. Eligibility. Student (when they graduate), graduate, or working without a degree (years of experience). Questions that don't apply are skipped.
2. Fit. Career goal picks CFA, FRM, or "CFA first"; a question on comfort with numbers.
3. Foundation check. 8 questions (array `FOUNDATION`).
4. Study hours a week.
5. Result. A verdict (start now / 4-week sprint first / 6 to 8 week foundation first / wait until eligible), a score range (score -8 to +6), hours and weeks to exam-ready (300 hours for CFA Level I, from CFA Institute's "successful candidates report over 300 hours"; 240 for FRM Part I, from GARP's FAQ survey; plus 0/25/45 sprint hours), and a starter plan.

**Check B, "Am I ready for exam day?" (CFA Level I)**
1. Weeks left, hours a week, hours done, mocks taken.
2. Self-rating from 1 to 5 for each of the 10 topics (array `TOPICS`, with midpoints of the **2027** Level I topic weights from CFA Institute's Level I exam page).
3. A timed quiz with 1 question per topic (object `LEVEL1`), each with three options like the real Level I exam. Each question shows a timer against the 90-second exam pace. There is no Back button, as in the exam.
4. Result. A weighted score with a range (-10 to +8), a verdict, a gap map sorted by `weight x (1 - strength)`, where strength = 0.7 x quiz + 0.3 x self-rating. The top 3 rows are "Fix first", the next 3 "Next", the rest "Maintain". It also shows a blind-spot flag (rated 4 or 5 but answered wrong), pace, and a plan that splits the next 20 hours across the top 3 topics.

Both results end with an optional email/WhatsApp form with a consent checkbox and a privacy-policy link; the button stays disabled until the box is ticked. **The form is a placeholder:** `capture()` in `ready.js` calls `preventDefault()` and shows a "preview only" message.

## Rules this page follows (CFA Institute and GARP)

Checked against the official pages in December 2026. Keep these when you edit the page.

- **Not a prep provider.** Cornerstone is not on [CFA Institute's prep provider list](https://www.cfainstitute.org/programs/cfa/prep-providers) or [GARP's exam preparation provider list](https://www.garp.org/frm/exam-preparation-providers). So: never use the CFA Institute or GARP logos, never quote Learning Outcome Statements or official learning objectives, and never imply endorsement, approval or a partnership.
- **Original questions only.** Nothing copied from the curriculum, official practice questions, mocks or past exams.
- **Trademarks used as adjectives, with ®:** "the CFA® Program", "the FRM® exam", "CFA® Level I". Not "do CFA" or "CFAs". Keep the attribution and non-endorsement lines in the footer.
- **GARP's name.** [GARP's terms of use](https://www.garp.org/about/terms-of-use) (section 3) say its name and marks need prior written consent. The page names GARP only to state facts and to disclaim any link. Get a legal check on this, or ask GARP, before launch.
- **Facts quoted from official pages:** eligibility from the [CFA Program policies page](https://www.cfainstitute.org/programs/cfa-program/policies), the 2027 weights, three answer options and the 300-hour figure from the [Level I exam page](https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-i-exam), and FRM prerequisites and the 240-hour figure from [GARP's FRM FAQ](https://www.garp.org/frm/frequently-asked-questions).
- **No unproven claims.** Don't add "reviewed by a charterholder", accuracy rates, pass rates or testimonials until they are true and documented.
- **Comparison table** describes typical alternatives in general terms and names no company. Keep it that way.

## Launch checklist

- [ ] **Content review.** A CFA charterholder or FRM holder checks every question, answer and the eligibility wording. The questions are original samples, not exam questions.
- [ ] **Legal review.** A lawyer checks the trademark use, the GARP mention and the disclaimers.
- [ ] **Question bank.** Grow to 3 questions per topic (30 for Check B) and pick at random so retakes differ. The scoring already averages per topic, so only the data needs to change.
- [ ] **Remove `noindex`.** Delete `<meta name="robots" content="noindex">` in `ready/index.html`.
- [ ] **Sitemap.** Add `https://cornerstone.groundlearn.com/ready/` to `sitemap.xml`.
- [ ] **Link it.** Add "Readiness check" to the home page nav and footer, and a tile in the "Start studying before you install" section.
- [ ] **Email/WhatsApp capture.** Connect `capture()` to the list tool you choose. Keep the consent checkbox, store the consent with a timestamp, make sure the linked privacy policy covers this data, and never require it to see the result.
- [ ] **Analytics.** The home page loads the Cloudflare Web Analytics beacon; this page doesn't yet. Copy the same `<script>` tag before `</body>`. If you add event tracking, track: check started (A or B), finished, form submitted.
- [ ] **Share card.** Optional: render the result card (`.rc`) to an image for an "Share my result" button.
- [ ] **Facts.** Re-check the CFA eligibility rules (23-month student rule, 4,000 hours over 3+ years, passport), the 300-hour guidance and the topic weights on the official sites, and update the "checked in December 2026" line in the footer.

## Tested

- Chrome at 1440px and 390px wide, both checks clicked through to the result, no console errors.
- Respects `prefers-reduced-motion` and dark mode through the existing tokens.
- The page makes no external requests.

## Run locally

```
python3 -m http.server 8000
# open http://localhost:8000/ready/
```
Run it from the repository root so `../site.css` and `../assets/` resolve.
