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
| `ready/ready.js` | The whole checker: questions, steps, scoring, and the result screens. Runs in the browser; only the optional form sends anything |
| `ready/README.md` | This file |

## How it works

The start screen offers two checks. The `?check=a` or `?check=b` URL parameter opens one directly, which is useful for social links.

**Check A, "Should I start CFA or FRM?"**
1. Eligibility. Student (when they graduate), graduate, or working without a degree (years of experience). Questions that don't apply are skipped.
2. Fit. Career goal picks CFA, FRM, or "CFA first"; a question on comfort with numbers.
3. Foundation check. 8 questions (array `FOUNDATION`).
4. Study hours a week.
5. Result. A verdict (start now / 4-week sprint first / 6 to 8 week foundation first / wait until eligible), a score range (score -8 to +6), hours and weeks to exam-ready (300 hours for CFA L1, 250 for FRM P1, plus 0/25/45 sprint hours), and a starter plan.

**Check B, "Am I ready for exam day?" (CFA Level I)**
1. Weeks left, hours a week, hours done, mocks taken.
2. Self-rating from 1 to 5 for each of the 10 topics (array `TOPICS`, with midpoint exam weights).
3. A timed quiz with 1 question per topic (object `LEVEL1`). Each question shows a timer against the 90-second exam pace. There is no Back button, as in the exam.
4. Result. A weighted score with a range (-10 to +8), a verdict, a gap map sorted by `weight x (1 - strength)`, where strength = 0.7 x quiz + 0.3 x self-rating. The top 3 rows are "Fix first", the next 3 "Next", the rest "Maintain". It also shows a blind-spot flag (rated 4 or 5 but answered wrong), pace, and a plan that splits the next 20 hours across the top 3 topics.

Both results end with an optional form: email, first name, WhatsApp number and a consent tick box. `capture()` in `ready.js` saves it, with the answers, result and consent wording, to the `readiness_signups` table in Cornerstone's Supabase project.

- The database side is `supabase/readiness.sql` in the CornerStone repository. Run it before this page goes live, or the form shows "that didn't save".
- The key in `ready.js` is the publishable one. It can add a sign-up and cannot read any. Never put the secret key in this repository.
- Read sign-ups in the Supabase dashboard: Table Editor, `readiness_signups`.
- Nothing is emailed or messaged automatically. The form only promises that we may follow up.
- If the consent wording or the fields change, change https://groundlearn.com/privacy/#readiness-check too.

## Launch checklist

- [ ] **Content review.** A CFA charterholder or FRM holder checks every question, answer and the eligibility wording. The questions are original samples, not exam questions.
- [ ] **Question bank.** Grow to 3 questions per topic (30 for Check B) and pick at random so retakes differ. The scoring already averages per topic, so only the data needs to change.
- [ ] **Remove `noindex`.** Delete `<meta name="robots" content="noindex">` in `ready/index.html`.
- [ ] **Sitemap.** Add `https://cornerstone.groundlearn.com/ready/` to `sitemap.xml`.
- [ ] **Link it.** Add "Readiness check" to the home page nav and footer, and a tile in the "Start studying before you install" section.
- [x] **Email/WhatsApp capture.** Saved to Supabase, with a privacy line and stored consent. The result never depends on it.
- [x] **Analytics.** The page loads the same Cloudflare Web Analytics beacon as the home page. No events are tracked.
- [ ] **Share card.** Optional: render the result card (`.rc`) to an image for an "Share my result" button.
- [ ] **Facts.** Re-check the CFA eligibility rules (23-month student rule, 4,000 hours over 3+ years, passport), the 300-hour guidance and the topic weights on the official sites, and update the "checked in December 2026" line in the footer.

## Tested

- Chrome at 1440px and 390px wide, both checks clicked through to the result, no console errors.
- Respects `prefers-reduced-motion` and dark mode through the existing tokens.
- External requests: the Cloudflare beacon on load, and Supabase only when the form is sent.

## Run locally

```
python3 -m http.server 8000
# open http://localhost:8000/ready/
```
Run it from the repository root so `../site.css` and `../assets/` resolve.
