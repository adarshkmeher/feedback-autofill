// Adapter for IIT KGP's question table. Keep DOM references only for comparison.
// Writes always target freshly read controls, never nodes from an earlier preview.
(function (root) {
  'use strict';
  const C = root.FeedbackCore;
  const initialPage = location.origin + location.pathname;
  const clean = C.normalizeText;
  const byId = (id) => document.getElementById(id);
  const renderedFor = new WeakMap();
  const value = (id) => byId(id)?.value ?? '';
  const context = () => JSON.stringify([
    value('hid_session'), value('semester'), value('hid_subno'), value('hid_assignee_id'),
    ...['subject', 'teacherSelection'].map((name) => document.querySelector('input[name="' + name + '"]:checked')?.value),
  ]);

  function labelText(el) {
    if (!el) return '';
    const copy = el.cloneNode(true);
    copy.querySelectorAll('input, select, textarea, script, style, .tooltip-text, .checkmark, [aria-hidden=true], [hidden]')
      .forEach((item) => item.remove());
    return clean(copy.textContent);
  }

  function controlLabel(control) {
    const ids = clean(control.getAttribute('aria-labelledby')).split(' ').filter(Boolean);
    return clean(control.getAttribute('aria-label')) || ids.map((id) => labelText(byId(id))).join(' ')
      || labelText(control.labels?.[0]) || clean(control.placeholder)
      || (control.nextSibling?.nodeType === Node.TEXT_NODE ? clean(control.nextSibling.textContent) : '');
  }

  function questionText(control) {
    const row = control.closest('tr');
    const cell = row?.cells[1];
    if (cell && !cell.contains(control)) return labelText(cell);
    const legend = control.closest('fieldset')?.querySelector('legend');
    return labelText(legend) || labelText(row?.cells[0]);
  }

  function hidden(el) {
    return !!el && (el.closest('[hidden]') !== null || getComputedStyle(el).display === 'none'
      || getComputedStyle(el).visibility === 'hidden');
  }

  function available(el) {
    if (el.matches(':disabled') || el.closest('[hidden], [inert], [aria-disabled="true"]')) return false;
    if (el.tagName === 'OPTION') return !hidden(el) && !hidden(el.closest('optgroup'));
    // ERP custom radios can hide the native dot and show a styled label instead.
    const visible = (node) => node.getClientRects().length && !hidden(node);
    return visible(el) || (el.type === 'radio' && [...el.labels].some(visible));
  }

  const placeholder = (label) => /^(?:[-–—\s]*|[-–—\s]*(?:please )?(?:select|choose)(?: (?:an? )?(?:option|rating|answer|one|response))?[\s.…\-–—]*)$/i.test(label);

  function readField(controls) {
    const first = controls[0];
    const row = first.closest('tr');
    const question = questionText(first);
    const number = labelText(row?.cells[0]).replace(/:$/, '').replace(/^q\s*/i, '');
    const prompt = first.type === 'textarea' ? clean(first.placeholder) || controlLabel(first) : '';
    const tag = prompt.replace(/\s*\(.*$/, '').trim();
    // A single ERP question often has separate Strength and Weakness boxes.
    // Keep the individual prompt visible even when both words appear in the stem.
    const paired = /strength/i.test(question) && /weakness/i.test(question);
    const showTag = tag && (paired || !question.toLowerCase().includes(tag.toLowerCase()));
    const title = [showTag ? tag : '', question].filter(Boolean).join(' · ') || 'Unlabelled question';
    const field = {
      controls, name: first.name, number: /^\d+[a-z]?$/i.test(number) ? 'Q' + number : '',
      question, prompt, title, current: null, choices: [], kind: 'other', blocked: '',
      attributes: controls.map((el) => [el.id, el.type, el.required, el.matches(':disabled'), el.readOnly]),
    };
    if (first.type === 'radio' || first.type === 'select-one') {
      const radio = first.type === 'radio';
      field.kind = radio ? 'radio' : 'select';
      const items = radio ? controls : [...first.options];
      field.choices = items.map((item, index) => {
        const label = radio ? controlLabel(item) : clean(item.label);
        const disabled = !available(item) || (!radio && placeholder(label));
        if (radio ? item.checked : item.selected && !placeholder(label)) field.current = index;
        return { label, value: item.value, index, disabled };
      });
      // Selecting a radio must never deselect an answer outside this question.
      const splitGroup = radio && ([...document.getElementsByName(first.name)]
        .some((el) => el.type === 'radio' && el.form === first.form && !controls.includes(el))
        || controls.some((el) => el.form !== first.form || questionText(el) !== question));
      const choices = field.choices.filter((o) => radio || !placeholder(o.label));
      const unique = (key) => new Set(choices.map((o) => o[key].toLowerCase())).size === choices.length;
      if (splitGroup || !choices.length || choices.some((o) => !o.label) || !unique('label') || !unique('value')) {
        field.blocked = 'Missing, repeated or conflicting options. Answer this directly on the form.';
      }
      field.options = choices;
    } else if (first.type === 'textarea') {
      field.kind = 'text';
      field.key = C.classifyTextarea(prompt, question);
      field.limits = { min: Math.max(first.minLength, 0), max: first.maxLength < 0 ? C.MAX_CHARS : first.maxLength };
      field.current = first.value || null;
    } else {
      field.blocked = 'This control is not supported. Answer it directly on the form.';
    }
    if (first.readOnly || hidden(row) || (field.kind === 'radio'
      ? field.choices.every((o) => o.disabled) : !available(first))) {
      field.blocked = 'This field is hidden, disabled or read-only.';
    }
    return field;
  }

  function inspect() {
    const container = byId('questionContainer');
    const table = container?.querySelector('table');
    const key = context();
    const unavailable = (error) => ({ table, key, fields: [], error });
    if (location.origin + location.pathname !== initialPage) return unavailable('This page is no longer a feedback form.');
    if (table && !renderedFor.has(table)) renderedFor.set(table, key);
    if (byId('overlay') && !hidden(byId('overlay'))) return unavailable('Wait for the ERP to finish loading.');
    if (hidden(byId('captcha_block')) || /feedback for subject has been submitted|no further changes are allowed/i.test(container?.textContent)) {
      return unavailable('This form has already been submitted. Choose another form in the ERP.');
    }
    if (table && renderedFor.get(table) !== key) {
      return unavailable('The subject or teacher changed, but the old questions are still here. Reload the form in the ERP.');
    }
    const groups = new Map();
    for (const el of table?.querySelectorAll('input[name^="question_"], textarea[name^="question_"], select[name^="question_"]') ?? []) {
      if (['hidden', 'button', 'submit', 'reset', 'image', 'password'].includes(el.type)
          || el.closest('#captcha_block') || /captcha|security.?code|password|student.?id|roll.?no/i.test(el.id + ' ' + el.name)) continue;
      const group = el.type === 'radio' ? el.name : el;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(el);
    }
    if (!groups.size || hidden(table) || hidden(container)) return unavailable('Open a subject and teacher to see feedback questions.');
    return { table, key, fields: [...groups.values()].map(readField), error: '' };
  }

  function sameField(previous, field) {
    if (!previous || !field || previous.controls.length !== field.controls.length) return false;
    if (previous.controls.some((el, i) => el !== field.controls[i])) return false;
    const { controls: oldControls, current: oldValue, ...before } = previous;
    const { controls: newControls, current: newValue, ...after } = field;
    return JSON.stringify(before) === JSON.stringify(after);
  }

  function matches(snapshot, live, expected = snapshot.fields.map((f) => f.current)) {
    return !live.error && snapshot.table === live.table && snapshot.key === live.key
      && live.fields.length === snapshot.fields.length
      && live.fields.every((f, i) => sameField(snapshot.fields[i], f) && f.current === expected[i]);
  }

  function propose(field, tone) {
    if (field.blocked) return { answer: null, reason: field.blocked };
    if (field.kind === 'text') {
      const answer = C.draftText(field.key, tone);
      return { answer, reason: answer ? '' : 'This prompt needs your own words. Write a response or leave it for the ERP.' };
    }
    const { index, reason } = C.suggestChoice(field.options.map((o) => o.label), field.question, tone);
    const option = field.options[index];
    if (option?.disabled) return { answer: null, reason: 'The suggested option is disabled. Choose another answer.' };
    return { answer: option?.index ?? null, reason };
  }

  function draft(snapshot, tone, previous) {
    const rows = snapshot.fields.map((field) => {
      const old = previous?.snapshot.key === snapshot.key
        && previous.rows.find((r) => r.field.controls[0] === field.controls[0]);
      if (old && sameField(old.field, field) && old.field.current === field.current) {
        if (old.custom || tone === previous.tone) return { ...old, field };
        return { ...old, field, tone, ...propose(field, tone) };
      }
      return { field, tone, skip: false, replace: false, custom: false, edits: {}, ...propose(field, tone) };
    });
    return { snapshot, tone, rows };
  }

  function outcome(row) {
    const { field, skip, replace, answer, reason } = row;
    if (field.blocked) return { status: 'Skipped', reason: field.blocked };
    if (field.current !== null && !replace) return { status: 'Kept', reason: 'Existing answer preserved.' };
    if (skip) return { status: 'Skipped', reason: 'Skipped by you.' };
    if (answer === null || (!field.key && field.kind === 'text' && !answer.trim())) {
      return { status: 'Skipped', reason: reason || 'Choose an answer in the ERP.' };
    }
    if (field.kind === 'text') {
      const value = clean(answer);
      const key = /suggestion/i.test(field.key) ? 'suggestion' : field.key;
      const problem = C.textProblem(key, value, field.limits);
      if (problem) return { status: 'Invalid', reason: problem };
      return { status: 'Ready', value };
    }
    if (!field.options.some((o) => o.index === answer && !o.disabled)) {
      return { status: 'Invalid', reason: 'Choose an available option.' };
    }
    return { status: 'Ready', value: answer };
  }

  function write(field, value) {
    if (field.kind === 'radio') {
      field.controls[value].click(); // Dispatch the normal radio activation and validation events.
      return;
    }
    const control = field.controls[0];
    if (field.kind === 'text') control.value = value;
    else control.selectedIndex = value;
    for (const type of ['input', 'change']) {
      if (control.isConnected) control.dispatchEvent(new Event(type, { bubbles: true }));
    }
  }

  // A single change listener can rebuild the entire table synchronously.
  // Compare every answer and option before the first write and after each change.
  function apply({ snapshot, rows }) {
    const results = rows.map(outcome);
    const expected = snapshot.fields.map((field) => field.current);
    let live = inspect();
    const stale = () => ({ live, stale: true, results: results.map((item) => item.status === 'Ready'
      ? { status: 'Skipped', reason: 'The form changed. Review the new draft.' } : item) });
    if (!matches(snapshot, live)) return stale();
    if (results.some((r) => r.status === 'Invalid')) return { live, results, invalid: true };
    for (const [i, result] of results.entries()) {
      if (result.status !== 'Ready') continue;
      write(live.fields[i], result.value);
      live = inspect();
      expected[i] = result.value;
      const current = live.fields[i];
      if (snapshot.key === live.key && sameField(snapshot.fields[i], current) && current.current === result.value) {
        const valid = current.controls.every((el) => !el.willValidate || el.validity.valid);
        results[i] = valid ? { status: 'Filled' } : { status: 'Check', reason: 'The ERP reports an invalid value. Check this field.' };
      }
      if (!matches(snapshot, live, expected)) return stale();
    }
    return { live, results, stale: false };
  }

  root.FeedbackForm = { inspect, matches, draft, outcome, apply };
})(globalThis);
