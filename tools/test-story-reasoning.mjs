import assert from 'node:assert/strict';
import {reasoningByLevel} from '../dist/data/story-reasoning.js';

const completions = [];
globalThis.finish = (level, attempts) => completions.push([level.id, attempts]);
globalThis.document = {documentElement: {dataset: {}}};
await import('../dist/story-reasoning.js');

for (const [id, question] of reasoningByLevel) {
  const buttons = question.choices.map(choice => ({dataset: {reasoningAnswer: String(choice)}}));
  const title = {focus() {}};
  const feedback = {};
  const next = {hidden: true, focus() {}};
  const elements = {
    '#reasoning-title': title,
    '#reasoning-feedback': feedback,
    '#reasoning-finish': next,
  };
  const puzzle = {
    querySelector: selector => elements[selector],
    querySelectorAll: () => buttons,
  };
  document.querySelector = selector => selector === '#puzzle' ? puzzle : {};

  finish({id}, 0);
  const correct = buttons.find(button => Number(button.dataset.reasoningAnswer) === question.answer);
  const incorrect = buttons.find(button => button !== correct);
  incorrect.onclick();

  assert.ok(question.hint.trim().length > 0);
  assert.ok(feedback.textContent.includes(question.hint));
  assert.equal(next.hidden, true);
  assert.ok(!completions.some(([level]) => level === id));

  correct.onclick();
  assert.ok(feedback.textContent.includes(question.solution));
  assert.equal(next.hidden, false);
  next.onclick();
  assert.deepEqual(completions.at(-1), [id, 1]);
}

assert.equal(completions.length, 7);
console.log('Passed all seven story reasoning hints and retries.');
