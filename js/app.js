/**
 * Abdulaziz & Fatima - Wedding Website
 * Step 1: Preloader, Muted Envelope Gate & Realistic Light Bloom Transition
 */

(function () {
  'use strict';

  const preloader = document.getElementById('preloader');
  const envelopeGate = document.getElementById('envelopeGate');
  const envelopeVideo = document.getElementById('envelopeVideo');
  const waxSealBtn = document.getElementById('waxSealBtn');
  const lightBloom = document.getElementById('lightBloom');
  const siteMain = document.getElementById('siteMain');
  const revealVideo = document.getElementById('revealVideo');

  let hasOpened = false;
  let bloomTriggered = false;
  let revealPreloaded = false;

  const isDataSaver = Boolean(
    navigator.connection &&
      (navigator.connection.saveData ||
        navigator.connection.effectiveType === '2g' ||
        navigator.connection.effectiveType === 'slow-2g')
  );

  /**
   * Preload the hero reveal video only after the envelope has loaded or opened,
   * so it does not compete with the envelope video on slow connections.
   */
  function preloadRevealVideo() {
    if (!revealVideo || revealPreloaded) return;
    revealPreloaded = true;
    revealVideo.preload = isDataSaver ? 'metadata' : 'auto';
    revealVideo.load();
  }

  /**
   * Hide the preloader once the envelope video has its first frame, or after a safety timeout.
   */
  function initPreloader() {
    if (!preloader) return;

    const hidePreloader = () => {
      preloader.classList.add('is-hidden');
    };

    if (envelopeVideo && envelopeVideo.readyState >= 2) {
      setTimeout(hidePreloader, 250);
      if (!isDataSaver) {
        preloadRevealVideo();
      }
      return;
    }

    if (envelopeVideo) {
      envelopeVideo.addEventListener('loadeddata', () => setTimeout(hidePreloader, 250), {
        once: true,
      });
      if (!isDataSaver) {
        envelopeVideo.addEventListener('canplaythrough', preloadRevealVideo, { once: true });
      }
    }

    // Safety fallback so visitors are never blocked on slow networks
    setTimeout(hidePreloader, 1800);
  }

  /**
   * Trigger the warm radial light bloom and transition into the main page.
   */
  function triggerLightReveal() {
    if (bloomTriggered) return;
    bloomTriggered = true;

    lightBloom.classList.add('is-blooming');

    // At peak brightness (~920ms), swap the envelope gate for the hero reveal
    setTimeout(() => {
      window.scrollTo(0, 0);
      envelopeGate.classList.add('is-dismissed');
      siteMain.classList.add('is-visible');
      document.body.classList.remove('is-locked');

      if (revealVideo) {
        revealVideo.muted = true;
        revealVideo.play().catch(() => {
          // Ignore autoplay restrictions if any
        });
      }
    }, 920);

    // Clean up bloom state after animation completes
    setTimeout(() => {
      lightBloom.classList.remove('is-blooming');
    }, 2400);
  }

  /**
   * Handle tapping/clicking the wax seal to open the envelope.
   */
  function openEnvelope() {
    if (hasOpened) return;
    hasOpened = true;

    envelopeGate.classList.add('is-opening');
    preloadRevealVideo();

    if (!envelopeVideo) {
      triggerLightReveal();
      return;
    }

    envelopeVideo.muted = true;
    envelopeVideo.currentTime = 0;

    // Ensure slow connections never hang indefinitely on the envelope video
    const openSafetyTimer = setTimeout(triggerLightReveal, 4500);

    const onTimeUpdate = () => {
      if (
        envelopeVideo.duration &&
        envelopeVideo.currentTime / envelopeVideo.duration >= 0.72
      ) {
        envelopeVideo.removeEventListener('timeupdate', onTimeUpdate);
        clearTimeout(openSafetyTimer);
        triggerLightReveal();
      }
    };

    envelopeVideo.addEventListener('timeupdate', onTimeUpdate);
    envelopeVideo.addEventListener(
      'ended',
      () => {
        clearTimeout(openSafetyTimer);
        triggerLightReveal();
      },
      { once: true }
    );

    const playPromise = envelopeVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback if browser blocks playback unexpectedly
        triggerLightReveal();
      });
    }
  }

  /**
   * Live countdown to Wedding Fatiha: 25th December 2026 at 1:30 PM.
   */
  function initCountdown() {
    const daysEl = document.getElementById('cdDays');
    const hoursEl = document.getElementById('cdHours');
    const minutesEl = document.getElementById('cdMinutes');
    const secondsEl = document.getElementById('cdSeconds');

    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    const targetTime = new Date(2026, 11, 25, 13, 30, 0).getTime();

    const pad = (num) => String(num).padStart(2, '0');

    const update = () => {
      const now = Date.now();
      const diff = Math.max(0, targetTime - now);

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      daysEl.textContent = pad(days);
      hoursEl.textContent = pad(hours);
      minutesEl.textContent = pad(minutes);
      secondsEl.textContent = pad(seconds);
    };

    update();
    setInterval(update, 1000);
  }

  /**
   * Fade and slide sections into view as the guest scrolls.
   */
  function initScrollReveals() {
    const targets = document.querySelectorAll('.reveal-on-scroll');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /**
   * Look-ahead preload and auto-play muted section videos when visible.
   */
  function initLazyVideos() {
    const videos = document.querySelectorAll('.js-lazy-video');
    if (!videos.length || !('IntersectionObserver' in window)) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const video = entry.target;
          if (!video.dataset.preloaded) {
            video.dataset.preloaded = '1';
            video.preload = isDataSaver ? 'metadata' : 'auto';
            video.load();
          }
          preloadObserver.unobserve(video);
        });
      },
      { rootMargin: '600px 0px' }
    );

    const playObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            if (!video.dataset.preloaded) {
              video.dataset.preloaded = '1';
              video.preload = 'auto';
              video.load();
            }
            video.muted = true;
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.25 }
    );

    videos.forEach((video) => {
      preloadObserver.observe(video);
      playObserver.observe(video);
    });
  }

  /**
   * Goodwill Messages guestbook with /api/wishes backend and localStorage fallback.
   */
  function initGuestbook() {
    const form = document.getElementById('wishesForm');
    const nameInput = document.getElementById('wishName');
    const messageInput = document.getElementById('wishMessage');
    const submitBtn = document.getElementById('wishSubmitBtn');
    const feedbackEl = document.getElementById('wishFeedback');
    const countEl = document.getElementById('wishesCount');
    const listEl = document.getElementById('wishesList');
    const emptyEl = document.getElementById('wishesEmpty');

    if (!form || !listEl || !countEl) return;

    const STORAGE_KEY = 'abdulaziz_fatima_wishes_v1';
    const API_ENDPOINT = '/api/wishes';
    const canUseApi = window.location.protocol === 'http:' || window.location.protocol === 'https:';

    function formatDate(isoString) {
      try {
        const date = new Date(isoString);
        return date.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });
      } catch {
        return '';
      }
    }

    function readLocalWishes() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function saveLocalWishes(wishes) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
      } catch {
        // Ignore storage quota errors
      }
    }

    function renderWishes(wishes) {
      countEl.textContent = String(wishes.length);

      // Clear existing wish cards while keeping emptyEl reference clean
      listEl.innerHTML = '';

      if (!wishes.length) {
        if (emptyEl) listEl.appendChild(emptyEl);
        return;
      }

      wishes.forEach((wish) => {
        const card = document.createElement('article');
        card.className = 'wish-item';

        const top = document.createElement('div');
        top.className = 'wish-item__top';

        const author = document.createElement('h3');
        author.className = 'wish-item__name';
        author.textContent = wish.name;

        const dateSpan = document.createElement('span');
        dateSpan.className = 'wish-item__date';
        dateSpan.textContent = formatDate(wish.createdAt);

        const body = document.createElement('p');
        body.className = 'wish-item__message';
        body.textContent = wish.message;

        top.appendChild(author);
        top.appendChild(dateSpan);
        card.appendChild(top);
        card.appendChild(body);
        listEl.appendChild(card);
      });
    }

    function setFeedback(text, isError) {
      if (!feedbackEl) return;
      feedbackEl.textContent = text;
      feedbackEl.classList.toggle('is-error', Boolean(isError));
    }

    async function loadWishes() {
      if (canUseApi) {
        try {
          const res = await fetch(API_ENDPOINT, {
            method: 'GET',
            headers: { Accept: 'application/json' },
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.wishes)) {
              saveLocalWishes(data.wishes);
              renderWishes(data.wishes);
              return;
            }
          }
        } catch {
          // Fall back to local storage when backend is unavailable
        }
      }

      renderWishes(readLocalWishes());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const name = nameInput.value.trim();
      const message = messageInput.value.trim();

      if (!name || !message) {
        setFeedback('Please enter both your name and your goodwill message.', true);
        return;
      }

      submitBtn.disabled = true;
      setFeedback('Sending your wish...', false);

      const newWish = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: name.slice(0, 60),
        message: message.slice(0, 400),
        createdAt: new Date().toISOString(),
      };

      let savedRemotely = false;

      if (canUseApi) {
        try {
          const res = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newWish.name, message: newWish.message }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.wishes)) {
              saveLocalWishes(data.wishes);
              renderWishes(data.wishes);
              savedRemotely = true;
            }
          }
        } catch {
          // Fall back to local persistence
        }
      }

      if (!savedRemotely) {
        const updated = [newWish, ...readLocalWishes()];
        saveLocalWishes(updated);
        renderWishes(updated);
      }

      form.reset();
      submitBtn.disabled = false;
      setFeedback('Thank you for your blessing and warm wishes.', false);
    });

    loadWishes();
  }

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  window.addEventListener('beforeunload', () => {
    window.scrollTo(0, 0);
  });

  function init() {
    window.scrollTo(0, 0);
    initPreloader();
    initCountdown();
    initScrollReveals();
    initLazyVideos();
    initGuestbook();

    if (waxSealBtn) {
      waxSealBtn.addEventListener('click', openEnvelope);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
