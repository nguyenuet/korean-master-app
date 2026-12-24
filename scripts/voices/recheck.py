"""Second look at the lines the small Whisper of make.py heard differently: a large Whisper listens again,
and a line that really is wrong is recorded anew, up to TRIES times, keeping the best one.

    python scripts/voices/kaggle.py <folder for the results> 0 <part/parts> recheck
Reads voices-*.zip and report-*.json from the output of km-voices-<part + 1>;
with a flagged.json (file names) next to jobs.json it hears those lines instead, shared among the parts.
Out: voices-fix-<shard>.zip (only recordings that replace the old ones), recheck-<shard>.json (every line, old and new)
"""
import glob, json, os, re, subprocess, sys, time, unicodedata, zipfile

SHARDS, SHARD, TRIES, HOURS = 4, os.environ.get("SHARD"), 5, 10.5
OTHERS = 3  # then up to this many other voices of the same gender: a wrong voice beats a missing word
LIMIT, PART, PARTS = 0, 0, 1  # set by kaggle.py
MODEL, OUT = "large-v3-turbo", "/kaggle/working"

if SHARD is None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "supertonic", "faster-whisper"], check=True)
    fetch = f"from supertonic import TTS; TTS(model='supertonic-2'); from faster_whisper import WhisperModel; WhisperModel('{MODEL}', device='cpu', compute_type='int8')"
    subprocess.run([sys.executable, "-c", fetch], check=True)
    # Whisper wants CUDA 12, Kaggle's own libraries are CUDA 13: a separate folder keeps both working
    if os.path.exists("/dev/nvidia0"):
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--no-deps", "--target", "/tmp/cu12", "nvidia-cublas-cu12", "nvidia-cudnn-cu12==9.*", "nvidia-cuda-runtime-cu12"], check=True)
        os.environ["LD_LIBRARY_PATH"] = ":".join(glob.glob("/tmp/cu12/nvidia/*/lib") + [os.environ.get("LD_LIBRARY_PATH", "")])
    src = f"{OUT}/recheck.py"
    if os.path.abspath(__file__) != src: open(src, "w", encoding="utf8").write(open(__file__, encoding="utf8").read())
    env = lambda i: {**os.environ, "SHARD": str(i), "OMP_NUM_THREADS": "1", "SUPERTONIC_INTRA_OP_THREADS": "1", "SUPERTONIC_INTER_OP_THREADS": "1"}
    codes = [p.wait() for p in [subprocess.Popen([sys.executable, src], env=env(i)) for i in range(SHARDS)]]
    sys.exit(max(codes))
SHARD = int(SHARD)
LISTED = glob.glob("/kaggle/input/**/flagged.json", recursive=True)  # a list of names to hear instead of the reports
TAG = f"{PART + 5 if LISTED else PART}{SHARD}"

# --- Comparing by sound: spelling differences that are read the same must not count ---
LEAD, TAIL = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", ["", *"ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"]
VOWEL = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"
SAME_VOWEL = {"ㅐ": "ㅔ", "ㅒ": "ㅖ", "ㅙ": "ㅞ", "ㅚ": "ㅞ"}
PAIR = {"ㄳ": "ㄱㅅ", "ㄵ": "ㄴㅈ", "ㄶ": "ㄴ", "ㄺ": "ㄹㄱ", "ㄻ": "ㄹㅁ", "ㄼ": "ㄹㅂ", "ㄽ": "ㄹㅅ", "ㄾ": "ㄹㅌ", "ㄿ": "ㄹㅍ", "ㅀ": "ㄹ", "ㅄ": "ㅂㅅ"}
CLOSED = {**dict.fromkeys("ㄲㅋㄳㄺ", "ㄱ"), **dict.fromkeys("ㅅㅆㅈㅊㅌㅎ", "ㄷ"), **dict.fromkeys("ㅍㅄㄿ", "ㅂ"), "ㄵ": "ㄴ", "ㄶ": "ㄴ", "ㄻ": "ㅁ", "ㄼ": "ㄹ", "ㄽ": "ㄹ", "ㄾ": "ㄹ", "ㅀ": "ㄹ"}
NASAL = {"ㄱ": "ㅇ", "ㄷ": "ㄴ", "ㅂ": "ㅁ"}
TENSE = {"ㄱ": "ㄲ", "ㄷ": "ㄸ", "ㅂ": "ㅃ", "ㅅ": "ㅆ", "ㅈ": "ㅉ"}
ASPIRE = {"ㄱ": "ㅋ", "ㄷ": "ㅌ", "ㅂ": "ㅍ", "ㅈ": "ㅊ"}

