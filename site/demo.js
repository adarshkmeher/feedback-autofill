// Public sandbox. Use the same renderer, form adapter and controls as the release.
// The site's CSP blocks form submission and network connections.
(() => {
  const container = document.getElementById('questionContainer');
  const host = document.createElement('div');
  host.id = 'erp-feedback-assistant';
  container.before(host);
  const panel = FeedbackPanel.makePanel(host);
  panel.update();
  new MutationObserver(panel.update).observe(container, { subtree: true, childList: true, attributes: true });
  container.addEventListener('change', panel.update);
  container.addEventListener('input', panel.update);
  const scenario = new URLSearchParams(location.search).get('form') || 'short';
  const form = document.getElementById('scenario');
  form.value = scenario;
  form.addEventListener('change', () => { location.search = '?form=' + form.value; });
  document.getElementById('reset').addEventListener('click', () => location.reload());
  document.getElementById('change').addEventListener('click', () => {
    const question = document.getElementById('q1');
    question.textContent = question.textContent.includes('textbook')
      ? 'How would you rate the course content?' : 'How would you rate the textbook?';
    const option = container.querySelector('select option:last-child');
    if (option) option.textContent = option.textContent === 'Excellent' ? 'Other' : 'Excellent';
  });
})();
