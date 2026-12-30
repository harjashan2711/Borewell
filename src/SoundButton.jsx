import './sound.css'

/** The label stays "Sound"; aria-pressed says whether it is on. */
export function SoundButton({ on, onToggle, corner }) {
  return (
    <button
      type="button"
      className={`sound-button${corner ? ' is-corner' : ''}`}
      aria-label="Sound"
      aria-pressed={on}
      title={on ? 'Turn sound off' : 'Turn sound on'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />
        <path
          d={on ? 'M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12' : 'M16 9l6 6M22 9l-6 6'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.200"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}
