"""Record each scene's line, time every word, and write out/<slug>/{voice.wav,timeline.json}."""
import difflib, glob, hashlib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache"
slug = sys.argv[1]
reel = json.loads((ROOT / "reels" / slug / "reel.json").read_text())
brand = json.loads((ROOT / "brand.json").read_text())
voice = {**brand["voice"], **reel.get("voice", {})}
out = ROOT / "out" / slug
takes = CACHE / "takes"
out.mkdir(parents=True, exist_ok=True); takes.mkdir(parents=True, exist_ok=True)
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
_tts = _asr = None

def record(text):
    """Takes are cached, so an edit re-records only the line that changed."""
    global _tts
    f = takes / (hashlib.sha1(json.dumps([text, voice], sort_keys=True).encode()).hexdigest()[:16] + ".wav")
    if not f.exists():
        if _tts is None:
            from kokoro_onnx import Kokoro
            _tts = Kokoro(str(CACHE / "kokoro.onnx"), str(CACHE / "voices.bin"))
        a, sr = _tts.create(text, voice=voice["id"], speed=voice["speed"], lang="en-us")
        sf.write(f, a, sr)
    return sf.read(f, dtype="float32")

def hear(a, sr):
    """Transcribe the take; returns [(word, start_seconds)]."""
    global _asr
    if _asr is None:
        import sherpa_onnx
        d = glob.glob(str(CACHE / "asr" / "sherpa*"))[0]
        _asr = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(model=d + "/model.int8.onnx", tokens=d + "/tokens.txt", num_threads=4)
    s = _asr.create_stream(); s.accept_waveform(sr, a); _asr.decode_stream(s)
    words = []
    for tok, t in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") or not words: words.append([tok.strip(), t])
        else: words[-1][0] += tok
    return words

def align(text, heard, dur):
    """Put heard start times on the script's own words; interpolate any that did not match."""
    words = text.split()
    starts = [None] * len(words)
    sm = difflib.SequenceMatcher(None, [norm(w) for w in words], [norm(w) for w, _ in heard], autojunk=False)
    for b in sm.get_matching_blocks():
        for i in range(b.size): starts[b.a + i] = heard[b.b + i][1]
    matched = sum(s is not None for s in starts)
    if starts[0] is None: starts[0] = heard[0][1] if heard else 0.0
    known = [i for i, s in enumerate(starts) if s is not None] + [len(words)]
    ends = starts + [dur]
    for a, b in zip(known, known[1:]):
        for i in range(a + 1, b): starts[i] = ends[a] + (ends[b] - ends[a]) * (i - a) / (b - a)
    return [{"w": w, "t": max(0.0, s - 0.06)} for w, s in zip(words, starts)], matched / len(words)

audio, scenes, t, sr = [], [], 0.0, 24000
for sc in reel["scenes"]:
    a, sr = record(sc.get("speak", sc["say"]))
    gap = sc.get("pause", 0.22)
    dur = len(a) / sr
    heard = hear(a, sr)
    words, rate = align(sc["say"], heard, dur)
    print(f"{t:5.1f}s {dur:4.1f}s  match {rate:4.0%}  heard: {' '.join(w for w, _ in heard)}")
    for w in words: w["t"] = round(w["t"] + t, 3)
    scenes.append({**sc, "start": round(t, 3), "end": round(t + dur + gap, 3), "words": words})
    audio += [a, np.zeros(int(gap * sr), "float32")]
    t += dur + gap
tail = reel.get("tail", 0.8)
audio.append(np.zeros(int(tail * sr), "float32")); t += tail
scenes[-1]["end"] = round(t, 3)
sf.write(out / "voice.wav", np.concatenate(audio), sr)
(out / "timeline.json").write_text(json.dumps({"slug": slug, "duration": t, "brand": brand, "scenes": scenes}, indent=1))
print(f"total {t:.1f}s" + ("" if 15 <= t <= 30 else "  ** outside 15-30s **"))
