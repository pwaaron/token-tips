/* ========================================================================
   AI Token Training – app.js
   ======================================================================== */

/* ========== PRICING DATA ========== */
const MODELS = {
  haiku:  { name: 'Haiku',  inputPerMTok: 0.80,  outputPerMTok: 4.00  },
  sonnet: { name: 'Sonnet', inputPerMTok: 3.00,  outputPerMTok: 15.00 },
  opus:   { name: 'Opus',   inputPerMTok: 15.00, outputPerMTok: 75.00 }
};
let currentModel = 'sonnet';

/* ========== SIMULATION DATA ========== */

const REREAD_CHAT = [
  { role: 'user', text: 'Help me write an email to my team about the new work-from-home policy.' },
  { role: 'ai', text: 'Subject: Update on Work-From-Home Policy\n\nHi team,\n\nI wanted to share some updates to our work-from-home policy effective next month. All team members now have the option to work remotely up to three days per week. Please coordinate with your manager to establish your preferred schedule. Core collaboration hours remain 10 AM to 2 PM Eastern, during which everyone should be available.\n\nPlease update your calendar to reflect your WFH days by end of next week.\n\nBest regards' },
  { role: 'user', text: 'Make it more formal.' },
  { role: 'ai', text: 'Subject: Work-From-Home Policy Update — Effective November 1\n\nDear Team,\n\nI am writing to inform you of an important update to our work-from-home policy, effective November 1. All employees will be permitted to work remotely up to three days per week, subject to manager approval. Employees are required to coordinate their remote work schedules with their respective managers to ensure adequate in-office coverage. Core business hours of 10:00 AM to 2:00 PM Eastern remain mandatory availability windows for all staff.\n\nPlease submit your preferred remote schedule to your manager no later than October 25.\n\nRespectfully' },
  { role: 'user', text: 'Add a section about exceptions for senior staff.' },
  { role: 'ai', text: 'Subject: Work-From-Home Policy Update — Effective November 1\n\nDear Team,\n\nI am writing to inform you of an important update to our work-from-home policy, effective November 1. All employees will be permitted to work remotely up to three days per week, subject to manager approval. Core business hours of 10:00 AM to 2:00 PM Eastern remain mandatory availability windows.\n\nExceptions for Senior Staff:\nDirectors and above may work remotely up to four days per week at their discretion. Senior staff traveling between offices are exempt from core hours on travel days. These exceptions are subject to quarterly review by the executive committee.\n\nPlease submit your preferred schedule to your manager no later than October 25.\n\nRespectfully' },
  { role: 'user', text: 'Actually, change the tone to be more encouraging.' },
  { role: 'ai', text: 'Subject: Exciting Update to Our Work-From-Home Options!\n\nDear Team,\n\nI am thrilled to share that we are expanding our work-from-home options starting November 1! This change reflects our commitment to supporting your well-being and helping you do your best work, wherever that may be.\n\nHere is what is new: all team members can now work remotely up to three days per week. We trust you to coordinate with your manager and find the rhythm that works best. Our core hours of 10 AM to 2 PM Eastern remain our shared window for collaboration.\n\nFor Our Senior Leaders:\nDirectors and above enjoy even more flexibility — up to four remote days per week. We recognize the demands of cross-office travel and have built in exemptions for travel days.\n\nPlease share your preferred schedule with your manager by October 25. We are excited about this step forward!\n\nWarm regards' }
];

const TIP1_BACKFORTH = [
  { role: 'user', text: 'Write me a professional email.' },
  { role: 'ai', text: 'Sure! What is the email about, and who is it for?' },
  { role: 'user', text: 'Declining a meeting. For my manager.' },
  { role: 'ai', text: 'Got it. What tone — formal, casual, or somewhere in between?' },
  { role: 'user', text: 'Polite but firm. And mention I can join the last 15 minutes.' },
  { role: 'ai', text: 'Subject: Thursday Meeting — Partial Attendance\n\nHi [Manager],\n\nThank you for the meeting invite. I have a conflict for most of the session, but I can join for the last 15 minutes. Please share the agenda so I can prepare for the portion I attend.\n\nBest regards' }
];

const TIP1_SINGLE = {
  prompt: 'Write a polite but firm professional email to my manager declining a meeting invitation. Mention that I can join for the last 15 minutes. Keep it concise.',
  response: 'Subject: Thursday Meeting — Partial Attendance\n\nHi [Manager],\n\nThank you for the meeting invite. I have a conflict for most of the session, but I can join for the last 15 minutes. Please share the agenda so I can prepare for the portion I attend.\n\nBest regards'
};

const TIP2_VERSIONS = [
  {
    label: 'No length constraint',
    prompt: 'Explain the project status update.',
    response: 'The project is progressing well across multiple areas. The development phase is on track, with the core features completed and integration testing underway. The team has done an excellent job navigating technical challenges, and stakeholder feedback from the last review was largely positive.\n\nOn the risk side, a dependency on a third-party vendor is introducing some timeline uncertainty for the final milestone. There are also open questions about the handoff process to the operations team that need to be resolved before launch.\n\nThe team should feel confident about the current trajectory. With focused effort on the open risks over the next two weeks, we remain on track for the planned release.'
  },
  {
    label: 'Five bullet points',
    prompt: 'Explain the project status update in 5 bullet points.',
    response: '- Core development complete; integration testing underway and on schedule\n- Stakeholder feedback from last review was positive overall\n- Third-party vendor dependency introduces timeline risk for final milestone\n- Operations handoff process needs clarification before launch\n- Team remains on track for planned release with two key risks to address'
  },
  {
    label: 'One sentence for Slack',
    prompt: 'Explain the project status update in one sentence for a Slack message.',
    response: 'Development is on track with testing underway, though a vendor dependency and an unresolved ops handoff process need attention before the planned release.'
  }
];

