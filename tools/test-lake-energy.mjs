import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lakeEnergyAt } from '../dist/data/lake-energy.mjs';

const bank = JSON.parse(readFileSync(new URL('../dist/data/question-bank.json', import.meta.url), 'utf8'));
const level = bank.find(entry => entry.id === 66);
assert.deepEqual(lakeEnergyAt(0), { silence: 399, darkness: 287, combined: null });
assert.deepEqual(lakeEnergyAt(1), { silence: 400, darkness: 286, combined: null });
assert.equal(lakeEnergyAt(2).combined, level.answer);
assert.equal(lakeEnergyAt(0).silence + lakeEnergyAt(0).darkness, lakeEnergyAt(2).combined);
assert.deepEqual(lakeEnergyAt(0), { silence: 399, darkness: 287, combined: null });
assert.throws(() => lakeEnergyAt(3), RangeError);
console.log('World 14 level 66: transfer, total, and reset passed.');
