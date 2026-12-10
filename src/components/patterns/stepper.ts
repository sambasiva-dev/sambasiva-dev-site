// Shared step player for every pattern scene.
// A scene lists its steps; each step changes some data-* attributes, label texts, or CSS variables on the scene root.
// Changes are cumulative: a step only lists what changes, and everything earlier still applies.

export interface SceneStep {
  title: string;
  text: string;
  attrs?: Record<string, string>; // become data-* attributes on the scene root, e.g. { state: 'open' }
  labels?: Record<string, string>; // set the text of elements marked data-label="key"
  vars?: Record<string, string>; // CSS custom properties on the scene root, e.g. { '--tokens': '3' }
}

const DEFAULT_INTERVAL = 4500;

function stateUpTo(steps: SceneStep[], index: number) {
  const attrs: Record<string, string> = {};
  const labels: Record<string, string> = {};
  const vars: Record<string, string> = {};
  for (let i = 0; i <= index; i++) {
    Object.assign(attrs, steps[i].attrs);
    Object.assign(labels, steps[i].labels);
    Object.assign(vars, steps[i].vars);
  }
  return { attrs, labels, vars };
}

function setupScene(root: HTMLElement) {
  if (root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const steps: SceneStep[] = JSON.parse(root.dataset.steps ?? '[]');
  if (steps.length === 0) return;

  const title = root.querySelector<HTMLElement>('[data-step-title]');
  const text = root.querySelector<HTMLElement>('[data-step-text]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-step-toggle]');
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-step-dot]')];
  const interval = Number(root.dataset.interval) || DEFAULT_INTERVAL;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let index = 0;
  let playing = !reduceMotion;
  let timer: number | undefined;

  function render(next: number) {
    index = (next + steps.length) % steps.length;
    const { attrs, labels, vars } = stateUpTo(steps, index);

    Object.entries(attrs).forEach(([key, value]) => {
      root.dataset[key] = value;
    });
    Object.entries(labels).forEach(([key, value]) => {
      root.querySelectorAll<HTMLElement>(`[data-label="${key}"]`).forEach(el => {
        el.textContent = value;
      });
    });
    Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value));

    if (title) title.textContent = steps[index].title;
    if (text) text.textContent = steps[index].text;

    // CSS animations only run while .is-playing is present. Removing and re-adding it restarts them for each step.
    root.classList.remove('is-playing');
    void root.offsetWidth;
    root.classList.add('is-playing');

    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    });
  }

  function schedule() {
    window.clearInterval(timer);
    if (playing) timer = window.setInterval(() => render(index + 1), interval);
    if (toggle) {
      toggle.textContent = playing ? 'Pause' : 'Play';
      toggle.setAttribute('aria-pressed', String(playing));
    }
  }

  function go(to: number) {
    render(to);
    schedule();
  }

  root.querySelector('[data-step-prev]')?.addEventListener('click', () => go(index - 1));
  root.querySelector('[data-step-next]')?.addEventListener('click', () => go(index + 1));
  toggle?.addEventListener('click', () => {
    playing = !playing;
    schedule();
  });
  dots.forEach(dot => dot.addEventListener('click', () => go(Number(dot.dataset.stepDot))));

  render(0);
  schedule();
}

export function initPatternScenes() {
  document.querySelectorAll<HTMLElement>('[data-pattern-scene]').forEach(setupScene);
}
