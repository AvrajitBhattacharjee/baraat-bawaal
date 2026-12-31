"""Builds the sung lines and the shayari: free Edge voices, moved onto our own tunes with Praat, over a small synthesised band.
Needs: pip install praat-parselmouth. Usage: python tools/make_songs.py"""
import asyncio, pathlib, subprocess, sys
import edge_tts, imageio_ffmpeg, numpy as np, parselmouth
from parselmouth.praat import call
from shayari import SHAYARI
from make_voices import CAST, PAID, TRIM, fetch, shape

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT, TMP, FF, SR = ROOT / "public" / "voices", ROOT / ".voicecache", imageio_ffmpeg.get_ffmpeg_exe(), 24000
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
BEAT = 0.4
# (sung with a light tune, then the joke in plain speech). Each half is one natural breath: single words stretched onto notes could not be understood.
SONGS = {
    "n_song1": ("मैं हवा में हूँ, बिना टिकट के!", "नीचे गड्ढा है! अब दुआ करो रे!"),
    "n_song2": ("पंख नहीं हैं, फिर भी उड़ा हूँ!", "ब्रेक कहाँ है? भूल गया हूँ!"),
}
SCALE = [n + o for o in (36, 48, 60) for n in (2, 3, 6, 7, 9, 10, 12)]
TMP.mkdir(exist_ok=True)  # raw voice clips; safe to delete
sem = asyncio.Semaphore(8)
WAH = (("वाह वाह! वाह वाह!", "hi-IN-MadhurNeural", "+18%", "+14Hz", (0.94, 1.3)), ("वाह वाह! वाह वाह!", "hi-IN-SwaraNeural", "+14%", "+0Hz"))
POETS = {"ANN": (0, -14), "BUNTY": (8, 6), "DULHA": (6, 26), "PHUPHA": (4, -14), "NETA": (-2, -20)}  # rate, pitch

async def speak(name, text, voice, rate="+0%", pitch="+0Hz", form=None):
    f, paid = TMP / f"{name}.wav", PAID / f"{name}.mp3"
    if not f.exists():
        async with sem:
            if not paid.exists(): await fetch(text, voice, rate, pitch, f.with_suffix(".mp3"))
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(paid if paid.exists() else f.with_suffix(".mp3")), "-af", TRIM, "-ac", "1", "-ar", str(SR), str(f)], check=True)
        if form and not paid.exists(): shape(f, *form)
    x = parselmouth.Sound(str(f)).values[0]
    return x / (np.abs(x).max() + 1e-9)

def tune(x, slow=1.12):
    """Keeps the natural speech, a little slower, and only pulls its melody onto the nearest notes of the tune."""
    dur = len(x) / SR; m = call(parselmouth.Sound(x, SR), "To Manipulation", 0.01, 65, 350)
    pt = call(m, "Extract pitch tier"); out = call("Create PitchTier", "p", 0, dur); n = call(pt, "Get number of points")
    T = [call(pt, "Get time from index", i + 1) for i in range(n)]; F = np.array([call(pt, "Get value at index", i + 1) for i in range(n)])
    for i, t in enumerate(T):
        note = 69 + 12 * np.log2(np.median(F[max(0, i - 6):i + 7]) / 440); call(out, "Add point", t, hz(min(SCALE, key=lambda q: abs(q - note))))
    dt = call("Create DurationTier", "d", 0, dur); call(dt, "Add point", dur / 2, slow)
    call([m, out], "Replace pitch tier"); call([m, dt], "Replace duration tier")
    return call(m, "Get resynthesis (overlap-add)").values[0]

def tight(x, most=0.5):
    """Shortens pauses longer than `most` seconds. Keeps the last quarter second before the next word: soft first sounds (bh, p, h) live there."""
    w = int(0.01 * SR); quiet = [np.abs(x[i:i + w]).max() < 0.03 for i in range(0, len(x), w)] + [False]; cut, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None: start = i
        if not q and start is not None:
            if 0 < start and i < len(quiet) - 1 and i - start > most * 100: cut.append((start + int(most * 100) - 25, i - 25))
            start = None
    return np.concatenate([x[a * w:b * w] for a, b in zip([0] + [b for _, b in cut], [a for a, _ in cut] + [len(quiet)])])

def put(mix, y, at, vol=1.0):
    i = int(at * SR); n = min(len(y), len(mix) - i)
    if n > 0: mix[i:i + n] += y[:n] * vol

