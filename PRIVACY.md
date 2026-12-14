# Privacy policy for ERP Feedback Assistant

Store v2.0.0 and preview v3.0.0 · Updated 14 December 2026

ERP Feedback Assistant is an independent Chrome extension for IIT Kharagpur students. It is unaffiliated with the institute.

## Chrome Web Store version 2.0.0

[IIT KGP ERP Feedback Autofill](https://chromewebstore.google.com/detail/iit-kgp-erp-feedback-auto/ggfckcenlodlehabafkodmgaalnlkhnb) saves ratings, comments and preferences in Chrome sync storage. Chrome may sync them across your signed-in devices. The ERP page’s session storage holds tab drafts, teacher lists and form status until the tab closes. This version can open and fill the next form automatically. You type the security code and submit. The developer does not receive your answers.

## Version 3 preview access

The extension runs on `https://erp.iitkgp.ac.in/Academic/studentFeedbackResponseView.htm`, including query strings and matching frames inside the ERP menu. It reads feedback questions, labels, choices, field limits and existing answers. It compares the academic session, semester, subject and teacher fields in memory to detect a changed form. The toolbar can request a preview from a matching tab.

The extension checks whether the security code section is visible to detect submitted forms. It does not read or enter the code, access credentials or use student identifiers to draft answers.

## Drafts and submission

Templates run locally. The extension makes no network requests, uses no model service, loads no remote code and includes no analytics or advertising. The developer does not collect, sell or share your answers.

The review panel appears inside the ERP page. Like other page elements, it may be visible to scripts running there. Avoid including personal information. Applying a draft places the reviewed answers in the ERP form and triggers the page’s normal input events. The portal controls how it handles those fields. You enter the security code and decide whether to submit.

## Storage and control

Version 3 keeps drafts in memory. It does not save answers to Chrome sync, extension storage or page storage. Discard the preview or reload the page to clear the draft. Discard does not remove answers already applied to the ERP form.

Version 3 does not read or erase version 2 records. Close old ERP tabs and remove the older extension in `chrome://extensions` if you no longer use it.

## Website and sample forms

The demo uses fictional data and does not submit edits. The website uses no analytics or third-party fonts. A hosting provider may receive ordinary page and download requests. External destinations have their own policies.

## Contact

[Open a GitHub issue](https://github.com/adarshkmeher/feedback-autofill/issues). Omit student details, credentials, identifying screenshots and actual feedback.
