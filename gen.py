import json, os, time, subprocess, numpy as np, soundfile as sf, torch
import perth
if perth.PerthImplicitWatermarker is None: perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.tts import ChatterboxTTS
torch.set_num_threads(os.cpu_count())
m = ChatterboxTTS.from_pretrained(device='cpu')
cfg0 = json.load(open('lines.json'))
REF = cfg0.get('ref') or ('ref.wav' if os.path.exists('ref.wav') else None)
DEFAULT_GEN = m.conds.gen if m.conds is not None else None
CLONE = None
if REF:
    m.prepare_conditionals(REF, exaggeration=cfg0.get('ex', 0.35))
    CLONE = m.conds.gen
def use(mode):
    # 'tone': the learner's own rhythm and intonation (T3 prompt from the reference),
    # rendered with the clear built-in voice acoustics (S3Gen prompt). 'clone': both from the reference.
    if REF and DEFAULT_GEN is not None:
        m.conds.gen = DEFAULT_GEN if mode == 'tone' else CLONE
os.makedirs('out', exist_ok=True)
cfg = json.load(open('lines.json'))
prefix = cfg.get('prefix', '')
EQ = "highpass=f=85,equalizer=f=250:t=q:w=1.2:g=-3,equalizer=f=3200:t=q:w=1.4:g=4,highshelf=f=7000:g=3,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,alimiter=limit=0.9,loudnorm=I=-16:TP=-1.5:LRA=7"
SH=int(os.environ.get('SHARD','0')); NS=int(os.environ.get('NSHARD','1'))
for k, L in enumerate(cfg['lines']):
    if k % NS != SH: continue
    path = f"out/{prefix}{L['id']}.mp3"
    if os.path.exists(path): continue
    t = time.time()
    use(L.get('mode', cfg.get('mode', 'clone')))
    torch.manual_seed(L.get('seed', 11))
    w = m.generate(L['text'], exaggeration=L.get('ex', cfg.get('ex', .35)), cfg_weight=L.get('cfg', cfg.get('cfg', .5)), temperature=L.get('temp', cfg.get('temp', .6)))
    a = w.squeeze(0).numpy()
    idx = np.where(np.abs(a) > 0.012)[0]
    if len(idx): a = a[max(0, idx[0]-1500): idx[-1]+3000]
    sf.write('/tmp/x.wav', a, m.sr)
    mode = L.get('mode', cfg.get('mode', 'clone'))
    chain = "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9" if cfg.get('post') == 'light' else EQ if mode == 'clone' else "highpass=f=80,equalizer=f=250:t=q:w=1.2:g=-1.5,equalizer=f=3000:t=q:w=1.4:g=1.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.5,alimiter=limit=0.9,loudnorm=I=-16:TP=-1.5:LRA=7"
    if L.get('post', cfg.get('post')) == 'rnn': chain = "arnndn=m=rnn.rnnn:mix=0.6," + EQ
    subprocess.run(["ffmpeg","-loglevel","error","-y","-i","/tmp/x.wav","-af",chain,"-ar","44100","-ac","1","-b:a","96k",path], check=True)
    print(L['id'], round(time.time()-t, 1), 's', flush=True)
