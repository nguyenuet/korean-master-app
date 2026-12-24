"""Sends jobs.json and make.py to one Kaggle CPU session, waits, brings the recordings home.
    python scripts/voices/kaggle.py <folder for the results> [limit] [part/parts, e.g. 0/2] [recheck | listen]
"recheck" runs recheck.py on what km-voices-<part + 1> made, "listen" runs listen.py on all of it.
A last word "gpu" asks for a T4 instead: another queue, 30 hours a week (python -m kaggle quota).
Uses the shared slot counter of C:/vd-b/studio, so it never takes a machine from another agent."""
import json, os, re, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, r"C:\vd-b\studio\tools")
import kaggle_slots as slots

to, limit = os.path.abspath(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "0"
part, parts = map(int, (sys.argv[3] if len(sys.argv) > 3 else "0/1").split("/"))
recheck, listen, gpu = (w in sys.argv for w in ("recheck", "listen", "gpu"))
script = "recheck.py" if recheck else "listen.py" if listen else "make.py"
slug = "km-voices" + ("-recheck" if recheck else "-listen" if listen else "") + ("-try" if limit != "0" else f"-{part + 1}") + ("-gpu" if gpu else "")

def k(*a, check=True):
    r = subprocess.run([sys.executable, "-m", "kaggle", *a], capture_output=True, text=True, encoding="utf8", errors="replace", env={**os.environ, "PYTHONUTF8": "1"})
    if check and r.returncode: sys.exit(f"kaggle {a[0]} {a[1]}: {(r.stdout + r.stderr)[-600:]}")
    return r.stdout + r.stderr

user = next(l.split(":")[1].strip() for l in k("config", "view").splitlines() if "username" in l)
if "running" in k("kernels", "status", f"{user}/{slug}", check=False).lower(): sys.exit(f"{slug} is already running")
tmp = tempfile.mkdtemp(); data, code = os.path.join(tmp, "data"), os.path.join(tmp, "code"); os.mkdir(data); os.mkdir(code)
shutil.copy(os.path.join(HERE, "jobs.json"), data)
LIST = os.path.join(HERE, "flagged.json"); listed = recheck and os.path.exists(LIST)
if listed: shutil.copy(LIST, data)
json.dump({"title": "km-voices-data", "id": f"{user}/km-voices-data", "licenses": [{"name": "other"}]}, open(os.path.join(data, "dataset-metadata.json"), "w"))
if part == 0 and (listed or not recheck) and not listen:  # the other parts read the same list, start them once part 0 has been pushed
    if "km-voices-data" in k("datasets", "list", "--mine", "-s", "km-voices-data"): k("datasets", "version", "-p", data, "-m", "jobs")
    else: k("datasets", "create", "-p", data)
    for _ in range(30):
        time.sleep(10)
        if "ready" in k("datasets", "status", f"{user}/km-voices-data", check=False).lower(): break
src = open(os.path.join(HERE, script), encoding="utf8").read()
if listen:  # the sound comparison lives in recheck.py
    both = open(os.path.join(HERE, "recheck.py"), encoding="utf8").read()
    src = src.replace("#SOUND", both[both.index("# --- Comparing"): both.index('if os.environ.get("SELFTEST")')] + "#")
open(os.path.join(code, script), "w", encoding="utf8").write(src.replace("LIMIT, PART, PARTS = 0, 0, 1", f"LIMIT, PART, PARTS = {limit}, {part}, {parts}"))
json.dump({"id": f"{user}/{slug}", "title": slug, "code_file": script, "language": "python", "kernel_type": "script", "is_private": "true", "enable_gpu": str(gpu).lower(),
           "enable_internet": "true", "dataset_sources": [f"{user}/km-voices-data"], "competition_sources": [], "kernel_sources": [f"{user}/km-voices-{part + 1}"] if recheck and not listed else [f"{user}/km-voices-1", f"{user}/km-voices-2"] if listen or listed else []}, open(os.path.join(code, "kernel-metadata.json"), "w"))
while True:
    # GPU machines are not among the CPU slots, only the pause after a 429 counts for both
    if time.time() > slots._load().get("hold_until", 0) if gpu else slots.may_push():
        out = k("kernels", "push", "-p", code, *(["--accelerator", "NvidiaTeslaT4"] if gpu else []), check=False); slots.pushed(out)
        print(out.strip()[-300:], flush=True)
        if "successfully pushed" in out: break
        if "429" not in out and "maximum" not in out.lower(): sys.exit(1)
    time.sleep(60)
shutil.rmtree(tmp, ignore_errors=True)
start = time.time()
while True:
    time.sleep(45 if limit != "0" else 240)
    st = k("kernels", "status", f"{user}/{slug}", check=False).lower()
    if any(w in st for w in ("complete", "error", "cancel")): break
print(f"{st.strip()[-120:]} after {(time.time() - start) / 60:.0f} min", flush=True)
os.makedirs(to, exist_ok=True); k("kernels", "output", f"{user}/{slug}", "-p", to, "-o")
print("\n".join(sorted(os.listdir(to))))
