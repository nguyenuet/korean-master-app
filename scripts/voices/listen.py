"""Every recording heard once by a large Whisper on a Colab GPU; about an hour for 10,000.

    python C:/vd-b/studio/tools/colab_job.py km-listen scripts/voices/listen.py --gpu T4 --up <folder> --get /content/out --to <folder for the results>
<folder> holds jobs.json, recheck.py and the voices-*.zip of make.py. Lines already in a report-*.json there are left out.
Out: suspects.json, the lines that sound wrong, in the form recheck.py reads.
"""
import glob, json, os, re, subprocess, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor

subprocess.run([sys.executable, "-m", "pip", "install", "-q", "faster-whisper"], check=True)
import numpy as np
from faster_whisper import WhisperModel

find = lambda p: sorted(set(glob.glob(f"/content/**/{p}", recursive=True)))
code = {"__name__": "sound"}; os.environ["SHARD"] = "0"
exec(open(find("recheck.py")[0], encoding="utf8").read().split('if os.environ.get("SELFTEST")')[0], code)
error, OUT, MP3 = code["error"], "/content/out", "/content/mp3"
os.makedirs(OUT, exist_ok=True); os.makedirs(MP3, exist_ok=True)
for z in find("voices-*.zip"): zipfile.ZipFile(z).extractall(MP3)
known = {r["file"] for f in find("report-*.json") for r in json.load(open(f, encoding="utf8"))}
jobs = [j for j in json.load(open(find("jobs.json")[0], encoding="utf8")) if j["file"] not in known and os.path.exists(f"{MP3}/{j['file']}.mp3")]
print(len(jobs), "to hear", flush=True)
whisper = WhisperModel("large-v3-turbo", device="cuda", compute_type="float16", num_workers=2)

def hear(job):
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{MP3}/{job['file']}.mp3", "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], capture_output=True, check=True).stdout
    pad = np.zeros(8000, np.float32)
    seg, _ = whisper.transcribe(np.concatenate([pad, np.frombuffer(pcm, np.float32), pad]), language="ko", beam_size=5, temperature=0.0, without_timestamps=True, condition_on_previous_text=False)
    heard = "".join(s.text for s in seg).strip()
    return job, heard, error("".join(p["say"] for p in job["parts"]), heard)

suspects, t0 = [], time.time()
def write(): json.dump(suspects, open(f"{OUT}/suspects.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
with ThreadPoolExecutor(3) as pool:
    for k, (job, heard, err) in enumerate(pool.map(hear, jobs), 1):
        if err > 0.04: suspects.append({"file": job["file"], "text": job["text"], "heard": heard, "err": round(err, 2), "voice": job["parts"][0]["voice"]})
        if k in (20, 200) or k % 1000 == 0: write(); print(f"{k}/{len(jobs)} in {time.time() - t0:.0f}s, suspicious {len(suspects)}", flush=True)
write(); print("DONE", len(jobs), "suspicious", len(suspects), flush=True)
