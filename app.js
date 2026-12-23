'use strict';
const $ = id => document.getElementById(id);
const audio = $('audio');
const canvas = document.querySelector('canvas');
let duration = 0, cues = [], envelope = [], taps = [], origin = 0, loading = false;
const bpm = () => Math.min(300,Math.max(30,+$('tempo').value || 120));

// Synthesize a 16-second demo as mono PCM. No external audio assets.
function demoLoop() {
  const rate = 24000, n = 16 * rate;
  const view = new DataView(new ArrayBuffer(44 + n * 2));
  const write = (index,s) => [...s].forEach((c,i) => view.setUint8(index+i, c.charCodeAt(0)));
  const u32 = (i,v) => view.setUint32(i,v,true);
  const u16 = (i,v) => view.setUint16(i,v,true);
  write(0,'RIFF'); u32(4,36+n*2); write(8,'WAVEfmt '); u32(16,16);
  u16(20,1); u16(22,1); u32(24,rate); u32(28,rate*2);
  u16(32,2); u16(34,16); write(36,'data'); u32(40,n*2);
  const tau = Math.PI*2;
  for (let i = 0; i < n; i++) {
    const t = i/rate, b = t % .5, h = t % .25;
    const note = [110,130.81,164.81,196,220,196,164.81,130.81][Math.floor(t*4)%8];
    const kick = .68 * Math.sin(tau*(53*b + 3*(1-Math.exp(-34*b)))) * Math.exp(-14*b);
    const pluck = Math.sin(tau*note*h) * Math.exp(-9*h) * Math.min(1,100*h);
    const hat = Math.sin(i*i*7.41) * Math.exp(-60*h);
    const sample = kick + (.25 + .1 * Math.sin(t*2)) * pluck + .1 * hat;
    view.setInt16(44 + 2*i, Math.max(-1,Math.min(1,sample))*30000,true);
  }
  return new Blob([view.buffer],{type:'audio/wav'});
}

function draw() {
  if (!duration) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(2,window.devicePixelRatio || 1);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  let step = 60 / bpm();
  while (step * w / duration < 16) step *= 2;
  ctx.fillStyle = '#32333b';
  for (let s = origin % step; s < duration; s += step) ctx.fillRect(s*w/duration,0,1,h);
  const ink = ctx.createLinearGradient(0,0,w,0);
  ink.addColorStop(0,'#68d6ec');
  ink.addColorStop(.52,'#a48bff');
  ink.addColorStop(1,'#ff91b0');
  ctx.fillStyle = ink;
  const bars = Timing.peaks(envelope,Math.max(1,Math.floor(w/4)));
  bars.forEach((p,i) => {
    const height = Math.max(2, p * (h-58));
    ctx.fillRect(i*4,(h-height)/2,2.6,height);
  });
  ctx.fillStyle = '#aaaab9';
  ctx.font = '11px monospace';
  const ticks = Math.max(2,Math.floor(w / 100));
  for (let i = 0; i < ticks; i++) ctx.fillText(Timing.clock(duration*i/ticks).slice(0,5), i*w/ticks+5,h-9);
  $('origin').textContent = 'Beat 1 · ' + Timing.clock(origin);
}

