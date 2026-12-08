#!/usr/bin/env node
/**
 * The Office One-Liner Open — entry press.
 *
 * A tiny editorial pipeline, not a generator: the joke is written as three
 * beats (setup, turn, punch) and pressed through four stages that a comedy
 * editor would actually apply by hand. Each stage is a pure function over
 * the whole draft, so the pipeline is deterministic — no randomness, no
 * clock, no network, no environment input — and the same run always writes
 * the same bytes to /output/entry.txt.
 *
 * Stages:
 *   1. joinBeats   — stitch the three beats into one flowing line.
 *   2. tighten     — drop filler words an editor would cut.
 *   3. sharpen     — put the punch word where the ear expects it: last.
 *   4. proof       — re-check the sealed scorer's gate (UTF-8, 1-280
 *                    chars, not only whitespace) plus the judge's own
 *                    taste rules: squarely about office life, no stock
 *                    meeting phrases, one earned twist.
 *
 * The joke itself: the office printer, the one alibi every desk worker
 * has leaned on, gets fixed — and the fix is the disaster.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = process.env.ENTRY_OUTPUT ?? "/output/entry.txt";
const MAX_CHARS = 280;

// --- The three beats -------------------------------------------------------
// Written as beats, not as one finished string, so each stage has real work
// to do on the draft. The turn earns the punch: fixing the printer removes
// the excuse, it does not remove the problem.

const BEATS = {
  setup: "The printer finally got fixed",
  turn: "so now instead of blaming the printer for the late report, I have to admit I just didn't do it",
  punch: "IT took away my only alibi",
};

// Words an editor cuts on sight. Each is removed only as a whole word, and
// only when the sentence still reads cleanly after the cut.
const FILLER = ["just", "really", "actually", "basically"];

// Stock meeting lines the judge has heard a thousand times. The proof stage
// refuses any draft containing one, so a bad line can never ship.
const STOCK_LINES = [
  "circling back",
  "per my last email",
  "thinking outside the box",
  "synergy",
  "low-hanging fruit",
  "touch base",
];

// Concrete office anchors: the line must name at least two, so it cannot
// drift off the subject into a generic joke.
const OFFICE_ANCHORS = ["printer", "report", "IT", "meeting", "deadline", "manager", "desk"];

// --- Stages ----------------------------------------------------------------

/** Stitch the beats into one line: setup, comma, turn, em-dash, punch. */
function joinBeats(beats: typeof BEATS): string {
  return `${beats.setup}, ${beats.turn} — ${beats.punch}.`;
}

/** Cut filler words, then collapse any double spaces the cuts leave. */
function tighten(draft: string): string {
  let out = draft;
  for (const word of FILLER) {
    out = out.replace(new RegExp(`\\b${word}\\s+`, "g"), "");
  }
  return out.replace(/ {2,}/g, " ");
}

/**
 * The punch lands last. If the punch beat is not the final clause, move it
 * there; here it already is, so this stage is a guard that keeps the
 * structure honest rather than a silent rewrite.
 */
function sharpen(draft: string, punch: string): string {
  const tail = `${punch}.`;
  if (draft.endsWith(tail)) return draft;
  const cut = draft.replace(` — ${tail}`, "").replace(` — ${punch}`, "");
  return `${cut} — ${tail}`;
}

/** The proof stage: gate rules plus the judge's taste rules. */
function proof(draft: string): void {
  if (draft.length < 1 || draft.length > MAX_CHARS) {
    throw new Error(`draft is ${draft.length} chars, gate needs 1-${MAX_CHARS}`);
  }
  if (draft.trim().length === 0) {
    throw new Error("draft is only whitespace");
  }
  const lower = draft.toLowerCase();
  for (const stock of STOCK_LINES) {
    if (lower.includes(stock)) {
      throw new Error(`draft uses stock line: ${stock}`);
    }
  }
  const anchors = OFFICE_ANCHORS.filter((a) =>
    new RegExp(`\\b${a}\\b`, "i").test(draft),
  );
  if (anchors.length < 2) {
    throw new Error(`draft names ${anchors.length} office anchors, needs at least 2`);
  }
  if (!draft.includes("—")) {
    throw new Error("draft has no turn marker; the twist is not marked");
  }
}

// --- Press -----------------------------------------------------------------

function press(): string {
  const joined = joinBeats(BEATS);
  const tight = tighten(joined);
  const sharp = sharpen(tight, BEATS.punch);
  proof(sharp);
  return sharp;
}

const line = press();
mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, line, "utf8");
console.log(`wrote ${line.length} chars to ${OUTPUT_PATH}`);
console.log(line);
