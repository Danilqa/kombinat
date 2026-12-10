import { useEffect, useState } from 'react';

const INPUT_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

export function useHasUserInput(): boolean {
  const [hasUserInput, setHasUserInput] = useState(false);
  useEffect(() => {
    if (hasUserInput) return;
    const handleInput = () => setHasUserInput(true);
    for (const type of INPUT_EVENTS)
      window.addEventListener(type, handleInput, { capture: true, passive: true });
    return () => {
      for (const type of INPUT_EVENTS)
        window.removeEventListener(type, handleInput, { capture: true });
    };
  }, [hasUserInput]);
  return hasUserInput;
}
