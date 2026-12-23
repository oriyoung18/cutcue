const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./timing.js');

test('timecode carries through minute boundaries', () => {
  assert.equal(T.clock(59.9997),'01:00.000');
  assert.equal(T.clock(65.34),'01:05.340');
});
test('tempo ignores a missed beat and waits for two taps', () => {
  assert.equal(T.tempo([0,500,1000,2000,2500]),120);
  assert.equal(T.tempo([10]),null);
});
test('snap respects the grid offset, subdivisions, endpoints and off state', () => {
  assert.equal(T.snap(1.081,120,1,.1,4),1.1);
  assert.equal(T.snap(1.21,120,.5,0,4),1.25);
  assert.equal(T.snap(3.91,120,1,0,3.95),3.95);
  assert.equal(T.snap(.01,120,1,.4,5),0);
  assert.equal(T.snap(1.222,100,0,0,5),1.222);
});
test('envelopes preserve transients of either sign', () => {
  assert.deepEqual(T.peaks([0,-1,.5,.2,.7,.1],2),[1,.7]);
});
test('CSV quotes labels and neutralizes formula-like cells', () => {
  const csv = T.csv([{at:1,label:'Clip, "A"'},{at:2,label:'=1+2'}]);
  assert.ok(csv.includes('"Clip, ""A"""'));
  assert.ok(csv.includes("'=1+2"));
});