const TIP4_QUESTIONS = [
  'What are the main risks in the current project plan?',
  'How has team velocity changed over the last month?',
  'What are the top priorities for the next sprint?'
];
const TIP4_BATCH = 'Answer these three questions about the project:\n1. What are the main risks in the current project plan?\n2. How has team velocity changed over the last month?\n3. What are the top priorities for the next sprint?';
const TIP4_RESPONSES = [
  'The main risks are: vendor dependency for the integration layer, unclear requirements for the reporting module, and limited QA capacity in the final two weeks.',
  'Team velocity increased by roughly 15% after the process improvement changes, with fewer blockers and faster code review turnaround.',
  'Top sprint priorities: finalize the integration layer, complete the reporting module spec, and start load testing.'
];
const TIP4_BATCH_RESPONSE = 'Here are the answers:\n\n1. Main risks: vendor dependency, unclear reporting requirements, limited QA capacity near deadline\n2. Velocity up ~15% after process improvements; fewer blockers, faster reviews\n3. Next sprint priorities: integration layer, reporting spec, load testing kick-off';

const TIP5_TOPIC_A = [
  { role: 'user', text: 'Help me draft a marketing plan for our new product launch.' },
  { role: 'ai', text: 'Let us start with the basics. What product, who is the target audience, and what is your timeline?' },
  { role: 'user', text: 'B2B analytics dashboard. Target: mid-market finance teams. Launch in 6 weeks.' },
  { role: 'ai', text: 'Here is a high-level plan:\n1. Pre-launch (weeks 1-3): Teaser content, analyst briefings, beta list\n2. Launch (week 4): Press release, webinar, demo video\n3. Post-launch (weeks 5-6): Case studies, nurture emails, paid ads' },
  { role: 'user', text: 'Flesh out the pre-launch deliverables.' },
  { role: 'ai', text: 'Pre-launch deliverables:\n- Blog: "Why Finance Teams Need Real-Time Dashboards"\n- 3 LinkedIn posts teasing features\n- Email to existing customers re: beta access\n- One-pager for analyst briefings\n- Landing page with waitlist' },
  { role: 'user', text: 'Add a social media calendar.' },
  { role: 'ai', text: 'Social calendar (3 weeks):\nW1: Mon — industry stat, Thu — teaser graphic\nW2: Mon — pain point post, Wed — behind-the-scenes, Fri — feature highlight\nW3: Mon — countdown, Wed — beta testimonial, Fri — launch-eve hype' },
];
const TIP5_TOPIC_B = { role: 'user', text: 'New topic: help me write a performance review for my direct report.' };

const TASK_SORTER_TASKS = [
  { text: 'Rewrite this paragraph to sound more professional', correct: 'haiku', tokens: 40 },
  { text: 'Summarize this 10-page report for my VP', correct: 'sonnet', tokens: 200 },
  { text: 'Draft a go-to-market strategy for Southeast Asia', correct: 'opus', tokens: 500 },
  { text: 'Translate this email from formal to casual tone', correct: 'haiku', tokens: 40 },
  { text: 'Review this contract for risks and suggest revisions', correct: 'opus', tokens: 500 },
  { text: 'Generate 5 subject line options for this newsletter', correct: 'haiku', tokens: 30 }
];

const FILE_SCENARIOS = [
  { bad: 'Full spreadsheet screenshot', badTokens: 800, good: 'Copy-paste relevant cells as text', goodTokens: 50, multiplier: '16x' },
  { bad: 'Upload entire 30-page PDF', badTokens: 15000, good: 'Extract the 2 relevant pages', goodTokens: 1000, multiplier: '15x' },
  { bad: 'High-res whiteboard photo', badTokens: 1000, good: 'Cropped photo of relevant section', goodTokens: 300, multiplier: '3x' }
];

const TRIM_TEXT = [
  { text: 'I would like to ', filler: true },
  { text: 'kindly and respectfully ', filler: true },
  { text: 'request that you ', filler: false },
  { text: 'please ', filler: false },
  { text: 'take the time to ', filler: true },
  { text: 'carefully and thoroughly ', filler: true },
  { text: 'review ', filler: false },
  { text: 'each and every section of ', filler: true },
  { text: 'the attached ', filler: false },
  { text: 'comprehensive ', filler: true },
  { text: 'project ', filler: false },
  { text: 'status ', filler: false },
  { text: 'report ', filler: false },
  { text: 'document ', filler: true },
  { text: 'at your earliest possible convenience ', filler: true },
  { text: 'and provide ', filler: false },
  { text: 'any relevant detailed ', filler: true },
  { text: 'feedback.', filler: false }
];

const QUIZ = [
  { text: 'The cat sat on the mat.' },
  { text: 'Pursuant to the aforementioned decontextualization framework, all stakeholders must submit documentation.' },
  { text: 'Fix the bug in the authentication module.' }
];

const PLAYGROUND_EXAMPLES = [
  { label: 'Casual chat', text: 'Hey, can you help me write a quick thank-you note to my team for finishing the project on time?' },
  { label: 'Professional brief', text: 'Write a 300-word executive summary of the project status for the steering committee. Focus on: 1) Progress vs. plan (we are one week ahead on development, on track for testing). 2) Three key wins: integration milestone completed, team velocity up 15%, no critical bugs in the last two sprints. 3) Two risks: vendor dependency for the final integration layer and limited QA capacity in the last two weeks. Tone should be confident but measured. Use bullet points for the wins and risks sections.' },
  { label: 'Email thread', text: 'From: Alex Kim\nTo: Project Team\nSubject: Re: Re: Re: Launch Readiness Review\n\nHi all,\n\nFollowing up on the thread below. A few updates:\n\n1. Go/no-go decision meeting confirmed for Friday at 2pm\n2. QA team needs final build by Wednesday EOD\n3. Deployment runbook needs one more review before we finalize\n\nJordan - can you confirm the rollback procedure is documented?\n\nRiley - please schedule a 30-min sync with the ops team for Thursday.\n\nThanks,\nAlex\n\n--- Original ---\nFrom: Jordan Lee\n\nQuick update - load testing results look good overall. Response times are within SLA for all critical paths. One edge case still under investigation.\n\n--- Original ---\nFrom: Riley Patel\n\nReminder: we need to finalize the launch checklist by end of week. Steering committee wants our readiness report at Monday\'s review.' }
];

/* ========== UTILITY FUNCTIONS ========== */

