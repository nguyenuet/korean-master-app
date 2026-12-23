"""Makes the recordings of jobs.json with Supertonic 2 and checks them by ear (Whisper).

On Kaggle (CPU, four at a time): python scripts/voices/kaggle.py [limit]
Here: SUPERTONIC_DIR=<model folder> python make.py <jobs.json> <out folder> [limit]
Out: voices-<shard>-<n>.zip (mp3 files), report-<shard>.json (lines Whisper hears differently), log-<shard>.txt
"""
import glob, json, os, re, subprocess, sys, time, unicodedata, zipfile
from concurrent.futures import ThreadPoolExecutor

KAGGLE = os.path.exists("/kaggle/working")
SHARDS, SHARD = 4, os.environ.get("SHARD")
LIMIT, PART, PARTS = 0, 0, 1  # set by kaggle.py
HOURS = 10.5  # stop before Kaggle's 12 h; list.mjs lists what is left

if KAGGLE and SHARD is None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "supertonic", "faster-whisper"], check=True)
    fetch = "from supertonic import TTS; TTS(model='supertonic-2'); from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"
    subprocess.run([sys.executable, "-c", fetch], check=True)
    src = "/kaggle/working/make.py"
    if os.path.abspath(__file__) != src: open(src, "w", encoding="utf8").write(open(__file__, encoding="utf8").read())
    env = lambda i: {**os.environ, "SHARD": str(i), "OMP_NUM_THREADS": "1", "SUPERTONIC_INTRA_OP_THREADS": "1", "SUPERTONIC_INTER_OP_THREADS": "1"}
    codes = [p.wait() for p in [subprocess.Popen([sys.executable, src], env=env(i)) for i in range(SHARDS)]]
    sys.exit(max(codes))

SHARD = int(SHARD or 0)
if KAGGLE:
    JOBS, OUT, MP3 = glob.glob("/kaggle/input/**/jobs.json", recursive=True)[0], "/kaggle/working", "/tmp/mp3"
else:
    JOBS, OUT, MP3 = sys.argv[1], sys.argv[2], sys.argv[2] + "/mp3"
    LIMIT, SHARDS = int(sys.argv[3]) if len(sys.argv) > 3 else 0, 1
os.makedirs(OUT, exist_ok=True); os.makedirs(MP3, exist_ok=True)

def log(*a):
    line = time.strftime("%H:%M:%S ") + f"[{SHARD}] " + " ".join(map(str, a))
    with open(f"{OUT}/log-{SHARD}.txt", "a", encoding="utf8") as f: f.write(line + "\n")
    print(line, flush=True)

import numpy as np
from supertonic import TTS
tts = TTS(model="supertonic-2", **({} if KAGGLE else {"model_dir": os.environ["SUPERTONIC_DIR"]}))
styles = {v: tts.get_voice_style(voice_name=v) for v in [g + str(i) for g in "FM" for i in range(1, 6)]}
RATE = tts.sample_rate
whisper = None
if KAGGLE:
    from faster_whisper import WhisperModel
    whisper = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=1)

def trim(w):
    """No silence around the words, 60 ms left on both sides"""
    loud = np.flatnonzero(np.abs(w) > 0.012 * max(1e-6, np.abs(w).max()))
    if not len(loud): return w
    pad = int(0.06 * RATE)
    return w[max(0, loud[0] - pad): loud[-1] + pad]

def speak(job):
    out = []
    for i, p in enumerate(job["parts"]):
        say = p["say"] if p["say"][-1] in ".?!" else p["say"] + "."
        wav, _ = tts.synthesize(say, voice_style=styles[p["voice"]], lang="ko", speed=1.0)
        if i: out.append(np.zeros(int(0.35 * RATE), np.float32))
        out.append(trim(np.asarray(wav, np.float32).reshape(-1)))
    return np.concatenate(out)

letters = lambda s: unicodedata.normalize("NFD", re.sub(r"[^가-힣]", "", s))
def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]

def hear(wav):
    n = int(len(wav) * 16000 / RATE)
    a = np.interp(np.linspace(0, len(wav) - 1, n), np.arange(len(wav)), wav).astype(np.float32)
    seg, _ = whisper.transcribe(np.concatenate([np.zeros(4800, np.float32), a, np.zeros(4800, np.float32)]), language="ko", beam_size=1, without_timestamps=True, condition_on_previous_text=False)
    return "".join(s.text for s in seg).strip()

def save(job, wav):
    peak = np.abs(wav).max()
    pcm = (np.clip(wav / peak * 0.89 if peak else wav, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "56k", f"{MP3}/{job['file']}.mp3"], input=pcm, check=True)

jobs = json.load(open(JOBS, encoding="utf8"))
if LIMIT: jobs = jobs[:: max(1, len(jobs) // LIMIT)][:LIMIT]
jobs = jobs[PART::PARTS][SHARD::SHARDS]
SHARD = f"{PART}{SHARD}"
log(f"{len(jobs)} recordings, rate={RATE}, cores={os.cpu_count()}")
report, audio, packed, t0 = [], 0.0, [], time.time()

def pack():
    global packed
    if not packed: return
    for f in writes: f.result()
    writes.clear()
    n = len([f for f in os.listdir(OUT) if f.startswith(f"voices-{SHARD}-")])
    with zipfile.ZipFile(f"{OUT}/voices-{SHARD}-{n}.zip", "w", zipfile.ZIP_STORED) as z:
        for name in packed: z.write(f"{MP3}/{name}.mp3", f"{name}.mp3")
    json.dump(report, open(f"{OUT}/report-{SHARD}.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
    packed = []

pool, writes = ThreadPoolExecutor(4), []
for k, job in enumerate(jobs):
    if time.time() - t0 > HOURS * 3600: log("out of time at", k); break
    want = letters("".join(p["say"] for p in job["parts"]))
    best = None
    for attempt in range(2 if whisper else 1):
        np.random.seed(k * 10 + attempt)
        wav = speak(job)
        heard = hear(wav) if whisper else ""
        err = distance(want, letters(heard)) / max(1, len(want)) if whisper else 0
        if best is None or err < best[0]: best = (err, wav, heard)
        if err <= 0.25: break  # the small Whisper mishears a little by itself
    err, wav, heard = best
    if err > 0.12: report.append({"file": job["file"], "text": job["text"], "heard": heard, "err": round(err, 2), "voice": job["parts"][0]["voice"]})
    writes.append(pool.submit(save, job, wav)); packed.append(job["file"]); audio += len(wav) / RATE
    if len(packed) == 500: pack()
    if k in (10, 50) or k % 250 == 249: log(f"{k + 1}/{len(jobs)}  {audio:.0f}s audio in {time.time() - t0:.0f}s  suspicious {len(report)}")
pack()
log(f"DONE {len(jobs)} recordings, {audio / 3600:.2f} h audio, {time.time() - t0:.0f}s, suspicious {len(report)}")
