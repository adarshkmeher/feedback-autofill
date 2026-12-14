(function (root) {
  'use strict';
  const C = root.FeedbackCore;
  const F = root.FeedbackForm;
  const { el, button, ratings, selectTone, logo, icon } = root.FeedbackUI;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host { all: initial; display:block; margin:14px 0 18px; color-scheme:light; }
    * { box-sizing:border-box; }
    section { --ink:#1a2d27; --muted:#53655d; --green:#106646; --line:#d5e1d9;
      font:14px/1.45 system-ui,sans-serif; color:var(--ink); background:white; border:1px solid #c5d8cb;
      border-radius:16px; box-shadow:0 4px 14px #1a46270c; overflow:hidden; container-type:inline-size; }
    h2,h3,h4,p { margin:0; font-size:inherit; }
    h2 { font-size:17px; letter-spacing:-.5px; font-weight:700; }
    h3 { font-size:16px; letter-spacing:-.25px; }
    h4 { font-size:14px; font-weight:600; overflow-wrap:anywhere; }
    button, select, textarea, input { font:inherit; color:inherit; accent-color:var(--green); }
    :focus-visible { outline:3px solid #216e59; outline-offset:2px; }
    button, select, summary, label { cursor:pointer; }
    button, select, textarea { border-radius:8px; border:1px solid #bccdc2; background:white; }
    button { display:inline-flex; align-items:center; justify-content:center; gap:7px; font-weight:600; padding:8px 13px; }
    button:disabled { cursor:default; opacity:.59; }
    button:not(:disabled):hover { background:#ecf6f0; border-color:var(--green); }
    button.primary { background:var(--green); color:white; border:1px solid var(--green); padding:10px 18px; }
    button.primary:not(:disabled):hover { background:#084d34; }
    .top, .brand, .review, .footer, .ratings, label, .private, .rowtop, .meta { display:flex; align-items:center; gap:10px; }
    .top, .review, .footer, .rowtop, .meta { justify-content:space-between; }
    .top, .review, .footer { padding:16px 20px; flex-wrap:wrap; }
    .top { background:linear-gradient(115deg,#f5fbf7,#edf7ef); gap:15px; }
    .brand-mark { flex:none; width:36px; height:36px; }
    .muted,.private,.hint,.meta,.result { font-size:13px; color:var(--muted); }
    .ratings { gap:8px; flex-wrap:wrap; }
    .tone { border-color:#cedbd1; padding:8px 13px; border-radius:10px; font-size:14px; }
    .face { width:25px; height:25px; }
    .tone[aria-pressed=true] { background:#def6e6; color:#105a3b; border-color:#138456; box-shadow:inset 0 0 0 1px; }
    .tone[data-tone=Neutral][aria-pressed=true] { color:#75510a; background:#fff3ca; border-color:#b08012; }
    .tone[data-tone=Negative][aria-pressed=true] { color:#a23e2b; background:#ffede6; border-color:#be5639; }
    .review,.footer { border-top:1px solid var(--line); padding-block:12px; }
    .footer { background:#fafcfa; }
    .list { border-top:1px solid var(--line); max-height:clamp(220px,52dvh,650px); overflow:auto; overscroll-behavior:contain; }
    .row { padding:15px 20px; }
    .row + .row { border-top:1px solid #e5ebe7; }
    .rowtop { align-items:flex-start; }
    .rowtop h4 { flex:1; }
    .number { color:var(--green); margin-right:9px; font-size:13px; font-variant-numeric:tabular-nums; }
    label { font-size:13px; gap:5px; color:#405a4c; }
    input[type=checkbox] { margin:0; height:16px; width:16px; }
    .row select { display:block; padding:8px 11px; margin-top:8px; width:min(100%,340px); }
    .row textarea { width:100%; padding:10px 12px; display:block; min-height:74px; resize:vertical; margin:9px 0 6px; line-height:1.5; }
    .row .meta select { padding:4px 5px; margin:0; width:auto; }
    .kept { padding:8px 12px; border-radius:7px; margin-top:8px; background:#f3f6f4; font-size:13px; overflow-wrap:anywhere; }
    .hint { margin-top:7px; }
    .private svg { flex:none; color:var(--green); }
    .warning { color:#80470c; background:#fff6df; padding:10px 20px; font-size:13px; }
    .error { color:#aa3526; }
    [aria-invalid=true] { border-color:#aa3526; }
    .result { padding:12px 20px; border-top:1px solid var(--line); }
    .result strong { color:var(--green); font-size:14px; }
    summary { font-weight:600; margin:8px 0 0; }
    ul { padding-left:18px; max-height:240px; overflow:auto; }
    li { margin-bottom:6px; overflow-wrap:anywhere; }
    .small { padding:5px; border:none; }
    [hidden] { display:none !important; }
    @container (min-width:721px) {
      .choice { display:grid; grid-template-columns:1fr minmax(210px,32%) auto; column-gap:24px; align-items:center; }
      .choice .rowtop { display:contents; }
      .choice label { grid-column:3; grid-row:1; }
      .choice select { grid-column:2; grid-row:1; margin:0; width:100%; min-width:0; }
      .choice .hint { grid-column:1/-1; }
    }
    @container (max-width:720px) {
      .top, .review, .footer, .row, .result { padding:12px; }
      .ratings { width:100%; display:grid; grid-template-columns:repeat(3,1fr); gap:5px; }
      .tone { padding:7px 3px; font-size:13px; gap:4px; }
      .private { font-size:12px; }
    }
    @container (max-width:420px) {
      .tone { flex-direction:column; }
      .footer button { width:100%; }
      .meta,.rowtop { flex-wrap:wrap; }
      .rowtop h4 { flex-basis:100%; }
    }
  `);

  function toggle(text, checked, onChange) {
    const label = el('label');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = checked;
    box.addEventListener('change', () => onChange(box.checked));
    label.append(box, text);
    return label;
  }

  function totals(results, status) {
    return results.filter((r) => r.status === status).length;
  }

  function summary(results, after) {
    const names = after ? ['Filled', 'Kept', 'Skipped', 'Check'] : ['Ready', 'Kept', 'Skipped', 'Invalid'];
    return names.map((s) => [totals(results, s), s]).filter(([n]) => n)
      .map(([n, s]) => n + ' ' + s.toLowerCase()).join(' · ');
  }

  function makePanel(host) {
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.adoptedStyleSheets = [sheet];
    const panel = el('section');
    panel.setAttribute('aria-label', 'ERP Feedback Assistant');
    const top = el('div', 'top');
    const brand = el('div', 'brand');
    const title = el('div');
    const intro = el('p', 'muted');
    title.append(el('h2', '', 'ERP Feedback Assistant'), intro);
    brand.append(logo(), title);
    const tones = ratings(generate);
    top.append(brand, tones);
    const result = el('div', 'result');
    const message = el('div', 'warning');
    message.setAttribute('role', 'status');
    const review = el('div', 'review');
    const heading = el('div');
    const count = el('p', 'muted');
    count.setAttribute('role', 'status');
    heading.append(el('h3', '', 'Review your draft'), count);
    const close = button('Discard', 'small', () => {
      reset();
      update();
      tones.firstElementChild.focus();
    });
    close.append(icon('close'));
    review.append(heading, close);
    const list = el('div', 'list');
    list.tabIndex = 0;
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Proposed answers');
    const foot = el('div', 'footer');
    const privacy = el('p', 'private');
    privacy.append(icon('shield'), 'Drafted on this device. Only you can submit.');
    const apply = button('Apply draft', 'primary', applyDraft);
    foot.append(privacy, apply);
    panel.append(top, result, message, review, list, foot);
    shadow.append(panel);
    for (const event of ['keydown', 'keypress', 'keyup', 'input', 'change', 'click']) {
      panel.addEventListener(event, (e) => e.stopPropagation());
    }

    let draft = null;
    let lastResult = null;
    let stale = false;
    function notice(text = '') {
      message.textContent = text;
      message.hidden = !text;
    }

    function reset() {
      draft = null;
      lastResult = null;
      stale = false;
      result.hidden = review.hidden = list.hidden = foot.hidden = true;
      list.replaceChildren();
      result.replaceChildren();
      selectTone(tones, '');
      notice();
    }

    function update() {
      const live = F.inspect();
      if (live.error) {
        reset();
        intro.textContent = live.error;
        tones.hidden = true;
        return false;
      }
      tones.hidden = false;
      intro.textContent = draft ? 'Change the rating or edit individual answers.' : 'Choose a rating to draft answers for this form.';
      if (lastResult && !F.matches(lastResult, live)) reset();
      if (draft && !F.matches(draft.snapshot, live)) {
        stale = true;
        notice('The questions, choices or current answers changed. Refresh and review before filling.');
        sync();
      }
      return true;
    }

    function sync() {
      if (!draft) return;
      const states = draft.rows.map(F.outcome);
      count.textContent = summary(states, false);
      apply.disabled = !stale && (!totals(states, 'Ready') || !!totals(states, 'Invalid'));
      apply.textContent = stale ? 'Refresh draft' : 'Apply draft';
      apply.append(icon(stale ? 'reset' : 'arrow'));
    }

    function renderRow(row, i) {
      const f = row.field;
      const item = el('div', 'row');
      const rowtop = el('div', 'rowtop');
      const name = el('h4');
      name.id = 'question-' + i;
      item.setAttribute('role', 'group');
      item.setAttribute('aria-labelledby', name.id);
      if (f.number) name.append(el('span', 'number', f.number), ' ');
      name.append(f.title);
      rowtop.append(name);
      item.append(rowtop);
      const refreshRow = (label) => {
        const replacement = renderRow(row, i);
        item.replaceWith(replacement);
        [...replacement.querySelectorAll('label')].find((l) => l.textContent === label)?.querySelector('input')?.focus();
        sync();
      };
      if (f.blocked) {
        item.append(el('p', 'hint', 'Skipped · ' + f.blocked));
        return item;
      }
      if (f.current !== null) {
        rowtop.append(toggle('Replace', row.replace, (value) => {
          row.replace = value;
          row.skip = false;
          refreshRow('Replace');
        }));
        const original = f.kind === 'text' ? f.current : f.choices[f.current].label;
        item.append(el('p', 'kept', (row.replace ? 'Replacing · ' : 'Keeping · ') + original));
        if (!row.replace) return item;
      }
      if (f.kind !== 'text' && f.current === null) item.classList.add('choice');
      rowtop.append(toggle('Skip', row.skip, (value) => {
        row.skip = value;
        refreshRow('Skip');
      }));
      const editor = el(f.kind === 'text' ? 'textarea' : 'select');
      editor.disabled = row.skip;
      editor.setAttribute('aria-labelledby', name.id);
      item.append(editor);
      const hint = el('p', 'hint');
      hint.id = 'reason-' + i;
      editor.setAttribute('aria-describedby', hint.id);
      const meta = el('div', 'meta');
      const status = el('span');
      const validate = () => {
        const state = F.outcome(row);
        const problem = state.status === 'Invalid';
        editor.setAttribute('aria-invalid', String(problem));
        status.className = problem ? 'error' : '';
        status.textContent = problem ? state.reason : C.wordCount(row.answer) + ' words';
        const other = Object.keys(row.edits).filter((tone) => tone !== row.tone);
        const saved = other.length ? 'Switch back to ' + other.join(' or ') + ' to see your edits.' : '';
        hint.textContent = row.skip ? 'Skipped. Your ERP answer will not change.' : row.reason || saved;
        hint.hidden = !hint.textContent;
        sync();
      };
      if (f.kind === 'text') {
        editor.rows = 2;
        editor.value = row.answer;
        editor.spellcheck = false;
        editor.autocomplete = 'off';
        editor.placeholder = 'Write your own answer here';
        editor.addEventListener('input', () => {
          row.edits[row.tone] = row.answer = editor.value;
          row.custom = true;
          if (!f.key && row.answer) row.reason = '';
          validate();
        });
        editor.addEventListener('blur', () => {
          editor.value = row.answer = C.normalizeText(editor.value);
          if (Object.hasOwn(row.edits, row.tone)) row.edits[row.tone] = row.answer;
          validate();
        });
        meta.append(status);
        status.id = 'limits-' + i;
        editor.setAttribute('aria-describedby', hint.id + ' ' + status.id);
        if (f.key) {
          const tone = el('select');
          tone.setAttribute('aria-label', 'Tone for ' + f.title);
          for (const name of C.TONES) tone.add(new Option(name, name));
          tone.value = row.tone;
          tone.disabled = row.skip;
          tone.addEventListener('change', () => {
            row.tone = tone.value;
            row.answer = editor.value = row.edits[row.tone] ?? C.draftText(f.key, row.tone);
            row.custom = true;
            validate();
          });
          const label = el('label', '', 'Tone');
          label.append(tone);
          meta.append(label);
        }
        item.append(meta);
      } else {
        editor.add(new Option('Choose an answer…', ''));
        for (const choice of f.options) {
          const option = new Option(choice.label, String(choice.index));
          option.disabled = choice.disabled;
          editor.add(option);
        }
        editor.value = row.answer === null ? '' : String(row.answer);
        editor.addEventListener('change', () => {
          row.answer = editor.value === '' ? null : Number(editor.value);
          row.reason = row.answer === null ? 'Choose an answer or leave this field for the ERP.' : '';
          row.custom = true;
          validate();
        });
      }
      item.append(hint);
      validate();
      return item;
    }

    function generate(tone, note = '') {
      if (!C.TONES.includes(tone) || !update()) return false;
      const live = F.inspect();
      const changed = stale;
      stale = false;
      draft = F.draft(live, tone, draft);
      lastResult = null;
      selectTone(tones, tone);
      intro.textContent = 'Change the rating or edit individual answers.';
      result.hidden = true;
      review.hidden = list.hidden = foot.hidden = false;
      list.replaceChildren(...draft.rows.map(renderRow));
      list.scrollTop = 0;
      notice(note || (changed ? 'Draft refreshed. Review the updated answers before applying.' : ''));
      sync();
      return true;
    }

    function report(rows, results) {
      const stats = el('strong', '', summary(results, true));
      stats.setAttribute('role', 'status');
      const details = el('details');
      const items = el('ul');
      results.forEach((r, i) => {
        const f = rows[i].field;
        items.append(el('li', '', [r.status, f.number, f.title, r.reason].filter(Boolean).join(' · ')));
      });
      details.append(el('summary', '', 'View details'), items);
      result.replaceChildren(stats, ' — Check the ERP form and submit it yourself.', details);
      result.hidden = false;
    }

    function applyDraft(event) {
      if (!event.isTrusted || !draft) return;
      if (stale) return generate(draft.tone);
      const { rows, tone } = draft;
      const outcome = F.apply(draft);
      if (outcome.invalid) return sync();
      if (outcome.stale) {
        if (!update()) return;
        const filled = totals(outcome.results, 'Filled');
        generate(tone, (filled ? filled + ' filled before a change. ' : 'No further fields filled. ') +
          'The ERP changed or rejected an answer. Review the refreshed draft.');
        if (filled) report(rows, outcome.results);
        return;
      }
      reset();
      lastResult = outcome.live;
      report(rows, outcome.results);
      update();
      result.querySelector('summary').focus({ preventScroll: true });
    }

    reset();
    return { update, generate };
  }

  root.FeedbackPanel = { makePanel };
})(globalThis);
