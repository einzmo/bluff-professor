# Change log

## Premium transformation build

- Preserved the original custom Three.js professor, lecture-hall scene, procedural animation, and audio engine.
- Added distinct professor performances for waiting, disappointment, laughter, sarcasm, and the final verdict; added an impatient idle beat during unanswered claims.
- Improved stage lighting, dark-academia palette, typography, claim-card treatment, dialogue bubble, buttons, result screen, and responsive mobile spacing.
- Added an intelligible speech layer that prefers British English voices where available, with an independent professor-voice toggle and the original procedural voice fallback.
- Added a voice-provider adapter seam so a server-backed neural TTS provider can be integrated without changing gameplay code. No neural provider or API key is configured.
- Split professor voice, music, and sound effects into independent controls.
- Added a real 60-second countdown, animated time bar, final-ten-second warning, and timeout result handling.
- Added deterministic UTC daily editions, category- and difficulty-balanced claim selection, eight non-repeating editions in the initial 80-claim pool, versioned future pool expansion, and reproducible challenge links.
- Added pre-launch preview handling so the official first edition does not get consumed before 12 December 2026 UTC.
- Expanded the fact bank from 40 to 80 unique claims, with source references, category labels, and difficulty values on all 80.
- Added claim source links to the answer explanation.
- Added a branded PNG result card, native file sharing where supported, download fallback, and copyable challenge links.
- Improved swipe cancellation handling so a cancelled pointer gesture cannot accidentally submit an answer.
- Updated the optional fact-generation script to validate verdict types, keep HTTPS sources, write category/difficulty metadata, and use the current configurable model default.
- Added README, voice-provider integration notes, claim-source audit, and automated daily-schedule test.


## Neural voice integration

- Added a secure Node.js same-origin backend for ElevenLabs text-to-speech.
- Added a custom professor voice-design workflow that generates three candidate previews and can create the selected voice in the user's ElevenLabs account.
- Added timestamped audio playback and character-alignment-driven professor mouth animation.
- Kept browser speech and the original procedural voice as automatic fallbacks.
- Added environment-based secret configuration, hidden-file protections, request-size validation and per-IP voice request throttling.
- Added setup and deployment instructions. Live neural generation still requires the user's ElevenLabs API key and a selected voice ID.

## 1.1.0 — Browser-local neural professor voice

- Replaced the ElevenLabs API/backend integration with Kokoro-82M through `kokoro-js`.
- Added British male preset selection, defaulting to `bm_george`.
- Added WebGPU-first inference with WebAssembly fallback.
- Added audio-envelope-driven mouth movement using the actual generated audio.
- Kept browser speech as a graceful fallback if neural inference cannot initialise.
- Removed the ElevenLabs server, API-key setup, and paid-plan voice-design script.
- Kept the game deployable as static assets on the existing Cloudflare Worker.


## Neural voice model-loading fix

- Corrected the Hugging Face model ID to `onnx-community/Kokoro-82M-ONNX`, matching the upstream Kokoro.js usage example.
- Applied consistently to the game and voice studio to prevent repeated missing-file requests for the previous model path.


## Neural voice reliability and performance

- Added a same-origin Cloudflare Worker model relay for the public Kokoro model, with restricted paths, range support, and explicit CORS response headers.
- Added page descriptions and SVG/ICO favicons.
- Reduced 3D rendering cost on mobile through lower pixel ratio, lower shadow resolution, and a 30 FPS render cap; desktop rendering is capped at 45 FPS.
- Paused the animation loop while the page is hidden and avoided redundant camera projection updates.
- Kept Kokoro and its ONNX dependencies lazy-loaded until the neural voice is first requested.


## Proxy URL correction
- Fixed the browser-side Kokoro asset rewrite to change the request origin to the deployed Cloudflare Worker as well as prefixing `/hf`.
- Previously only the pathname changed, leaving the hostname as `huggingface.co`; the browser therefore requested `huggingface.co/hf/...` and bypassed the Worker.
- Added a regression test covering both the game and voice studio fetch wrappers.

### WebGPU adapter preflight
- Check `navigator.gpu.requestAdapter()` before attempting WebGPU.
- If Chrome exposes WebGPU but cannot provide a GPU adapter, select Kokoro's documented WebAssembly backend directly instead of starting a doomed GPU session.
- Keep a WASM fallback if GPU model initialisation fails after a usable adapter is detected.
- Apply the same backend selection in the voice studio and game.


