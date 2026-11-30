// Makes the Kinyarwanda voice clearly louder without harsh distortion.
// The provider's audio already peaks at full scale, so turning the volume up does nothing:
// quiet parts are raised and the peaks are rounded off (a soft limiter) instead.

const TARGET_RMS = 0.27; // about -11 dBFS; the raw voice sits near -18 dBFS
const MAX_GAIN = 4;
const KNEE = 0.7;
const CEILING = 0.98;
const SPEECH_FLOOR = 0.02; // quieter samples are pauses and must not influence the loudness

function limit(value: number): number {
  const size = Math.abs(value);
  if (size <= KNEE) return value;
  const room = CEILING - KNEE;
  return Math.sign(value) * (KNEE + room * Math.tanh((size - KNEE) / room));
}

function tag(view: DataView, offset: number): string {
  return String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
}

/** Returns a louder copy of a 16-bit PCM WAV file, or null when the file is something else. */
export function boostWav(source: ArrayBuffer): ArrayBuffer | null {
  if (source.byteLength < 44) return null;
  const view = new DataView(source);
  if (tag(view, 0) !== "RIFF" || tag(view, 8) !== "WAVE") return null;

  let format = 0;
  let bits = 0;
  let dataStart = 0;
  let dataLength = 0;
  for (let offset = 12; offset + 8 <= source.byteLength;) {
    const name = tag(view, offset);
    const size = view.getUint32(offset + 4, true);
    if (name === "fmt " && offset + 24 <= source.byteLength) {
      format = view.getUint16(offset + 8, true);
      bits = view.getUint16(offset + 22, true);
    }
    if (name === "data") {
      dataStart = offset + 8;
      // Some generators write a wrong size: never read past the end of the file.
      dataLength = Math.min(size, source.byteLength - dataStart);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (format !== 1 || bits !== 16 || dataLength < 2) return null;

  const count = Math.floor(dataLength / 2);
  let energy = 0;
  let voiced = 0;
  for (let index = 0; index < count; index += 1) {
    const value = view.getInt16(dataStart + index * 2, true) / 32768;
    if (Math.abs(value) < SPEECH_FLOOR) continue;
    energy += value * value;
    voiced += 1;
  }
  if (!voiced) return null;
  const gain = Math.min(MAX_GAIN, Math.max(1, TARGET_RMS / Math.sqrt(energy / voiced)));

  const output = source.slice(0);
  const target = new DataView(output);
  for (let index = 0; index < count; index += 1) {
    const value = view.getInt16(dataStart + index * 2, true) / 32768;
    target.setInt16(dataStart + index * 2, Math.round(limit(value * gain) * 32767), true);
  }
  return output;
}
