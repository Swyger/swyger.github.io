import { siteNotice } from '../data/site-notice.js';

export function initSiteNotice() {
  if (!siteNotice.enabled) return;

  const notice = document.querySelector('.site-notice');
  const track = notice?.querySelector('.site-notice-track');
  const sequence = track?.querySelector('.site-notice-sequence');

  if (
    !(notice instanceof HTMLElement) ||
    !(track instanceof HTMLElement) ||
    !(sequence instanceof HTMLElement)
  ) {
    throw new Error('The site notice elements are missing.');
  }

  const { pauseMilliseconds, speedPixelsPerSecond } = siteNotice;
  if (
    !Number.isFinite(pauseMilliseconds) ||
    pauseMilliseconds < 0 ||
    !Number.isFinite(speedPixelsPerSecond) ||
    speedPixelsPerSecond <= 0
  ) {
    throw new RangeError('Site notice timing must use a non-negative pause and positive speed.');
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const trigger = document.querySelector('.site-notice-trigger');
  const dialog = document.querySelector('.site-notice-dialog');
  const closeButton = dialog?.querySelector('.site-notice-close');
  const progressStorageKey = 'swyger-site-notice-progress';
  let timer;
  let delayDeadline;
  let remainingDelay = pauseMilliseconds;
  let animation;
  let pendingAnimationTime;
  let pendingAnimationSavedAt;
  let pointerIsOverNotice = false;
  let pointerX;

  if (
    !(trigger instanceof HTMLButtonElement) ||
    !(dialog instanceof HTMLDialogElement) ||
    !(closeButton instanceof HTMLButtonElement)
  ) {
    throw new Error('The site notice dialog elements are missing.');
  }

  const restoreProgress = () => {
    const storedProgress = window.sessionStorage.getItem(progressStorageKey);
    if (!storedProgress) return null;

    const parts = storedProgress.split('|');
    if (parts.length !== 3) return null;

    const [phase, rawValue, rawSavedAt] = parts;
    const value = Number(rawValue);
    const savedAt = Number(rawSavedAt);
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      !Number.isFinite(savedAt) ||
      savedAt < 0
    ) {
      return null;
    }

    const elapsed = Math.max(0, Date.now() - savedAt);
    if (phase === 'scrolling') {
      return { phase, animationTime: value + elapsed };
    }
    if (phase === 'waiting') {
      return { phase, remainingDelay: Math.max(0, value - elapsed) };
    }
    return null;
  };

  const moveNotice = (animationTime = 0) => {
    track.replaceChildren(sequence);
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap);
    const distance = sequence.getBoundingClientRect().width + gap;
    if (distance <= 0) return;

    const copyCount = Math.max(2, Math.ceil((notice.clientWidth + distance + gap) / distance));
    for (let index = 1; index < copyCount; index += 1) {
      const copy = sequence.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    }

    if (pointerIsOverNotice) setUnderlineOrigin(pointerX);

    animation = track.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(-${distance}px)` }],
      { duration: (distance / speedPixelsPerSecond) * 1000, easing: 'linear', iterations: Infinity },
    );
    animation.currentTime = animationTime;
    if (pointerIsOverNotice) animation.pause();
  };

  const setUnderlineOrigin = (clientX) => {
    if (!Number.isFinite(clientX)) return;

    const bounds = track.getBoundingClientRect();
    if (bounds.width === 0) return;

    const origin = Math.max(0, Math.min(100, ((clientX - bounds.left) / bounds.width) * 100));
    track.style.setProperty('--site-notice-underline-origin', `${origin}%`);
  };

  const startDelay = () => {
    if (reducedMotion.matches || document.hidden) return;

    delayDeadline = performance.now() + remainingDelay;
    timer = window.setTimeout(() => {
      timer = undefined;
      delayDeadline = undefined;
      remainingDelay = 0;
      moveNotice();
    }, remainingDelay);
  };

  const scheduleNotice = () => {
    window.clearTimeout(timer);
    timer = undefined;
    delayDeadline = undefined;
    animation?.cancel();
    animation = undefined;
    pendingAnimationTime = undefined;
    pendingAnimationSavedAt = undefined;
    track.replaceChildren(sequence);
    track.style.transform = '';
    remainingDelay = pauseMilliseconds;

    startDelay();
  };

  const resizeNotice = () => {
    if (!animation) return;

    const currentAnimation = animation;
    const currentDuration = currentAnimation.effect.getComputedTiming().duration;
    const currentTime = typeof currentAnimation.currentTime === 'number' ? currentAnimation.currentTime : 0;
    const iteration = Math.floor(currentTime / currentDuration);
    const progress = (currentTime % currentDuration) / currentDuration;
    const shouldPause = currentAnimation.playState === 'paused' || document.hidden;

    currentAnimation.cancel();
    animation = undefined;
    moveNotice();

    if (!animation) return;

    const nextDuration = animation.effect.getComputedTiming().duration;
    animation.currentTime = iteration * nextDuration + progress * nextDuration;
    if (shouldPause || pointerIsOverNotice) animation.pause();
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      pointerIsOverNotice = false;
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
        remainingDelay = Math.max(0, delayDeadline - performance.now());
        delayDeadline = undefined;
      }
      animation?.pause();
      return;
    }

    if (reducedMotion.matches) return;
    pointerIsOverNotice = notice.matches(':hover');
    if (pendingAnimationTime !== undefined) {
      const elapsed = Math.max(0, Date.now() - pendingAnimationSavedAt);
      const animationTime = pendingAnimationTime + elapsed;
      pendingAnimationTime = undefined;
      pendingAnimationSavedAt = undefined;
      moveNotice(animationTime);
    }
    if (animation) {
      if (pointerIsOverNotice) animation.pause();
      else animation.play();
    } else if (timer === undefined) {
      startDelay();
    }
  };

  notice.addEventListener('pointerenter', (event) => {
    pointerIsOverNotice = true;
    pointerX = event.clientX;
    setUnderlineOrigin(pointerX);
    animation?.pause();
  });
  notice.addEventListener('pointerleave', () => {
    pointerIsOverNotice = false;
    animation?.play();
  });
  notice.addEventListener('pointermove', (event) => {
    pointerX = event.clientX;
    setUnderlineOrigin(pointerX);
  });

  trigger.addEventListener('click', () => dialog.showModal());
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  window.addEventListener('resize', resizeNotice);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  reducedMotion.addEventListener('change', scheduleNotice);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;

    const savedProgress = restoreProgress();
    if (reducedMotion.matches) {
      scheduleNotice();
      return;
    }
    if (!savedProgress) return;

    window.clearTimeout(timer);
    timer = undefined;
    delayDeadline = undefined;
    animation?.cancel();
    animation = undefined;
    pendingAnimationTime = undefined;
    pendingAnimationSavedAt = undefined;
    track.replaceChildren(sequence);
    track.style.transform = '';

    if (savedProgress.phase === 'scrolling') {
      if (document.hidden) {
        pendingAnimationTime = savedProgress.animationTime;
        pendingAnimationSavedAt = Date.now();
      } else {
        moveNotice(savedProgress.animationTime);
      }
    } else {
      remainingDelay = savedProgress.remainingDelay;
      startDelay();
    }
  });
  window.addEventListener('pagehide', () => {
    const savedAt = Date.now();
    if (animation) {
      const currentTime = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
      window.sessionStorage.setItem(progressStorageKey, `scrolling|${currentTime}|${savedAt}`);
      return;
    }
    if (pendingAnimationTime !== undefined) {
      const elapsed = Math.max(0, savedAt - pendingAnimationSavedAt);
      window.sessionStorage.setItem(
        progressStorageKey,
        `scrolling|${pendingAnimationTime + elapsed}|${savedAt}`,
      );
      return;
    }

    const delay = timer !== undefined && delayDeadline !== undefined
      ? Math.max(0, delayDeadline - performance.now())
      : remainingDelay;
    window.sessionStorage.setItem(progressStorageKey, `waiting|${delay}|${savedAt}`);
  });

  const savedProgress = restoreProgress();
  if (!reducedMotion.matches && savedProgress?.phase === 'scrolling') {
    if (document.hidden) {
      pendingAnimationTime = savedProgress.animationTime;
      pendingAnimationSavedAt = Date.now();
    } else {
      moveNotice(savedProgress.animationTime);
    }
  } else if (!reducedMotion.matches && savedProgress?.phase === 'waiting') {
    remainingDelay = savedProgress.remainingDelay;
    startDelay();
  } else {
    scheduleNotice();
  }
}