## Voice asset path compatibility
- Fixed Kokoro's legacy `Kokoro-82M-v1.0-ONNX/voices/*.bin` requests: browser fetch interception now routes them through the same-origin Worker and maps them to the verified `Kokoro-82M-ONNX` repository.
- Added matching normalization inside the Worker and a regression test for `bm_george.bin`.


## Natural neural voice and real lip sync

- Neural speech is now generated sentence by sentence, so the first sentence plays while the next is still being synthesised.
- Text is made speakable before synthesis (km, %, e.g., emoji and similar), and every sentence is faded in and out to avoid clicks.
- Added a warm voice chain: low shelf, presence lift, softened highs, compressor and a hint of room reverb.
- The browser voice speaks while the model downloads in the background, then the professor switches to the neural voice. Data-saver mode keeps the browser voice and skips the download. The 🗣️ button pulses while the model is warming up.
- Lip sync is now driven by the generated audio. Each sentence is analysed once into a mouth-shape track (jaw opening and rounded/wide width from the vowel formants, teeth for s/sh/f, closed lips for silence), and the mouth reads that track in time with playback, leading the sound by 35 ms.
- The browser voice and the procedural mumble also drive vowel-aware shapes (ah, ee, oo, closed lips for m/b/p), resynchronised on word-boundary events where the browser provides them.
- Mouth movement uses its own fast smoothing, separate from body animation, and the mouth width changes the 3D mouth shape.
- Added automated lip-sync tests (vowel ordering, jaw opening, silence, text tracks).


## Model download fallback

- If the same-origin `/hf/` relay is missing (static-only hosting such as GitHub Pages) or errors, the game and voice studio now fetch the Kokoro files from Hugging Face directly instead of failing with "Could not locate file".
- Added a regression test for the fallback.


## Pre-generated neural voice (reliable)

- The professor's voice is now recorded ahead of time with Kokoro (British male, bm_george) and served as small MP3 files in `voice/` (173 clips, about 4.5 MB). Nothing is downloaded from Hugging Face, no GPU is needed, and it works on any host.
- Every claim and every professor line has a clip. Text with no clip falls back to the browser voice.
- Lip sync reads the clip audio (jaw opening and rounded/wide vowel shapes), with pauses between sentences closing the lips.
- The live in-browser Kokoro engine is still in the code but is no longer the default.
- To add or change claims or lines, run `python tools/generate_voice.py --model-dir <kokoro-en-v0_19 folder>` (see the header of that file) and commit `voice/`. A test fails if a claim or line has no clip.


## Voice, bubble and reaction sync

- Text and reactions now begin exactly when the voice becomes audible, so sound, mouth, bubble and pose stay together.
- While the professor reads the claim aloud, the bubble shows "…" and the prompt appears only after the claim has been read.
- Browsers lock audio until the first tap, so the title screen asks you to tap anywhere to wake the professor and then plays the real greeting. Tapping a button first skips the greeting.
- After the first tap, all clip files are quietly fetched in the background so lines start instantly (skipped in data-saver mode).
- The extra streak and losing-run remarks are now part of the recorded lines, so they use the neural voice too (179 clips).

## Humour overhaul
- Professor line bank grew from 98 to about 357 lines, all recorded in the neural voice (438 clips).
- New situations: first right or wrong, streaks of 2 to 9, half-time banter (winning vs losing), last-claim banter, and category quips (technology, birds, space, body and more) that tag onto answer reactions.
- Running gags: Gerald the tortoise, the faculty WiFi, chalk, the incident of 1998, and student-life jokes.

## Voice timing fix
- Background clip download is now one clip at a time, starts later and pauses while a line loads or plays, so it no longer slows the current line.
- Reaction lines and the topic quip for each claim are chosen when the claim appears and prefetched, so they start instantly after a swipe.
- The bubble and reaction no longer start from a 1.8 second timer while the professor is still reading the claim; the timer is now a 7 second last resort, and a failed voice triggers them directly.

## One-tap entry, head-to-head challenges, streaks, link previews
- No more "tap to wake": the enter button is the tap that unlocks sound, and the professor speaks from the first claim.
- Challenge links carry your score and answers (`#challenge=N&s=7&g=...`). Your friend sees your score on the title screen and a head-to-head result at the end.
- Daily streak counter (consecutive days played) on the title and result screens.
- Practice rounds now avoid claims you have already seen.
- Open Graph and Twitter tags plus a 1200x630 `og.png` preview for WhatsApp, Facebook and X.

