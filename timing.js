'use strict';
const Timing = (() => {
  function clock(seconds) {
    const ms = Math.round(seconds * 1000);
    const two = n => String(n).padStart(2,'0');
    return two(Math.floor(ms / 60000)) + ':' + two(Math.floor(ms / 1000) % 60) +
      '.' + String(ms % 1000).padStart(3,'0');
  }

  function snap(time, bpm, beats, origin, duration) {
    const step = 60 * beats / bpm;
    const target = beats ? origin + Math.round((time - origin) / step) * step : time;
    return Math.max(0,Math.min(duration,Math.round(target * 1000) / 1000));
  }

  // Median spacing ignores a missed beat when there are enough good taps.
  function tempo(taps) {
    if (taps.length < 2) return null;
    const gaps = taps.slice(1).map((t,i) => t-taps[i]).sort((a,b) => a-b);
    const mid = Math.floor(gaps.length / 2);
    const ms = (gaps[mid] + gaps[Math.floor((gaps.length-1)/2)]) / 2;
    return Math.round(60000 / ms);
  }

  function peaks(samples, count) {
    const step = samples.length / count;
    return Array.from({length:count}, (_,i) => {
      let high = 0;
      for (let j = Math.floor(i * step); j < Math.floor((i+1)*step); j++) {
        high = Math.max(high, Math.abs(samples[j]));
      }
      return high;
    });
  }

  function csv(cues) {
    return ['cue,seconds,timecode,label', ...cues.map(({at,label},i) => {
      const safe = (/^\s*[=+@-]/.test(label) ? "'" : '') + label.replaceAll('"','""');
      return `${i+1},${at.toFixed(3)},${clock(at)},"${safe}"`;
    })].join('\r\n');
  }
  return { clock, snap, tempo, peaks, csv };
})();
if (typeof module !== 'undefined') module.exports = Timing;
