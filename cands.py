import os, glob, random, numpy as np, soundfile as sf, subprocess, json, time, torch
import perth
if perth.PerthImplicitWatermarker is None: perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.tts import ChatterboxTTS
torch.set_num_threads(os.cpu_count())
root = (glob.glob('LibriTTS_R/test*') + glob.glob('*/test*'))[0]; print('root', root)
def f0(a, sr):
    a = a[: sr * 4]
    fr = 1024; vals = []
    for i in range(0, len(a) - fr, fr):
        x = a[i:i+fr]; x = x - x.mean()
        if np.sqrt((x**2).mean()) < 0.02: continue
        c = np.correlate(x, x, 'full')[fr-1:]
        lo, hi = sr // 400, sr // 70
        k = lo + np.argmax(c[lo:hi]); vals.append(sr / k)
    return np.median(vals) if vals else 0
spk = {}
for d in sorted(glob.glob(f'{root}/*')):
    wavs = sorted(glob.glob(f"{d}/*/*.wav"))
    good = []
    for w in wavs[:60]:
        info = sf.info(w)
        if 4 < info.duration < 11: good.append(w)
    if len(good) < 3: continue
    a, sr = sf.read(good[0])
    spk[os.path.basename(d)] = (f0(a, sr), good)
fem = sorted([k for k, v in spk.items() if 165 < v[0] < 240], key=lambda k: -len(spk[k][1]))[:4]
mal = sorted([k for k, v in spk.items() if 85 < v[0] < 140], key=lambda k: -len(spk[k][1]))[:3]
print('female', [(k, round(spk[k][0])) for k in fem]); print('male', [(k, round(spk[k][0])) for k in mal])
m = ChatterboxTTS.from_pretrained(device='cpu')
default = m.conds
os.makedirs('out', exist_ok=True)
line = "Hi, I'm Bo. Let's find out what's in your bowl. Which of these foods do you think gives you energy that lasts? Take a guess first."
def render(name):
    torch.manual_seed(5)
    w = m.generate(line, exaggeration=0.55, cfg_weight=0.35, temperature=0.75)
    a = w.squeeze(0).numpy(); sf.write('/tmp/x.wav', a, m.sr)
    subprocess.run(["ffmpeg","-loglevel","error","-y","-i","/tmp/x.wav","-af","highpass=f=70,loudnorm=I=-16:TP=-1.5","-ar","44100","-ac","1","-b:a","96k",f"out/cand-{name}.mp3"], check=True)
    print(name, flush=True)
m.conds = default; render('default')
for k in fem + mal:
    segs = []
    for w in spk[k][1][:3]:
        a, sr = sf.read(w); segs.append(a); segs.append(np.zeros(int(sr * 0.25)))
    ref = np.concatenate(segs); sf.write(f'/tmp/ref-{k}.wav', ref, sr)
    m.prepare_conditionals(f'/tmp/ref-{k}.wav', exaggeration=0.55)
    render(('f' if k in fem else 'm') + k)
    subprocess.run(["cp", f"/tmp/ref-{k}.wav", f"out/ref-{k}.wav"])
json.dump({k: spk[k][1][:3] for k in fem + mal}, open('out/cands.json', 'w'), indent=1)