function countTokens(text) {
  if (!text || !text.trim()) return 0;
  return (text.match(/\S+/g) || []).reduce((s, w) => s + Math.ceil(w.length / 4), 0);
}

function tokenize(text) {
  if (!text) return [];
  const chunks = [];
  let idx = 0;
  for (const part of text.split(/(\s+)/)) {
    if (/^\s+$/.test(part)) { chunks.push({ text: part, colorIndex: -1 }); continue; }
    for (let i = 0; i < part.length; i += 4) {
      chunks.push({ text: part.slice(i, i + 4), colorIndex: idx++ % 8 });
    }
  }
  return chunks;
}

function calcCost(inputTokens, outputTokens, modelKey) {
  const m = MODELS[modelKey || currentModel];
  const ic = (inputTokens / 1e6) * m.inputPerMTok;
  const oc = (outputTokens / 1e6) * m.outputPerMTok;
  return { input: ic, output: oc, total: ic + oc };
}

function fmt$(d) {
  if (d === 0) return '$0.0000';
  if (d < 0.0001) return '<$0.0001';
  return '$' + d.toFixed(4);
}

function fmtTok(n) { return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n); }

function renderTokenChips(tokens, container) {
  const colors = Array.from({ length: 8 }, (_, i) => 'var(--token-' + i + ')');
  const frag = document.createDocumentFragment();
  let ti = 0;
  for (const t of tokens) {
    if (t.colorIndex === -1) { frag.appendChild(document.createTextNode(t.text)); continue; }
    const s = document.createElement('span');
    s.className = 'token-chip';
    s.style.background = colors[t.colorIndex];
    s.textContent = t.text;
    s.title = 'Token #' + (++ti);
    frag.appendChild(s);
  }
  container.innerHTML = '';
  container.appendChild(frag);
}

function debounce(fn, ms) {
  let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); };
}

/* ========== SCROLL ENGINE ========== */

function getScrollProgress(el) {
  const r = el.getBoundingClientRect();
  const wh = window.innerHeight;
  const eh = el.offsetHeight;
  return Math.max(0, Math.min(1, (wh - r.top) / (wh + eh)));
}

const scrollSims = [];
let rafId = null;

function tickScroll() {
  for (const sim of scrollSims) sim.update();
  rafId = requestAnimationFrame(tickScroll);
}

class ScrollSim {
  constructor(el, opts) {
    this.el = el;
    this.totalSteps = opts.steps;
    this.onUpdate = opts.onUpdate;   // (visibleCount) — bidirectional
    this.onProgress = opts.onProgress;
    this.visibleCount = 0;
    this.hint = el.querySelector('.scroll-hint');
    this.progressFill = el.querySelector('.scroll-sim__progress-fill');
  }
  update() {
    const p = getScrollProgress(this.el);
    if (this.progressFill) this.progressFill.style.width = (p * 100) + '%';
    if (this.hint) this.hint.classList.toggle('faded', p > 0.05);

    const count = Math.min(Math.floor(p * (this.totalSteps + 1)), this.totalSteps);
    if (count !== this.visibleCount) {
      this.visibleCount = count;
      if (this.onUpdate) this.onUpdate(count);
    }
    if (this.onProgress) this.onProgress(p, count);
  }
}

/* ========== NUMBER ANIMATION ========== */

function animateValue(el, target, isCost) {
  const start = parseFloat(el.dataset.val || '0');
  const t0 = performance.now();
  const dur = 400;
  function tick(now) {
    const t = Math.min((now - t0) / dur, 1);
    const e = 1 - Math.pow(1 - t, 3);
    const v = start + (target - start) * e;
    el.textContent = isCost ? fmt$(v) : fmtTok(Math.round(v));
    if (t < 1) requestAnimationFrame(tick);
    else el.dataset.val = target;
  }
  el.dataset.val = target;
  requestAnimationFrame(tick);
}

/* ========== SECTION 0: HERO ========== */

function initHero() {
  const container = document.getElementById('hero-tokens');
  container.innerHTML = '<span style="color:var(--color-text-muted);font-size:0.9rem">Scroll down to see the breakdown</span>';

  const card = container.closest('.card');
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      animateHeroSplit();
      observer.disconnect();
    }
  }, { threshold: 0.5 });
  observer.observe(card);
}

function animateHeroSplit() {
  const text = 'Summarize the attached project report for the steering committee.';
  const container = document.getElementById('hero-tokens');
  renderTokenChips(tokenize(text), container);
  container.classList.remove('animated');
  container.querySelectorAll('.token-chip').forEach((c, i) => { c.style.transitionDelay = (i * 50) + 'ms'; });
  requestAnimationFrame(() => container.classList.add('animated'));
}

/* ========== SECTION 0: QUIZ ========== */

let quizGuess = -1;
function initQuiz() {
  QUIZ.forEach(q => { q.tokens = countTokens(q.text); });
  const container = document.getElementById('quiz-options');
  container.innerHTML = '';
  QUIZ.forEach((q, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn--outline';
    btn.style.cssText = 'text-align:left;width:100%;justify-content:flex-start';
    btn.innerHTML = '<span style="font-weight:700;min-width:24px">' + String.fromCharCode(65 + i) + '.</span> "' + q.text + '"';
    btn.onclick = () => {
      quizGuess = i;
      container.querySelectorAll('.btn').forEach((b, j) => {
        b.classList.toggle('btn--primary', j === i);
        b.classList.toggle('btn--outline', j !== i);
      });
      document.getElementById('quiz-reveal-btn').disabled = false;
    };
    container.appendChild(btn);
  });
  document.getElementById('quiz-result').style.display = 'none';
}

