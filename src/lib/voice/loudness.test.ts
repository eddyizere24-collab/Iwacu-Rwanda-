import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { boostWav } from "./loudness";

function voicedRms(buffer: ArrayBuffer): { rms: number; peak: number } {
  const view = new DataView(buffer);
  let energy = 0;
  let voiced = 0;
  let peak = 0;
  for (let offset = 44; offset + 2 <= buffer.byteLength; offset += 2) {
    const value = view.getInt16(offset, true) / 32768;
    peak = Math.max(peak, Math.abs(value));
    if (Math.abs(value) < 0.02) continue;
    energy += value * value;
    voiced += 1;
  }
  return { rms: Math.sqrt(energy / voiced), peak };
}

test("the stored greeting comes out clearly louder, the same length and without clipping", async () => {
  const file = await readFile(join(process.cwd(), "public/voice/rw/greeting.wav"));
  const source = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const louder = boostWav(source);
  assert.ok(louder);
  assert.equal(louder.byteLength, source.byteLength);
  const before = voicedRms(source);
  const after = voicedRms(louder);
  assert.ok(after.rms > before.rms * 1.3, `rms ${before.rms} -> ${after.rms}`);
  assert.ok(after.peak <= 0.985);
});

test("anything that is not 16-bit WAV is left alone", () => {
  assert.equal(boostWav(new ArrayBuffer(10)), null);
  assert.equal(boostWav(new TextEncoder().encode("ID3".padEnd(100, "x")).buffer as ArrayBuffer), null);
});
