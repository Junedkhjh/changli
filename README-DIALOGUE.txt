SWZ CHANGLI V1.2.2 — OFFLINE DIALOGUE PATCH
Extract all files into /storage/emulated/0/.android/srt/changli12/ and replace matching files.
KEEP assets/changli-native.glb and assets/clips.json. This is a source-only patch.
Requires the V1.2 model and existing assets. No new model download or API key.
Open http://127.0.0.1:8084/?v=122 with existing server running.
Supports English and common Roman Hindi/Hinglish question patterns. Each intent has its own authored response pool, matched gesture where available, and non-repeating selection when alternatives exist. Unknown questions ask for clarification instead of guessing. Dialogue is offline and finite, not generative AI; not every question has an answer. Affection-related inputs get respectful non-romantic responses, achievements get encouragement. No attachment score or raw conversation persistence. Voice remains optional device speech, not original game voice.
Run node dialogue-test.mjs for dialogue routing regression checks. Actual browser rendering is not tested by this script.
