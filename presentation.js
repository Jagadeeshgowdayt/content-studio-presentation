'use strict';

const slides = [...document.querySelectorAll('.slide')];
const rail = document.querySelector('#slide-rail');
const counter = document.querySelector('#slide-counter');
const progress = document.querySelector('#progress-bar');
const sceneWipe = document.querySelector('.scene-wipe');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const replay = document.querySelector('#replay');
const fullscreen = document.querySelector('#fullscreen');
const playStory = document.querySelector('#play-story');
const beatButtons = [...document.querySelectorAll('.scene-picker [data-beat]')];
const beats = [...document.querySelectorAll('.demo-frame')];
const architecture = document.querySelector('.architecture');
const architectureButtons = [...architecture.querySelectorAll('.architecture-steps button')];
const architecturePanels = [...architecture.querySelectorAll('.architecture-panel')];
const architectureMode = document.querySelector('#architecture-mode');
const architectureVoice = architecture.querySelector('[data-mode-copy="voice"]');
const architectureVisuals = architecture.querySelector('[data-mode-copy="visuals"]');
const openingShot = architecture.querySelector('[data-shot="opening"]');
const sceneShots = architecture.querySelector('[data-shot="scenes"]');
const architectureRoutes = {
  signature: {
    voice: architectureVoice.textContent,
    visuals: architectureVisuals.textContent,
    shots: ['4s Veo hook', 'Storyboard stills']
  },
  motion: {
    voice: 'Generate scene narration with ElevenLabs, Sarvam or Google Cloud Text-to-Speech. An uploaded recording can supply the narration.',
    visuals: 'Veo makes a four-second silent opening, then generates motion clips for the remaining scenes from their visual prompts.',
    shots: ['4s Veo hook', 'Veo scene clips']
  },
  images: {
    voice: 'Use a supported voice provider or an uploaded recording. The Images Only mode also works without generated narration.',
    visuals: 'Generate still images for the opening and scene storyboards. The editor adds movement to the pictures.',
    shots: ['Image opening', 'Animated stills']
  },
  footage: {
    voice: 'Use your uploaded narration if supplied. The editor estimates caption timing from the recording and script.',
    visuals: 'Prepare the opening from the first uploaded video or image, then arrange your supplied media across the remaining scenes.',
    shots: ['First upload', 'Your footage']
  }
};
let activeIndex = -1;
let sceneTransition;

function slideFromHash() {
  const id = location.hash.slice(1);
  const index = slides.findIndex(slide => slide.id === id || slide.dataset.aliases?.split(' ').includes(id));
  return index < 0 ? 0 : index;
}

function playSceneTransition(direction) {
  sceneTransition?.cancel();
  if (reducedMotion.matches) return;
  sceneTransition = sceneWipe.animate([
    { transform: 'translateX(' + (-125 * direction) + '%) skewX(-12deg)', opacity: 0 },
    { opacity: .8, offset: .36 },
    { transform: 'translateX(' + (125 * direction) + '%) skewX(-12deg)', opacity: 0 }
  ], { duration: 630, easing: 'cubic-bezier(.2,.7,.3,1)' });
}

function showSlide(index, focusHeading = true) {
  if (index < 0 || index >= slides.length || index === activeIndex) return;
  if (activeIndex >= 0) playSceneTransition(Math.sign(index - activeIndex));
  stopStory();
  stopArchitecture();
  slides[activeIndex]?.classList.remove('is-active');
  rail.children[activeIndex]?.removeAttribute('aria-current');
  activeIndex = index;

  const slide = slides[index];
  slide.classList.add('is-active');
  slide.querySelectorAll('canvas[data-image-source]').forEach(drawSlideImage);
  rail.children[index].setAttribute('aria-current', 'step');
  previous.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
  progress.style.width = ((index + 1) / slides.length) * 100 + '%';
  document.title = slide.dataset.title + ' · Content Studio';

  if (focusHeading) {
    history.replaceState(null, '', '#' + slide.id);
    slide.querySelector('h1, h2').focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

function showBeat(index) {
  beatButtons.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
    beats[i].hidden = i !== index;
    beats[i].classList.toggle('is-beat', i === index);
  });
}

