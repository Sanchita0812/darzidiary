import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square, Info } from 'lucide-react';

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * Inserts dictated text at the current cursor position (or end of text)
 * without ever overwriting existing content.
 */
function insertAtCursor(currentValue, textareaEl, transcript) {
  const cleanTranscript = transcript.trim();
  if (!cleanTranscript) {
    return { nextValue: currentValue, nextCursor: currentValue.length };
  }

  const base = currentValue || '';
  const hasSelection =
    textareaEl &&
    typeof textareaEl.selectionStart === 'number' &&
    typeof textareaEl.selectionEnd === 'number';

  const start = hasSelection ? textareaEl.selectionStart : base.length;
  const end = hasSelection ? textareaEl.selectionEnd : base.length;

  const before = base.slice(0, start);
  const after = base.slice(end);

  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
  const needsTrailingSpace = after.length > 0 && !/^\s/.test(after);

  const inserted =
    (needsLeadingSpace ? ' ' : '') +
    cleanTranscript +
    (needsTrailingSpace ? ' ' : '');

  const nextValue = before + inserted + after;
  const nextCursor = before.length + inserted.length;

  return { nextValue, nextCursor };
}

export function useVoiceDictation({ speechLang, value, onChangeValue, textareaRef, t }) {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [unsupportedLangs, setUnsupportedLangs] = useState({});

  const recognitionRef = useRef(null);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const SpeechRecognition = getSpeechRecognitionCtor();
  const isApiAvailable = Boolean(SpeechRecognition);
  const isLangUnsupported = Boolean(unsupportedLangs[speechLang]);
  const isUnavailable = !isApiAvailable || isLangUnsupported;

  useEffect(() => {
    setErrorMsg('');
    setInterimText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors on cleanup
      }
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [speechLang]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
    }
  };

  const startListening = () => {
    if (isUnavailable) return;

    setErrorMsg('');
    setInterimText('');

    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          finalChunk += (finalChunk ? ' ' : '') + transcript;
        } else {
          interim += (interim ? ' ' : '') + transcript;
        }
      }

      setInterimText(interim.trim());

      if (finalChunk.trim()) {
        const el = textareaRef?.current || null;
        const { nextValue, nextCursor } = insertAtCursor(
          latestValueRef.current,
          el,
          finalChunk
        );
        latestValueRef.current = nextValue;
        onChangeValue(nextValue);

        if (el) {
          window.requestAnimationFrame(() => {
            try {
              el.focus();
              el.setSelectionRange(nextCursor, nextCursor);
            } catch {
              // Ignore selection range errors on detached elements
            }
          });
        }
        setInterimText('');
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || '';
      setIsListening(false);
      setInterimText('');

      if (code === 'language-not-supported' || code === 'service-not-allowed') {
        setUnsupportedLangs((prev) => ({ ...prev, [speechLang]: true }));
        setErrorMsg('');
        return;
      }
      if (code === 'not-allowed') {
        setErrorMsg(t('voiceErrPermission'));
        return;
      }
      if (code === 'no-speech') {
        setErrorMsg(t('voiceErrNoSpeech'));
        return;
      }
      if (code === 'network') {
        setErrorMsg(t('voiceErrNetwork'));
        return;
      }
      if (code === 'aborted') {
        return;
      }
      setErrorMsg(t('voiceErrGeneric'));
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMsg(t('voiceErrGeneric'));
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return {
    isListening,
    interimText,
    errorMsg,
    isUnavailable,
    toggleListening,
  };
}

export default function VoiceInputButton({
  isListening,
  isUnavailable,
  onToggle,
  t,
}) {
  return (
    <button
      type="button"
      className={`btn-dictate ${isListening ? 'is-listening' : ''}`}
      onClick={onToggle}
      disabled={isUnavailable}
      aria-pressed={isListening}
      title={
        isUnavailable
          ? t('voiceUnavailable')
          : isListening
          ? t('voiceStop')
          : t('voiceStart')
      }
    >
      {isUnavailable ? (
        <MicOff size={15} aria-hidden="true" />
      ) : isListening ? (
        <Square size={13} aria-hidden="true" />
      ) : (
        <Mic size={15} aria-hidden="true" />
      )}
      <span>{isListening ? t('voiceStop') : t('voiceStart')}</span>
    </button>
  );
}

export function VoiceFeedbackBanners({
  isListening,
  interimText,
  isUnavailable,
  errorMsg,
  t,
}) {
  return (
    <>
      {isListening && interimText && (
        <div className="voice-interim-box" role="status" aria-live="polite">
          <span className="voice-interim-label">{t('voicePreview')}</span>
          <span>{interimText}</span>
        </div>
      )}

      {isUnavailable && (
        <div className="voice-unsupported-box">
          <Info size={15} aria-hidden="true" className="shrink-icon" />
          <span>{t('voiceUnavailable')}</span>
        </div>
      )}

      {!isUnavailable && errorMsg && (
        <div className="voice-error-box" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
    </>
  );
}
