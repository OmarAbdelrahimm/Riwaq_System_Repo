# Local Arabic ASR (Hans)

`bash scripts/hans_asr/setup.sh` downloads the pinned npm package chunks and
reassembles Whisper small int8, verifies its SHA-256 against the package-supplied
checksum, and installs faster-whisper into `/tmp/hans-asr`. This is a consistency
check, not independent authentication of the model publisher. Network to npm and
PyPI is required. Model and dependencies are temporary, not committed.

```bash
PYTHONPATH=/tmp/hans-asr/python python3 scripts/hans_asr/transcribe.py \
 --model /tmp/hans-asr/model --audio 'google_drive/هانز_.mp3' \
 --out work/hans_premium/whisper_small_words_UNVERIFIED.json
```

Optional `--vad` runs another pass using VAD. Both passes use the same model,
so agreement is not independent corroboration. Inference reads the source audio
without modifying it; ASR word times and text are estimates, not human verified.
See `work/hans_premium/ASR_COMPARISON_AR.md`. faster-whisper source is at
https://github.com/SYSTRAN/faster-whisper ; the model publisher says the model
is OpenAI Whisper small, converted for CTranslate2 and MIT licensed. Check the
license files in the npm packages and upstream before redistribution. A separate
GitHub-release model download was blocked by this environment's network policy;
no TLS or proxy restrictions were bypassed.
