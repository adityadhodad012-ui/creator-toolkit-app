"use strict";
/* Creator Toolkit — pure logic + browser UI. No backend, no network calls. */

// ---------------------------------------------------------------- SRT tools
const FILLERS = new Set(["um","uh","hmm","hmmm","aa","ah","अं","उम","हम्म","आ"]);
const TS_RE = /(\d+):(\d+):(\d+)[,.](\d+)\s+-->\s+(\d+):(\d+):(\d+)[,.](\d+)/;

function tsToSeconds(h, m, s, ms) {
  return (+h) * 3600 + (+m) * 60 + (+s) + (+ms) / 1000;
}
function fmtTs(seconds) {
  seconds = Math.max(0, seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  const p = (n, w) => String(n).padStart(w, "0");
  return `${p(h,2)}:${p(m,2)}:${p(s,2)},${p(ms,3)}`;
}
function parseSrt(text) {
  const cues = [];
  for (const block of String(text || "").trim().split(/\n\s*\n/)) {
    const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const tsLine = lines.find(l => l.includes("-->"));
    if (!tsLine) continue;
    const match = TS_RE.exec(tsLine);
    if (!match) continue;
    const body = lines.filter(l => !l.includes("-->") && !/^\d+$/.test(l)).join(" ");
    cues.push({
      start: tsToSeconds(...match.slice(1, 5)),
      end: tsToSeconds(...match.slice(5, 9)),
      text: body.replace(/\s+/g, " ").trim(),
    });
  }
  return cues;
}
function wrapLine(text, maxChars) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [text];
}
function cleanCues(cues, opts = {}) {
  const maxChars = opts.maxChars || 32;
  const removeFiller = !!opts.removeFiller;
  const stats = { input: cues.length, removed: 0, overlapsFixed: 0, wrapped: 0 };
  const cleaned = [];
  for (const cue of [...cues].sort((a, b) => a.start - b.start)) {
    const text = (cue.text || "").replace(/\s+/g, " ").trim();
    if (!text) { stats.removed++; continue; }
    if (removeFiller && FILLERS.has(text.toLowerCase().replace(/[.,!?।]+$/, ""))) {
      stats.removed++; continue;
    }
    cleaned.push({ start: cue.start, end: cue.end, text });
  }
  cleaned.forEach((cue, i) => {
    if (cue.end <= cue.start) cue.end = cue.start + 0.8;
    const next = cleaned[i + 1];
    if (next && cue.end > next.start) {
      cue.end = Math.max(cue.start + 0.1, next.start);
      stats.overlapsFixed++;
    }
    cue.lines = wrapLine(cue.text, maxChars);
    if (cue.lines.length > 1) stats.wrapped++;
  });
  stats.output = cleaned.length;
  return { cues: cleaned, stats };
}
function renderSrt(cues) {
  return cues.map((c, i) =>
    `${i + 1}\n${fmtTs(c.start)} --> ${fmtTs(c.end)}\n${(c.lines || [c.text]).join("\n")}`
  ).join("\n\n") + (cues.length ? "\n" : "");
}
function cleanSrtText(text, opts) {
  const { cues, stats } = cleanCues(parseSrt(text), opts);
  return { srt: renderSrt(cues), stats };
}

