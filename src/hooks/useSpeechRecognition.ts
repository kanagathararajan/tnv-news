import { useCallback, useEffect, useRef, useState } from 'react';
import { AssistantLanguage } from '../types/assistant';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseSpeechRecognitionOptions {
  language: AssistantLanguage;
  onTranscript: (transcript: string, isFinal: boolean) => void;
}

export function useSpeechRecognition({
  language,
  onTranscript,
}: UseSpeechRecognitionOptions) {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const [isSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null,
  );
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition has already ended.
      }
    }
    setIsListening(false);
  }, []);

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
  }, []);

  /**
   * Starts speech recognition strictly in response to user clicking the mic
   * button — never requests microphone permission automatically.
   */
  const startListening = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setVoiceError(
        'Voice input is not supported in this browser. Please type your question below.',
      );
      return;
    }

    setVoiceError(null);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort cleanup errors.
      }
      recognitionRef.current = null;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError(null);
      };

      recognition.onresult = (event) => {
        let transcript = '';
        let hasFinal = false;
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result && result[0]) {
            transcript += result[0].transcript;
            if (result.isFinal) {
              hasFinal = true;
            }
          }
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          onTranscriptRef.current(cleaned, hasFinal);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        switch (event.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            setVoiceError(
              'Microphone permission was denied. Please allow access or type your question.',
            );
            break;
          case 'no-speech':
            setVoiceError('No speech detected. Tap the microphone and try again.');
            break;
          case 'audio-capture':
            setVoiceError('No microphone found. Please use text input instead.');
            break;
          case 'network':
            setVoiceError('Voice recognition hit a network issue. Please type your question.');
            break;
          case 'aborted':
            break;
          default:
            setVoiceError('Could not capture voice input. Please try typing your question.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Unable to start voice recognition. Please type your question.');
    }
  }, [language]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Clean up active session if component unmounts or language changes while listening.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort cleanup errors.
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isListening && recognitionRef.current) {
      stopListening();
    }
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    isSupported,
    isListening,
    voiceError,
    clearVoiceError,
    startListening,
    stopListening,
    toggleListening,
  };
}
