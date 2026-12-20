import { Star, X } from 'lucide-react';
import { useEffect, useRef, useState, type TransitionEvent } from 'react';
import { Icon, checkPrefersReducedMotion, cn, useStoredBoolean } from 'design-system';
import { Grid, Box, Text } from 'design-system/primitives';
import { REPO_URL } from '../../constants';
import { focusNextTabbable } from './focus-next-tabbable';

const CLOSED_KEY = 'kombinat-website:star-bar-closed';
const SHOW_AFTER_SCROLL_PX = 120;

// The close button sits beside the link, not inside it, so the whole bar can be one link.
export function StarBar() {
  const [isClosed, setIsClosed] = useStoredBoolean(CLOSED_KEY, false);
  const [isShown, setIsShown] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isClosed || isShown) return;
    // Not on the scroll that brings a focused element into view: the taller header would cover it.
    function showAfterScroll() {
      const isKeyboardFocus = document.querySelector(':focus-visible') !== null;
      if (window.scrollY > SHOW_AFTER_SCROLL_PX && !isKeyboardFocus) setIsShown(true);
    }
    window.addEventListener('scroll', showAfterScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', showAfterScroll);
    };
  }, [isClosed, isShown]);

  if (isClosed) return null;
  const isOpen = isShown && !isClosing;

  function finishClosing(event: TransitionEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && isClosing) setIsClosed(true);
  }

  function close() {
    const bar = barRef.current;
    if (bar?.contains(document.activeElement)) focusNextTabbable(bar);
    if (checkPrefersReducedMotion()) setIsClosed(true);
    else setIsClosing(true);
  }

  return (
    <Grid
      ref={barRef}
      inert={!isOpen}
      onTransitionEnd={finishClosing}
      className={cn(
        'transition-[grid-template-rows] duration-lg ease-out-quint motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
      )}
    >
      <Box className="overflow-hidden sm:mx-auto sm:w-full sm:max-w-page sm:px-6">
        <Box className="relative bg-white text-page sm:mt-6 sm:rounded-xl">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="group flex min-h-9 items-center justify-center gap-1.5 px-10 py-2 text-center text-body-sm font-medium transition-[filter] hover:brightness-110 sm:rounded-xl"
          >
            <Icon
              icon={Star}
              size="sm"
              isFilled
              className="shrink-0 transition-transform duration-xl ease-out-quint group-hover:scale-125 group-hover:rotate-72"
            />
            <Text>
              <Text className="max-sm:hidden">Support the project by giving it a star on </Text>
              <Text className="sm:hidden">Give it a star on </Text>
              <Text className="underline">GitHub</Text>
            </Text>
          </a>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="group absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-shade"
          >
            <Icon
              icon={X}
              size="md"
              className="transition-transform duration-lg ease-out-quint group-hover:rotate-90"
            />
          </button>
        </Box>
      </Box>
    </Grid>
  );
}
