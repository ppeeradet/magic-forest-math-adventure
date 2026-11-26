import assert from 'node:assert/strict';
import { mountLakeEnergy } from '../dist/data/lake-energy-view.mjs';

function control() {
  return {
    addEventListener(event, handler) {
      assert.equal(event, 'click');
      this.click = handler;
    },
    focus() { this.focused = true; },
  };
}

const advance = control();
const reset = control();
const status = {};
const panel = {
  querySelector(selector) {
    assert.equal(selector, '[role="status"]');
    return status;
  },
  querySelectorAll(selector) {
    assert.equal(selector, 'button');
    return [advance, reset];
  },
};

const results = [];
mountLakeEnergy(panel, total => results.push(total));
assert.match(status.textContent, /399.*287/);
advance.click();
assert.match(status.textContent, /400.*286/);
reset.click();
assert.match(status.textContent, /399.*287/);
assert.equal(advance.focused, true);
advance.click();
advance.click();
assert.match(status.textContent, /399 \+ 287 = 400 \+ 286 = 686/);
assert.deepEqual(results, []);
advance.click();
advance.click();
reset.click();
assert.deepEqual(results, [686]);
assert.equal(advance.disabled, true);
assert.equal(reset.disabled, true);
console.log('Level 66 puzzle view: transfer, reset, focus and one-time completion passed.');