window.revealQuiz = function () {
  const res = document.getElementById('quiz-result');
  const maxI = QUIZ.reduce((b, q, i) => q.tokens > QUIZ[b].tokens ? i : b, 0);
  let h = '<div style="display:flex;flex-direction:column;gap:var(--space-sm)">';
  QUIZ.forEach((q, i) => {
    const pct = (q.tokens / QUIZ[maxI].tokens) * 100;
    const isMax = i === maxI;
    h += '<div style="display:flex;align-items:center;gap:var(--space-sm)"><span style="min-width:24px;font-weight:700">' + String.fromCharCode(65 + i) + '.</span><div style="flex:1"><div style="height:28px;background:' + (isMax ? 'var(--color-accent)' : 'var(--color-border)') + ';border-radius:4px;width:' + pct + '%;display:flex;align-items:center;padding:0 8px;color:' + (isMax ? '#fff' : 'var(--color-text)') + ';font-size:0.8rem;font-weight:600;transition:width 0.5s var(--ease)">' + q.tokens + ' tokens</div></div></div>';
  });
  h += '</div>';
  h += quizGuess === maxI
    ? '<div class="callout callout--success" style="margin-top:var(--space-md)"><strong>Correct!</strong> Sentence B uses the most tokens because long, uncommon words like "aforementioned" and "decontextualization" get split into many token chunks.</div>'
    : '<div class="callout callout--warning" style="margin-top:var(--space-md)"><strong>Not quite.</strong> Sentence B (' + QUIZ[maxI].tokens + ' tokens) uses the most tokens. Long, uncommon words get split into many chunks. Token count depends on word complexity, not just sentence length.</div>';
  res.innerHTML = h;
  res.style.display = 'block';
  document.getElementById('quiz-reveal-btn').disabled = true;
};

window.resetQuiz = function () { quizGuess = -1; initQuiz(); };

/* ========== SECTION 1: PLAYGROUND ========== */

function initPlayground() {
  const ta = document.getElementById('playground-input');
  ta.addEventListener('input', debounce(updatePlayground, 150));
  updatePlayground();
}

window.loadExample = function (i) {
  document.getElementById('playground-input').value = PLAYGROUND_EXAMPLES[i].text;
  updatePlayground();
};

window.setModel = function (m) {
  currentModel = m;
  document.querySelectorAll('#model-toggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.model === m);
  });
  updatePlayground();
};

function updatePlayground() {
  const text = document.getElementById('playground-input').value;
  const tc = countTokens(text);
  const mult = parseFloat(document.getElementById('response-slider').value);
  const oc = Math.round(tc * mult);
  document.getElementById('slider-label').textContent = mult.toFixed(1) + 'x your input';
  renderTokenChips(tokenize(text), document.getElementById('playground-tokens'));
  const cost = calcCost(tc, oc, currentModel);
  document.getElementById('stat-tokens').textContent = fmtTok(tc);
  document.getElementById('stat-output').textContent = fmtTok(oc);
  document.getElementById('stat-input-cost').textContent = fmt$(cost.input);
  document.getElementById('stat-output-cost').textContent = fmt$(cost.output);
  document.getElementById('stat-total-cost').textContent = fmt$(cost.total);
}

/* ========== SECTION 2: RE-READ TAX ========== */

function initRereadTax() {
  const chat = document.getElementById('reread-chat');
  const tbody = document.getElementById('reread-table-body');
  chat.innerHTML = '';
  tbody.innerHTML = '';

  // Pre-render all bubbles (hidden)
  REREAD_CHAT.forEach((msg, i) => {
    const b = document.createElement('div');
    b.className = 'chat-bubble chat-bubble--' + msg.role;
    b.textContent = msg.text;
    b.dataset.index = i;
    chat.appendChild(b);
  });

  // Compute turn data
  const turns = [];
  let cumTokens = 0, cumCost = 0;
  for (let t = 0; t < REREAD_CHAT.length / 2; t++) {
    let contextTokens = 0;
    for (let j = 0; j <= t * 2; j++) contextTokens += countTokens(REREAD_CHAT[j].text);
    const outputTokens = countTokens(REREAD_CHAT[t * 2 + 1].text);
    const newTokens = countTokens(REREAD_CHAT[t * 2].text) + outputTokens;
    const rereadTokens = contextTokens - countTokens(REREAD_CHAT[t * 2].text);
    const turnTotal = contextTokens + outputTokens;
    const turnCost = calcCost(contextTokens, outputTokens, 'sonnet').total;
    cumTokens += turnTotal;
    cumCost += turnCost;
    turns.push({ turn: t + 1, turnTotal, rereadTokens, newTokens, cost: turnCost, cumTokens, cumCost });
  }
  window._rereadTurns = turns;

  // Set up scroll sim (bidirectional)
  const sim = new ScrollSim(document.getElementById('reread-sim'), {
    steps: REREAD_CHAT.length,
    onUpdate(count) {
      // Toggle bubbles based on count (bidirectional)
      Array.from(chat.children).forEach((b, i) => b.classList.toggle('revealed', i < count));
      if (count > 0) chat.scrollTop = chat.scrollHeight;

      // Rebuild table & stats for completed turns
      const completeTurns = Math.floor(count / 2);
      tbody.innerHTML = '';
      for (let t = 0; t < completeTurns; t++) addRereadRow(turns[t], t);
      renderRereadChart(turns.slice(0, completeTurns));

      if (completeTurns > 0) {
        const td = turns[completeTurns - 1];
        animateValue(document.getElementById('reread-turn-count'), td.turn, false);
        animateValue(document.getElementById('reread-tokens-this'), td.turnTotal, false);
        animateValue(document.getElementById('reread-tokens-total'), td.cumTokens, false);
        document.getElementById('reread-cost-total').textContent = fmt$(td.cumCost);
        document.getElementById('reread-cost-total').dataset.val = td.cumCost;
      } else {
        ['reread-turn-count','reread-tokens-this','reread-tokens-total'].forEach(id => { document.getElementById(id).textContent = '0'; document.getElementById(id).dataset.val = 0; });
        document.getElementById('reread-cost-total').textContent = '$0'; document.getElementById('reread-cost-total').dataset.val = 0;
      }
    },
    onProgress(p) {
      const co = document.getElementById('reread-callout');
      if (p > 0.85) {
        co.style.opacity = '1';
        const totalNew = REREAD_CHAT.filter(m => m.role === 'user').reduce((s, m) => s + countTokens(m.text), 0);
        co.innerHTML = '<strong>The re-read tax in action</strong> You sent ' + totalNew + ' words of new instructions across 4 messages. But the AI processed ' + fmtTok(turns[turns.length - 1].cumTokens) + ' tokens total because it re-read the entire conversation each time.';
      } else {
        co.style.opacity = '0';
      }
    }
  });
  scrollSims.push(sim);
}