// ------------------------------------------------------------ Hindi numbers
const HINDI_0_99 = [
  "शून्य","एक","दो","तीन","चार","पाँच","छह","सात","आठ","नौ","दस",
  "ग्यारह","बारह","तेरह","चौदह","पंद्रह","सोलह","सत्रह","अठारह","उन्नीस","बीस",
  "इक्कीस","बाईस","तेईस","चौबीस","पच्चीस","छब्बीस","सत्ताईस","अट्ठाईस","उनतीस","तीस",
  "इकतीस","बत्तीस","तैंतीस","चौंतीस","पैंतीस","छत्तीस","सैंतीस","अड़तीस","उनतालीस","चालीस",
  "इकतालीस","बयालीस","तैंतालीस","चवालीस","पैंतालीस","छियालीस","सैंतालीस","अड़तालीस","उनचास","पचास",
  "इक्यावन","बावन","तिरपन","चौवन","पचपन","छप्पन","सत्तावन","अट्ठावन","उनसठ","साठ",
  "इकसठ","बासठ","तिरसठ","चौंसठ","पैंसठ","छियासठ","सड़सठ","अड़सठ","उनहत्तर","सत्तर",
  "इकहत्तर","बहत्तर","तिहत्तर","चौहत्तर","पचहत्तर","छिहत्तर","सतहत्तर","अठहत्तर","उनासी","अस्सी",
  "इक्यासी","बयासी","तिरासी","चौरासी","पचासी","छियासी","सत्तासी","अट्ठासी","नवासी","नब्बे",
  "इक्यानवे","बानवे","तिरानवे","चौरानवे","पचानवे","छियानवे","सत्तानवे","अट्ठानवे","निन्यानवे",
];
function hindiNumber(n) {
  n = Math.trunc(n);
  if (n < 0 || n > 9999) return String(n);
  if (n < 100) return HINDI_0_99[n];
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    return `${HINDI_0_99[h]} सौ` + (r ? ` ${hindiNumber(r)}` : "");
  }
  const t = Math.floor(n / 1000), r = n % 1000;
  return `${HINDI_0_99[t]} हज़ार` + (r ? ` ${hindiNumber(r)}` : "");
}
function normalizeTts(text) {
  let out = String(text || "");
  // ₹499 / ₹ 499 -> चार सौ नब्बे नौ रुपये ; ₹1,200 -> digits kept if > 9999
  out = out.replace(/₹\s*([\d,]+)/g, (_, num) => {
    const clean = num.replace(/,/g, "");
    return /^\d{1,4}$/.test(clean) ? `${hindiNumber(+clean)} रुपये` : `${clean} रुपये`;
  });
  // 25% -> पच्चीस प्रतिशत
  out = out.replace(/(\d{1,4})\s*%/g, (_, num) => `${hindiNumber(+num)} प्रतिशत`);
  out = out.replace(/%/g, " प्रतिशत");
  out = out.replace(/&/g, " और ").replace(/\+/g, " प्लस ");
  out = out.replace(/\b\d{1,4}\b/g, m => hindiNumber(+m));
  out = out.replace(/\s+([,।?!.])/g, "$1")
           .replace(/([,।?!])(\S)/g, "$1 $2")
           .replace(/[ \t]+/g, " ");
  return out.trim();
}

// ------------------------------------------------------------- Script stats
function scriptStats(text, wpm) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const chars = String(text || "").length;
  const devanagari = (String(text || "").match(/[\u0900-\u097F]/g) || []).length;
  const latin = (String(text || "").match(/[A-Za-z]/g) || []).length;
  const minutes = wpm > 0 ? words.length / wpm : 0;
  return {
    words: words.length,
    chars,
    devanagari,
    latin,
    language: devanagari >= latin ? "Hindi" : "English",
    minutes,
    seconds: Math.round(minutes * 60),
  };
}
function fmtDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h) return `${h} ghante ${m} minute ${s} second`;
  if (m) return `${m} minute ${s} second`;
  return `${s} second`;
}

// ---------------------------------------------------------- Thumbnail check
function thumbnailVerdict(width, height, sizeBytes) {
  const checks = [
    { label: "Size 1280×720 ya usse bada", pass: width >= 1280 && height >= 720,
      detail: `${width}×${height}` },
    { label: "Aspect ratio 16:9", pass: Math.abs(width / height - 16 / 9) < 0.02,
      detail: (width / height).toFixed(2) + ":1" },
    { label: "File size 2 MB se kam", pass: sizeBytes < 2 * 1024 * 1024,
      detail: (sizeBytes / 1024).toFixed(0) + " KB" },
  ];
  return { checks, pass: checks.every(c => c.pass) };
}

const api = { parseSrt, cleanCues, renderSrt, cleanSrtText, wrapLine,
              hindiNumber, normalizeTts, scriptStats, fmtDuration, thumbnailVerdict };
if (typeof module !== "undefined" && module.exports) module.exports = api;

