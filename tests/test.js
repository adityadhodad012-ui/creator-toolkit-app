"use strict";
/* Run: node tests/test.js */
const assert = require("assert");
const {
  parseSrt, cleanSrtText, hindiNumber, normalizeTts,
  scriptStats, fmtDuration, thumbnailVerdict,
} = require("../app.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log("ok -", name);
}

// --- SRT cleaning: overlap fix, filler drop, 32-char wrap
check("srt overlap + filler + wrap", () => {
  const input =
    "1\n00:00:00,000 --> 00:00:02,500\nNamaste doston aaj hum ek bahut hi khaas topic par baat karenge\n\n" +
    "2\n00:00:02,000 --> 00:00:04,000\nhmm\n\n" +
    "3\n00:00:02,200 --> 00:00:05,000\nToh chaliye shuru karte hain\n";
  const { srt, stats } = cleanSrtText(input, { maxChars: 32, removeFiller: true });
  assert.strictEqual(stats.input, 3);
  assert.strictEqual(stats.output, 2);
  assert.strictEqual(stats.removed, 1);
  assert.ok(stats.overlapsFixed >= 1, "overlap fixed");
  assert.ok(srt.includes("00:00:00,000 --> 00:00:02,200"), "cue1 end clamped to next start: " + srt);
  for (const line of srt.split("\n")) {
    if (line && !line.includes("-->") && !/^\d+$/.test(line)) {
      assert.ok(line.length <= 32, "line within 32 chars: " + line);
    }
  }
  assert.ok(!srt.includes("hmm"));
});

check("srt parse roundtrip count", () => {
  const cues = parseSrt("1\n00:00:01,000 --> 00:00:02,000\nHello\n\n2\n00:00:03,000 --> 00:00:04,500\nWorld doston\n");
  assert.strictEqual(cues.length, 2);
  assert.strictEqual(cues[1].end, 4.5);
});

// --- Hindi numbers
check("hindi numbers 0-9999", () => {
  assert.strictEqual(hindiNumber(0), "शून्य");
  assert.strictEqual(hindiNumber(25), "पच्चीस");
  assert.strictEqual(hindiNumber(31), "इकतीस");
  assert.strictEqual(hindiNumber(99), "निन्यानवे");
  assert.strictEqual(hindiNumber(499), "चार सौ निन्यानवे");
  assert.strictEqual(hindiNumber(1200), "एक हज़ार दो सौ");
  assert.strictEqual(hindiNumber(9999), "नौ हज़ार नौ सौ निन्यानवे");
  assert.strictEqual(hindiNumber(10000), "10000"); // out of range stays digits
});

// --- TTS normalization: rupee + percent placement
check("tts rupee and percent", () => {
  const out = normalizeTts("कीमत सिर्फ ₹499 है, छूट 25% तक! 1200 लोग जुड़े।");
  assert.ok(out.includes("चार सौ निन्यानवे रुपये"), out);
  assert.ok(out.includes("पच्चीस प्रतिशत"), out);
  assert.ok(out.includes("एक हज़ार दो सौ"), out);
  assert.ok(!/\d/.test(out), "no digits left: " + out);
});

// --- Script stats / duration
check("script stats + duration", () => {
  const s = scriptStats("एक दो तीन चार पाँच छह सात आठ नौ दस", 140);
  assert.strictEqual(s.words, 10);
  assert.strictEqual(s.language, "Hindi");
  const en = scriptStats("hello world this is a test script for creators", 140);
  assert.strictEqual(en.language, "English");
  assert.strictEqual(fmtDuration(3661), "1 ghante 1 minute 1 second");
  assert.strictEqual(fmtDuration(125), "2 minute 5 second");
});

// --- Thumbnail verdict
check("thumbnail verdict pass/fail", () => {
  assert.strictEqual(thumbnailVerdict(1280, 720, 500 * 1024).pass, true);
  assert.strictEqual(thumbnailVerdict(800, 600, 500 * 1024).pass, false);
  assert.strictEqual(thumbnailVerdict(1280, 720, 3 * 1024 * 1024).pass, false);
});

console.log(`\n${passed} tests passed`);
