import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtInputVal, fmtSolverVal, parseDecimalInput } from './helpers';

test('fmtInputVal rounds N to 2 decimals and other fields to 3 decimals', () => {
  assert.equal(fmtInputVal(8.1234, 'N'), '8.12');
  assert.equal(fmtInputVal(5.5342, 'L'), '5.534');
  assert.equal(fmtInputVal(null, 'Vw'), '');
  assert.equal(fmtInputVal(NaN, 'Vw'), '');
});

test('parseDecimalInput handles commas, whitespace, and invalid text', () => {
  assert.equal(parseDecimalInput('12,7'), 12.7);
  assert.equal(parseDecimalInput(' 50 '), 50);
  assert.equal(parseDecimalInput(''), null);
  assert.equal(parseDecimalInput('abc'), null);
});

test('fmtSolverVal formats to 5 significant digits without trailing zeros', () => {
  assert.equal(fmtSolverVal(9.50001), '9.5');
  assert.equal(fmtSolverVal(12.3456), '12.346');
});
