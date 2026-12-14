(() => {
  const $ = (selector) => document.querySelector(selector);
  const { el, ratings, selectTone } = FeedbackUI;
  const C = FeedbackCore;
  const answer = $('#answer');
  const fill = $('#fill');
  const counter = $('#counter');
  const preview = $('#preview');
  const filled = $('#filled');
  const proposed = $('#proposed-rating');
  for (const label of C.RATING) proposed.add(new Option(label, label));
  const overrides = new Map();
  const studentEdits = new Map();
  let tone;

  function validate() {
    const text = C.normalizeText(answer.value);
    const problem = C.textProblem('suggestion', text);
    fill.disabled = !!problem;
    answer.setAttribute('aria-invalid', String(!!problem));
    counter.textContent = problem || C.wordCount(text) + ' words';
    counter.parentNode.classList.toggle('error', !!problem);
  }

  const group = ratings(choose);
  $('#tone-slot').append(group);
  function choose(next) {
    tone = next;
    selectTone(group, tone);
    proposed.selectedIndex = overrides.get(tone) ?? C.suggestChoice(C.RATING, 'Overall course rating', tone).index;
    answer.value = studentEdits.get(tone) ?? C.draftText('suggestion', tone);
    validate();
  }
  choose('Positive');
  proposed.addEventListener('change', () => overrides.set(tone, proposed.selectedIndex));
  $('#edit').addEventListener('click', () => {
    answer.focus();
    answer.select();
  });
  answer.addEventListener('input', () => {
    studentEdits.set(tone, answer.value);
    validate();
  });
  answer.addEventListener('blur', () => { answer.value = C.normalizeText(answer.value); });
  const options = C.RATING.map((label) => {
    const input = el('input');
    input.type = 'radio';
    input.name = 'sample-rating';
    input.value = label;
    const option = el('label', '', label);
    option.prepend(input);
    $('#filled-rating').append(option);
    return input;
  });
  fill.addEventListener('click', () => {
    validate();
    if (fill.disabled) return;
    options[proposed.selectedIndex].checked = true;
    $('#filled-text').value = C.normalizeText(answer.value);
    $('#demo-name').textContent = 'ERP feedback form';
    preview.hidden = true;
    filled.hidden = false;
    $('.success').focus({ preventScroll: true });
  });
  $('#again').addEventListener('click', () => {
    overrides.set(tone, options.findIndex((radio) => radio.checked));
    studentEdits.set(tone, $('#filled-text').value);
    choose(tone);
    $('#demo-name').textContent = 'Draft preview';
    filled.hidden = true;
    preview.hidden = false;
    group.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });

  const capture = $('#capture');
  const descriptions = [
    capture.alt, 'Reviewing a rating, a dropdown and an edited suggestion in Chrome',
    'The sample ERP form after applying the three reviewed answers',
  ];
  const steps = document.querySelectorAll('[data-shot]');
  steps.forEach((step, index) => step.addEventListener('click', () => {
    steps.forEach((other) => other.setAttribute('aria-pressed', String(step === other)));
    capture.src = '/screens/' + step.dataset.shot + '.png';
    capture.alt = descriptions[index];
  }));
  $('.zoom').addEventListener('click', () => {
    $('#lightbox img').src = capture.src;
    $('#lightbox img').alt = capture.alt;
    $('#lightbox').showModal();
  });
  const menu = $('.menu');
  const nav = $('#nav');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.querySelectorAll('.install').forEach((trigger) => {
    trigger.addEventListener('click', () => $('#install').showModal());
  });
  if (location.hash === '#install') $('#install').showModal();
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (location.hash === '#install') history.replaceState(null, '', location.pathname);
    });
  });
})();
