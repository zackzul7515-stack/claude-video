"""Menu clips with nothing added: no text, grading, zoom or sound. Only cut and slowed down.
usage: build_clean_menu.py RAW_DIR OUT_HDR.mp4 OUT_SDR.mp4
OUT_HDR keeps the iPhone's own HLG colours; OUT_SDR is a plain conversion for screens/apps without HDR."""
import json,subprocess as sp,sys
raw,hdr,sdr=sys.argv[1:4]; FPS=30; SPEED=.5
inp,flt,n=[],[],0
for s in json.load(open('edit/kejar.json'))['segments']:
    if s['id']!='menu' and not (s['id'][0]=='d' and s['id'][1:].isdigit()): continue
    end=round(s['dur']*FPS)
    for i,b in enumerate(s['broll']):
        a=round(b['at']*FPS); e=round(s['broll'][i+1]['at']*FPS) if i+1<len(s['broll']) else end; k=e-a
        inp+=['-ss',f"{b['in']:.3f}",'-t',f'{k/FPS*SPEED+.3:.3f}','-i',f"{raw}/{b['src']}"]
        flt.append(f"[{n}:v]setpts=(PTS-STARTPTS)/{SPEED},fps={FPS},tpad=stop=-1:stop_mode=clone,trim=end_frame={k},setpts=PTS-STARTPTS[v{n}]"); n+=1
cat=';'.join(flt)+';'+''.join(f'[v{i}]' for i in range(n))+f'concat=n={n}:v=1[c]'
sil=['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']
def run(tail,enc,out): sp.run(['ffmpeg','-v','error','-y',*inp,*sil,'-filter_complex',cat+';[c]'+tail+'[o]','-map','[o]','-map',f'{n}:a','-shortest',*enc,'-c:a','aac','-b:a','64k','-movflags','+faststart',out],check=True)
tag=lambda p,t,m:['-color_primaries',p,'-color_trc',t,'-colorspace',m,'-color_range','tv']
run('format=yuv420p10le',['-c:v','libx265','-preset','fast','-crf','18','-tag:v','hvc1','-x265-params','log-level=error:colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc:range=limited',*tag('bt2020','arib-std-b67','bt2020nc')],hdr)
run('zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:param=0.4:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p',['-c:v','libx264','-preset','medium','-crf','17',*tag('bt709','bt709','bt709')],sdr)
