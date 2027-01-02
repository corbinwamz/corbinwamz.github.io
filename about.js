(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const band of document.querySelectorAll('.photo-band')) {
    const gallery = band.closest('[data-photo-gallery]');
    const track = band.firstElementChild;
    const original = track.firstElementChild;
    const frames = Array.from(original.children);
    if (!frames.length) continue;
    for (let index = 0; index < frames.length; index += 3) {
      const set = document.createElement('div');
      set.className = 'photo-set';
      set.append(...frames.slice(index, index + 3));
      original.append(set);
    }
    band.hidden = false;
    if (frames.length === 1) continue;

    const toggle = gallery.querySelector('.photo-toggle');
    const direction = band.closest('.about-events') ? -1 : 1;
    let playing = !reducedMotion.matches;
    let inView = false;
    let hovered = false;
    let frameRequest = 0;
    let resumeTimer;
    let lastTime = 0;
    let position = 0;
    let writtenPosition = 0;

    function drift(time) {
      const loopWidth = original.getBoundingClientRect().width;
      if (band.scrollLeft !== writtenPosition) position = band.scrollLeft;
      const elapsed = lastTime ? Math.min(time - lastTime, 40) : 0;
      lastTime = time;
      const next = position + direction * elapsed * .018;
      position = ((next % loopWidth) + loopWidth) % loopWidth;
      band.scrollLeft = position;
      writtenPosition = band.scrollLeft;
      frameRequest = requestAnimationFrame(drift);
    }

    function updateMotion() {
      if (playing && inView && !hovered && !resumeTimer && document.activeElement !== band) {
        if (!frameRequest) frameRequest = requestAnimationFrame(drift);
      } else {
        cancelAnimationFrame(frameRequest);
        frameRequest = 0;
        lastTime = 0;
      }
    }

    function syncPlayback() {
      if (playing && track.children.length === 1) {
        const repeat = original.cloneNode(true);
        repeat.setAttribute('aria-hidden', 'true');
        repeat.inert = true;
        track.append(repeat);
      }
      toggle.textContent = playing ? 'Pause photos' : 'Play photos';
      updateMotion();
    }

    function suspendDuringTouch(event) {
      if (event.pointerType !== 'touch') return;
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        resumeTimer = undefined;
        updateMotion();
      }, 2500);
      updateMotion();
    }

    toggle.hidden = false;
    toggle.addEventListener('click', () => { playing = !playing; syncPlayback(); });
    reducedMotion.addEventListener('change', () => { playing = !reducedMotion.matches; syncPlayback(); });
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; updateMotion(); }).observe(band);
    band.addEventListener('pointerenter', event => { hovered = event.pointerType === 'mouse'; updateMotion(); });
    band.addEventListener('pointerleave', () => { hovered = false; updateMotion(); });
    band.addEventListener('focus', updateMotion);
    band.addEventListener('blur', updateMotion);
    band.addEventListener('pointerdown', suspendDuringTouch);
    band.addEventListener('pointerup', suspendDuringTouch);
    band.addEventListener('pointercancel', suspendDuringTouch);
    syncPlayback();
  }
})();
