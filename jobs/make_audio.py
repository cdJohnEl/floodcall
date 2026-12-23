"""Speak every plan in data/voice_jobs.json. Run `npx tsx jobs/export_voice_jobs.ts` first.

Two open voice models, both fine on a normal computer (YarnGPT2 is slow, about 30 seconds of work per second of speech):
  mms     facebook/mms-tts-hau, -yor, -pcm, -eng  (CC BY-NC 4.0)  needs torch, transformers, soundfile
  yarn    saheedniyi/YarnGPT2               (Apache-2.0)    also needs torchaudio, outetts==0.2.3, uroman, inflect, the
          yarngpt repo (github.com/saheedniyi02/yarngpt) next to this file, and the WavTokenizer checkpoint and config
          named in the YarnGPT2 model card, saved as wt.ckpt and wt.yaml
ALWAYS listen to the result, to the end. In our tests a clip sometimes dropped a whole sentence. For the Igbo clip we
made three takes of each phrase and kept the one a speech recogniser (facebook/mms-1b-all) understood best."""
import json, re, subprocess, pathlib
import numpy as np, soundfile as sf, torch

torch.manual_seed(3)
sentences = lambda t: [x for x in re.split(r"(?<=[.!?])\s+", t.replace("FloodCall", "flood call")) if x]

PACE = {"hau": 1.1, "eng": 1.1}

def mms(text, lang):
    from transformers import AutoTokenizer, VitsModel
    tok, model = AutoTokenizer.from_pretrained(f"facebook/mms-tts-{lang}"), VitsModel.from_pretrained(f"facebook/mms-tts-{lang}").eval()
    rate, out = model.config.sampling_rate, []; model.speaking_rate = PACE.get(lang, .92)
    for s in sentences(text):
        with torch.no_grad(): out += [model(**tok(s, return_tensors="pt")).waveform[0].numpy(), np.zeros(int(rate * .35), dtype=np.float32)]
    return np.concatenate(out), rate

def yarn(text, lang, voice):
    from transformers import AutoModelForCausalLM
    from yarngpt.audiotokenizer import AudioTokenizerV2
    codec, model = AudioTokenizerV2("saheedniyi/YarnGPT2", "wt.ckpt", "wt.yaml"), AutoModelForCausalLM.from_pretrained("saheedniyi/YarnGPT2", dtype=torch.float32).eval()
    out = []
    for s in sentences(text):
        n = len(s.split())
        with torch.no_grad(): o = model.generate(input_ids=codec.tokenize_prompt(codec.create_prompt(s, lang, voice)), do_sample=True, temperature=.1, repetition_penalty=1.1, max_new_tokens=n * 55 + 90, pad_token_id=0)
        out += [codec.get_audio(codec.get_codes(o)).squeeze().numpy(), np.zeros(8400, dtype=np.float32)]
    return np.concatenate(out), 24000

pathlib.Path("public/audio").mkdir(parents=True, exist_ok=True); index = json.load(open("data/audio.json"))
for j in json.load(open("data/voice_jobs.json")):
    w, rate = mms(j["text"], j["voice"]) if j["lang"] == "mms" else yarn(j["text"], j["lang"], j["voice"])
    tmp, mp3 = f'/tmp/{j["out"]}.wav', f'public/audio/{j["out"]}.mp3'; sf.write(tmp, w, rate)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", "highpass=f=90,loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "96k", mp3], check=True)
    index[j["key"]] = {"src": f'/audio/{j["out"]}.mp3', "seconds": round(len(w) / rate, 1), "voice": "Meta MMS" if j["lang"] == "mms" else "YarnGPT2"}
    json.dump(index, open("data/audio.json", "w"), indent=1); print(j["key"], index[j["key"]]["seconds"], "s")
