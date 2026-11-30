import { useRef } from 'react';
import VoiceInputButton, {
  VoiceFeedbackBanners,
  useVoiceDictation,
} from './VoiceInputButton';

/**
 * Tactile Voice Note Sheet: controlled textarea designed for both
 * system-level dictation (Wispr Flow) and in-app Web Speech API voice input.
 * Avoids any handlers or attributes that block external text insertion.
 */
export default function DictationTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  speechLang,
  t,
  required = false,
  footerActions = null,
}) {
  const textareaRef = useRef(null);
  const isComposingRef = useRef(false);

  const voice = useVoiceDictation({
    speechLang,
    value,
    onChangeValue: onChange,
    textareaRef,
    t,
  });

  const handleTextareaChange = (event) => {
    onChange(event.target.value);
  };

  return (
    <div className="voice-sheet">
      <div className="voice-sheet-header">
        <div className="voice-sheet-title-group">
          {label && (
            <label htmlFor={id} className="voice-sheet-title">
              {label}
            </label>
          )}
          <span className="mono-pill">{speechLang}</span>
        </div>

        <div className="voice-sheet-header-right">
          {voice.isListening && (
            <span className="listening-indicator" role="status" aria-live="polite">
              <span className="listening-dot" aria-hidden="true" />
              <span>{t('voiceListening')}</span>
            </span>
          )}
          {value && (
            <button
              type="button"
              className="btn-text-quiet"
              onClick={() => {
                onChange('');
                textareaRef.current?.focus();
              }}
            >
              {t('clearNote')}
            </button>
          )}
        </div>
      </div>

      <div className="voice-sheet-body">
        <textarea
          ref={textareaRef}
          id={id}
          name={id}
          className="voice-sheet-textarea"
          value={value}
          onChange={handleTextareaChange}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={(event) => {
            isComposingRef.current = false;
            onChange(event.target.value);
          }}
          placeholder={placeholder}
          rows={rows}
          autoComplete="off"
          autoCorrect="on"
          spellCheck={true}
          required={required}
        />

        <VoiceFeedbackBanners
          isListening={voice.isListening}
          interimText={voice.interimText}
          isUnavailable={voice.isUnavailable}
          errorMsg={voice.errorMsg}
          t={t}
        />
      </div>

      <div className="voice-sheet-footer">
        <div className="voice-sheet-actions">
          <VoiceInputButton
            isListening={voice.isListening}
            isUnavailable={voice.isUnavailable}
            onToggle={voice.toggleListening}
            t={t}
          />
          {footerActions}
        </div>

        <div className="wispr-kbd-hint">
          <span>{t('wisprHint')}</span>
          <kbd className="kbd-chip">Ctrl + Win</kbd>
        </div>
      </div>
    </div>
  );
}
