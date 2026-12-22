import { useLayoutEffect, useRef, useState, type RefCallback } from 'react';
import {
  findCurrentSection,
  toReadingLine,
  toScrollTarget,
  type ReadingLine,
} from 'utils/scroll-spy';
import { checkPrefersReducedMotion } from '../environment';

interface ScrollSpyOptions {
  sectionSelector: string;
}

interface ScrollSpy {
  currentIndex: number;
  scrollToSection: (index: number) => void;
  containerRef: RefCallback<HTMLElement>;
  anchorRef: RefCallback<HTMLElement>;
}

const REST_AFTER_LAYOUT_MS = 1500;
const ARRIVAL_DISTANCE = 1;
const SHORTEST_GLIDE_MS = 300;
const LONGEST_GLIDE_MS = 900;
const GLIDE_MS_PER_SQRT_PX = 6;
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'pointerdown'];
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

function toGlideDuration(distance: number): number {
  return Math.min(LONGEST_GLIDE_MS, SHORTEST_GLIDE_MS + Math.sqrt(distance) * GLIDE_MS_PER_SQRT_PX);
}

function toEasedProgress(progress: number): number {
  return 1 - (1 - progress) ** 4;
}

function getStuckTop(element: HTMLElement): number {
  const top = element.getBoundingClientRect().top;
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const stickyTop = parseFloat(style.top);
    if (style.position === 'sticky' && !Number.isNaN(stickyTop))
      return top - parent.getBoundingClientRect().top + stickyTop;
  }
  return top;
}

function focusHeading(section: HTMLElement, origin: Element | null) {
  const headingId = section.closest('[aria-labelledby]')?.getAttribute('aria-labelledby');
  const heading = headingId ? document.getElementById(headingId) : null;
  if (!heading) return;
  heading.focus({ preventScroll: true });
  if (!(origin instanceof HTMLElement) || origin === document.body) return;
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !event.shiftKey) return;
    event.preventDefault();
    origin.focus({ preventScroll: true });
  };
  heading.addEventListener('keydown', handleKeyDown);
  heading.addEventListener('blur', () => heading.removeEventListener('keydown', handleKeyDown), {
    once: true,
  });
}