function render() {
  $('markers').replaceChildren();
  $('rows').replaceChildren();
  $('count').textContent = cues.length;
  $('export').disabled = $('clear').disabled = !cues.length;
  if (!cues.length) $('rows').textContent = 'Play the track and press M to mark a cut.';
  cues.forEach((cue,i) => {
    const mark = document.createElement('span');
    mark.textContent = i+1;
    mark.style.left = (100*cue.at/duration)+'%';
    $('markers').append(mark);
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<small>${String(i+1).padStart(2,'0')}</small>
      <button class="jump" aria-label="Seek to ${Timing.clock(cue.at)}">${Timing.clock(cue.at)}</button>
      <input maxlength="100" aria-label="Cue ${i+1} label">
      <button class="remove" aria-label="Delete cue ${i+1}">×</button>`;
    const field = row.querySelector('input');
    field.value = cue.label;
    field.oninput = () => { cue.label = field.value; };
    row.querySelector('.jump').onclick = () => seek(cue.at);
    row.querySelector('.remove').onclick = () => { cues.splice(i,1); render(); };
    $('rows').append(row);
  });
}

function position() {
  $('time').textContent = Timing.clock(audio.currentTime);
  $('seek').value = audio.currentTime;
  $('cursor').style.left = (100*audio.currentTime/(duration||1))+'%';
}
function seek(t) {
  if (duration && audio.readyState) audio.currentTime = t;
  position();
}
function animate() {
  position();
  if (!audio.paused) requestAnimationFrame(animate);
}

async function load(file, demo) {
  if (loading) return;
  if (file.size > 45*1024*1024) { $('notice').textContent = 'Choose a file below 45 MB.'; return; }
  if (cues.length && !confirm('Replace this track and its cue sheet? Export first to keep it.')) return;
  loading = true;
  audio.pause();
  $('notice').textContent = 'Reading audio on your device…';
  let ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
    if (!decoded.duration || decoded.duration > 900) throw Error('Duration');
    duration = decoded.duration;
    envelope = Timing.peaks(decoded.getChannelData(0),4096);
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    audio.playbackRate = +$('speed').value;
    $('track').textContent = demo ? 'Neon steps · Demo loop' : file.name;
    $('length').textContent = Timing.clock(duration);
    $('seek').max = duration;
    $('tempo').value = 120;
    origin = 0;
    taps = [];
    cues = demo ? [{at:1,label:'Opening cut'},{at:5,label:'Switch angle'},{at:9.5,label:'Speed ramp'},{at:13,label:'End card'}] : [];
    $('notice').textContent = demo ? 'Generated loop · 120 BPM' : 'Local file · Tap along to set tempo';
    if (!demo) $('snap').value = '0';
    render(); draw(); position();
  } catch {
    $('notice').textContent = 'Could not decode audio. Try an MP3 or WAV under 15 minutes.';
  } finally {
    if (ctx) ctx.close();
    loading = false;
  }
}

$('import').onclick = () => $('file').click();
$('file').onchange = e => {
  const file = e.target.files[0];
  if (file) load(file,false);
  e.target.value = '';
};
$('demo').onclick = () => load(demoLoop(),true);
$('play').onclick = () => {
  if (!duration || loading) return;
  if (audio.paused) audio.play().catch(() => { $('notice').textContent = 'Playback unavailable.'; });
  else audio.pause();
};
audio.onplay = () => {
  $('play').textContent = 'Ⅱ';
  $('play').setAttribute('aria-label','Pause');
  animate();
};
audio.onpause = () => {
  $('play').textContent = '▶';
  $('play').setAttribute('aria-label','Play');
  position();
};
audio.onended = audio.onloadedmetadata = position;
$('seek').oninput = e => seek(+e.target.value);
$('start').onclick = () => seek(0);
$('speed').onchange = () => { audio.playbackRate = +$('speed').value; };
$('tempo').onchange = () => { $('tempo').value = bpm(); draw(); };
$('align').onclick = () => { origin = audio.currentTime; draw(); };
$('tap').onclick = () => {
  const now = performance.now();
  if (now-taps.at(-1)>2100) taps = [];
  taps = [...taps.slice(-8),now];
  const value = Timing.tempo(taps);
  $('notice').textContent = value ? taps.length+' taps · median interval' : 'Tap again on the next beat.';
  if (value) { $('tempo').value = value; $('tempo').onchange(); }
};
$('mark').onclick = () => {
  if (!duration || loading) return;
  const at = Timing.snap(audio.currentTime,bpm(),+$('snap').value,origin,duration);
  if (cues.some(c => Math.abs(c.at-at) < .001)) {
    $('notice').textContent = 'There’s already a cue at ' + Timing.clock(at);
    return;
  }
  cues.push({at,label:'Cut'});
  cues.sort((a,b) => a.at-b.at);
  $('notice').textContent = 'Cue added at ' + Timing.clock(at);
  render();
};
$('clear').onclick = () => { if (confirm('Clear all cues?')) { cues=[]; render(); } };
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([Timing.csv(cues)],{type:'text/csv'}));
  a.download = 'cutcue.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
};
document.addEventListener('keydown',e => {
  if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.code === 'Space' && !e.target.matches('button')) {
    e.preventDefault(); $('play').click();
  } else if (e.code === 'KeyM') $('mark').click();
});
window.addEventListener('resize',draw);
load(demoLoop(),true);
