# Música instrumental discreta (pad + notas suaves) y ambiente de río muy tenue para la escena 1.
import numpy as np, soundfile as sf, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(ROOT, "src/timeline.json")))
SR = 48000; T = tl["totalFrames"]/tl["fps"] + 1.0
N = int(T*SR); t = np.arange(N)/SR
rng = np.random.default_rng(7)
def hz(m): return 440*2**((m-69)/12)
# progresión: Dm(add9) - Bbmaj7 - Fmaj(add9) - C/E ; 8 s por acorde
chords = [[50,57,62,64,65],[46,53,57,62,65],[41,53,57,60,67],[40,52,55,60,64]]
CH = 8.0
pad = np.zeros(N)
for i in range(int(T/CH)+2):
    st = i*CH - 1.5; notes = chords[i % 4]
    s0 = max(0, int(st*SR)); s1 = min(N, int((st+CH+3.0)*SR))
    if s0 >= s1: continue
    tt = t[s0:s1] - st; L = CH+3.0
    env = np.clip(tt/2.5, 0, 1) * np.clip((L-tt)/2.5, 0, 1)
    env = env**1.5
    for m in notes:
        f = hz(m)
        for det, g in [(-0.12,0.5),(0.0,1.0),(0.13,0.5)]:
            ph = rng.uniform(0, 2*np.pi)
            pad[s0:s1] += g*env*(np.sin(2*np.pi*(f+det)*tt+ph) + 0.18*np.sin(2*np.pi*2*(f+det)*tt+ph))
# notas tipo piano suave, escasas
mel = [74,72,69,72, 70,69,65,67, 69,67,64,65, 67,64,62,64]
pno = np.zeros(N)
for k in range(int(T/2.0)):
    if k % 4 == 3 or rng.random() < 0.25: continue
    st = k*2.0 + 0.5; s0 = int(st*SR); L = int(3.5*SR)
    if s0+L > N: break
    tt = np.arange(L)/SR; f = hz(mel[k % 16])
    env = (1-np.exp(-tt*60))*np.exp(-tt*1.4)
    pno[s0:s0+L] += env*(np.sin(2*np.pi*f*tt) + 0.3*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*3) + 0.1*np.sin(2*np.pi*3*f*tt)*np.exp(-tt*5))
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    # filtro de un polo vectorizado por bloques no trivial; se usa scipy si existe
    return x
try:
    from scipy.signal import butter, sosfilt
    pad = sosfilt(butter(2, 1800, 'low', fs=SR, output='sos'), pad)
    pno = sosfilt(butter(2, 3000, 'low', fs=SR, output='sos'), pno)
except ImportError:
    pass
mus = pad/np.max(np.abs(pad))*0.5 + pno/np.max(np.abs(pno))*0.28
# fade global
fi = np.clip(t/3.0, 0, 1); fo = np.clip((T-t)/5.0, 0, 1)
mus *= fi*fo
# estéreo leve
L = mus + 0.05*np.roll(pno, 900)/np.max(np.abs(pno)); R = mus + 0.05*np.roll(pno, -700)/np.max(np.abs(pno))
st = np.stack([L, R], 1)
sf.write(os.path.join(ROOT, "build/music.wav"), (st/np.max(np.abs(st))*0.8).astype(np.float32), SR)
# ambiente de río: ruido filtrado, solo escena 1 (y entrada escena 2), muy tenue
s1 = tl["scenes"][0]; end = (s1["durationInFrames"]+tl["scenes"][1]["durationInFrames"]*0.3)/tl["fps"]
n = rng.normal(size=(N, 2))
try:
    n = sosfilt(butter(2, [250, 2500], 'band', fs=SR, output='sos'), n, axis=0)
except Exception: pass
mod = 1 + 0.25*np.sin(2*np.pi*0.13*t) + 0.15*np.sin(2*np.pi*0.37*t+1)
env = np.clip(t/2.0, 0, 1)*np.clip((end-t)/4.0, 0, 1)
amb = n*(mod*env)[:, None]
sf.write(os.path.join(ROOT, "build/river.wav"), (amb/np.max(np.abs(amb))*0.8).astype(np.float32), SR)
print("ok", T)
