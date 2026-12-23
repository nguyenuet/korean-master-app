"""Every recording that make.py did not doubt, heard again on a Kaggle CPU.

    python scripts/voices/kaggle.py <folder for the results> 0 0/1 listen
First a fast Korean recogniser (wav2vec2, writes down sounds, does not guess missing words) hears everything,
then a large Whisper hears what did not match, the worst first. Wrong for both = suspicious.
Out: suspects-<shard>.json, the lines that sound wrong; unheard-<shard>.json, what the time did not allow
"""
import glob, json, os, re, subprocess, sys, time, zipfile

SHARDS, SHARD, HOURS, OUT = 4, os.environ.get("SHARD"), 10.5, "/kaggle/working"
LIMIT, PART, PARTS = 0, 0, 1  # set by kaggle.py
CTC, MODEL = "kresnik/wav2vec2-large-xlsr-korean", "large-v3-turbo"

if SHARD is None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "faster-whisper", "transformers"], check=True)
    fetch = f"from transformers import Wav2Vec2ForCTC as M, Wav2Vec2Processor as P; P.from_pretrained('{CTC}'); M.from_pretrained('{CTC}'); from faster_whisper import WhisperModel; WhisperModel('{MODEL}', device='cpu', compute_type='int8')"
    subprocess.run([sys.executable, "-c", fetch], check=True)
    # Whisper wants CUDA 12, Kaggle's own libraries are CUDA 13: a separate folder keeps both working
    if os.path.exists("/dev/nvidia0"):
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--no-deps", "--target", "/tmp/cu12", "nvidia-cublas-cu12", "nvidia-cudnn-cu12==9.*", "nvidia-cuda-runtime-cu12"], check=True)
        os.environ["LD_LIBRARY_PATH"] = ":".join(glob.glob("/tmp/cu12/nvidia/*/lib") + [os.environ.get("LD_LIBRARY_PATH", "")])
    src = f"{OUT}/listen.py"
    if os.path.abspath(__file__) != src: open(src, "w", encoding="utf8").write(open(__file__, encoding="utf8").read())
    env = lambda i: {**os.environ, "SHARD": str(i), "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1"}
    codes = [p.wait() for p in [subprocess.Popen([sys.executable, src], env=env(i)) for i in range(SHARDS)]]
    sys.exit(max(codes))
SHARD = int(SHARD)

#SOUND  (kaggle.py puts the sound comparison of recheck.py here)

def log(*a):
    line = time.strftime("%H:%M:%S ") + f"[{SHARD}] " + " ".join(map(str, a))
    with open(f"{OUT}/listen-log-{SHARD}.txt", "a", encoding="utf8") as f: f.write(line + "\n")
    print(line, flush=True)

import ctranslate2, numpy as np
from faster_whisper import WhisperModel
GPU = ctranslate2.get_cuda_device_count() > 0  # fast enough to let the large Whisper hear everything
if not GPU:
    import torch
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
    torch.set_num_threads(1)
    processor, ctc = Wav2Vec2Processor.from_pretrained(CTC), Wav2Vec2ForCTC.from_pretrained(CTC).eval()
MP3 = f"/tmp/mp3-{SHARD}"; os.makedirs(MP3, exist_ok=True)

def large_whisper():
    """on the graphics card when there is one that works, else on one core"""
    try:
        import ctranslate2
        cards = ctranslate2.get_cuda_device_count()
        if cards:
            w = WhisperModel(MODEL, device="cuda", device_index=SHARD % cards, compute_type="float16")
            w.detect_language(np.zeros(16000, np.float32)); log("Whisper on card", SHARD % cards, "of", cards); return w
    except Exception as e: log("no GPU:", str(e)[:200])
    return WhisperModel(MODEL, device="cpu", compute_type="int8", cpu_threads=1)

find = lambda p: sorted(glob.glob(f"/kaggle/input/**/{p}", recursive=True))
known = {r["file"] for f in find("report-*.json") for r in json.load(open(f, encoding="utf8"))}
where = {n[:-4]: z for z in find("voices-[01][0-9]-*.zip") for n in zipfile.ZipFile(z).namelist()}
jobs = [j for j in json.load(open(find("jobs.json")[0], encoding="utf8")) if j["file"] not in known and j["file"] in where]
if LIMIT: jobs = jobs[:: max(1, len(jobs) // LIMIT)][:LIMIT]
jobs = jobs[SHARD::SHARDS]
zips = {z: zipfile.ZipFile(z) for z in set(where.values())}
log(f"{len(jobs)} to hear, {len(known)} already doubted, {len(where)} recordings")

def load(job):
    file = zips[where[job["file"]]].extract(f"{job['file']}.mp3", MP3)
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", file, "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], capture_output=True, check=True).stdout
    pad = np.zeros(8000, np.float32)
    return np.concatenate([pad, np.frombuffer(pcm, np.float32), pad])

said = lambda job: "".join(p["say"] for p in job["parts"])
def dump(name, rows): json.dump(rows, open(f"{OUT}/{name}-{SHARD}.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)

t0, doubts = time.time(), [(0, "", j) for j in jobs] if GPU else []
for k, job in enumerate([] if GPU else jobs, 1):
    with torch.inference_mode():
        x = processor(load(job), sampling_rate=16000, return_tensors="pt").input_values
        heard = processor.batch_decode(ctc(x).logits.argmax(-1))[0]
    err, size = error(said(job), heard), max(1, len(sound(said(job))))
    if err > 0.15 or err * size >= 1.5: doubts.append((err, heard, job))
    if k in (20, 200) or k % 500 == 0: log(f"fast: {k}/{len(jobs)} in {time.time() - t0:.0f}s, not matching {len(doubts)}")
doubts.sort(key=lambda d: -d[0])
ctc = None
whisper = large_whisper()
suspects, unheard, t1 = [], [], time.time()
for k, (err, heard, job) in enumerate(doubts, 1):
    row = {"file": job["file"], "text": job["text"], "voice": job["parts"][0]["voice"], "fast": heard, "fastErr": round(err, 2)}
    if time.time() - t0 > HOURS * 3600: unheard.append(row); continue
    seg, _ = whisper.transcribe(load(job), language="ko", beam_size=5, temperature=0.0, without_timestamps=True, condition_on_previous_text=False)
    second = "".join(s.text for s in seg).strip(); e = error(said(job), second)
    if e > 0.04: suspects.append({**row, "heard": second, "err": round(e, 2)})
    if k in (5, 20) or k % 100 == 0: dump("suspects", suspects); log(f"large: {k}/{len(doubts)} in {time.time() - t1:.0f}s, suspicious {len(suspects)}")
dump("suspects", suspects); dump("unheard", unheard)
log(f"DONE suspicious {len(suspects)}, no time for {len(unheard)}, {time.time() - t0:.0f}s")