function showArchitectureStep(index) {
  architectureButtons.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
    button.classList.toggle('is-complete', i < index);
    architecturePanels[i].hidden = i !== index;
    architecturePanels[i].classList.toggle('is-step', i === index);
  });
  architecture.style.setProperty('--flow-progress', (index / (architectureButtons.length - 1)) * 100 + '%');
}

architectureMode.addEventListener('change', () => {
  const route = architectureRoutes[architectureMode.value];
  architectureVoice.textContent = route.voice;
  architectureVisuals.textContent = route.visuals;
  [openingShot.textContent, sceneShots.textContent] = route.shots;
});

function bindSequence(playButton, stepButtons, selectStep, stepDuration) {
  const playLabel = playButton.textContent;
  let timer = null;

  function stop() {
    window.clearInterval(timer);
    timer = null;
    playButton.textContent = playLabel;
  }

  playButton.addEventListener('click', () => {
    if (timer !== null) {
      stop();
      return;
    }

    let step = 0;
    selectStep(step);
    playButton.textContent = '■ Stop';
    timer = window.setInterval(() => {
      step += 1;
      if (step === stepButtons.length) stop();
      else selectStep(step);
    }, stepDuration);
  });

  stepButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      stop();
      selectStep(index);
    });
  });
  return stop;
}

const stopStory = bindSequence(playStory, beatButtons, showBeat, 2800);
const stopArchitecture = bindSequence(document.querySelector('#play-architecture'), architectureButtons, showArchitectureStep, 5400);

slides.forEach((slide, index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'rail-dot';
  dot.title = slide.dataset.title;
  dot.setAttribute('aria-label', 'Slide ' + (index + 1) + ': ' + slide.dataset.title);
  dot.addEventListener('click', () => showSlide(index));
  rail.append(dot);
});

previous.addEventListener('click', () => showSlide(activeIndex - 1));
next.addEventListener('click', () => showSlide(activeIndex + 1));
document.querySelectorAll('[data-go]').forEach(button => {
  button.addEventListener('click', () => showSlide(slides.findIndex(slide => slide.id === button.dataset.go)));
});
window.addEventListener('hashchange', () => showSlide(slideFromHash(), false));

replay.addEventListener('click', () => {
  const slide = slides[activeIndex];
  slide.classList.add('is-replaying');
  slide.getBoundingClientRect();
  slide.classList.remove('is-replaying');
});

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('select')) return;
  const key = event.key;
  if (key === ' ' && event.target.closest('button, a')) return;
  const targets = {
    ArrowRight: activeIndex + 1,
    PageDown: activeIndex + 1,
    ' ': activeIndex + 1,
    ArrowLeft: activeIndex - 1,
    PageUp: activeIndex - 1,
    Home: 0,
    End: slides.length - 1
  };
  if (!Object.hasOwn(targets, key)) return;
  event.preventDefault();
  showSlide(targets[key]);
});

fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.title = 'Use your browser full-screen shortcut to present';
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.querySelector('span').textContent = document.fullscreenElement ? 'Exit' : 'Present';
});

async function drawSlideImage(canvas) {
  if (!canvas.hidden || canvas.dataset.loading || typeof createImageBitmap !== 'function') return;
  const source = document.getElementById(canvas.dataset.imageSource);
  const context = canvas.getContext('2d');
  if (!source || !context) return;

  canvas.dataset.loading = 'true';
  try {
    const bytes = Uint8Array.from(atob(source.content.textContent.trim()), char => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    canvas.width = image.width;
    canvas.height = image.height;
    context.drawImage(image, 0, 0);
    image.close();
    canvas.hidden = false;
  } catch {
    // The caption identifies the customer or channel if its image is unavailable.
  } finally {
    delete canvas.dataset.loading;
  }
}

document.documentElement.classList.add('deck-ready');
showSlide(slideFromHash(), false);
