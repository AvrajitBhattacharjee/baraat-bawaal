"""Listens to every line and compares with the script. Results are kept in heard.json, so a stopped run goes on where it was."""
import json, pathlib, re, sys, time, difflib
sys.path[:0] = [str(pathlib.Path(__file__).parent), "tools"]
from listen import hear
from shayari import SHAYARI
L = {k: v for f in ("src/lines.json", "src/story-lines.json") for k, v in json.loads(pathlib.Path(f).read_text(encoding="utf8")).items()}; B = pathlib.Path(".voicecache/heard.json"); H = json.loads(B.read_text(encoding="utf8")) if B.exists() else {}
def norm(t):
    t = re.sub(r"(वाह[ ।!,]*)+$", "", t.strip()); return re.sub(r"[^\u0900-\u0963a-z0-9]", "", t.lower().replace("\u0901", "\u0902").replace("\u093c", "").replace("\u0902", ""))
def script(k):
    v = L[k]
    if v[1]: return v[1]
    if k in SHAYARI: return SHAYARI[k][0] + " " + SHAYARI[k][1]
    return {"n_song1": "मैं हवा में हूँ बिना टिकट के नीचे गड्ढा है अब दुआ करो रे", "n_song2": "पंख नहीं हैं फिर भी उड़ा हूँ ब्रेक कहाँ है भूल गया हूँ"}.get(k, "")
t0 = time.time(); todo = sorted((k for k in L if k not in H and script(k)), key=lambda k: k.removeprefix('u_')[:1] != 'q')  # story lines first
for k in todo:
    if time.time() - t0 > 100: break
    try: h = hear(f"public/voices/{k}.mp3")
    except Exception as e: print("could not hear", k, e); continue
    H[k] = [round(difflib.SequenceMatcher(None, norm(script(k)), norm(h)).ratio(), 2), h]
B.write_text(json.dumps(H, ensure_ascii=False), encoding="utf8"); print(len(H), "done of", len(L), "| no script:", [k for k in L if not script(k)])
if "show" in sys.argv:
    for k, (q, h) in sorted(H.items(), key=lambda x: x[1][0])[:int(sys.argv[-1])]: print(q, k, L[k][0], "\n   script:", script(k), "\n   heard: ", h)
