import { test } from 'node:test';
import assert from 'node:assert/strict';
import './core.js';

const C = globalThis.FeedbackCore;
const teacher = 'Mention the strength and weakness of the teacher considering all aspects of teaching';
const course = 'Mention the strength and weakness of course contents and structure';
const lab = 'Mention the strength and weakness of the teacher considering all aspects of laboratory classes';
const mapped = (labels, question) => C.TONES.map((tone) => labels[C.suggestChoice(labels, question, tone).index]);

test('ERP quality ratings use option labels, even on lab question_13 and when shuffled', () => {
  assert.deepEqual(mapped(['Good', 'Fair', ' Very   good ', 'Poor', 'EXCELLENT'],
    'Knowledge and skills of teaching assitants'), ['EXCELLENT', 'Good', 'Poor']);
  assert.equal(C.pickIndex(['Excellent', 'Very good', 'Good'], 'very  good'), 1);
  assert.equal(C.pickIndex(['Excellent'], 'Poor'), -1);
});

test('agreement requires clear polarity and satisfaction uses the actual middle label', () => {
  const agreement = ['Agree', 'Strongly agree', 'Strongly disagree', 'Neutral', 'Disagree'];
  assert.deepEqual(mapped(agreement, 'Course material was helpful'), ['Strongly agree', 'Neutral', 'Strongly disagree']);
  for (const question of ['The teacher was not clear', 'I attended', 'Assignments were difficult', 'Quality']) {
    assert.deepEqual(mapped(agreement, question), Array(3).fill(undefined));
  }
  assert.deepEqual(mapped(['Very satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very dissatisfied'],
    'Course quality'), ['Very satisfied', 'Neutral', 'Very dissatisfied']);
});

test('only unambiguous, fully labelled or anchored numbered scales map', () => {
  const numbers = ['1', '2', '3', '4', '5'];
  assert.deepEqual(mapped(numbers, 'Clarity (1 = Excellent, 5 = Poor)'), ['1', '3', '5']);
  assert.deepEqual(mapped(['5 - Excellent', '4', '3', '2', '1 - Poor'], 'Overall'), ['5 - Excellent', '3', '1 - Poor']);
  assert.deepEqual(mapped(['3. Poor', '1. Good', '2. Average'], 'Overall'), ['1. Good', '2. Average', '3. Poor']);
  assert.deepEqual(mapped(['1', '2', '3', '4'], 'Clarity (1 = Poor, 4 = Excellent)'), ['4', undefined, '1']);
  for (const q of ['Rating', 'Quality (1 = Poor)', 'Rating 1 = Good, 5 = Excellent']) {
    assert.deepEqual(mapped(numbers, q), Array(3).fill(undefined));
  }
});

test('pace, workload and effort, attendance and ambiguous scales never imply answers', () => {
  for (const [labels, question] of [
    [C.PACE, 'Pace of teaching'], [C.LOAD, 'Your effort in studying the course'],
    [C.LOAD, 'Workload of this course in comparison with other courses'],
    [C.LOAD, 'Difficulty of the examinations'], [['Yes', 'No'], 'Overall'],
    [['Poor', 'Average', 'Good', 'N/A'], 'Overall'], [['Good', 'Good', 'Poor'], 'Overall'],
    [C.RATING, 'Your attendance'], [C.RATING, ''],
  ]) {
    for (const tone of C.TONES) {
      const result = C.suggestChoice(labels, question, tone);
      assert.equal(result.index, -1);
      assert.ok(result.reason);
    }
  }
});

test('paired theory and lab text boxes use question and individual prompt', () => {
  for (const [label, question, expected] of [
    ['Strength(10-50 words)', teacher, 'teacherStrength'], ['Weakness(10-50 words)', teacher, 'teacherWeakness'],
    [' Strength(10-50 words) ', course, 'courseStrength'], [' Weakness(10-50 words) ', course, 'courseWeakness'],
    ['Strength(10-50 words)', lab, 'labTeacherStrength'], ['Weakness(10-50 words)', lab, 'labTeacherWeakness'],
    ['Strength', 'Teaching assistants', 'assistantStrength'], ['Weakness', 'Lab contents', 'labWeakness'],
    ['Suggestions', 'Suggestions', 'suggestion'], ['', 'Suggestions for laboratory classes', 'labSuggestion'],
    ['', 'Suggestions for the teacher', 'teachingSuggestion'], ['Strength', 'Mention the strength of the library', null],
    ['', course, null], ['Suggestions', 'Describe a time when you missed class', null],
  ]) assert.equal(C.classifyTextarea(label, question), expected);
});

test('all tones have distinct, ERP-valid, question-specific drafts', () => {
  const responses = new Set();
  const keys = ['teacher', 'course', 'lab', 'labTeacher', 'assistant'].flatMap((s) => [s + 'Strength', s + 'Weakness']);
  for (const key of [...keys, 'suggestion', 'labSuggestion', 'teachingSuggestion']) {
    for (const tone of C.TONES) {
      const text = C.draftText(key, tone);
      assert.equal(C.textProblem(key, text), null, key + ' ' + tone);
      assert.ok(!responses.has(text), key);
      responses.add(text);
    }
  }
  assert.equal(C.draftText(null, 'Positive'), '');
  assert.equal(C.draftText('toString', 'Positive'), '');
  assert.equal(C.draftText('suggestion', 'other'), '');
  assert.match(C.draftText('suggestion', 'Positive'), /enjoyed/);
  assert.match(C.draftText('suggestion', 'Neutral'), /suggest/);
  assert.match(C.draftText('suggestion', 'Negative'), /disappointed/);
});

test('word, character and native length limits', () => {
  assert.match(C.textProblem('teacherStrength', 'too short'), /at least 10/);
  assert.match(C.textProblem('teacherStrength', Array(51).fill('w').join(' ')), /at most 50/);
  assert.equal(C.textProblem('suggestion', Array(80).fill('w').join(' ')), null);
  const long = Array(40).fill('abcdefghijklmn').join(' ');
  for (const key of ['teacherStrength', 'suggestion']) assert.match(C.textProblem(key, long), /599 characters/);
  const valid = C.draftText('suggestion', 'Positive');
  assert.match(C.textProblem('suggestion', valid, { min: 200 }), /at least 200/);
  assert.match(C.textProblem('suggestion', valid, { max: 15 }), /at most 15/);
});

test('ERP rejects two whitespace characters in a row', () => {
  const ok = 'one two three four five six seven eight nine ten';
  assert.equal(C.textProblem('suggestion', ok), null);
  assert.match(C.textProblem('suggestion', ok.replace('two', ' two')), /one space/);
  assert.match(C.textProblem('suggestion', ok.replace(' two', '\r\ntwo')), /one space/);
  assert.equal(C.normalizeText('  ' + ok.replace(' two', '\n\n two') + '  '), ok);
});
