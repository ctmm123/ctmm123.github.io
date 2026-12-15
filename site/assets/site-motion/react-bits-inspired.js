(() => {
  // React Bits patterns: Spotlight Card, Magnet, and Fade Content.
  // https://github.com/DavidHDev/react-bits
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  function trackMouse(surface, update, reset) {
    let frame = 0;
    let point;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      reset();
    };
    surface.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches || !finePointer.matches) return;
      point = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const bounds = surface.getBoundingClientRect();
        update(point.clientX - bounds.left, point.clientY - bounds.top, bounds);
      });
    }, { passive: true });
    surface.addEventListener('pointerleave', stop);
    surface.addEventListener('pointercancel', stop);
    reduced.addEventListener('change', stop);
    finePointer.addEventListener('change', stop);
  }

  for (const card of document.querySelectorAll('.proj')) {
    const light = document.createElement('span');
    light.className = 'spotlight';
    light.setAttribute('aria-hidden', 'true');
    card.prepend(light);
    trackMouse(card, (x, y) => {
      light.style.transform = `translate3d(${x - 160}px, ${y - 160}px, 0)`;
      card.setAttribute('data-lit', '');
    }, () => card.removeAttribute('data-lit'));
  }

  for (const button of document.querySelectorAll('[data-magnet]')) {
    const arrow = button.querySelector('span');
    trackMouse(button, (x, y, bounds) => {
      const dx = x / bounds.width - .5;
      const dy = y / bounds.height - .5;
      button.style.setProperty('--mag-x', `${dx * 5}px`);
      button.style.setProperty('--mag-y', `${dy * 3}px`);
      arrow.style.setProperty('--pull-x', `${dx * 5}px`);
      arrow.style.setProperty('--pull-y', `${dy * 4}px`);
      button.setAttribute('data-pulling', '');
    }, () => {
      button.removeAttribute('data-pulling');
      button.style.removeProperty('--mag-x');
      button.style.removeProperty('--mag-y');
    });
  }

  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const active = new Set();
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter(entry => entry.isIntersecting);
    visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      observer.unobserve(target);
      if (reduced.matches || target.contains(document.activeElement) || target.closest(':target')) return;
      const animation = target.animate([
        { opacity: .55, translate: '0 10px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: 420,
        delay: Math.min(index, 3) * 42,
        easing: 'cubic-bezier(.2,.75,.25,1)',
        fill: 'backwards'
      });
      active.add(animation);
      const forget = () => active.delete(animation);
      animation.finished.then(forget, forget);
    });
  }, { threshold: .08 });
  for (const section of document.querySelectorAll('.reveal')) observer.observe(section);
  reduced.addEventListener('change', () => {
    if (reduced.matches) active.forEach(animation => animation.cancel());
  });
  document.addEventListener('focusin', (event) => {
    active.forEach(animation => {
      if (animation.effect.target.contains(event.target)) animation.cancel();
    });
  });
})();
