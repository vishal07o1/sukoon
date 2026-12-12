/**
 * useSpeech — reads text aloud using the phone's built-in voice (Web Speech API).
 * Free, works offline on most phones, no server needed.
 *
 *   const { speak, stop, speakingId } = useSpeech();
 *   speak("card-1", "नमस्ते", "hi-IN");
 *
 * Long text is split into sentences because some browsers stop reading
 * after ~15 seconds of one long sentence.
 */
import { useCallback, useEffect, useState } from "react";

const supported = typeof window !== "undefined" && "speechSynthesis" in window;
const SLOW_AND_CLEAR = 0.85; // a little slower than normal for elders

function splitIntoSentences(text) {
  // split after . ! ? and the Hindi full stops । ॥
  return text.split(/(?<=[.!?।॥])\s+/).filter((s) => s.trim());
}

function pickVoice(lang) {
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.split("-")[0];
  return (
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.replace("_", "-").startsWith(prefix)) ||
    null
  );
}

export function useSpeech() {
  const [speakingId, setSpeakingId] = useState(null);

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, []);

  const speak = useCallback((id, text, lang) => {
    if (!supported) return;
    window.speechSynthesis.cancel(); // stop anything already playing
    const voice = pickVoice(lang);
    const sentences = splitIntoSentences(text);
    sentences.forEach((sentence, i) => {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = lang;
      utterance.rate = SLOW_AND_CLEAR;
      if (voice) utterance.voice = voice;
      if (i === sentences.length - 1) {
        utterance.onend = () => setSpeakingId((current) => (current === id ? null : current));
      }
      window.speechSynthesis.speak(utterance);
    });
    setSpeakingId(id);
  }, []);

  // stop talking when the screen closes
  useEffect(() => () => supported && window.speechSynthesis.cancel(), []);

  return { speak, stop, speakingId, supported };
}
