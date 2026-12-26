"""Cut each shot in src/edl.json out of the raw footage: HDR (HLG) -> SDR, light grade,
speed change, 1080x1920 @ 30 fps, no sound. Each clip gets
extra frames at both ends for the transitions in src/transitions.json.
Usage: python3 scripts/prep_clips.py <raw_dir> [shot ids...]"""
import json, subprocess, sys, glob, os
from concurrent.futures import ThreadPoolExecutor
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
raw, only = sys.argv[1], sys.argv[2:]
out = f"{root}/public/clips"; os.makedirs(out, exist_ok=True)

def probe(f, sel, ent):
    return subprocess.check_output(["ffprobe","-v","error","-select_streams",sel,"-show_entries",f"stream={ent}","-of","csv=p=0",f],text=True).split("\n")

def cut(s):
    f = glob.glob(f"{raw}/{s['src']}.*")[0]
    hdr = "arib-std-b67" in probe(f,"v:0","color_transfer")[0]
    n = round(s["dur"]*30) + s["pre"] + s["post"]
    start = max(0, s["in"] - s["pre"]/30*s["speed"])
    length = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
    start = max(0, min(start, length - n/30*s["speed"] - 0.05))
    v = "zscale=1080:1920:t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0:peak=5,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=saturation=0.9:gamma=1.06:contrast=1.04," if hdr \
        else "scale=1080:1920:flags=lanczos,format=yuv420p,eq=gamma=1.12:saturation=1.0,"
    # filmic split tone: cool shadows, warm highlights, soft vignette
    v += "colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.03,vignette=PI/6,"
    v += f"setpts=(PTS-STARTPTS)/{s['speed']},fps=30,tpad=stop_mode=clone:stop_duration=0.5"
    subprocess.run(["ffmpeg","-v","error","-y","-threads","2","-ss",f"{start:.3f}","-t",f"{n/30*s['speed']+0.1:.3f}","-i",f,
        "-map","0:v:0","-an","-vf",v,"-frames:v",str(n),
        "-c:v","libx264","-preset","veryfast","-crf","14","-g","15","-pix_fmt","yuv420p",
        "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",f"{out}/{s['id']}.mp4"],check=True)
    print(s["id"], flush=True)

edl, T = json.load(open(f"{root}/src/edl.json")), json.load(open(f"{root}/src/transitions.json"))
for i, s in enumerate(edl):
    s["pre"], s["post"] = T[s["tr"]]//2, T[edl[i+1]["tr"]]//2 if i+1 < len(edl) else 0
shots = [s for s in edl if not only or s["id"] in only]
with ThreadPoolExecutor(4) as ex: list(ex.map(cut, shots))
