# CutCue

Mark video cuts while listening to a track. Tap along to estimate tempo, line up the first beat and export an editable list of timestamps.

![The generated 120 BPM loop with four labeled edit cues](preview.svg)

## Try it

[Download CutCue](https://github.com/oriyoung18/cutcue/archive/refs/heads/main.zip), unzip the folder and open `index.html` in a modern browser. Press play to hear a 16-second percussion and synth loop generated on your device.

- Choose **Open audio** to work with a local track. The file stays on your device.
- Tap **Tap tempo** on successive beats or enter BPM. Seek to the downbeat and select **Set beat 1 here**.
- Choose a snap interval, then press **M** at each cut. Use **Space** to toggle playback when focus is outside the controls.
- Click a timestamp to jump back, edit its label or remove a cue. Export the CSV **before** closing the tab or changing tracks.

## Timing model

The grid spacing is 60 seconds divided by BPM, multiplied by the selected beat interval. New cues round to the closest grid line relative to your chosen downbeat. Existing cues stay fixed when you change the tempo. Tap tempo uses the median of the last eight intervals to reduce the effect of a missed beat.

The CSV contains cue number, seconds, millisecond timecode and label. CutCue exports edit notes only. It does not render or modify the source audio. Files must be decodable by the browser, at most 45 MiB and at most 15 minutes long. The waveform shows first-channel peaks.

## Test

Run `node --test test.cjs` with Node.js 20 or newer. The tests cover timing boundaries, tap estimation, snapping, waveform peaks and CSV escaping.

---

An [@oriyoung18](https://github.com/oriyoung18) project built with Codex.
