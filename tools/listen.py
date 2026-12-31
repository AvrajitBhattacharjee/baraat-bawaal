"""Has the local model write down what it hears in each voice file, without being told the script."""
import base64, json, subprocess, sys, urllib.request, imageio_ffmpeg
def hear(path, seed=0, extra=()):
    wav = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", *extra, "-i", path, "-af", "adelay=300,apad=pad_dur=1", "-ar", "16000", "-ac", "1", "-f", "wav", "-"], capture_output=True).stdout
    body = {"temperature": 0 if not seed else 0.4, "seed": seed, "max_tokens": 120, "chat_template_kwargs": {"enable_thinking": False}, "messages": [{"role": "user", "content": [
        {"type": "input_audio", "input_audio": {"data": base64.b64encode(wav).decode(), "format": "wav"}},
        {"type": "text", "text": "Transcribe the following speech segment in Hindi, in Devanagari. Only output the transcription, with no newlines."}]}]}
    r = urllib.request.Request("http://127.0.0.1:8099/v1/chat/completions", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=90).read())["choices"][0]["message"]["content"].strip()
if __name__ == "__main__":
    for p in sys.argv[1:]: print(p.split("/")[-2] + "/" + p.split("/")[-1], "|", hear(p))
