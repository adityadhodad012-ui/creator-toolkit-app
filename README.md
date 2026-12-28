# 🎬 Creator Toolkit

**Hindi/Hinglish video creators ke liye 4 free tools — seedha browser me, bina login, bina upload.**

▶️ **Live demo:** https://adityadhodad012-ui.github.io/creator-toolkit-app/

## Problem

Hindi/Hinglish creators ko roz ye chhoti problems pareshan karti hain:

- Auto-captions **overlap** hote hain, lines screen se bahar jaati hain, "hmm/uh" wale cues reh jaate hain
- TTS engine **"₹499" aur "25%" galat bolta hai** — numbers ko Hindi shabdon me haath se badalna padta hai
- Thumbnail upload ke baad pata chalta hai **size galat tha ya file 2 MB se badi** thi
- Script likhne ke baad andaza nahi hota **video kitni lambi banegi**

Bade tools ya to English-only hain, ya login/upload maangte hain, ya paid hain.

## Solution

Ek hi page par 4 tools, sab kuch **tumhare browser me** chalta hai — koi file server par nahi jaati, koi data collect nahi hota, page load ke baad offline bhi kaam karta hai.

| Tool | Kya karta hai |
|---|---|
| 🧹 **Subtitle Cleaner** | SRT paste/upload karo → overlaps fix, 32-char line wrap, filler cues (hmm/uh) hataye, cleaned SRT download, pehle/baad ke stats |
| 🔊 **Hindi TTS Prep** | Script ke numbers Hindi shabdon me (0–9999), ₹499 → चार सौ निन्यानवे रुपये, 25% → पच्चीस प्रतिशत, ek click copy |
| 🖼️ **Thumbnail Checker** | Image choose karo → dimensions, file size, aspect ratio, YouTube rules (1280×720, 16:9, <2 MB) par pass/fail + preview |
| ⏱️ **Duration Estimator** | Word count + adjustable bolne ki speed (WPM slider) → script ki estimated duration, Hindi/English pehchan ke saath |

## Kaise chalaye

**Option 1 — Live app:** upar wala demo link kholo, bas.

**Option 2 — Local:** repo download karke `index.html` browser me khol do. Koi build step, koi install nahi.

```bash
git clone https://github.com/adityadhodad012-ui/creator-toolkit-app.git
cd creator-toolkit-app
# index.html browser me kholo, ya:
python3 -m http.server 8000   # phir http://localhost:8000
```

**GitHub Pages:** repo Settings → Pages → Branch `main`, folder `/ (root)` select karo — app live ho jayega.

## Tech

Vanilla HTML/CSS/JS, zero dependencies, no backend, no external API calls. Core logic (`app.js`) pure functions me hai taaki Node se test ho sake:

```bash
node tests/test.js
```

## License

MIT — free hai, use karo, fork karo, apne creators doston ko bhej do.
