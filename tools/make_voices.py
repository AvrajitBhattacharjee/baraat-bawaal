"""Builds every spoken line with free Microsoft Edge voices, trims silence and evens the loudness.
Usage: python tools/make_voices.py [line_id ...]   (no ids = only the missing lines)
Lines with no spoken text here are the songs and shayari from make_songs.py."""
import asyncio, json, pathlib, subprocess, sys
import edge_tts, imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "voices"
FF = imageio_ffmpeg.get_ffmpeg_exe()
TRIES = 25
# Keeps a moment of what comes before the first loud sound: a harder cut swallowed soft first consonants (paisa became aisa).
TRIM = "silenceremove=start_periods=1:start_silence=0.09:start_threshold=-52dB,areverse,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-50dB,areverse"
PAID = ROOT / "tools" / "paid-voices"  # riders' ElevenLabs recordings (make_paid.py); used when present
# voice, rate, pitch, (formant ratio, pitch range), extra filter. All Indian Hindi: other languages' voices give the wrong accent.
M, F = "hi-IN-MadhurNeural", "hi-IN-SwaraNeural"
CAST = {
    "ANN": (M, "+12%", "+6Hz", None, "acompressor=threshold=-20dB:ratio=4,highpass=f=140,treble=g=3"),
    "DULHA": (M, "+10%", "+26Hz", (1.07, 1.1), None),
    "PHUPHA": (M, "+2%", "-16Hz", (0.89, 1.2), None),
    "DULHAN": (F, "+12%", "+10Hz", None, None),
    "NANI": (F, "-4%", "-24Hz", (0.93, 1.2), "vibrato=f=6:d=0.18"),
    "BUNTY": (M, "+16%", "+12Hz", (0.96, 1.4), "bass=g=5"),
    "PINKU": (M, "+12%", "+38Hz", (1.15, 1.2), None),
    # Two made-up characters: a rally politician and a boastful uncle from abroad. Not copies of any real person's voice.
    "NETA": (M, "-10%", "-16Hz", (0.95, 1.1), "aecho=0.8:0.7:110|230:0.35|0.2,highpass=f=170"),
    # The people of the story mode.
    "HALWAI": (M, "+6%", "-10Hz", (0.86, 1.5), "bass=g=3"),
    "GUPTA": (M, "+8%", "+16Hz", (1.04, 1.5), None),
    "CURRENT": (M, "+14%", "+30Hz", (1.1, 1.6), None),
    "PANDIT": (M, "-6%", "-4Hz", (0.93, 0.9), "aecho=0.8:0.6:60:0.2"),
    "BUA": (F, "+6%", "-12Hz", (0.95, 1.6), None),
    "SIMMI": (F, "+14%", "+22Hz", (1.06, 1.4), None),
    "NRI": ("en-IN-PrabhatNeural", "+4%", "-8Hz", None, None),
}

def shape(path, formant, spread):
    """Makes the same Hindi voice sound like another person: throat size and liveliness, not accent."""
    from parselmouth import Sound
    from parselmouth.praat import call
    call(call(Sound(str(path)), "Change gender", 70, 500, formant, 0, spread, 1.0), "Save as WAV file", str(path))

async def fetch(text, voice, rate, pitch, out):
    for attempt in range(TRIES):  # the free service drops requests at random
        try:
            return await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(out))
        except Exception:
            if attempt == TRIES - 1:
                raise
            await asyncio.sleep(0.4)

async def one(sem, key, who, text):
    voice, rate, pitch, form, fx = CAST[who]
    raw, wav, paid = OUT / f"{key}.raw.mp3", OUT / f"{key}.raw.wav", PAID / f"{key}.mp3"
    async with sem:
        if paid.exists():
            src, fx = paid, None
        else:
            await fetch(text, voice, rate, pitch, raw)
            src = raw
            if form:
                subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(raw), "-ac", "1", "-ar", "24000", str(wav)], check=True)
                shape(wav, *form); src = wav
        trim = TRIM
        chain = ",".join(x for x in (trim, fx, "loudnorm=I=-15:TP=-1.5:LRA=7") if x)
        p = await asyncio.create_subprocess_exec(FF, "-y", "-loglevel", "error", "-i", str(src), "-af", chain,
                                                 "-ac", "1", "-ar", "24000", "-b:a", "48k", str(OUT / f"{key}.mp3"))
        if await p.wait():
            raise RuntimeError(key)
    raw.unlink(missing_ok=True); wav.unlink(missing_ok=True)

async def main():
    lines = {k: v for f in ("lines.json", "story-lines.json") for k, v in json.loads((ROOT / "src" / f).read_text(encoding="utf8")).items()}
    want = sys.argv[1:] or [k for k in lines if lines[k][1] and not (OUT / f"{k}.mp3").exists()]
    sem = asyncio.Semaphore(6)
    res = await asyncio.gather(*(one(sem, k, lines[k][0], lines[k][1]) for k in want), return_exceptions=True)
    failed = [k for k, r in zip(want, res) if isinstance(r, Exception)]
    if failed:
        sys.exit(f"failed, run again: {failed}")
    files = [OUT / f"{k}.mp3" for k in want]
    print(len(files), "lines,", sum(f.stat().st_size for f in files) // 1024, "KB")

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    asyncio.run(main())
