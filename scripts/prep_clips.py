"""Cut each shot in src/edl.json out of the raw footage: HDR (HLG) -> SDR, light grade,
speed change, 1080x1920 @ 30 fps, levelled natural sound.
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
    aac = next(l.split(",")[0] for l in probe(f,"a","index,codec_name") if ",aac" in l)
    v = "zscale=1080:1920:t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0:peak=5,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=saturation=0.9:gamma=1.06:contrast=1.04," if hdr \
        else "scale=1080:1920:flags=lanczos,format=yuv420p,eq=gamma=1.12:saturation=1.0,"
    # filmic split tone: cool shadows, warm highlights, soft vignette
    v += "colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.03,vignette=PI/6,"
    v += f"setpts=(PTS-STARTPTS)/{s['speed']},fps=30,tpad=stop_mode=clone:stop_duration=0.3"
    d = s["dur"]
    a = f"atempo={s['speed']},highpass=f=90,loudnorm=I=-20:TP=-3,aresample=48000,apad"
    subprocess.run(["ffmpeg","-v","error","-y","-threads","2","-ss",str(s["in"]),"-t",str(d*s["speed"]+0.1),"-i",f,
        "-map","0:v:0","-map",f"0:{aac}","-vf",v,"-af",a,"-t",str(round(d*30)/30),
        "-c:v","libx264","-preset","veryfast","-crf","14","-g","15","-pix_fmt","yuv420p",
        "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:a","aac","-b:a","192k","-ac","2",f"{out}/{s['id']}.mp4"],check=True)
    print(s["id"], flush=True)

shots = [s for s in json.load(open(f"{root}/src/edl.json")) if not only or s["id"] in only]
with ThreadPoolExecutor(3) as ex: list(ex.map(cut, shots))
