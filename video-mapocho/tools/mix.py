# Mezcla: voz a -16 LUFS, música ~17 dB por debajo, ambiente de río ~26 dB por debajo.
import numpy as np, soundfile as sf, pyloudnorm as pyln, os, subprocess
B = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "build")
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/voice_raw.wav","-af",
  "aresample=48000,highpass=f=70,equalizer=f=220:t=q:w=1:g=2,equalizer=f=6500:t=q:w=1.5:g=-2.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120",
  "-ac","2",f"{B}/voice_proc.wav"], check=True)
SR = 48000; m = pyln.Meter(SR)
def load(n): a, sr = sf.read(f"{B}/{n}"); assert sr == SR; return a
def norm(a, target): return a * 10**((target - m.integrated_loudness(a))/20)
v = norm(load("voice_proc.wav"), -16); mu = norm(load("music.wav"), -33); r = norm(load("river.wav"), -42)
n = len(v); mu = mu[:n]; r = r[:n]
mix = v + mu + r
pk = np.max(np.abs(mix)); print("peak", pk, "lufs", m.integrated_loudness(mix))
if pk > 0.9: mix *= 0.9/pk
sf.write(f"{B}/mix.wav", mix.astype(np.float32), SR)