export function useScrollSpy({ sectionSelector }: ScrollSpyOptions): ScrollSpy {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const scrollToSectionRef = useRef<(index: number) => void>(() => undefined);

  useLayoutEffect(() => {
    if (!container || !anchor) return;
    const root = document.documentElement;
    let sections: HTMLElement[] = [];
    let tops: number[] = [];
    let line: ReadingLine | null = null;
    let shownIndex: number | null = null;
    let frame = 0;
    let pendingIndex: number | null = null;
    let pendingOrigin: Element | null = null;
    let followFrame = 0;
    let glideStartedAt: number | null = null;
    let glideStartY = 0;
    let glideDuration = 0;
    let lastSetY = 0;
    let lastLayoutAt = 0;
    let hasLayoutChanged = false;
    let isResting = false;
    let layoutKey = '';

    const measure = () => {
      if (anchor.getClientRects().length === 0) {
        line = null;
        return line;
      }
      const { scrollY } = window;
      sections = Array.from(container.querySelectorAll<HTMLElement>(sectionSelector));
      tops = sections.map(section => section.getBoundingClientRect().top + scrollY);
      layoutKey = [root.scrollHeight, ...tops.map(top => Math.round(top))].join();
      const viewportHeight = root.clientHeight;
      line = toReadingLine({
        anchor: getStuckTop(anchor),
        viewportHeight,
        maxScroll: root.scrollHeight - viewportHeight,
        tops,
      });
      return line;
    };
    const showIndex = (index: number) => {
      if (index === shownIndex) return;
      shownIndex = index;
      setCurrentIndex(index);
    };
    const updateCurrent = () => {
      if (line === null || pendingIndex !== null) return;
      showIndex(findCurrentSection(tops, line, window.scrollY));
    };
    const scheduleUpdate = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        updateCurrent();
      });
    };
    const stopFollowing = () => {
      pendingIndex = null;
      pendingOrigin = null;
      glideStartedAt = null;
      isResting = false;
      cancelAnimationFrame(followFrame);
      followFrame = 0;
    };
    const handOverToUser = () => {
      if (pendingIndex === null) return;
      stopFollowing();
      scheduleUpdate();
    };
    const followLayoutDrift = (scrollY: number) => {
      const drift = scrollY - lastSetY;
      if (Math.abs(drift) <= ARRIVAL_DISTANCE) return true;
      const previousLayoutKey = layoutKey;
      const measuredLine = measure();
      const isLayoutDrift = hasLayoutChanged || layoutKey !== previousLayoutKey;
      if (!isLayoutDrift || measuredLine === null) return false;
      glideStartY += drift;
      return true;
    };
    const glideToSection = (
      section: HTMLElement,
      top: number,
      targetLine: ReadingLine,
      now: number,
      scrollY: number,
    ) => {
      const target = toScrollTarget(top, targetLine);
      if (glideStartedAt === null) {
        focusHeading(section, pendingOrigin);
        glideStartedAt = now;
        glideStartY = scrollY;
        glideDuration = checkPrefersReducedMotion()
          ? 0
          : toGlideDuration(Math.abs(target - scrollY));
      }
      const progress =
        glideDuration === 0 ? 1 : Math.min(1, (now - glideStartedAt) / glideDuration);
      const nextY = glideStartY + (target - glideStartY) * toEasedProgress(progress);
      if (nextY !== scrollY) window.scrollTo({ top: nextY, behavior: 'instant' });
      lastSetY = window.scrollY;
      const isSettled = progress === 1 && performance.now() - lastLayoutAt >= REST_AFTER_LAYOUT_MS;
      return isSettled;
    };
    const followStep = (now: number) => {
      followFrame = 0;
      if (pendingIndex === null) return;
      if (line === null) {
        stopFollowing();
        return;
      }
      const { scrollY } = window;
      if (!followLayoutDrift(scrollY)) {
        handOverToUser();
        return;
      }
      hasLayoutChanged = false;
      lastSetY = scrollY;
      const section = sections[pendingIndex];
      const top = tops[pendingIndex];
      if (section !== undefined && top !== undefined) {
        const isSettled = glideToSection(section, top, line, now, scrollY);
        if (isSettled) {
          isResting = true;
          return;
        }
      }
      followFrame = requestAnimationFrame(followStep);
    };
    const realignResting = () => {
      if (pendingIndex === null || line === null) return;
      const top = tops[pendingIndex];
      if (top === undefined) return;
      const target = toScrollTarget(top, line);
      if (Math.abs(target - window.scrollY) > ARRIVAL_DISTANCE)
        window.scrollTo({ top: target, behavior: 'instant' });
      lastSetY = window.scrollY;
    };
    const handleLayout = () => {
      measure();
      if (line === null) {
        stopFollowing();
        return;
      }
      if (pendingIndex === null) {
        updateCurrent();
        return;
      }
      if (isResting) {
        realignResting();
        return;
      }
      hasLayoutChanged = true;
      lastLayoutAt = performance.now();
    };
    const handleResize = () => {
      handOverToUser();
      handleLayout();
    };
    const handleScroll = () => {
      if (pendingIndex === null) {
        scheduleUpdate();
        return;
      }
      if (!isResting || Math.abs(window.scrollY - lastSetY) <= ARRIVAL_DISTANCE) return;
      const previousLayoutKey = layoutKey;
      const measuredLine = measure();
      if (layoutKey === previousLayoutKey || measuredLine === null) {
        handOverToUser();
        return;
      }
      realignResting();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.includes(event.key)) handOverToUser();
    };

    scrollToSectionRef.current = index => {
      stopFollowing();
      measure();
      if (line === null) return;
      pendingIndex = index;
      const { activeElement } = document;
      pendingOrigin = activeElement && container.contains(activeElement) ? null : activeElement;
      lastSetY = window.scrollY;
      lastLayoutAt = performance.now();
      hasLayoutChanged = false;
      showIndex(index);
      followFrame = requestAnimationFrame(followStep);
    };
    measure();
    updateCurrent();
    const observer = new ResizeObserver(handleLayout);
    observer.observe(container);
    observer.observe(document.body);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });
    for (const type of USER_SCROLL_EVENTS)
      window.addEventListener(type, handOverToUser, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, handOverToUser);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(followFrame);
      scrollToSectionRef.current = () => undefined;
    };
  }, [container, anchor, sectionSelector]);

  return {
    currentIndex,
    scrollToSection: index => scrollToSectionRef.current(index),
    containerRef: setContainer,
    anchorRef: setAnchor,
  };
}
