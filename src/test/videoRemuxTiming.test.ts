import { describe, expect, it } from "vitest";
import { VideoFragmenter } from "@/lib/mkv/mkvRemux";
import type { MkvBlock, MkvHeader, MkvTrack } from "@/lib/mkv/mkvDemux";

// Reads (dts, pts) of every sample from one moof+mdat fragment.
const samplesOf = (frag: Uint8Array) => {
  const dv = new DataView(frag.buffer, frag.byteOffset, frag.byteLength);
  const s = String.fromCharCode(...frag.slice(0, 400));
  const tfdt = s.indexOf("tfdt");
  let dts = Number(dv.getBigUint64(tfdt + 8));
  const trun = s.indexOf("trun");
  const count = dv.getUint32(trun + 8);
  const out: Array<{ dts: number; pts: number }> = [];
  for (let i = 0; i < count; i++) {
    const row = trun + 16 + i * 16;
    const duration = dv.getUint32(row);
    const cto = dv.getInt32(row + 12);
    out.push({ dts, pts: dts + cto });
    dts += duration;
  }
  return out;
};

const header = { timecodeScale: 1_000_000 } as MkvHeader;
const track = { codecId: "V_MPEGH/ISO/HEVC", defaultDurationNs: 41_708_333 } as MkvTrack;
const block = (ms: number, isKey = false) => ({ ptsTicks: ms, isKey, frames: [new Uint8Array([1])] } as unknown as MkvBlock);

// King the Land style GOP (x265 bframes=4 + b-pyramid), file (decode) order.
const GOP = [105, 314, 230, 147, 188, 272, 522, 439, 355, 397, 480];

describe("HEVC drama re-packing for the phone's own decoder", () => {
  it("never presents a picture before it is decoded, and decode time only moves forward", () => {
    const f = new VideoFragmenter(header, track);
    const frags: Uint8Array[] = [];
    for (let g = 0; g < 3; g++) GOP.forEach((ms, i) => { const out = f.push(block(ms + g * 500, i === 0)); if (out) frags.push(out); });
    frags.push(f.flush()!);
    const all = frags.flatMap(samplesOf);
    expect(all.length).toBe(GOP.length * 3);
    all.forEach((x) => expect(x.dts).toBeLessThanOrEqual(x.pts));
    for (let i = 1; i < all.length; i++) expect(all[i].dts).toBeGreaterThan(all[i - 1].dts);
    // presentation times are exactly the file's (105 ms → 9450 at 90 kHz)
    expect(all[0].pts).toBe(9450);
  });
});
