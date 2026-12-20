# Genera la voz en off por escena y la línea de tiempo de subtítulos.
import json, sys, os, numpy as np, warnings
warnings.filterwarnings("ignore")
from piper_tts import PiperVoice, SynthesisConfig
import soundfile as sf

MODEL = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LS = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
FPS = 30
voice = PiperVoice.load(MODEL)
SR = voice.config.sample_rate
cfg = SynthesisConfig(length_scale=LS, noise_scale=0.6, noise_w_scale=0.75)

def synth(text):
    parts = [c.audio_float_array for c in voice.synthesize(text, syn_config=cfg)]
    a = np.concatenate(parts).astype(np.float32)
    # recorta silencio en extremos
    env = np.abs(a) > 0.01
    idx = np.nonzero(env)[0]
    return a[max(0, idx[0]-200): idx[-1]+800]

def snap(a, t, win=0.35):
    # mueve el corte al tramo más silencioso cercano
    hop = int(0.01*SR); w = int(0.04*SR)
    best, bt = 1e9, t
    for c in np.arange(t-win, t+win, 0.01):
        s = int(c*SR)
        if s-w < 0 or s+w > len(a): continue
        e = float(np.mean(a[s-w:s+w]**2))
        if e < best: best, bt = e, c
    return bt

script = json.load(open(os.path.join(ROOT, "tools/script.json")))
LEAD = {"s1": 2.0}; TAIL = {"s8": 4.0}
GAP = 0.55
out = {"fps": FPS, "scenes": []}
os.makedirs(os.path.join(ROOT, "build"), exist_ok=True)
full = []
t0 = 0.0
for sc in script:
    lead = LEAD.get(sc["id"], 0.7); tail = TAIL.get(sc["id"], 1.0)
    buf = [np.zeros(int(lead*SR), np.float32)]; t = lead; cues = []
    for sent in sc["sentences"]:
        spoken = [c[0] for c in sent]; shown = [c[1] if len(c) > 1 else c[0] for c in sent]
        a = synth(" ".join(spoken)); dur = len(a)/SR
        if len(spoken) > 1:
            lens = [len(synth(s))/SR for s in spoken]; tot = sum(lens)
            bounds = [0.0]; acc = 0
            for L in lens[:-1]:
                acc += L; bounds.append(snap(a, acc/tot*dur))
            bounds.append(dur)
        else:
            bounds = [0.0, dur]
        for i, txt in enumerate(shown):
            cues.append({"text": txt, "start": round(t+bounds[i], 3), "end": round(t+bounds[i+1], 3)})
        buf.append(a); t += dur
        extra = 0.15 if any(m in spoken[-1] for m in ["noviembre.", "diciembre."]) else 0
        g = GAP + extra
        buf.append(np.zeros(int(g*SR), np.float32)); t += g
    t += tail - GAP; buf.append(np.zeros(int((tail-GAP)*SR), np.float32))
    audio = np.concatenate(buf)
    frames = int(np.ceil(len(audio)/SR*FPS)); audio = np.pad(audio, (0, int(frames/FPS*SR)-len(audio)))
    full.append(audio)
    out["scenes"].append({"id": sc["id"], "startFrame": int(round(t0*FPS)), "durationInFrames": frames,
                          "cues": [{"text": c["text"], "from": int(round(c["start"]*FPS)), "to": int(round(c["end"]*FPS))} for c in cues]})
    t0 += frames/FPS
sf.write(os.path.join(ROOT, "build/voice_raw.wav"), np.concatenate(full), SR)
out["totalFrames"] = int(sum(s["durationInFrames"] for s in out["scenes"]))
json.dump(out, open(os.path.join(ROOT, "src/timeline.json"), "w"), ensure_ascii=False, indent=1)
words = sum(len(c[0].split()) for s in script for se in s["sentences"] for c in se)
print("total s", out["totalFrames"]/FPS, "wpm overall", words/(out["totalFrames"]/FPS/60))
for s in out["scenes"]: print(s["id"], s["durationInFrames"]/FPS)
