// The ERP menu loads this URL inside myframe. Never inject into the menu itself.
(function () {
  'use strict';
  const supported = () => location.origin === 'https://erp.iitkgp.ac.in'
    && location.pathname === '/Academic/studentFeedbackResponseView.htm';
  if (!supported() || globalThis.__erpFeedbackAssistant) return;
  globalThis.__erpFeedbackAssistant = true;

  const host = document.createElement('div');
  host.id = 'erp-feedback-assistant';
  const panel = FeedbackPanel.makePanel(host);
  function update() {
    const target = document.getElementById('questionContainer') || document.getElementById('studentFeedbackResponseForm');
    if (!supported() || !target) {
      host.remove();
      panel.update();
      return false;
    }
    if (target.previousElementSibling !== host) target.before(host);
    return panel.update();
  }

  // Observe AJAX replacements and availability, but not our own shadow tree.
  const observer = new MutationObserver(update);
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['hidden', 'style', 'class', 'disabled', 'readonly', 'required', 'value', 'maxlength',
      'minlength', 'label', 'placeholder', 'aria-label', 'aria-labelledby', 'checked', 'selected', 'name', 'type'],
  });
  for (const type of ['input', 'change']) {
    document.addEventListener(type, (e) => {
      if (e.target.closest?.('#questionContainer, [name="subject"], [name="teacherSelection"]')) update();
    });
  }
  window.addEventListener('popstate', update);
  window.addEventListener('pageshow', update);
  update();

  // The toolbar can open a preview, never apply it. No access to tab URLs.
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || message?.type !== 'feedback-preview') return;
    const ready = update();
    if (ready && message.tone && panel.generate(message.tone)) {
      host.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    respond({ ready });
  });
})();
