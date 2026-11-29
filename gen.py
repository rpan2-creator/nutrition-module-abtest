import json, os, time, numpy as np, soundfile as sf, lameenc, torch
import perth
if perth.PerthImplicitWatermarker is None: perth.PerthImplicitWatermarker = perth.DummyWatermarker
from chatterbox.tts import ChatterboxTTS
torch.set_num_threads(os.cpu_count())
m = ChatterboxTTS.from_pretrained(device='cpu')
REF = 'ref.wav' if os.path.exists('ref.wav') else None
if REF: m.prepare_conditionals(REF, exaggeration=0.4)
os.makedirs('out', exist_ok=True)
cfg = json.load(open('lines.json'))
prefix = cfg.get('prefix', '')
done = 0
SH=int(os.environ.get('SHARD','0')); NS=int(os.environ.get('NSHARD','1'))
for k, L in enumerate(cfg['lines']):
    if k % NS != SH: continue
    path = f"out/{prefix}{L['id']}.mp3"
    if os.path.exists(path): continue
    t = time.time()
    torch.manual_seed(L.get('seed', 7))
    w = m.generate(L['text'], exaggeration=L.get('ex', cfg.get('ex', .35)), cfg_weight=L.get('cfg', cfg.get('cfg', .45)), temperature=L.get('temp', .7))
    a = w.squeeze(0).numpy()
    # trim silence, normalise
    idx = np.where(np.abs(a) > 0.01)[0]
    if len(idx): a = a[max(0, idx[0]-1200): idx[-1]+2400]
    a = a / max(1e-6, np.abs(a).max()) * 0.89
    pcm = (a * 32767).astype(np.int16)
    e = lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(m.sr); e.set_channels(1); e.set_quality(2)
    open(path, 'wb').write(e.encode(pcm.tobytes()) + e.flush())
    done += 1
    print(L['id'], round(time.time()-t, 1), 's', flush=True)
print('generated', done)
