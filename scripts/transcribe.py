"""Whisper (large-v3-turbo) word timestamps. Expects 16 kHz mono WAVs in ./wav, writes ./transcripts."""
import whisper,glob,json,os,torch,time
torch.set_num_threads(4)
m=whisper.load_model('turbo'); t=time.time()
for f in sorted(glob.glob('wav/*.wav')):
    n=os.path.basename(f)[:-4]; a=whisper.load_audio(f)
    r=m.transcribe(a,language='ms',word_timestamps=True,condition_on_previous_text=False,fp16=False,temperature=0,sample_len=50)
    json.dump(r,open(f'transcripts/{n}.json','w'))
    print(f"{n} t={time.time()-t:.0f}",flush=True)
    for s in r['segments']: print(f"   ns={s['no_speech_prob']:.2f} lp={s['avg_logprob']:.2f} cr={s['compression_ratio']:.1f}",' '.join(f"{w['word'].strip()}[{w['start']:.2f}-{w['end']:.2f} p{w['probability']:.2f}]" for w in s['words'][:30]),flush=True)