function addRereadRow(td, idx) {
  const tbody = document.getElementById('reread-table-body');
  if (tbody.querySelector('[data-turn="' + td.turn + '"]')) return;
  const tr = document.createElement('tr');
  tr.className = 'new-row';
  tr.dataset.turn = td.turn;
  tr.innerHTML = '<td>' + td.turn + '</td><td>' + fmtTok(td.turnTotal) + '</td><td>' + fmt$(td.cost) + '</td><td>' + fmtTok(td.cumTokens) + '</td><td>' + fmt$(td.cumCost) + '</td>';
  tbody.appendChild(tr);
}

function renderRereadChart(data) {
  const svg = document.getElementById('reread-chart');
  if (!data || !data.length) { svg.innerHTML = '<text x="150" y="100" text-anchor="middle" fill="#9ca3af" font-size="12" font-family="system-ui">Chart updates as you scroll</text>'; return; }
  const W = 300, H = 200, p = { t: 25, r: 10, b: 30, l: 45 };
  const cW = W - p.l - p.r, cH = H - p.t - p.b;
  const maxT = Math.max(...data.map(d => d.turnTotal)) * 1.15;
  const maxTurns = 4;
  const bW = Math.min(cW / maxTurns - 8, 50);
  let h = '';
  // Grid
  for (let i = 0; i <= 4; i++) {
    const y = p.t + cH * i / 4;
    h += '<line x1="' + p.l + '" y1="' + y + '" x2="' + (W - p.r) + '" y2="' + y + '" stroke="#f3f4f6" stroke-width="1"/>';
    h += '<text x="' + (p.l - 4) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#9ca3af" font-family="system-ui">' + Math.round(maxT * (1 - i / 4)) + '</text>';
  }
  h += '<line x1="' + p.l + '" y1="' + (H - p.b) + '" x2="' + (W - p.r) + '" y2="' + (H - p.b) + '" stroke="#d1d5db"/>';

  data.forEach((d, i) => {
    const x = p.l + (i + 0.5) * (cW / maxTurns) - bW / 2;
    const totalH = (d.turnTotal / maxT) * cH;
    const rereadH = (d.rereadTokens / maxT) * cH;
    const newH = totalH - rereadH;
    const yBase = H - p.b;
    // Reread (gray) at bottom
    if (rereadH > 0) h += '<rect x="' + x + '" y="' + (yBase - totalH) + '" width="' + bW + '" height="' + rereadH + '" rx="3" fill="#d1d5db"/>';
    // New (blue) on top
    h += '<rect x="' + x + '" y="' + (yBase - newH) + '" width="' + bW + '" height="' + newH + '" rx="3" fill="#2563eb" opacity="0.85"/>';
    // Label
    h += '<text x="' + (x + bW / 2) + '" y="' + (yBase - totalH - 4) + '" text-anchor="middle" font-size="9" font-weight="600" fill="#1f2937" font-family="system-ui">' + d.turnTotal + '</text>';
    h += '<text x="' + (x + bW / 2) + '" y="' + (yBase + 14) + '" text-anchor="middle" font-size="9" fill="#6b7280" font-family="system-ui">Turn ' + d.turn + '</text>';
  });
  // Legend
  h += '<rect x="' + p.l + '" y="' + (H - 8) + '" width="10" height="6" rx="1" fill="#d1d5db"/>';
  h += '<text x="' + (p.l + 13) + '" y="' + (H - 3) + '" font-size="8" fill="#6b7280" font-family="system-ui">Re-read (tax)</text>';
  h += '<rect x="' + (p.l + 80) + '" y="' + (H - 8) + '" width="10" height="6" rx="1" fill="#2563eb" opacity="0.85"/>';
  h += '<text x="' + (p.l + 93) + '" y="' + (H - 3) + '" font-size="8" fill="#6b7280" font-family="system-ui">New content</text>';
  svg.innerHTML = h;
}

/* ========== TIP 1: BRIEF NOT CHAT ========== */

function initTip1() {
  const chat = document.getElementById('tip1-chat');
  chat.innerHTML = '';
  // Pre-render bubbles
  TIP1_BACKFORTH.forEach((msg, i) => {
    const b = document.createElement('div');
    b.className = 'chat-bubble chat-bubble--' + msg.role;
    b.textContent = msg.text;
    chat.appendChild(b);
  });

  // Single-shot (always visible)
  const single = document.getElementById('tip1-single');
  const pt = countTokens(TIP1_SINGLE.prompt);
  const rt = countTokens(TIP1_SINGLE.response);
  const sCost = calcCost(pt, rt, 'sonnet');
  single.innerHTML = '<div class="chat-bubble chat-bubble--user revealed" style="max-width:100%">' + TIP1_SINGLE.prompt + '</div><div class="chat-bubble chat-bubble--ai revealed" style="max-width:100%;margin-top:var(--space-sm);white-space:pre-line">' + TIP1_SINGLE.response + '</div>';
  document.getElementById('tip1-ss-tokens').textContent = fmtTok(pt + rt);
  document.getElementById('tip1-ss-cost').textContent = fmt$(sCost.total);

  // Compute back-and-forth costs
  const bfTurns = [];
  let bfCum = 0;
  for (let t = 0; t < TIP1_BACKFORTH.length / 2; t++) {
    let ctx = 0;
    for (let j = 0; j <= t * 2; j++) ctx += countTokens(TIP1_BACKFORTH[j].text);
    const out = countTokens(TIP1_BACKFORTH[t * 2 + 1].text);
    const turnCost = calcCost(ctx, out, 'sonnet').total;
    bfCum += turnCost;
    bfTurns.push({ ctx, out, cost: turnCost, cum: bfCum, total: ctx + out });
  }
  const bfTotal = bfTurns.reduce((s, t) => s + t.total, 0);
  window._tip1BfTurns = bfTurns;

  // Scroll sim (bidirectional)
  const sim = new ScrollSim(document.getElementById('tip1-sim'), {
    steps: TIP1_BACKFORTH.length,
    onUpdate(count) {
      Array.from(chat.children).forEach((b, i) => b.classList.toggle('revealed', i < count));
      if (count > 0) chat.scrollTop = chat.scrollHeight;
      const completeTurns = Math.floor(count / 2);
      if (completeTurns > 0) {
        const td = bfTurns[completeTurns - 1];
        document.getElementById('tip1-bf-tokens').textContent = fmtTok(td.total);
        document.getElementById('tip1-bf-cost').textContent = fmt$(td.cum);
      } else {
        document.getElementById('tip1-bf-tokens').textContent = '0';
        document.getElementById('tip1-bf-cost').textContent = '$0';
      }
    },
    onProgress(p) {
      const sav = document.getElementById('tip1-savings');
      if (p > 0.85) {
        sav.style.display = 'flex';
        const bfCost = bfTurns[bfTurns.length - 1].cum;
        const pct = Math.round((1 - sCost.total / bfCost) * 100);
        document.getElementById('tip1-savings-text').textContent = 'Single-shot saved ' + pct + '% (' + fmt$(sCost.total) + ' vs ' + fmt$(bfCost) + ')';
      } else {
        sav.style.display = 'none';
      }
    }
  });
  scrollSims.push(sim);
}

