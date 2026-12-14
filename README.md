# ERP Feedback Assistant

**Choose a rating. Review your draft.** This independent Chrome extension helps IIT Kharagpur students prepare course feedback on the current ERP form.

**[Add to Chrome](https://chromewebstore.google.com/detail/iit-kgp-erp-feedback-auto/ggfckcenlodlehabafkodmgaalnlkhnb)** installs the published **IIT KGP ERP Feedback Autofill v2.0.0**. It uses saved answers. Open its toolbar settings to review and save them before use.

The **v3.0.0 preview** in this repository introduces the editable, on-device workflow shown below. Use its ZIP or the online demo to try it before publication.

[Website](https://feedback.tryclarity.in/) · [Download the release ZIP](https://feedback.tryclarity.in/#install) · [Demo](https://feedback.tryclarity.in/demo/) · [Privacy](PRIVACY.md)

![Review of a sample Algorithms feedback form in Chrome](store/out/screenshot-2-review.png)

## Install the v3 preview on desktop Chrome

1. Download the versioned ZIP from the [website](https://feedback.tryclarity.in/#install) and extract it to a folder you can keep. The manifest must be at the top level.
2. Open `chrome://extensions`, disable the previous autofill extension if installed and turn on **Developer mode**. Choose **Load unpacked** and select the extracted folder.
3. Reload existing ERP tabs. In IIT KGP ERP open **Academic › Feedback › Feedback Form**. Choose the subject and teacher. No setup or saved answers are needed.

After replacing extension files, reload the extension in `chrome://extensions` and reload the ERP tab. The previous store release uses saved answers and can fill automatically. Do not run both versions together.

## Review and apply

1. Choose **Positive**, **Neutral** or **Negative** on the form or from the toolbar. The preview reads the questions on the open form. Nothing is written yet.
2. Review each proposed answer beside its question. Choose another option or edit a comment with your own details. Use **Tone** to change one comment. Switching back restores your edits. **Skip** leaves the field alone. **Replace** explicitly lets the extension change an existing answer.
3. If the options or questions change, refresh and review again. Choose **Apply draft** only when the preview represents your own experience. Open **View details** for individual results.
4. Check the ERP form and finish any unanswered questions. Enter the security code and submit yourself. Choose the next subject or teacher manually.

The assistant never reads or types the security code, submits, intercepts Submit, opens another feedback form or restores answers on page load. Discarding a draft leaves the ERP fields alone. Reloading or switching courses can clear unapplied edits.

## Supported portal and behavior

- The Manifest V3 content script matches only `https://erp.iitkgp.ac.in/Academic/studentFeedbackResponseView.htm` and that URL with a query string. Matching frames are enabled because the ERP menu uses `myframe`. The toolbar needs no tab URL or history permission.
- The adapter reads native `question_*` controls in the table inside `#questionContainer`. A field name can mean different things on theory and laboratory forms. For example, question 13 can ask about effort or teaching assistants. Mapping uses prompts and option labels, never option order or numeric values alone.
- Quality, satisfaction, clearly evaluative agreement, and explicitly anchored numbered scales work in radio groups and single-select dropdowns. On the ERP **Excellent / Very good / Good / Fair / Poor** scale, the three defaults are **Excellent**, **Good** (the middle choice) and **Poor**. The preview explains the midpoint. Unclear scales, pace, effort and workload require a personal choice. Unsupported or unavailable controls remain for manual review.
- On-device templates cover teacher, course and lab strengths, weaknesses and suggestions. Unknown prompts receive no generated text. Check the draft for accuracy. Strength and weakness answers need 10–50 words, suggestions at least 10. The extension limits comments to 500 characters, honors tighter declared limits and collapses extra whitespace.
- Existing answers are protected by default. The extension compares the current table, form context, questions, constraints, options and answers before applying and after individual writes. It stops on a mismatch and requires a new review. A loading overlay, submitted form or stale teacher table prevents filling. Native input and change events run the page’s own validation. The ERP remains responsible for final acceptance.
- No extension server, model requests, remote code, storage permission or persistent drafts. The preview is rendered in the ERP page. See [privacy details](PRIVACY.md) for the scope of page access and earlier versions.

## Try the demo

The [online demo](https://feedback.tryclarity.in/demo/) runs the same renderer, adapter and logic as the extension on fictional sample forms. It needs no account, and the extension itself has no access to it.

| Page | Purpose |
| --- | --- |
| [Landing page](https://feedback.tryclarity.in/) | Rate, edit and fill the miniature demo. |
| [Mixed form](https://feedback.tryclarity.in/demo/) | Try the actual panel on a radio group, dropdown and comment. |
| [Manual review](https://feedback.tryclarity.in/demo/?form=review) | Test preservation, pace, ambiguity and unsupported controls. |
| [Theory](https://feedback.tryclarity.in/demo/?form=theory) and [lab](https://feedback.tryclarity.in/demo/?form=lab) | Explore the longer sample forms and paired comments. |
| [Privacy](https://feedback.tryclarity.in/privacy/) | Read the policy for version 3. |

## Build from source

The extension's runtime files sit at the top of this repository. With Python 3, `sh store/build-zip.sh` packs exactly those files, from an explicit allowlist, into `store/out/erp-feedback-assistant-<version>.zip` and writes its SHA-256 next to it. Extract that ZIP and load it as described above. With Node 22.14 or later, `node --test core.test.mjs` checks the rating and drafting logic.

`site/` holds the source of the website. Live portal markup and server-side acceptance still need an authorised check before each release. No script in this repository publishes anything.