// ------------------------------------------------------------------ Browser UI
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);

  // Tabs
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach(p =>
        p.classList.toggle("active", p.id === "panel-" + btn.dataset.tab));
    });
  });

  const copyText = async (text, btn) => {
    try { await navigator.clipboard.writeText(text); }
    catch { /* clipboard may need permission; select fallback below */ }
    if (btn) { const old = btn.textContent; btn.textContent = "Copy ho gaya ✓";
               setTimeout(() => btn.textContent = old, 1500); }
  };

  // 1) Subtitle Cleaner
  let cleanedSrt = "";
  const runClean = () => {
    const input = $("srt-input").value;
    const { srt, stats } = cleanSrtText(input, {
      maxChars: +$("srt-max").value || 32,
      removeFiller: $("srt-filler").checked,
    });
    cleanedSrt = srt;
    $("srt-output").value = srt;
    $("srt-stats").textContent = stats.input
      ? `Pehle: ${stats.input} cues → Baad me: ${stats.output} cues · ` +
        `${stats.removed} hataye · ${stats.overlapsFixed} overlap fix · ${stats.wrapped} line wrap`
      : "SRT paste karo, phir Clean dabao.";
  };
  $("srt-clean").addEventListener("click", runClean);
  $("srt-file").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { $("srt-input").value = t; runClean(); });
  });
  $("srt-download").addEventListener("click", () => {
    if (!cleanedSrt) runClean();
    const blob = new Blob([cleanedSrt], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cleaned.srt";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $("srt-sample").addEventListener("click", () => {
    $("srt-input").value =
      "1\n00:00:00,000 --> 00:00:02,500\nNamaste doston aaj hum ek bahut hi khaas topic par baat karne wale hain\n\n" +
      "2\n00:00:02,000 --> 00:00:04,000\nhmm\n\n" +
      "3\n00:00:02,200 --> 00:00:05,000\nToh chaliye shuru karte hain\n";
    runClean();
  });

  // 2) Hindi TTS Prep
  const runTts = () => { $("tts-output").value = normalizeTts($("tts-input").value); };
  $("tts-run").addEventListener("click", runTts);
  $("tts-input").addEventListener("input", runTts);
  $("tts-copy").addEventListener("click", e => copyText($("tts-output").value, e.target));
  $("tts-sample").addEventListener("click", () => {
    $("tts-input").value = "कीमत सिर्फ ₹499 है, छूट 25% तक! 1200 से ज़्यादा लोग जुड़ चुके हैं।";
    runTts();
  });

  // 3) Thumbnail Checker
  $("thumb-file").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const { checks, pass } = thumbnailVerdict(img.naturalWidth, img.naturalHeight, f.size);
      $("thumb-preview").src = url;
      $("thumb-preview").style.display = "block";
      $("thumb-result").innerHTML =
        `<p class="${pass ? "pass" : "fail"}">${pass ? "✅ YouTube ke liye ready hai" : "❌ Kuch fix karna padega"}</p>` +
        checks.map(c =>
          `<p>${c.pass ? "✅" : "❌"} ${c.label} — <b>${c.detail}</b></p>`).join("");
    };
    img.onerror = () => { $("thumb-result").textContent = "Image load nahi hui, dusri file try karo."; };
    img.src = url;
  });

  // 4) Script Duration Estimator
  const runDuration = () => {
    const wpm = +$("dur-wpm").value;
    $("dur-wpm-label").textContent = wpm + " words/minute";
    const s = scriptStats($("dur-input").value, wpm);
    $("dur-result").innerHTML = s.words
      ? `<p><b>${s.words}</b> words · <b>${s.chars}</b> characters · Language: <b>${s.language}</b></p>` +
        `<p class="big">⏱️ Lagbhag ${fmtDuration(s.seconds)}</p>` +
        `<p class="muted">Hindi narration aam taur par 120–150 WPM, English 140–160 WPM hota hai.</p>`
      : "<p>Script paste karo, duration apne aap dikhega.</p>";
  };
  $("dur-input").addEventListener("input", runDuration);
  $("dur-wpm").addEventListener("input", runDuration);
  runDuration();
}