## Malawi campus humour
- 61 new professor lines: campus life (group assignments, class reps, exam timetables, rumours, results portal), premed and medical-school jokes, and light Chichewa phrases (Zikomo, Chabwino, Muli bwanji, Mwachita bwino and more).
- They appear as short extra remarks after his reaction to an answer, about one time in five.

## Graphics and animation pass
- Gerald the tortoise now lives on the lectern: textured shell, blinking, head bob. He nods on right answers, hops on big streaks, and hides in his shell on wrong answers.
- Live chalkboard: ticks and crosses are chalked up for every answer, with empty circles for claims still to come.
- Drifting light shafts across the lecture hall.
- Green and red screen-edge flash and a floating +1 or cross on every answer.

## More polish
- Chalk dust puffs off the board each time an answer is chalked up.
- Result screen lighting: a golden spotlight and a graduation cap on Gerald for 8 or more; a cold blue light and Gerald hiding for 3 or fewer.
- Last 10 seconds: a pulsing red vignette around the screen.

## Look and feel
- Soft contact shadows under the lectern, Gerald and the professor, so everything sits in the room instead of floating.
- Warm flickering glow halos around the desk lamp and the hall lights, plus a gentle screen vignette.
- Sparks on every streak of 3 or more.
- Scores of 1 or 2 now get their own professor lines instead of the zero line.

## Daily outfits and installable app
- The professor changes his bow tie and jacket every day, with a party hat, top hat or lapel flower on some days, so each daily lecture looks a little different.
- Chalk scratch sound whenever an answer is chalked on the board.
- Installable and offline: web app manifest, icons and a service worker. After the first visit the game and voice clips are cached on the phone, saving mobile data and working without a connection.

## Unlimited lectures and a quieter title screen
- Attend as many lectures as you like. After today's daily the title screen offers "Attend another lecture" and a separate "Today's lecture result" button, instead of locking you onto the result screen.
- Extra lectures are drawn at random from claims you have not seen yet. The daily lecture stays the same for everyone so scores and challenge links can be compared.
- The professor's greeting is no longer shown on the title screen. His first words appear when you enter.
- "Hall" is now "theater" everywhere: the button reads "Enter the lecture theater".

## Clock pause and tidy-up
- The lecture clock now holds still while the professor reads a claim or comments on an answer, and shows "PAUSED · HE IS TALKING". It only runs while it is your turn.
- Removed the "Audition the professor's voice" link from the title and result screens (the voice lab page is still in the repo).

## Better shuffling
- Extra lectures: claims you have never met come first, then the ones you met longest ago, with no hard reset. Each lecture is drawn with a secure random number generator and spread across categories (at most 2 per category) with 4 to 6 legit and the rest nonsense. The daily claims you play count as seen too.
- Simulation: 200 players with 7 lectures each had no repeated claim, two different players' first lectures shared about 1.5 of 10 claims (what pure chance gives from 70), and no two players opened with the same three claims.
- The daily lecture is still shared (needed for challenges and scores) but is a shuffled, balanced cut of the whole bank: all 80 claims appear once before any repeats, and each new cycle is re-cut so the daily sets are different.

## A more characterful professor
- New look: a grey, side-parted swept hairstyle with a couple of rebellious locks, bushier arched eyebrows, bigger eyes, a proper shirt collar, lapels and a pocket square. The bow tie stays.
- Signature gestures: he points at you and leans toward the screen when he challenges you, pushes his glasses up, checks his watch, drums his fingers on the lectern, folds his arms and judges you while the clock runs.
- Dramatic reactions: on some wrong answers he stares flatly, shakes his head slowly, then laughs or sighs.

## Bigger claim bank
- Claims grew from 80 to 165 (85 new, across body, space, geography, history, science, food, language, technology, culture and animals, with Malawi and Africa facts). Each has a source link and a recorded professor line.
- Daily lectures from day 3 (14 December) use a new pool version: the first new day serves only new claims, and earlier days are unchanged.
- Extra lectures now run 15 full lectures before any claim repeats. The "claims already seen" memory is also backed up in a cookie, in case a browser clears local storage.
