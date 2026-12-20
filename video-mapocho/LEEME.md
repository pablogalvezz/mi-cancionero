# Video: contaminación del río Mapocho (información al 20/12/2026)

Video vertical 1080 × 1920, 30 fps, unos 4 minutos. Hecho con Remotion.

- `tools/script.json`: el guion de voz en off. Cada fragmento es un subtítulo:
  `[texto hablado, texto en pantalla]`. El texto en pantalla solo se agrega cuando
  difiere del hablado, por ejemplo cuando las cifras van escritas con dígitos.
- `tools/gen_voice.py <modelo.onnx>`: genera la voz con Piper TTS y escribe
  `src/timeline.json`, con la duración de cada escena y los tiempos de cada subtítulo.
- `tools/gen_music.py`: genera la música instrumental y un ambiente de río muy tenue
  para la escena 1.
- `tools/mix.py`: deja la voz en −16 LUFS, la música unos 17 dB por debajo y el
  ambiente unos 26 dB por debajo. Escribe `build/mix.wav`; ese archivo se copia a
  `public/mix.wav`.
- `src/S1.tsx` … `src/S8.tsx`: las ocho escenas.

```bash
pip install piper-tts soundfile scipy pyloudnorm
python3 tools/gen_voice.py ruta/es_MX-claude-high.onnx
python3 tools/gen_music.py && python3 tools/mix.py && cp build/mix.wav public/
npm i && npx remotion render Mapocho out/mapocho.mp4
```

Para cambiar la voz por una grabación real o por otro motor TTS, reemplaza
`build/voice_raw.wav` y ajusta `src/timeline.json`.