def sound(text):
    s = []
    for c in re.sub(r"[^가-힣]", "", text):
        n = ord(c) - 0xAC00
        s.append([LEAD[n // 588], VOWEL[n % 588 // 28], TAIL[n % 28]])
    for a, b in zip(s, s[1:]):
        t, l = a[2], b[0]
        if not t: continue
        if l == "ㅇ":
            if t == "ㅇ": continue
            if t in "ㅎㄶㅀ": a[2], b[0] = "", {"ㅎ": "ㅇ", "ㄶ": "ㄴ", "ㅀ": "ㄹ"}[t]
            elif t in PAIR: a[2], b[0] = PAIR[t][0], PAIR[t][-1]
            else: a[2], b[0] = "", t
            if b[1] == "ㅣ" and b[0] in "ㄷㅌ": b[0] = {"ㄷ": "ㅈ", "ㅌ": "ㅊ"}[b[0]]
            continue
        if t in "ㅎㄶㅀ" and l in ASPIRE: a[2], b[0] = {"ㅎ": "", "ㄶ": "ㄴ", "ㅀ": "ㄹ"}[t], ASPIRE[l]; continue
        t = CLOSED.get(t, t)
        if l == "ㅎ" and t in ASPIRE: a[2], b[0] = "", ASPIRE[t]; continue
        if l in "ㄴㅁ" and t in NASAL: t = NASAL[t]
        elif l == "ㄹ" and t in NASAL: t, b[0] = NASAL[t], "ㄴ"
        elif l == "ㄹ" and t in "ㅁㅇ": b[0] = "ㄴ"
        elif {t, l} == {"ㄴ", "ㄹ"}: t = b[0] = "ㄹ"
        elif t in "ㄱㄷㅂ" and l in TENSE: b[0] = TENSE[l]
        a[2] = t
    out = []
    for x in s:
        if x[1] == "ㅖ" and x[0] not in "ㅇㄹ": x[1] = "ㅔ"
        if x[1] == "ㅢ" and x[0] != "ㅇ": x[1] = "ㅣ"
    for l, v, t in s: out += [l if l != "ㅇ" else "", SAME_VOWEL.get(v, v), CLOSED.get(t, t)]
    return [x for x in out if x]

def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1): prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]

SINO, ONES, TENS = " 일이삼사오육칠팔구", ["", *"한 두 세 네 다섯 여섯 일곱 여덟 아홉".split()], ["", *"열 스물 서른 마흔 쉰 예순 일흔 여든 아흔".split()]
def sino(n):
    if n == 0: return "영"
    if n >= 10000: return ("" if n // 10000 == 1 else sino(n // 10000)) + "만" + (sino(n % 10000) if n % 10000 else "")
    return "".join(("" if d == "1" and u else SINO[int(d)]) + u for d, u in zip(f"{n:04d}", ["천", "백", "십", ""]) if d != "0")
def native(n): return sino(n) if not 0 < n < 100 else "스무" if n == 20 else TENS[n // 10] + ONES[n % 10]

def error(want, heard):
    heard = re.sub(r"(?<=\d),(?=\d)", "", heard)
    heard = heard.replace("%", "퍼센트")
    w = sound(want)
    options = [re.sub(r"\d+", lambda m: read(int(m[0])), heard) for read in (sino, native)]
    # "3시 30분" needs one of each
    options.append(re.sub(r"(\d+)(\s*(?:시(?!간)|시간|살|명|개|번|마리|잔|병|장|권|대|켤레|벌)|)", lambda m: (native if m[2] else sino)(int(m[1])) + m[2], heard))
    return min(distance(w, sound(o)) for o in options) / max(1, len(w))

if os.environ.get("SELFTEST"): sys.exit()

def log(*a):
    line = time.strftime("%H:%M:%S ") + f"[{TAG}] " + " ".join(map(str, a))
    with open(f"{OUT}/recheck-log-{TAG}.txt", "a", encoding="utf8") as f: f.write(line + "\n")
    print(line, flush=True)

import numpy as np
from faster_whisper import WhisperModel
from supertonic import TTS
tts = TTS(model="supertonic-2")
RATE, styles = tts.sample_rate, {g + str(i): tts.get_voice_style(voice_name=g + str(i)) for g in "FM" for i in range(1, 6)}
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
whisper = large_whisper()
MP3 = f"/tmp/mp3-{SHARD}"; os.makedirs(MP3, exist_ok=True)

def hear(file):
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", file, "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], capture_output=True, check=True).stdout
    pad = np.zeros(8000, np.float32)
    seg, _ = whisper.transcribe(np.concatenate([pad, np.frombuffer(pcm, np.float32), pad]), language="ko", beam_size=5, temperature=0.0, without_timestamps=True, condition_on_previous_text=False)
    return "".join(s.text for s in seg).strip()

def trim(w):
    loud = np.flatnonzero(np.abs(w) > 0.012 * max(1e-6, np.abs(w).max()))
    if not len(loud): return w
    pad = int(0.06 * RATE)
    return w[max(0, loud[0] - pad): loud[-1] + pad]

def record(job, seed, file, other=0):
    np.random.seed(seed); out = []
    for i, p in enumerate(job["parts"]):
        say = p["say"] if p["say"][-1] in ".?!" else p["say"] + "."
        # Later tries take more care: more steps, a little slower
        wav, _ = tts.synthesize(say, voice_style=styles[p["voice"] if not other else p["voice"][0] + str((int(p["voice"][1]) - 1 + other) % 5 + 1)], lang="ko", speed=1.0 if seed % 10 < 3 else 0.92, total_steps=10 if seed % 10 < 2 else 16)
        if i: out.append(np.zeros(int(0.35 * RATE), np.float32))
        out.append(trim(np.asarray(wav, np.float32).reshape(-1)))
    wav = np.concatenate(out); peak = np.abs(wav).max()
    pcm = (np.clip(wav / peak * 0.89 if peak else wav, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "56k", file], input=pcm, check=True)

find = lambda p: sorted(glob.glob(f"/kaggle/input/**/{p}", recursive=True))
jobs = {j["file"]: j for j in json.load(open(find("jobs.json")[0], encoding="utf8"))}
ALL = "[01]" if LISTED else PART
flagged = json.load(open(LISTED[0]))[PART::PARTS] if LISTED else [r["file"] for f in find(f"report-{PART}[0-9].json") for r in json.load(open(f, encoding="utf8"))]
if LIMIT: flagged = flagged[:: max(1, len(flagged) // LIMIT)][:LIMIT]
flagged = flagged[SHARD::SHARDS]
where = {n[:-4]: z for z in find(f"voices-{ALL}[0-9]-*.zip") for n in zipfile.ZipFile(z).namelist()}
# Kaggle may have unpacked the zips
loose = {os.path.basename(p)[:-4]: p for p in find("*.mp3")}
log(f"{len(flagged)} to hear again, {len(where)} zipped, {len(loose)} loose")

results, replaced, t0 = [], [], time.time()
def write():
    json.dump(results, open(f"{OUT}/recheck-{TAG}.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
    with zipfile.ZipFile(f"{OUT}/voices-fix-{TAG}.zip", "w", zipfile.ZIP_STORED) as z:
        for name in replaced: z.write(f"{MP3}/{name}.mp3", f"{name}.mp3")

for k, name in enumerate(flagged):
    if time.time() - t0 > HOURS * 3600: log("out of time at", k); break
    job, best = jobs[name], f"{MP3}/{name}.mp3"
    want = "".join(p["say"] for p in job["parts"])
    old = loose[name] if name in loose else zipfile.ZipFile(where[name]).extract(f"{name}.mp3", f"/tmp/old-{SHARD}")
    heard = hear(old); err = first = error(want, heard); first_heard, tries, kept = heard, 0, 0
    while err > 0.04 and tries < TRIES + OTHERS:
        tries += 1; new = f"{MP3}/try.mp3"
        record(job, k * 10 + (tries - 1) % TRIES + 1000, new, max(0, tries - TRIES))
        h = hear(new); e = error(want, h)
        if e < err - (0.1 if tries > TRIES else 0): err, heard, kept = e, h, tries; os.replace(new, best)
    if err < first: replaced.append(name)
    results.append({"file": name, "text": job["text"], "voice": job["parts"][0]["voice"], "was": round(first, 2), "wasHeard": first_heard, "now": round(err, 2), "heard": heard, "tries": tries, "kept": kept})
    if k in (3, 15) or k % 50 == 49:
        write(); log(f"{k + 1}/{len(flagged)} in {time.time() - t0:.0f}s, wrong at first {sum(r['was'] > 0.04 for r in results)}, still {sum(r['now'] > 0.04 for r in results)}")
write()
log(f"DONE {len(results)}, replaced {len(replaced)}, still wrong {sum(r['now'] > 0.04 for r in results)}, {time.time() - t0:.0f}s")
