#!/usr/bin/env python3
"""Local ASR. This creates estimates, not a human-verified transcript or timing."""
import argparse, json, hashlib, os
from faster_whisper import WhisperModel
p=argparse.ArgumentParser();p.add_argument('--model',required=True);p.add_argument('--audio',required=True);p.add_argument('--out',required=True);p.add_argument('--beam',type=int,default=5);p.add_argument('--vad',action='store_true');a=p.parse_args()
with open(a.audio,'rb') as f: original=hashlib.file_digest(f,'sha256').hexdigest()
print('Audio SHA-256',original,flush=True)
model=WhisperModel(a.model,device='cpu',compute_type='int8',cpu_threads=2,num_workers=1,local_files_only=True)
segments,info=model.transcribe(a.audio,language='ar',beam_size=a.beam,word_timestamps=True,condition_on_previous_text=False, vad_filter=a.vad)
out={'status':'AUTOMATIC_NOT_HUMAN_VERIFIED','model':'OpenAI Whisper small CTranslate2 int8','model_sha256':'ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73','audio_sha256':original,'settings':{'language':'ar','beam_size':a.beam,'word_timestamps':True,'condition_on_previous_text':False,'vad_filter':a.vad},'duration':info.duration,'segments':[]}
for s in segments:
 d={'start':s.start,'end':s.end,'text':s.text,'avg_logprob':s.avg_logprob,'no_speech_prob':s.no_speech_prob,'words':[{'start':w.start,'end':w.end,'word':w.word,'probability':w.probability} for w in (s.words or [])]};out['segments'].append(d);print(f'{s.start:6.2f}-{s.end:6.2f} {s.text}',flush=True)
os.makedirs(os.path.dirname(a.out) or '.',exist_ok=True)
with open(a.out,'w',encoding='utf-8') as f:json.dump(out,f,ensure_ascii=False,indent=2)
print('Saved',a.out,flush=True)
