// AUTHORED-BY Claude Opus 5.5
import { crc32 as nodeCrc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  audioExt,
  crc32,
  feedbackArchive,
  isReceiptFor,
  QUESTIONS,
  renderMarkdown,
  zipStore,
} from "../src/index.js";
import { ID, SUBMISSION } from "./fixtures.js";

/** Read a stored ZIP's entries back (the format zipStore writes), checking each CRC-32. */
function readZip(bytes: Uint8Array): Record<string, Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out: Record<string, Uint8Array> = {};
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + nameLength));
    const localNameLength = view.getUint16(offset + 26, true);
    const data = bytes.slice(offset + 30 + localNameLength, offset + 30 + localNameLength + size);
    expect(nodeCrc32(data)).toBe(crc);
    out[name] = data;
    at += 46 + nameLength;
  }
  return out;
}

describe("zip", () => {
  it("computes CRC-32 like zlib", () => {
    const bytes = new TextEncoder().encode("The quick brown fox");
    expect(crc32(bytes)).toBe(nodeCrc32(bytes));
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it("writes entries that read back byte for byte", () => {
    const files = {
      "a.txt": new TextEncoder().encode("hello"),
      "ü/b.bin": new Uint8Array([0, 1, 2, 255]),
    };
    expect(readZip(zipStore(files))).toEqual(files);
  });

  it("archives the record, the readable version and the recordings", () => {
    const zip = readZip(
      feedbackArchive(SUBMISSION, [
        { bytes: new Uint8Array([1, 2, 3]), type: "audio/webm;codecs=opus" },
      ]),
    );
    expect(Object.keys(zip)).toEqual(["submission.json", "feedback.md", "audio-1.webm"]);
    expect(JSON.parse(new TextDecoder().decode(zip["submission.json"]))).toEqual(SUBMISSION);
    expect(new TextDecoder().decode(zip["feedback.md"])).toContain("Shorter videos");
    expect(audioExt("audio/mp4")).toBe("m4a");
    expect(audioExt("audio/ogg")).toBe("ogg");
  });
});

describe("the readable record", () => {
  it("writes ratings, labels and the demos' own sections", () => {
    const text = renderMarkdown(SUBMISSION);
    expect(text).toContain(
      "| Overall, how easy or difficult was Buying a home to follow? | 6 of 7 |",
    );
    expect(text).toContain("Demos seen: Buying a home");
    expect(text).toContain("## For their organization");
    expect(text).toContain("Answered through: questionnaire");
  });

  it("has a place for every question", () => {
    const answers = Object.fromEntries(
      QUESTIONS.filter((q) => q.type === "text").map((q) => [q.id, `Answer to ${q.id}`]),
    );
    const text = renderMarkdown({ ...SUBMISSION, answers }).replaceAll("\\", "");
    for (const id of Object.keys(answers)) expect(text).toContain(`Answer to ${id}`);
  });
});

describe("receipt shape check", () => {
  it("accepts a well-formed receipt for the right size only", () => {
    const receipt = {
      submissionId: ID,
      sha: "a".repeat(40),
      size: 3,
      ext: "webm",
      sig: `${"1".repeat(13)}.${"b".repeat(64)}`,
    };
    expect(isReceiptFor(receipt, 3)).toBe(true);
    expect(isReceiptFor(receipt, 4)).toBe(false);
    expect(isReceiptFor({ ...receipt, ext: "mp3" }, 3)).toBe(false);
  });
});