def reed(n, L):  # harmonium
    t = np.arange(int(L * SR)) / SR
    y = sum(np.sin(2 * np.pi * hz(n) * h * d * t) / h for h in range(1, 7) for d in (0.998, 1.002))
    return y * np.minimum(1, t / 0.05) * np.minimum(1, (L - t) / 0.08) * 0.1

def drum(low):
    t = np.arange(int(0.22 * SR)) / SR
    return (np.sin(2 * np.pi * (60 * t + 7 * (1 - np.exp(-t * 28)))) if low else np.sin(2 * np.pi * 420 * t) * 0.6) * np.exp(-t * (14 if low else 34))

def save(key, y, fx):
    p = subprocess.run([FF, "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"{fx},loudnorm=I=-15:TP=-1.5:LRA=7", "-ac", "1", "-ar", str(SR), "-b:a", "56k", str(OUT / f"{key}.mp3")], input=(y / np.abs(y).max() * 0.8).astype(np.float32).tobytes())
    p.check_returncode(); print(key, round(len(y) / SR, 2), "s")

async def song(key, halves):
    v, rate, pitch, form, _ = CAST["NETA"]
    a, b = await asyncio.gather(*(speak(f"{key}_{h}", w, v, r, pitch, form) for h, w, r in (("sung", halves[0], rate), ("said", halves[1], "-14%"))))
    level = lambda y: y / (np.sqrt(np.mean(y[np.abs(y) > 0.02] ** 2)) + 1e-9) * 0.16
    a, b = level(tune(tight(a))), level(tight(b)); ta = BEAT; tb = ta + len(a) / SR + 0.35; end = tb + len(b) / SR + 0.5
    voice, band = np.zeros(int(end * SR)), np.zeros(int(end * SR)); put(voice, a, ta); put(voice, b, tb, 1.1)
    for n in (50, 57, 62): put(band, reed(n, tb - 0.1), 0, 0.09); put(band, reed(n, end - tb), tb, 0.05)  # the band steps back for the joke
    for t in np.arange(0, tb - 0.3, BEAT): put(band, drum(round(t / BEAT) % 2 == 0), t, 0.1)
    put(band, drum(True), tb - 0.2, 0.5)
    loud = lambda y, f, t: 20 * np.log10(np.sqrt(np.mean(y[int(f * SR):int(t * SR)] ** 2)) + 1e-9)
    print(key, "voice over music, dB: sung", round(loud(voice, ta, tb - .35) - loud(band, ta, tb - .35), 1), "said", round(loud(voice, tb, end - .5) - loud(band, tb, end - .5), 1))
    save(key, voice + band, "acompressor=threshold=-20dB:ratio=3,highpass=f=100,equalizer=f=2800:t=q:w=1:g=4")

async def sher(key, lines):
    who = lines[2] if len(lines) > 2 else "ANN"; rate, pitch = POETS[who]; v, form = CAST[who][0], CAST[who][3]
    a, b, w1, w2 = await asyncio.gather(speak(key + "_a", lines[0], v, f"{rate:+d}%", f"{pitch:+d}Hz", form), speak(key + "_b", lines[1], v, f"{rate + 6:+d}%", f"{pitch + 4:+d}Hz", form),
                                       speak("wah1", *WAH[0]), speak("wah2", *WAH[1]))
    tb = len(a) / SR + 0.3; tw = tb + len(b) / SR + 0.08; mix = np.zeros(int((tw + max(len(w1), len(w2)) / SR + 0.15) * SR))
    put(mix, a, 0); put(mix, b, tb); put(mix, w1, tw, 0.75); put(mix, w2, tw + 0.11, 0.65)
    drone = sum(reed(n, len(mix) / SR) for n in (38, 45, 50)); put(mix, drone, 0, 0.16)
    put(mix, drum(True), tb - 0.24, 0.9); put(mix, drum(True), tw - 0.06, 0.9)
    save(key, mix, "aecho=0.8:0.8:180|360:0.22|0.12,highpass=f=80")

async def main():  # no names = everything
    want = sys.argv[1:] or [*SONGS, *SHAYARI]
    await speak("wah1", *WAH[0])  # shared, so fetched once first
    await speak("wah2", *WAH[1])
    await asyncio.gather(*(song(k, SONGS[k]) for k in want if k in SONGS), *(sher(k, SHAYARI[k]) for k in want if k in SHAYARI))
asyncio.run(main())
