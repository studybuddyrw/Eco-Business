import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Kora Voice — browser speech-to-text.
 *
 * Uses the native Web Speech API only: no OpenAI, no paid credits, no API
 * keys. Support is detected before anything is offered, and every failure
 * path returns a message the UI can show instead of pretending to listen.
 */

export type SpeechStatus = 'unsupported' | 'idle' | 'listening';

export interface SpeechFailure {
  code: string;
  message: string;
}

export interface UseSpeechRecognitionOptions {
  /** BCP-47 language tag, e.g. en-US, fr-FR, rw-RW. */
  lang: string;
  /** Called once with the finalised utterance. */
  onFinal?: (text: string) => void;
  /** Called with the live partial transcript while listening. */
  onInterim?: (text: string) => void;
}

function speechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported() {
  return speechCtor() !== null;
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed':
    'Microphone access was blocked. Allow the microphone in your browser settings, then try again.',
  'service-not-allowed':
    'This browser blocked the speech service. You can still type the entry manually.',
  'audio-capture': 'No microphone was found. Check your input device, or type the entry manually.',
  'no-speech': 'Nothing was heard. Move a little closer to the microphone and try again.',
  network:
    'The speech service is unreachable right now (it needs a connection in some browsers). Type the entry manually.',
  'language-not-supported':
    'This browser does not support the selected language for speech input. Try another language or type it in.',
  aborted: 'Listening stopped.',
  'bad-grammar': 'The speech service could not parse that. Please try again.',
};

export function speechErrorMessage(code: string) {
  return (
    ERROR_MESSAGES[code] ??
    'Speech recognition stopped before anything was captured. You can retry or type it manually.'
  );
}

export function useSpeechRecognition({ lang, onFinal, onInterim }: UseSpeechRecognitionOptions) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListeningRef = useRef(false);
  const [status, setStatus] = useState<SpeechStatus>(
    isSpeechRecognitionSupported() ? 'idle' : 'unsupported'
  );
  const [failure, setFailure] = useState<SpeechFailure | null>(null);
  const [interim, setInterim] = useState('');

  // Keep the latest callbacks without re-creating the recogniser.
  const callbacksRef = useRef({ onFinal, onInterim });
  useEffect(() => {
    callbacksRef.current = { onFinal, onInterim };
  }, [onFinal, onInterim]);

  const supported = status !== 'unsupported';

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    const recognition = recognitionRef.current;
    if (recognition && status === 'listening') {
      setStatus('idle');
      try {
        recognition.stop();
      } catch {
        // Already finished — nothing to do.
      }
    }
    setInterim('');
  }, [status]);

  const start = useCallback(() => {
    const Ctor = speechCtor();
    if (!Ctor) {
      setStatus('unsupported');
      setFailure({
        code: 'unsupported',
        message:
          'This browser has no speech recognition. Kora Voice still works — type your entry in the text box below.',
      });
      return;
    }

    setFailure(null);
    setInterim('');

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      wantListeningRef.current = true;
      setStatus('listening');
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalText = '';
      let liveText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += text;
        else liveText += text;
      }
      if (liveText) {
        setInterim(liveText);
        callbacksRef.current.onInterim?.(liveText);
      }
      if (finalText.trim()) {
        setInterim('');
        callbacksRef.current.onFinal?.(finalText.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'aborted') return;
      setFailure({ code: event.error, message: speechErrorMessage(event.error) });
      setInterim('');
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setInterim('');
      setStatus('idle');
      wantListeningRef.current = false;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setStatus('listening');
    } catch {
      recognitionRef.current = null;
      setStatus('idle');
      setFailure({
        code: 'start-failed',
        message: 'The microphone could not start. Check that no other app is using it, then retry.',
      });
    }
  }, [lang]);

  const reset = useCallback(() => {
    setFailure(null);
    setInterim('');
  }, []);

  // Release the recogniser when the component goes away.
  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // Ignore: the browser already released it.
        }
      }
    };
  }, []);

  return {
    supported,
    status,
    failure,
    interim,
    start,
    stop,
    reset,
    isListening: status === 'listening',
  };
}

export default useSpeechRecognition;
