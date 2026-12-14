// Shared by the extension, the public demo and the tests. No browser APIs or storage.
(function (root) {
  'use strict';

  const TONES = ['Positive', 'Neutral', 'Negative'];
  const RATING = ['Excellent', 'Very good', 'Good', 'Fair', 'Poor'];
  const PACE = ['Too Fast', 'Fast', 'Just Right', 'Slow', 'Too Slow'];
  const LOAD = ['Very Heavy', 'Heavy', 'Average', 'Light', 'Very Light'];
  const MAX_CHARS = 500;
  const normalizeText = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const norm = (s) => normalizeText(s).toLowerCase();
  const wordCount = (s) => normalizeText(s) ? normalizeText(s).split(' ').length : 0;

  function textProblem(key, text, { min = 0, max = MAX_CHARS } = {}) {
    if (/\s{2,}/.test(text)) return 'Use one space between words.';
    const words = wordCount(text);
    if (words < 10) return 'Write at least 10 words.';
    if (key !== 'suggestion' && words > 50) return 'Use at most 50 words.';
    if (text.length < min) return 'Write at least ' + min + ' characters.';
    const limit = Math.min(max, MAX_CHARS);
    if (text.length > limit) return text.length + ' characters. Use at most ' + limit + '.';
    return null;
  }

  // Only complete, known scales. Order and opaque option values have no meaning.
  const scales = [
    RATING, ['Excellent', 'Good', 'Average', 'Fair', 'Poor'],
    ['Excellent', 'Very good', 'Good', 'Average', 'Poor'],
    ['Excellent', 'Good', 'Average', 'Poor', 'Very poor'],
    ['Very good', 'Good', 'Average', 'Poor', 'Very poor'],
    ['Very good', 'Good', 'Neutral', 'Bad', 'Very bad'],
    ['Excellent', 'Average', 'Poor'], ['Good', 'Average', 'Poor'],
    ['Positive', 'Neutral', 'Negative'],
    ['Very satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very dissatisfied'],
    ['Very satisfied', 'Satisfied', 'Neither satisfied nor dissatisfied', 'Dissatisfied', 'Very dissatisfied'],
    ['Satisfied', 'Neutral', 'Dissatisfied'],
    ['Strongly agree', 'Agree', 'Neutral', 'Disagree', 'Strongly disagree'],
    ['Strongly agree', 'Agree', 'Neither agree nor disagree', 'Disagree', 'Strongly disagree'],
    ['Agree', 'Neutral', 'Disagree'],
  ];
  const sameSet = (a, b) => a.length === b.length && b.every((x) => a.includes(norm(x)));
  const pickIndex = (labels, wanted) => labels.findIndex((label) => norm(label) === norm(wanted));

  // Reversed numerical scales are valid only with two explicit, opposing anchors.
  function numberedScale(labels, question) {
    if (labels.length < 3 || labels.length > 11) return null;
    const parts = labels.map((s) => s.match(/^(\d{1,2})(?:\s*[-–—:=.()]\s*([a-z ]+)\)?)?$/));
    if (parts.includes(null)) return null;
    const numbers = parts.map((p) => Number(p[1]));
    const lo = Math.min(...numbers);
    const hi = Math.max(...numbers);
    if (hi - lo + 1 !== labels.length || new Set(numbers).size !== labels.length) return null;
    const anchors = [...norm(question).matchAll(/\b(\d{1,2})\s*[-–—:=()]\s*(excellent|very good|very poor|poor|good|bad|positive|negative)\b/g)];
    const endpoints = new Map();
    const polarity = (s) => /^(excellent|very good|good|positive)$/.test(s) ? 1
      : /^(poor|very poor|bad|negative)$/.test(s) ? -1 : 0;
    for (const [, value, label] of [...parts, ...anchors]) {
      if (!label) continue;
      const n = Number(value);
      if (![lo, hi].includes(n) || !polarity(label)) return null;
      if (endpoints.has(n) && endpoints.get(n) !== polarity(label)) return null;
      endpoints.set(n, polarity(label));
    }
    if (endpoints.get(lo) !== -endpoints.get(hi)) return null;
    const highBest = endpoints.get(hi) === 1;
    return [highBest ? hi : lo, (hi + lo) / 2, highBest ? lo : hi].map((n) => numbers.indexOf(n));
  }

  const unanchored = 'The labels do not identify a clear rating. Choose an answer yourself.';
  function suggestChoice(labels, question, tone) {
    const position = TONES.indexOf(tone);
    const manual = (reason) => ({ index: -1, reason });
    const raw = labels.map(norm);
    const words = raw.map((s) => s.replace(/^\d+\s*[-–—:=.)]\s*(?=[a-z])/, '').replace(/\s*\(\d+\)$/, ''));
    if (position < 0 || !normalizeText(question) || raw.includes('') || new Set(raw).size !== raw.length) {
      return manual(unanchored);
    }
    if (sameSet(words, PACE)) return manual('Your rating does not tell us how fast the class felt. Choose the pace.');
    if (sameSet(words, LOAD)) return manual('Only you can judge the effort or workload. Choose the level.');
    if (/\b(attendance|attended|absent|missed|how many|how often|hours?|frequency|percentage|number of|roll no|student id|always|every class|on time|regularly)\b/i.test(question)) {
      return manual('This question asks for facts about your experience. Answer it yourself.');
    }
    const scale = scales.find((candidate) => sameSet(words, candidate));
    if (scale) {
      if (scale.includes('Agree') && (
        /\b(not|never|no|too|lack\w*|un\w+|poor\w*|confus\w*|difficult|dis\w+|boring|hard|bad|fail\w*|rarely|without|less|inadequate|isn.t|wasn.t)\b/i.test(question)
        || !/\b(helpful|clear\w*|useful|relevant|effective\w*|appropriate|satisfied|well|good|interesting|enjoy\w*|valuable|fair)\b/i.test(question)
      )) return manual('Agreement can mean different things here. Choose your own response.');
      const wanted = scale[[0, (scale.length - 1) / 2, scale.length - 1][position]];
      const reason = wanted === 'Good' && position === 1 ? 'Good is the middle option on this ERP scale.' : '';
      return { index: pickIndex(words, wanted), reason };
    }
    const numeric = numberedScale(raw, question);
    if (!numeric) return manual(unanchored);
    if (numeric[position] < 0) return manual('This scale has no middle rating. Choose an option yourself.');
    return { index: numeric[position], reason: 'Based on the labelled ends of this scale.' };
  }

  // Field numbers change meaning between theory and lab. A shared question cell
  // may contain both prompts, so prefer the individual textarea's label.
  function classifyTextarea(label, question) {
    const context = norm(question + ' ' + label);
    const prompt = /strength|weakness/i.test(label) ? norm(label) : norm(question);
    if (/\b(attendance|when|incident|example of|how many|name of|describe a time|roll number)\b/.test(context)) return null;
    const subject = /teaching assi(?:s)?tants?|\bta\b/.test(context) ? 'assistant'
      : /teacher|instructor|faculty|teaching/.test(context) ? 'teacher'
      : /course|syllabus|curriculum|subject/.test(context) ? 'course' : '';
    const lab = /\blab(s|oratory)?\b|practical/.test(context);
    if (/suggestion|suggest |how (could|can)|what (could|can).*improve/.test(context)) {
      if (lab) return 'labSuggestion';
      if (subject === 'teacher' || subject === 'assistant') return 'teachingSuggestion';
      return 'suggestion';
    }
    if (!subject && !lab) return null;
    const strength = /strength|what (did you like|worked well)/.test(prompt);
    const weakness = /weakness|areas? (for|of) improvement/.test(prompt);
    if (strength === weakness) return null;
    const topic = lab && subject !== 'assistant' ? (subject === 'teacher' ? 'labTeacher' : 'lab') : subject;
    return topic + (strength ? 'Strength' : 'Weakness');
  }

  // Opinions and requests only. Never assert that a specific event occurred.
  const templates = {
    teacherStrength: [
      'I appreciate the teaching overall and particularly value clarity when learning new concepts.',
      'I would rate the teaching as satisfactory, with clarity as my main consideration.',
      'I found it difficult to identify a teaching strength. Clear explanations matter most to me.',
    ],
    teacherWeakness: [
      'I enjoyed the teaching overall. A brief recap after each topic would be welcome.',
      'One area worth reviewing is the balance between explanations and time for questions.',
      'I was disappointed with the teaching overall. I would prefer more time for questions.',
    ],
    courseStrength: [
      'I appreciate the course content overall and value a clear progression between topics.',
      'I find the course content satisfactory and would prioritise a logical sequence of topics.',
      'I struggled to identify a particular strength in the course structure. Clearer connections between topics would help.',
    ],
    courseWeakness: [
      'I liked the course overall. A short guide connecting the units would make it even better.',
      'The balance between core material and optional topics may be worth reviewing.',
      'I was dissatisfied with the course structure. I would like clearer priorities for each unit.',
    ],
    labTeacherStrength: [
      'I appreciate the lab teaching overall and especially value guidance on practical techniques.',
      'I find the lab teaching satisfactory. Guidance during practical work matters most to me.',
      'I am disappointed with the lab teaching and find it hard to single out a strength.',
    ],
    labTeacherWeakness: [
      'I enjoyed the lab teaching. A brief demonstration before each task would be welcome.',
      'I would consider how much time to allow for questions during practical sessions.',
      'I am dissatisfied with the lab teaching. I would prefer step-by-step demonstrations of unfamiliar techniques.',
    ],
    labStrength: [
      'I appreciate the practical side of this course and value hands-on learning.',
      'I find the practical component satisfactory and would retain time for independent practice.',
      'I found few strengths in the lab component. I would value clearer practical objectives.',
    ],
    labWeakness: [
      'I enjoyed the practical work. A checklist for each exercise would make it even better.',
      'The balance between preparation and hands-on work is worth reviewing for each lab.',
      'I am disappointed with the practical component. Clearer objectives for each exercise would help.',
    ],
    assistantStrength: [
      'I appreciate the teaching assistants overall and value guidance when working through problems.',
      'I consider the support from teaching assistants satisfactory for this course.',
      'I was disappointed with the support overall and find it hard to identify a particular strength.',
    ],
    assistantWeakness: [
      'I appreciate the teaching assistants. I would also welcome time for individual questions.',
      'I would consider setting aside time for questions with the teaching assistants.',
      'I was dissatisfied with the support and would like clearer guidance from teaching assistants.',
    ],
    suggestion: [
      'I enjoyed this course. I’d love to see more worked examples to practise the key concepts.',
      'I’d suggest pairing each new concept with a worked example for independent practice.',
      'I was disappointed with the course overall. Worked examples would make the material easier to follow.',
    ],
    labSuggestion: [
      'I enjoyed the lab sessions and would welcome an optional challenge after each exercise.',
      'A short checklist of objectives for each lab would be worth considering.',
      'I was dissatisfied with the lab experience. Clearer instructions for each exercise would help.',
    ],
    teachingSuggestion: [
      'I appreciate the teaching and would welcome a short recap of each topic.',
      'It may help to reserve a few minutes for questions after each topic.',
      'I was disappointed with the teaching overall. Please consider breaking complex explanations into smaller steps.',
    ],
  };

  function draftText(key, tone) {
    return Object.hasOwn(templates, key) ? templates[key][TONES.indexOf(tone)] || '' : '';
  }

  root.FeedbackCore = {
    TONES, RATING, PACE, LOAD, MAX_CHARS, normalizeText, wordCount, textProblem,
    pickIndex, suggestChoice, classifyTextarea, draftText,
  };
})(globalThis);
