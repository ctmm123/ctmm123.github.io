(() => {
  const stage = document.querySelector('[data-avatar-stage]');
  if (!stage) return;

  const portrait = stage.querySelector('.avatar-portrait');
  const poster = stage.querySelector('img');
  const canvas = stage.querySelector('.avatar-gaze');
  const wave = stage.querySelector('.avatar-wave');
  const status = stage.querySelector('.avatar-status');
  const buttons = stage.querySelectorAll('[data-greet]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-pointer: fine)');
  const media = {
    sprite: 'assets/character/zoe-gaze-smooth.webp',
    wave: 'assets/character/zoe-wave.mp4',
    frameWidth: 384,
    frameHeight: 576,
    columns: 8,
    left: 0,
    center: 28,
    right: 70
  };
  const context = canvas.getContext('2d', { alpha: false });
  const center = media.center;
  const greeting = '你好，我是 Zoe！';
  let atlas;
  let gazeState = context ? 'waiting' : 'failed';
  let pointer = center;
  let target = center;
  let position = center;
  let displayed = -1;
  let animation = 0;
  let lastTick = 0;
  let mode = 'idle';
  let waveFailed = false;
  let playTimeout;

  function restorePoster() {
    poster.parentElement.querySelector('source')?.remove();
  }

  poster.addEventListener('error', restorePoster, { once: true });
  if (poster.complete && !poster.naturalWidth) restorePoster();
  if (motion.matches || gazeState === 'failed') status.textContent = greeting;

  function draw(index) {
    if (displayed === index) return;
    const x = (index % media.columns) * media.frameWidth;
    const y = Math.floor(index / media.columns) * media.frameHeight;
    context.drawImage(atlas, x, y, media.frameWidth, media.frameHeight, 0, 0, canvas.width, canvas.height);
    displayed = index;
  }

  function tick(now) {
    animation = 0;
    const elapsed = lastTick ? Math.min(now - lastTick, 25) : 1000 / 60;
    lastTick = now;
    const remaining = target - position;
    // Cap large pointer jumps while letting the final few frames settle gently.
    const step = .14 * elapsed * Math.tanh(remaining / 5);
    position = Math.abs(remaining) <= Math.max(.12, Math.abs(step)) ? target : position + step;
    draw(Math.round(position));
    if (position !== target) animation = requestAnimationFrame(tick);
    else if (mode === 'returning') playWave();
  }

  function aim(index) {
    target = index;
    if (animation || gazeState !== 'ready' || motion.matches) return;
    lastTick = 0;
    animation = requestAnimationFrame(tick);
  }

  function setMode(next) {
    mode = next;
    for (const button of buttons) {
      button.setAttribute('aria-disabled', String(mode !== 'idle'));
    }
  }

  function finishWave(failed = false, staticOnly = false) {
    clearTimeout(playTimeout);
    wave.pause();
    if (failed) waveFailed = true;
    if (!staticOnly && gazeState === 'ready' && !motion.matches) {
      position = center;
      draw(center);
      portrait.dataset.layer = 'gaze';
    } else {
      portrait.dataset.layer = 'poster';
    }
    setMode('idle');
    if (!staticOnly) aim(pointer);
    status.textContent = greeting;
  }

  function playWave() {
    if (motion.matches || waveFailed) return finishWave(false, true);
    setMode('playing');
    if (!wave.getAttribute('src')) wave.src = media.wave;
    else wave.currentTime = 0;
    playTimeout = setTimeout(() => finishWave(true, true), 9000);
    wave.play().catch(() => {
      if (mode === 'playing') finishWave(true, true);
    });
  }

  function greet() {
    if (mode !== 'idle') return;
    status.textContent = greeting;
    if (motion.matches || waveFailed) return finishWave(false, true);
    setMode('returning');
    if (gazeState === 'ready' && portrait.dataset.layer === 'gaze') aim(center);
    else playWave();
  }

  async function loadGaze() {
    if (motion.matches || gazeState !== 'waiting' || !finePointer.matches) return;
    gazeState = 'loading';
    try {
      atlas = new Image();
      atlas.src = media.sprite;
      await atlas.decode();
      draw(center);
      gazeState = 'ready';
      if (!motion.matches && !waveFailed && mode === 'idle') {
        portrait.dataset.layer = 'gaze';
        aim(pointer);
      }
    } catch {
      gazeState = 'failed';
      status.textContent = greeting;
    }
  }

  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || motion.matches || waveFailed) return;
    const bounds = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    pointer = center + (2 * x - 1) * (x < .5 ? center - media.left : media.right - center);
    if (mode === 'idle') aim(pointer);
  });
  stage.addEventListener('pointerleave', () => {
    pointer = center;
    if (mode === 'idle') aim(center);
  });
  wave.addEventListener('playing', () => {
    if (mode === 'playing' && !motion.matches) portrait.dataset.layer = 'wave';
  });
  wave.addEventListener('ended', () => { if (mode === 'playing') finishWave(); });
  wave.addEventListener('error', () => { if (mode === 'playing') finishWave(true, true); });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      cancelAnimationFrame(animation);
      animation = 0;
      pointer = position = target = center;
      portrait.dataset.layer = 'poster';
      status.textContent = greeting;
      if (mode !== 'idle') finishWave(false, true);
    } else if (gazeState === 'ready' && !waveFailed) {
      status.textContent = '';
      draw(center);
      portrait.dataset.layer = 'gaze';
    } else {
      loadGaze();
    }
  });
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', greet);
  }
  stage.querySelector('.avatar-caption').hidden = false;
  finePointer.addEventListener('change', loadGaze);
  loadGaze();
})();
