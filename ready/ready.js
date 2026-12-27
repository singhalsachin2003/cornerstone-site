/* Cornerstone readiness check. The questions, scoring and result run in the browser.
   Nothing is sent unless the visitor fills in the optional form under the result: that
   saves their details and answers in Cornerstone's Supabase project (see SIGNUP below).
   Door A: "Should I start the CFA Program or the FRM exam?"  Door B: "Am I ready for exam day?" (CFA Level I). */
(function () {
  "use strict";
  var root = document.getElementById("checker");
  if (!root) return;

  /* ---------- content ---------- */

  // Foundation questions: original, written for this check. Keep the right answers spread
  // over A, B and C, here and in LEVEL1, so that always picking one letter scores badly.
  // The app asks the same questions (src/readiness/ in the CornerStone repository) and
  // saves to the same table: change both together, and raise VERSION.
  var FOUNDATION = [
    { t: "Time value of money", q: "You invest ₹10,000 at 8% a year, compounded annually. What is it worth after 2 years?", o: ["₹11,200", "₹11,600", "₹11,664"], a: 2 },
    { t: "Returns", q: "A share rises 10% one year and falls 10% the next. Overall, the investor is:", o: ["Down 1%", "Back where they started", "Up 1%"], a: 0 },
    { t: "Financial statements", q: "Revenue is ₹500, cost of goods sold ₹300 and operating expenses ₹120. What is operating profit?", o: ["₹80", "₹200", "₹380"], a: 0 },
    { t: "Bonds", q: "Market interest rates rise. What usually happens to the price of an existing fixed-rate bond?", o: ["It rises", "It falls", "It stays the same"], a: 1 },
    { t: "Time value of money", q: "At 10% a year, what is ₹1,100 received one year from now worth today?", o: ["₹990", "₹1,000", "₹1,100"], a: 1 },
    { t: "Financial statements", q: "A company has assets of ₹800 and liabilities of ₹500. What is its equity?", o: ["₹1,300", "₹500", "₹300"], a: 2 },
    { t: "Statistics", q: "Standard deviation of returns is most often used to measure:", o: ["Average return", "Liquidity", "Risk, or how spread out returns are"], a: 2 },
    { t: "Economics", q: "A central bank raises its policy rate. The usual first effect is that borrowing becomes:", o: ["Cheaper", "More expensive", "Unaffected"], a: 1 }
  ];

  // CFA Level I topics with midpoint weights (%) from the published 2027 topic weight ranges:
  // https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-i-exam (checked Dec 2026).
  var TOPICS = [
    { k: "eth", n: "Ethical and professional standards", w: 12.5 },
    { k: "qm", n: "Quantitative methods", w: 12.5 },
    { k: "eco", n: "Economics", w: 7.5 },
    { k: "fsa", n: "Financial statement analysis", w: 12.5 },
    { k: "ci", n: "Corporate finance", w: 7.5 },
    { k: "eq", n: "Equities", w: 12.5 },
    { k: "fi", n: "Fixed income", w: 12.5 },
    { k: "der", n: "Derivatives and risk management", w: 7.5 },
    { k: "alt", n: "Alternative investments", w: 7.5 },
    { k: "pm", n: "Portfolio construction", w: 10 }
  ];

  // One original question per topic. Three options each, as on the Level I exam.
  var LEVEL1 = {
    eth: { q: "A client gives a charterholder a valuable gift to thank them for last year's strong returns. What should the charterholder do?", o: ["Accept it; no action is needed", "Disclose it to their employer", "Report it to the regulator"], a: 1 },
    qm: { q: "A loan charges 12% a year, compounded monthly. The effective annual rate is closest to:", o: ["12.00%", "12.36%", "12.68%"], a: 2 },
    eco: { q: "Price elasticity of demand is −2. If price rises 5%, quantity demanded changes by about:", o: ["−10%", "−5%", "−2.5%"], a: 0 },
    fsa: { q: "When prices are rising, which inventory method usually reports the higher gross profit?", o: ["FIFO", "LIFO", "Weighted average"], a: 0 },
    ci: { q: "Equity is 60% of capital at a 12% cost; debt is 40% at 8% before tax; the tax rate is 25%. The WACC is:", o: ["9.6%", "10.4%", "8.8%"], a: 0 },
    eq: { q: "Next year's dividend is ₹5, required return is 10% and dividends grow 5% a year forever. The share is worth:", o: ["₹50", "₹100", "₹105"], a: 1 },
    fi: { q: "A bond has a modified duration of 6. If its yield rises by 1 percentage point, its price changes by about:", o: ["+6%", "−1%", "−6%"], a: 2 },
    der: { q: "The buyer of a call option has:", o: ["The right, but not the obligation, to buy", "The obligation to buy", "The right to sell"], a: 0 },
    alt: { q: "In a \"2 and 20\" hedge fund fee structure, the 20 refers to:", o: ["A 20% management fee", "A 20% share of profits", "A 20% hurdle rate"], a: 1 },
    pm: { q: "Two assets have a correlation below +1. The portfolio's standard deviation is:", o: ["Higher than the weighted average", "Equal to the weighted average", "Lower than the weighted average"], a: 2 }
  };

  // Where the optional form is saved. The key is the publishable one, made to be public:
  // it can add a sign-up through this one function and cannot read any back. The database
  // side is supabase/readiness.sql in the CornerStone repository. Never put the secret key here.
  var SIGNUP = {
    url: "https://cxigwjqdoxeadkcndili.supabase.co/rest/v1/rpc/submit_readiness",
    key: "sb_publishable_stAXAp93Bg2nqZkPHqIcng_6k5SgYU1"
  };
  // Saved with each sign-up as the record of what was agreed to.
  var CONSENT = "I'm 18 or over. Cornerstone may save these details with my answers and result, and contact me by email, or on WhatsApp if I give a number, with study guidance and a reminder to retake this check.";

  // Saved with each sign-up, to tell apart rows from before and after the questions or the
  // scoring change. Rows with no version saved a range (score -8 to +6, or -10 to +8);
  // from version 2 both score columns hold the score that was shown.
  var VERSION = 2;

  var PACE = 90; // seconds per question, CFA Level I pace

  /* ---------- state ---------- */
  var S, steps, idx, timerId, tStart;

  function reset(door) {
    S = { door: door, ans: {}, quiz: {}, secs: {}, rate: {} };
    steps = door === "a" ? stepsA() : stepsB();
    idx = 0;
  }

  /* ---------- helpers ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") el.className = attrs[k];
      else if (k === "html") el.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }
  function focusTop() {
    var q = root.querySelector(".ck-q, h2");
    if (q) { q.setAttribute("tabindex", "-1"); q.focus({ preventScroll: true }); }
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- step builders ---------- */
  function choice(id, stage, q, help, opts, next) {
    return { id: id, stage: stage, kind: "choice", q: q, help: help, opts: opts, next: next };
  }

  function stepsA() {
    var list = [
      choice("status", "Eligibility", "Where are you right now?", "This decides when you can sit Level I or Part I.", ["Student, still studying", "I have a bachelor's degree", "Working, without a degree"]),
      choice("grad", "Eligibility", "When do you finish your degree?", "Students can sit CFA® Level I if the exam window is 23 months or less before their graduation month.", ["Within the next 12 months", "In 12 to 23 months", "More than 23 months away"]),
      choice("work", "Eligibility", "How much paid work experience do you have?", "Without a degree, the CFA® Program asks for 4,000 hours of work and/or higher education over at least three sequential years.", ["Less than 3 years", "3 years or more"]),
      choice("goal", "Fit", "Which kind of role do you want most?", null, ["Equity research, investments or portfolio management", "Risk management, treasury or bank risk", "Not sure yet, finance in general"]),
      choice("maths", "Fit", "How comfortable are you with numbers?", null, ["I avoid maths when I can", "Fine with the basics", "Comfortable with stats and formulas"])
    ];
    FOUNDATION.forEach(function (f, i) {
      list.push({ id: "f" + i, stage: "Foundation check", kind: "quiz", topic: f.t, q: f.q, opts: f.o, a: f.a, n: i + 1, of: FOUNDATION.length });
    });
    list.push(choice("hours", "Your week", "How many hours a week can you study, honestly?", "Count the hours you'll protect, not the ones you hope for.", ["About 5", "About 10", "About 15", "20 or more"]));
    return list;
  }

  function stepsB() {
    var list = [
      choice("weeks", "Your exam", "How many weeks until your Level I exam?", null, ["4 or fewer", "About 8", "About 12", "16 or more"]),
      choice("hours", "Your exam", "How many hours a week are you studying?", null, ["About 5", "About 10", "About 15", "20 or more"]),
      choice("done", "Your exam", "Roughly how many hours have you studied so far?", "CFA Institute says successful candidates report over 300 hours a level on average.", ["Under 50", "50 to 150", "150 to 250", "Over 250"]),
      choice("mocks", "Your exam", "How many full mock exams have you taken?", null, ["None yet", "One", "Two or more"]),
      { id: "rate", stage: "Self-rating", kind: "rate" }
    ];
    TOPICS.forEach(function (t, i) {
      var Q = LEVEL1[t.k];
      list.push({ id: "q" + t.k, stage: "Timed quiz", kind: "quiz", timed: true, topic: t.n, tk: t.k, q: Q.q, opts: Q.o, a: Q.a, n: i + 1, of: TOPICS.length });
    });
    return list;
  }

  // Skip steps that don't apply to this person.
  function applies(st) {
    if (S.door !== "a") return true;
    if (st.id === "grad") return S.ans.status === 0;
    if (st.id === "work") return S.ans.status === 2;
    return true;
  }
  function move(dir) {
    stopTimer();
    do { idx += dir; } while (idx >= 0 && idx < steps.length && !applies(steps[idx]));
    if (idx < 0) { start(); return; }
    if (idx >= steps.length) { result(); return; }
    render();
  }

  /* ---------- screens ---------- */
  function start(door) {
    stopTimer();
    root.innerHTML = "";
    if (door) { reset(door); render(); return; }
    root.appendChild(h("div", { class: "ck-start" }, [
      h("h2", null, ["Which sounds like you?"]),
      h("p", null, ["Both checks are free and show your result on this page."]),
      h("div", { class: "ck-pick" }, [
        h("button", { type: "button", onclick: function () { start("a"); focusTop(); } }, [h("b", null, ["I'm thinking of starting"]), "Eligibility, CFA® Program or FRM® exam, foundation check, study hours. About 15 minutes."]),
        h("button", { type: "button", onclick: function () { start("b"); focusTop(); } }, [h("b", null, ["I'm registered for CFA® Level I"]), "Self-rating, a timed quiz and a gap map for your weeks left. About 20 minutes."])
      ])
    ]));
  }

  function progressBar() {
    var vis = steps.filter(applies), pos = vis.indexOf(steps[idx]);
    var bar = h("div", { class: "ck-progress", "aria-hidden": "true" });
    vis.forEach(function (s, i) { bar.appendChild(h("i", { class: i < pos ? "done" : i === pos ? "now" : "" })); });
    return { el: bar, pos: pos + 1, total: vis.length };
  }

  function render() {
    var st = steps[idx];
    root.innerHTML = "";
    var pb = progressBar();
    root.appendChild(pb.el);
    var stageText = st.kind === "quiz" ? st.stage + ", question " + st.n + " of " + st.of : st.stage;
    var right = h("span", null, ["Step " + pb.pos + " of " + pb.total]);
    root.appendChild(h("div", { class: "ck-stage" }, [h("span", null, [stageText]), right]));

    if (st.kind === "rate") return renderRate(st);

    root.appendChild(h("h2", { class: "ck-q" }, [st.q]));
    if (st.help) root.appendChild(h("p", { class: "ck-help" }, [st.help]));
    else if (st.kind === "quiz") root.appendChild(h("p", { class: "ck-help" }, [st.topic]));

    var store = st.kind === "quiz" ? S.quiz : S.ans;
    var ul = h("ul", { class: "ck-opts" });
    st.opts.forEach(function (o, i) {
      var b = h("button", { type: "button", class: "ck-opt", "aria-pressed": store[st.id] === i ? "true" : "false", onclick: function () {
        store[st.id] = i;
        if (st.timed) S.secs[st.id] = Math.round((Date.now() - tStart) / 1000);
        setTimeout(function () { move(1); focusTop(); }, 160);
        b.setAttribute("aria-pressed", "true");
      } }, [h("span", { class: "k" }, [String.fromCharCode(65 + i)]), o]);
      ul.appendChild(h("li", null, [b]));
    });
    root.appendChild(ul);

    var nav = h("div", { class: "ck-nav" });
    // No going back inside the timed quiz, like the real exam.
    if (!st.timed) nav.appendChild(h("button", { type: "button", class: "ck-back", onclick: function () { move(-1); focusTop(); } }, ["Back"]));
    else nav.appendChild(h("span"));
    if (st.timed) {
      var tm = h("span", { class: "ck-timer", "aria-label": "Time on this question" }, ["0:00"]);
      nav.appendChild(tm);
      tStart = Date.now();
      timerId = setInterval(function () {
        var s = Math.round((Date.now() - tStart) / 1000);
        tm.textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2) + " (exam pace 1:30)";
        tm.classList.toggle("slow", s > PACE);
      }, 500);
    }
    root.appendChild(nav);
  }

  function renderRate(st) {
    root.appendChild(h("h2", { class: "ck-q" }, ["How sure do you feel about each topic?"]));
    root.appendChild(h("p", { class: "ck-help" }, ["1 means \"haven't started\", 5 means \"I could teach it\". We compare this with your quiz to spot blind spots."]));
    var box = h("div", { class: "ck-rate" });
    box.appendChild(h("div", { class: "ck-scale" }, [h("span", null, ["1 = not started"]), h("span", null, ["5 = could teach it"])]));
    TOPICS.forEach(function (t) {
      var dots = h("div", { class: "ck-dots", role: "group", "aria-label": t.n });
      for (var v = 1; v <= 5; v++) (function (v) {
        dots.appendChild(h("button", { type: "button", "aria-pressed": S.rate[t.k] === v ? "true" : "false", "aria-label": t.n + ": " + v, onclick: function () {
          S.rate[t.k] = v;
          dots.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-pressed", i + 1 === v ? "true" : "false"); });
          go.disabled = Object.keys(S.rate).length < TOPICS.length;
        } }, [String(v)]));
      })(v);
      box.appendChild(h("div", { class: "ck-rate-row" }, [h("span", null, [t.n]), dots]));
    });
    root.appendChild(box);
    var go = h("button", { type: "button", class: "btn btn-gold", onclick: function () { move(1); focusTop(); } }, ["Start the timed quiz"]);
    go.disabled = Object.keys(S.rate).length < TOPICS.length;
    root.appendChild(h("div", { class: "ck-nav" }, [h("button", { type: "button", class: "ck-back", onclick: function () { move(-1); focusTop(); } }, ["Back"]), go]));
  }

  /* ---------- results ---------- */
  var HPW = [5, 10, 15, 20];

  // Shows the score on this short check only.
  function card(exam, verdict, score, rows) {
    var list = h("ul", { class: "rc-list" });
    rows.forEach(function (r) { list.appendChild(h("li", null, [h("b", null, [r[0]]), h("span", null, [r[1]])])); });
    return h("div", { class: "rc" }, [
      h("div", { class: "rc-top" }, [h("span", null, [exam]), h("span", null, ["Cornerstone check"])]),
      h("p", { class: "rc-verdict" }, [verdict]),
      h("div", { class: "rc-meter", "aria-hidden": "true" }, [h("i", { style: "--lo:" + clamp(score - 2, 0, 96) + "%;--hi:" + clamp(score + 2, 4, 100) + "%" })]),
      h("p", { class: "rc-range" }, ["Score on this short check: ", h("b", null, [score + "%"])]),
      list,
      h("p", { class: "rc-note" }, ["A self-check with a few questions. Not a prediction of your exam result."])
    ]);
  }

  function fact(big, small) { return h("div", { class: "fact" }, [h("b", null, [big]), h("span", null, [small])]); }

  // What was answered, in words, so a saved row still reads correctly after the questions change.
  function answered() {
    var out = { version: VERSION };
    steps.filter(applies).forEach(function (st) {
      if (st.kind === "rate") out.self_rating = S.rate;
      else if (st.kind === "quiz") {
        out[st.id] = { topic: st.topic, chose: st.opts[S.quiz[st.id]], correct: S.quiz[st.id] === st.a };
        if (st.timed) out[st.id].seconds = S.secs[st.id];
      } else out[st.id] = st.opts[S.ans[st.id]];
    });
    return out;
  }

  function field(label, attrs) {
    return h("label", { class: "cap-field" }, [h("span", null, [label]), h("input", attrs)]);
  }

  // res: { exam, verdict, score }
  function capture(res) {
    var email = field("Email", { type: "email", name: "email", autocomplete: "email", required: "", maxlength: "254" });
    var name = field("First name (optional)", { type: "text", name: "name", autocomplete: "given-name", maxlength: "80" });
    var phone = field("WhatsApp number (optional)", { type: "tel", name: "whatsapp", autocomplete: "tel", placeholder: "+91 98765 43210", maxlength: "24" });
    var phoneIn = phone.querySelector("input");
    phoneIn.addEventListener("input", function () { phoneIn.setCustomValidity(""); });
    var consent = h("input", { type: "checkbox", name: "consent", required: "" });
    var send = h("button", { type: "submit", class: "btn btn-gold" }, ["Save my details"]);
    var msg = h("p", { class: "cap-msg", role: "status" });
    var form = h("form", null, [
      email, name, phone,
      h("label", { class: "cap-consent" }, [consent, h("span", null, [CONSENT])]),
      send
    ]);
    var box = h("div", { class: "capture" }, [
      h("h3", null, ["Want us to follow up?"]),
      h("p", null, ["Optional: your full result and plan are already above. Leave your email and we'll keep this result, so we can send study guidance that fits it."]),
      form, msg,
      h("small", null, ["No calls. Ask us to stop or to delete your details at any time: ", h("a", { href: "mailto:support@groundlearn.com" }, ["support@groundlearn.com"]), ". ", h("a", { href: "https://groundlearn.com/privacy/#readiness-check" }, ["How we handle your details"]), "."])
    ]);
    var answers = answered();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var tel = phoneIn.value.replace(/[^0-9+]/g, "");
      if (phoneIn.value.trim() && !/^\+[0-9]{8,15}$/.test(tel)) {
        phoneIn.setCustomValidity("Include the country code, for example +91 98765 43210.");
        phoneIn.reportValidity();
        return;
      }
      send.disabled = true;
      msg.textContent = "Saving…";
      fetch(SIGNUP.url, {
        method: "POST",
        headers: { apikey: SIGNUP.key, "Content-Type": "application/json" },
        body: JSON.stringify({
          p_email: email.querySelector("input").value,
          p_name: name.querySelector("input").value,
          p_whatsapp: tel,
          p_check: S.door,
          p_exam: res.exam,
          p_verdict: res.verdict,
          p_score_low: res.score,
          p_score_high: res.score,
          p_answers: answers,
          p_consent_text: CONSENT
        })
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        form.remove();
        msg.textContent = "Saved. Thank you, and good luck with your studies.";
      }).catch(function () {
        // Offline, or the free database is asleep: keep what was typed so it can be sent again.
        send.disabled = false;
        msg.textContent = "Sorry, that didn't save. Your result above isn't affected. Please try again in a few minutes.";
      });
    });
    return box;
  }

  function actions() {
    return h("div", { class: "res-actions" }, [
      h("button", { type: "button", class: "btn btn-ink", onclick: function () { start(); focusTop(); } }, ["Take the other check"]),
      h("a", { class: "btn btn-line", href: "/" }, ["See the Cornerstone app"])
    ]);
  }

  function result() {
    stopTimer();
    root.innerHTML = "";
    if (S.door === "a") resultA(); else resultB();
    focusTop();
  }

  function resultA() {
    var right = 0, byTopic = {};
    FOUNDATION.forEach(function (f, i) {
      var ok = S.quiz["f" + i] === f.a;
      if (ok) right++;
      byTopic[f.t] = byTopic[f.t] || [0, 0];
      byTopic[f.t][0] += ok ? 1 : 0; byTopic[f.t][1]++;
    });
    var pct = Math.round(right / FOUNDATION.length * 100);

    // Which exam fits.
    var goal = S.ans.goal, exam, why;
    if (goal === 0) { exam = "CFA® Level I"; why = "Your goal is research and investments, which is what the CFA® Program is built around."; }
    else if (goal === 1) { exam = "FRM® Part I"; why = "Your goal is risk, which is what the FRM® certification is built around. It has two exam parts rather than three levels."; }
    else { exam = "CFA® Level I"; why = "The CFA® Program is the broader of the two. If risk turns out to be your thing, the FRM® exam is a natural second step."; }
    var isCFA = exam.indexOf("CFA") === 0;

    // Eligibility (CFA has entry rules; FRM has none to sit the exam).
    var elig, eligOK = true;
    if (!isCFA) elig = "The FRM® exam has no educational or professional prerequisites to register. Certification also needs two years of full-time risk work experience.";
    else if (S.ans.status === 1) elig = "You can register for Level I now.";
    else if (S.ans.status === 0 && S.ans.grad !== 2) elig = "You can register for a Level I window that is 23 months or less before your graduation month.";
    else if (S.ans.status === 0) { eligOK = false; elig = "Not yet. You can register once a Level I window is 23 months or less before your graduation month."; }
    else if (S.ans.work === 1) elig = "Your work experience may qualify you. Check the 4,000-hour rule on the CFA Institute site, which can ask for proof.";
    else { eligOK = false; elig = "Not yet for the CFA® Program. You need a degree, or 4,000 hours of work and/or higher education over three sequential years. The FRM® exam has no prerequisites to register, so it could come first."; }

    // Verdict and hours.
    var hpw = HPW[S.ans.hours] || 10;
    var sprint = pct >= 75 ? 0 : pct >= 50 ? 25 : 45;
    // CFA Institute: successful candidates report 300+ hours a level. GARP FAQ: about 240 hours (2015 candidate survey).
    var examHours = isCFA ? 300 : 240;
    var weeks = Math.ceil((examHours + sprint) / hpw);
    var sprintWeeks = Math.ceil(sprint / hpw);
    var verdict;
    if (!eligOK) verdict = "Suggested next step: build foundations while you wait to be eligible";
    else if (pct >= 75) verdict = "Suggested next step: you could move on to the main syllabus";
    else verdict = "Suggested next step: about " + sprintWeeks + " weeks of foundations first";

    var strong = [], weak = [];
    Object.keys(byTopic).forEach(function (t) { (byTopic[t][0] === byTopic[t][1] ? strong : weak).push(t); });

    var mathsNote = S.ans.maths === 0 ? " You said you avoid maths: both exams involve a lot of calculation, so start the sprint with time value of money." : "";

    root.appendChild(h("div", { class: "res-head" }, [
      h("div", null, [
        h("h2", null, ["Your result"]),
        h("p", null, [h("b", null, ["Best fit: " + exam + ". "]), why]),
        h("p", null, [h("b", null, ["Eligibility: "]), elig]),
        h("p", null, ["You answered " + right + " of " + FOUNDATION.length + " foundation questions correctly." + mathsNote])
      ]),
      card(exam, verdict, pct, [
        ["Strong", strong.length ? strong.slice(0, 2).join(", ") : "Still building"],
        ["Fix first", weak.length ? weak.slice(0, 2).join(", ") : "Nothing major"],
        ["Your pace", hpw + " hrs a week is about " + weeks + " weeks of study"]
      ])
    ]));

    root.appendChild(h("div", { class: "res-block" }, [
      h("h3", null, ["The numbers for your week"]),
      h("div", { class: "facts" }, [
        fact(String(examHours + sprint), "study hours, based on what candidates report on average, including " + sprint + " for foundations"),
        fact(String(weeks), "weeks at " + hpw + " hours a week"),
        fact(Math.round(weeks / 4.3) + " months", eligOK ? "so pick an exam window at least this far away" : "of study to plan for, once you can register")
      ])
    ]));

    var plan = h("ol", { class: "plan" });
    if (sprint) plan.appendChild(h("li", null, [h("b", null, ["Weeks 1 to " + sprintWeeks + ": "]), "Foundation sprint on " + (weak.length ? weak.join(", ").toLowerCase() : "time value of money and statements") + "."]));
    plan.appendChild(h("li", null, [h("b", null, ["Then: "]), eligOK ? "Register for a window " + Math.round(weeks / 4.3) + " or more months out, and follow the published topic weights." : "Start on the main syllabus, and register once you meet the entry rules above."]));
    plan.appendChild(h("li", null, [h("b", null, ["Every day: "]), "Five questions in the Cornerstone app, so the habit starts before the heavy reading."]));
    plan.appendChild(h("li", null, [h("b", null, ["In 4 weeks: "]), "Retake this check and see how your score changes."]));
    root.appendChild(h("div", { class: "res-block" }, [h("h3", null, ["Your starter plan"]), plan]));

    root.appendChild(capture({ exam: exam, verdict: verdict, score: pct }));
    root.appendChild(actions());
  }

  function resultB() {
    var weeksLeft = [4, 8, 12, 16][S.ans.weeks] || 8;
    var hpw = HPW[S.ans.hours] || 10;
    var done = [25, 100, 200, 275][S.ans.done] || 100;
    var capacity = weeksLeft * hpw;
    var needed = Math.max(0, 300 - done);

    var wSum = 0, wRight = 0, totalSecs = 0, nSecs = 0, rows = [], overconf = [];
    TOPICS.forEach(function (t) {
      var ok = S.quiz["q" + t.k] === LEVEL1[t.k].a ? 1 : 0;
      var rate = S.rate[t.k] || 3;
      var blend = 0.7 * ok + 0.3 * (rate - 1) / 4;
      wSum += t.w; wRight += t.w * ok;
      var sec = S.secs["q" + t.k]; if (sec != null) { totalSecs += sec; nSecs++; }
      if (rate >= 4 && !ok) overconf.push(t.n);
      rows.push({ t: t, ok: ok, blend: blend, pri: t.w * (1 - blend) });
    });
    var score = Math.round(wRight / wSum * 100);
    var avg = nSecs ? Math.round(totalSecs / nSecs) : 0;

    var verdict;
    if (score >= 70 && capacity >= needed * 0.5) verdict = "Suggested focus: keep going and add full mocks";
    else if (score >= 70) verdict = "Suggested focus: protect more study time";
    else if (score >= 55) verdict = "Suggested focus: your weakest topics, below";
    else if (capacity >= needed) verdict = "Suggested focus: a steady plan on your weakest topics";
    else verdict = "Suggested focus: check whether your hours fit this window";

    rows.sort(function (a, b) { return b.pri - a.pri; });
    rows.forEach(function (r, i) { r.level = i < 3 ? 1 : i < 6 ? 2 : 3; });
    var top = rows.slice(0, 3), topSum = top.reduce(function (s, r) { return s + r.pri; }, 0) || 1;
    var split = top.map(function (r) { return r.t.n + " " + Math.max(2, Math.round(20 * r.pri / topSum)) + " hrs"; }).join(", ");

    root.appendChild(h("div", { class: "res-head" }, [
      h("div", null, [
        h("h2", null, ["Your check result"]),
        h("p", null, ["Weighted by the published topic weights, you scored " + score + "% on this check. With one question per topic, treat it as a rough signal, not a prediction."]),
        h("p", null, [h("b", null, ["Your time: "]), weeksLeft + " weeks at " + hpw + " hours is about " + capacity + " hours. You'd need around " + needed + " more to reach the 300 hours successful candidates report on average."]),
        h("p", null, [h("b", null, ["Your pace: "]), nSecs ? (avg + " seconds a question, against 90 on exam day." + (avg > PACE ? " Practise under a timer." : " Good.")) : "Not measured."])
      ]),
      card("CFA® Level I", verdict, score, [
        ["Fix first", top[0].t.n],
        ["Next 20 hrs", split],
        ["Time left", weeksLeft + " weeks, " + capacity + " hours"]
      ])
    ]));

    var tb = h("tbody");
    rows.forEach(function (r) {
      var label = r.level === 1 ? "Fix first" : r.level === 2 ? "Next" : "Maintain";
      tb.appendChild(h("tr", null, [
        h("td", null, [r.t.n]),
        h("td", { class: "num" }, [r.t.w + "%"]),
        h("td", null, [h("div", { class: "bar", title: Math.round(r.blend * 100) + "% strength" }, [h("i", { style: "width:" + Math.round(r.blend * 100) + "%" })])]),
        h("td", null, [h("span", { class: "pri p" + r.level }, [label])])
      ]));
    });
    var tbl = h("table", { class: "gap-map" }, [
      h("thead", null, [h("tr", null, [h("th", null, ["Topic"]), h("th", null, ["Exam weight"]), h("th", null, ["Your strength"]), h("th", null, ["Priority"])])]),
      tb
    ]);
    var block = h("div", { class: "res-block" }, [h("h3", null, ["Your gap map: weight times weakness"]), h("div", { class: "compare-wrap" }, [tbl])]);
    if (overconf.length) block.appendChild(h("p", { class: "flag" }, [h("b", null, ["Blind spot: "]), "you rated " + overconf.join(", ") + " 4 or 5 but missed the question. These are the marks people lose without noticing."]));
    root.appendChild(block);

    var plan = h("ol", { class: "plan" });
    plan.appendChild(h("li", null, [h("b", null, ["Next 20 hours: "]), split + "."]));
    plan.appendChild(h("li", null, [h("b", null, ["Mocks: "]), S.ans.mocks === 0 ? "Book your first full mock within 2 weeks. Nothing tests readiness like a full sitting." : "Take another mock " + Math.max(2, Math.round(weeksLeft / 3)) + " weeks before the exam."]));
    plan.appendChild(h("li", null, [h("b", null, ["Every day: "]), "Five timed questions in the Cornerstone app, aiming for 90 seconds each."]));
    plan.appendChild(h("li", null, [h("b", null, ["In 3 weeks: "]), "Retake this check to see how your score changes."]));
    root.appendChild(h("div", { class: "res-block" }, [h("h3", null, ["Your plan for the weeks left"]), plan]));

    root.appendChild(capture({ exam: "CFA® Level I", verdict: verdict, score: score }));
    root.appendChild(actions());
  }

  /* ---------- wire up ---------- */
  document.querySelectorAll("[data-door-link]").forEach(function (a) {
    a.addEventListener("click", function () { start(a.getAttribute("data-door-link")); });
  });
  var q = new URLSearchParams(location.search).get("check");
  start(q === "a" || q === "b" ? q : null);
})();