/* ========== TIP 2: OUTPUT LENGTH ========== */

function initTip2() {
  const container = document.getElementById('tip2-versions');
  container.innerHTML = '';

  const maxOutputTokens = countTokens(TIP2_VERSIONS[0].response);
  TIP2_VERSIONS.forEach((v, i) => {
    const it = countTokens(v.prompt);
    const ot = countTokens(v.response);
    const cost = calcCost(it, ot, 'sonnet');
    const barPct = (ot / maxOutputTokens) * 100;

    const div = document.createElement('div');
    div.className = 'prompt-version';
    div.dataset.index = i;
    div.innerHTML =
      '<div class="grid-2" style="gap:var(--space-md);align-items:start">' +
        '<div>' +
          '<div class="side-label">Prompt</div>' +
          '<div style="padding:var(--space-sm);background:var(--color-bg);border-radius:var(--radius);font-size:0.88rem">"' + v.prompt + '"</div>' +
        '</div>' +
        '<div>' +
          '<div class="side-label">AI response length</div>' +
          '<div class="prompt-version__bar" style="width:' + barPct + '%;background:' + (i === 0 ? 'var(--color-danger)' : i === 1 ? 'var(--color-warning)' : 'var(--color-success)') + '"></div>' +
          '<div style="font-size:0.85rem;margin-top:var(--space-xs)">' +
            '<span>Output: <strong>' + ot + ' tokens</strong></span> &middot; ' +
            '<span style="color:var(--color-danger)">Output cost: <strong>' + fmt$(cost.output) + '</strong></span> &middot; ' +
            '<span>Total: ' + fmt$(cost.total) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    container.appendChild(div);
  });

  const sim = new ScrollSim(document.getElementById('tip2-sim'), {
    steps: TIP2_VERSIONS.length,
    onUpdate(count) {
      Array.from(container.children).forEach((el, i) => el.classList.toggle('revealed', i < count));
    }
  });
  scrollSims.push(sim);
}

/* ========== TIP 3: BE SPECIFIC ========== */

function initTip3() {
  updateTip3();
  initTrimExercise();
}

window.updateTip3 = function () {
  const before = document.getElementById('tip3-before').value;
  const after = document.getElementById('tip3-after').value;
  const bt = countTokens(before), at = countTokens(after);
  const bc = calcCost(bt, bt * 2, currentModel), ac = calcCost(at, at * 2, currentModel);
  document.getElementById('tip3-before-tokens').textContent = bt;
  document.getElementById('tip3-before-cost').textContent = fmt$(bc.total);
  document.getElementById('tip3-after-tokens').textContent = at;
  document.getElementById('tip3-after-cost').textContent = fmt$(ac.total);
  const pct = bt > 0 ? Math.round((1 - at / bt) * 100) : 0;
  document.getElementById('tip3-savings-text').textContent = 'The specific prompt uses ' + pct + '% fewer input tokens (' + at + ' vs ' + bt + ')';
};

function initTrimExercise() {
  const container = document.getElementById('trim-exercise');
  container.innerHTML = '';
  let total = 0;
  TRIM_TEXT.forEach((item, i) => {
    const t = countTokens(item.text);
    total += t;
    const span = document.createElement('span');
    span.className = 'trim-word';
    span.textContent = item.text;
    span.dataset.tokens = t;
    if (item.filler) {
      span.style.borderBottom = '2px dashed var(--color-warning)';
      span.title = 'Click to trim (' + t + ' tokens)';
      span.onclick = function () { if (!this.classList.contains('trimmed')) { this.classList.add('trimmed'); updateTrimCounts(); } };
    }
    container.appendChild(span);
  });
  document.getElementById('trim-original-count').textContent = total;
  document.getElementById('trim-current-count').textContent = total;
  document.getElementById('trim-savings').textContent = '0% saved';
}

function updateTrimCounts() {
  let orig = 0, curr = 0;
  document.querySelectorAll('#trim-exercise .trim-word').forEach(s => {
    const t = parseInt(s.dataset.tokens);
    orig += t;
    if (!s.classList.contains('trimmed')) curr += t;
  });
  document.getElementById('trim-current-count').textContent = curr;
  document.getElementById('trim-savings').textContent = Math.round((1 - curr / orig) * 100) + '% saved';
}
window.resetTrimExercise = function () { initTrimExercise(); };

/* ========== TIP 4: BATCH QUESTIONS ========== */

