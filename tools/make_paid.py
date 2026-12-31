"""Riders' lines in Hindi library voices from ElevenLabs. Results are kept in tools/paid-voices so nothing is ever paid for twice.
Stops before BUDGET credits. Usage: python tools/make_paid.py [line_id ...]   Then run make_voices.py / make_songs.py for the same ids."""
import json, os, pathlib, sys, threading, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).resolve().parent.parent
def private(name):  # from the environment or .env.local, never from this file
    f = ROOT / ".env.local"; kept = dict(l.split("=", 1) for l in f.read_text(encoding="utf8").splitlines() if "=" in l and l[0] != "#") if f.exists() else {}
    return os.environ.get(name) or kept.get(name, "")
sys.path.insert(0, private("ELEVEN_TOOLS"))  # folder with eleven.py: API address and api_key()
import eleven
from shayari import SHAYARI
BUDGET = 509  # 509 credits were left on 2026-12-31
VOICE = {"NANI": "wSMP2ehaozb5I36yi8vg", "PHUPHA": "jM6aV56gV4wQDw6M4lGN", "BUNTY": "gkLJry8W6cTsCC8g6FVn", "PINKU": "jUHVOQ9cWEkbLtZVTomC", "DULHAN": "heug0qu61IEEc38moVr8", "DULHA": "7b9mYhmnp0y2qSH1FnBL"}
OUT = ROOT / "tools" / "paid-voices"; BOOK = OUT / "spent.json"
spent = json.loads(BOOK.read_text()) if BOOK.exists() else {"m_kahan": 5}
lines = json.loads((ROOT / "src" / "lines.json").read_text(encoding="utf8"))
jobs = [(k, v[0], v[1]) for k, v in lines.items() if v[0] in VOICE and v[1]]
for k, s in SHAYARI.items():
    if len(s) > 2 and s[2] in VOICE: jobs += [(k + "_a", s[2], s[0]), (k + "_b", s[2], s[1])]
jobs.sort(key=lambda j: list(VOICE).index(j[1]))
want = set(sys.argv[1:]); jobs = [j for j in jobs if (j[0] in want if want else not (OUT / f"{j[0]}.mp3").exists())]
lock, held = threading.Lock(), [0]

def one(job):
    key, who, text = job; guess = max(3, round(len(text) * 0.24))
    with lock:
        if sum(spent.values()) + held[0] + guess > BUDGET: return f"{key}: skipped, budget"
        held[0] += guess
    try:
        body = json.dumps({"text": text, "model_id": "eleven_v4", "language_code": "hi"}).encode()
        req = urllib.request.Request(f"{eleven.API}/v1/text-to-speech/{VOICE[who]}?output_format=mp3_44100_128", data=body, headers={"xi-api-key": eleven.api_key(), "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=60) as r: data, cost = r.read(), int(r.headers.get("character-cost") or guess)
        (OUT / f"{key}.mp3").write_bytes(data)
        with lock: spent[key] = spent.get(key, 0) + cost; BOOK.write_text(json.dumps(spent))
    except urllib.error.HTTPError as e: return f"{key}: {e.code} {e.read()[:160].decode(errors='replace')}"
    finally:
        with lock: held[0] -= guess

print(len(jobs), "lines,", sum(len(j[2]) for j in jobs), "characters")
bad = [r for r in ThreadPoolExecutor(3).map(one, jobs) if r]
print("\n".join(bad) or "all recorded"); print("credits used by this game:", sum(spent.values()))
