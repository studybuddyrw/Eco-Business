import './AiBlob.css';

export type AiBlobState = 'idle' | 'listening' | 'thinking' | 'speaking';

const STATE_LABEL: Record<AiBlobState, string> = {
  idle: 'Kora Voice is idle',
  listening: 'Kora Voice is listening',
  thinking: 'Kora Voice is reading your entry',
  speaking: 'Kora Voice is confirming the entry',
};

interface AiBlobProps {
  state?: AiBlobState;
  /** Diameter in pixels. */
  size?: number;
  /** Extra class names for layout. */
  className?: string;
}

/**
 * The Kora Voice orb. It mirrors what the recogniser is doing:
 * idle → listening → thinking (parsing) → speaking (confirming) → idle.
 */
export function AiBlob({ state = 'idle', size = 200, className = '' }: AiBlobProps) {
  return (
    <div
      className={`ai-blob ${className}`.trim()}
      data-state={state}
      style={{ ['--ai-blob-size' as string]: `${size}px` }}
      role="img"
      aria-label={STATE_LABEL[state]}
    >
      <span className="ai-blob__core">
        <span className="ai-blob__energy" />
      </span>
      <span className="ai-blob__ring" aria-hidden="true" />
      <span className="ai-blob__ring" aria-hidden="true" />
      <span className="ai-blob__ring" aria-hidden="true" />
    </div>
  );
}

export default AiBlob;