function initTip4() {
  const sepEl = document.getElementById('tip4-separate');
  const batEl = document.getElementById('tip4-batched');

  // Separate
  let sepTotal = 0, history = [];
  sepEl.innerHTML = '';
  TIP4_QUESTIONS.forEach((q, i) => {
    const qt = countTokens(q), rt = countTokens(TIP4_RESPONSES[i]);
    let ctx = 0;
    history.forEach(h => ctx += h);
    ctx += qt;
    const turnTotal = ctx + rt;
    sepTotal += turnTotal;
    history.push(qt, rt);
    const d = document.createElement('div');
    d.className = 'prompt-version';
    d.dataset.index = i;
    d.innerHTML = '<div style="font-weight:600;font-size:0.85rem">Message ' + (i + 1) + '</div><div style="font-size:0.85rem;color:var(--color-text-muted)">"' + q + '"</div><div style="font-size:0.8rem;margin-top:4px">Context: ' + ctx + ' + Response: ' + rt + ' = <strong>' + turnTotal + '</strong> tokens</div>';
    sepEl.appendChild(d);
  });

  // Batched
  const bqt = countTokens(TIP4_BATCH), brt = countTokens(TIP4_BATCH_RESPONSE);
  const batchTotal = bqt + brt;
  batEl.innerHTML = '';
  const bd = document.createElement('div');
  bd.className = 'prompt-version revealed';
  bd.innerHTML = '<div style="font-weight:600;font-size:0.85rem">Single message</div><div style="font-size:0.85rem;color:var(--color-text-muted);white-space:pre-line">"' + TIP4_BATCH + '"</div><div style="font-size:0.8rem;margin-top:4px">Input: ' + bqt + ' + Response: ' + brt + ' = <strong>' + batchTotal + '</strong> tokens</div>';
  batEl.appendChild(bd);

  document.getElementById('tip4-sep-tokens').textContent = fmtTok(sepTotal);
  document.getElementById('tip4-sep-cost').textContent = fmt$(calcCost(sepTotal, 0, 'sonnet').input);
  document.getElementById('tip4-bat-tokens').textContent = fmtTok(batchTotal);
  document.getElementById('tip4-bat-cost').textContent = fmt$(calcCost(batchTotal, 0, 'sonnet').input);
  const pct = Math.round((1 - batchTotal / sepTotal) * 100);
  document.getElementById('tip4-savings-text').textContent = 'Batching saved ' + pct + '% of tokens by avoiding the re-read tax ' + (TIP4_QUESTIONS.length - 1) + ' extra times.';

  // Scroll reveals the separate messages one by one (bidirectional)
  const sim = new ScrollSim(document.getElementById('tip4-sim'), {
    steps: TIP4_QUESTIONS.length,
    onUpdate(count) {
      Array.from(sepEl.children).forEach((el, i) => el.classList.toggle('revealed', i < count));
    }
  });
  scrollSims.push(sim);
}

/* ========== TIP 5: NEW SESSION ========== */

function initTip5() {
  const payload = document.getElementById('tip5-payload');
  payload.innerHTML = '';

  // Pre-render Topic A blocks + Topic B
  const allMsgs = [...TIP5_TOPIC_A, TIP5_TOPIC_B];
  let totalA = 0;
  allMsgs.forEach((msg, i) => {
    const t = countTokens(msg.text);
    const isB = i === allMsgs.length - 1;
    if (!isB) totalA += t;
    const block = document.createElement('div');
    block.className = 'prompt-version';
    block.dataset.index = i;
    const label = msg.role === 'user' ? 'You' : 'AI';
    if (isB) {
      block.innerHTML = '<div style="border:2px dashed var(--color-danger);padding:var(--space-sm);border-radius:var(--radius);margin-bottom:var(--space-xs);text-align:center;font-weight:700;color:var(--color-danger);font-size:0.85rem">Topic switch</div>' +
        '<span style="font-weight:600;color:var(--color-accent)">[Topic B] ' + label + '</span> — ' + t + ' tokens';
    } else {
      block.style.cssText = 'padding:var(--space-sm) var(--space-md);font-size:0.85rem;background:var(--color-bg);border:1px solid var(--color-border)';
      block.innerHTML = '<span style="color:var(--color-text-muted)">[Topic A] #' + (i + 1) + ' ' + label + '</span> — ' + t + ' tokens';
    }
    payload.appendChild(block);
  });

  const bTokens = countTokens(TIP5_TOPIC_B.text);
  const total = totalA + bTokens;

  const sim = new ScrollSim(document.getElementById('tip5-sim'), {
    steps: allMsgs.length,
    onUpdate(count) {
      Array.from(payload.children).forEach((el, i) => el.classList.toggle('revealed', i < count));
    },
    onProgress(p) {
      if (p > 0.7) {
        document.getElementById('tip5-total').textContent = fmtTok(total);
        document.getElementById('tip5-wasted').textContent = fmtTok(totalA);
        document.getElementById('tip5-useful').textContent = fmtTok(bTokens);
        document.getElementById('tip5-pct').textContent = Math.round(totalA / total * 100) + '%';
        document.getElementById('tip5-alt').style.display = 'flex';
        document.getElementById('tip5-alt-text').textContent = 'A fresh session would use just ' + bTokens + ' tokens instead of ' + total + '. That is ' + Math.round(totalA / total * 100) + '% wasted.';
      } else {
        document.getElementById('tip5-total').textContent = '0';
        document.getElementById('tip5-wasted').textContent = '0';
        document.getElementById('tip5-useful').textContent = '0';
        document.getElementById('tip5-pct').textContent = '0%';
        document.getElementById('tip5-alt').style.display = 'none';
      }
    }
  });
  scrollSims.push(sim);
}

/* ========== TIP 6: RIGHT MODEL ========== */

function initTip6() {
  // Model tiers scroll reveal
  const tiers = document.querySelectorAll('#tip6-tiers .model-tier');
  const sim = new ScrollSim(document.getElementById('tip6-tiers-sim'), {
    steps: tiers.length,
    onUpdate(count) { tiers.forEach((t, i) => t.classList.toggle('revealed', i < count)); }
  });
  scrollSims.push(sim);

  // Task sorter
  initTaskSorter();
}

let sorterState = { selected: null, placements: {} };

