const { ratings, logo, icon } = globalThis.FeedbackUI;
document.querySelector('h1').prepend(logo());
document.querySelector('small').prepend(icon('shield'));
const group = ratings(preview);
group.hidden = true;
document.querySelector('main').append(group);

async function preview(tone) {
  let result;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    result = await chrome.tabs.sendMessage(tab.id, { type: 'feedback-preview', tone });
  } catch {
    // No receiver on unrelated pages or tabs opened before installation.
  }
  if (result?.ready && tone) return window.close();
  group.hidden = !result?.ready;
  document.getElementById('state').textContent = result?.ready ? 'Choose a rating' : 'No open feedback form';
  document.getElementById('help').textContent = result?.ready
    ? 'Review and edit the suggested answers on your ERP page before applying them.'
    : 'In IIT KGP ERP, open Academic › Feedback › Feedback Form. Choose a subject and teacher. Reload the page if you just installed the extension.';
}

preview();
