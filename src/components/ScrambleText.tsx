import React from 'react';

interface ScrambleTextProps {
  text: string;
  className?: string;
  onTriggerSound?: () => void;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@%&*';

export const ScrambleText: React.FC<ScrambleTextProps> = ({
  text,
  className = '',
  onTriggerSound,
}) => {
  const [display, setDisplay] = React.useState(text);
  const timerRef = React.useRef<number | null>(null);

  const runScramble = React.useCallback(
    (playSound = false) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setDisplay(text);
        return;
      }
      if (playSound) onTriggerSound?.();
      if (timerRef.current) window.clearInterval(timerRef.current);

      let iteration = 0;
      timerRef.current = window.setInterval(() => {
        setDisplay(
          text
            .split('')
            .map((char, idx) => {
              if (char === ' ') return ' ';
              if (idx < iteration) return text[idx];
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            })
            .join(''),
        );
        iteration += 0.55;
        if (iteration >= text.length) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setDisplay(text);
        }
      }, 26);
    },
    [text, onTriggerSound],
  );

  React.useEffect(() => {
    runScramble(false);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [runScramble]);

  return (
    <span
      onMouseEnter={() => runScramble(true)}
      onClick={() => runScramble(true)}
      className={`inline-block cursor-pointer select-none ${className}`}
    >
      {display}
    </span>
  );
};