function initTaskSorter() {
  const cardsEl = document.getElementById('tip6-task-cards');
  const bucketsEl = document.querySelectorAll('.task-bucket');
  cardsEl.innerHTML = '';
  sorterState = { selected: null, placements: {} };

  TASK_SORTER_TASKS.forEach((task, i) => {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.textContent = task.text;
    card.dataset.index = i;
    card.onclick = function () {
      if (this.classList.contains('placed')) return;
      document.querySelectorAll('.task-card').forEach(c => c.style.borderColor = '');
      this.style.borderColor = 'var(--color-accent)';
      sorterState.selected = i;
      bucketsEl.forEach(b => b.classList.add('active'));
    };
    cardsEl.appendChild(card);
  });

  bucketsEl.forEach(bucket => {
    bucket.querySelector('.task-bucket__items').innerHTML = '';
    bucket.onclick = function () {
      if (sorterState.selected === null) return;
      const idx = sorterState.selected;
      const model = this.dataset.model;
      sorterState.placements[idx] = model;
      sorterState.selected = null;

      // Move card to bucket
      const card = cardsEl.querySelector('[data-index="' + idx + '"]');
      card.classList.add('placed');
      card.style.borderColor = '';

      const item = document.createElement('div');
      item.className = 'task-bucket__item';
      item.textContent = TASK_SORTER_TASKS[idx].text;
      item.dataset.index = idx;
      this.querySelector('.task-bucket__items').appendChild(item);

      bucketsEl.forEach(b => b.classList.remove('active'));

      // Check if all placed
      if (Object.keys(sorterState.placements).length === TASK_SORTER_TASKS.length) {
        revealSorterResults();
      }
    };
  });

  document.getElementById('tip6-results').style.display = 'none';
}

function revealSorterResults() {
  // Score each placement
  let allOpusCost = 0, smartCost = 0;
  document.querySelectorAll('.task-bucket__item').forEach(item => {
    const idx = parseInt(item.dataset.index);
    const task = TASK_SORTER_TASKS[idx];
    const placed = sorterState.placements[idx];
    const isCorrect = placed === task.correct;
    item.classList.add(isCorrect ? 'task-bucket__item--correct' : 'task-bucket__item--wrong');
    if (!isCorrect) item.textContent += ' (best: ' + MODELS[task.correct].name + ')';
  });

  TASK_SORTER_TASKS.forEach(task => {
    allOpusCost += calcCost(task.tokens, task.tokens * 2, 'opus').total;
    smartCost += calcCost(task.tokens, task.tokens * 2, task.correct).total;
  });

  let userCost = 0;
  TASK_SORTER_TASKS.forEach((task, i) => {
    const placed = sorterState.placements[i] || 'opus';
    userCost += calcCost(task.tokens, task.tokens * 2, placed).total;
  });

  const res = document.getElementById('tip6-results');
  res.style.display = 'block';
  const pct = Math.round((1 - userCost / allOpusCost) * 100);
  res.innerHTML = '<div class="stats-row" style="justify-content:center">' +
    '<div class="stat-box"><span class="stat-value">' + fmt$(allOpusCost) + '</span><span class="stat-label">All on Opus</span></div>' +
    '<div class="stat-box"><span class="stat-value">' + fmt$(userCost) + '</span><span class="stat-label">Your choices</span></div>' +
    '<div class="stat-box"><span class="stat-value">' + fmt$(smartCost) + '</span><span class="stat-label">Optimal picks</span></div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:var(--space-md)"><span class="badge-savings">You saved ' + pct + '% vs all-Opus</span></div>';
}

window.resetTaskSorter = function () { initTaskSorter(); };

/* ========== TIP 7: FILE UPLOADS ========== */

function initTip7() {
  const container = document.getElementById('tip7-scenarios');
  container.innerHTML = '';
  FILE_SCENARIOS.forEach((s, i) => {
    const badCost = calcCost(s.badTokens, 0, 'sonnet');
    const goodCost = calcCost(s.goodTokens, 0, 'sonnet');
    const div = document.createElement('div');
    div.className = 'file-scenario';
    div.dataset.index = i;
    div.innerHTML =
      '<div class="file-scenario__side file-scenario__side--bad">' +
        '<div style="font-weight:600;font-size:0.85rem">' + s.bad + '</div>' +
        '<div class="file-scenario__cost" style="color:var(--color-danger)">' + fmtTok(s.badTokens) + ' tokens</div>' +
        '<div style="font-size:0.8rem;color:var(--color-text-muted)">' + fmt$(badCost.input) + '</div>' +
      '</div>' +
      '<div class="file-scenario__arrow">' +
        '<div class="file-scenario__multiplier">' + s.multiplier + ' more expensive</div>' +
        '<div style="font-size:2rem">&#8594;</div>' +
      '</div>' +
      '<div class="file-scenario__side file-scenario__side--good">' +
        '<div style="font-weight:600;font-size:0.85rem">' + s.good + '</div>' +
        '<div class="file-scenario__cost" style="color:var(--color-success)">' + fmtTok(s.goodTokens) + ' tokens</div>' +
        '<div style="font-size:0.8rem;color:var(--color-text-muted)">' + fmt$(goodCost.input) + '</div>' +
      '</div>';
    container.appendChild(div);
  });

  const sim = new ScrollSim(document.getElementById('tip7-sim'), {
    steps: FILE_SCENARIOS.length,
    onUpdate(count) {
      Array.from(container.children).forEach((el, i) => el.classList.toggle('revealed', i < count));
    }
  });
  scrollSims.push(sim);
}

/* ========== ACCORDION ========== */

window.toggleAccordion = function (header) {
  header.parentElement.classList.toggle('open');
};

/* ========== NAV & SCROLL ANIMATIONS ========== */

function initNav() {
  const sections = document.querySelectorAll('section[id]');
  const links = document.querySelectorAll('nav a');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  sections.forEach(s => obs.observe(s));
}

function initScrollAnimations() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.animate-on-scroll').forEach(el => obs.observe(el));
}

/* ========== INIT ========== */

function init() {
  initHero();
  initQuiz();
  initPlayground();
  initRereadTax();
  initTip1();
  initTip2();
  initTip3();
  initTip4();
  initTip5();
  initTip6();
  initTip7();
  renderRereadChart(null);
  initNav();
  initScrollAnimations();
  // Start scroll engine
  rafId = requestAnimationFrame(tickScroll);
}

document.addEventListener('DOMContentLoaded', init);
