// Pull down and hold to refresh, on touch screens.
// The screens are drawn anew at any time, so the sign lives outside of them and moves them through a CSS variable.
import { text } from './text.js';

const READY = 56; // pixels that the screen has to come down
const MOST = 88;
const HOLD = 350; // how long to hold there. Letting go there counts too.
const RESULT = 1000; // how long the result stays

const pause = (time) => new Promise((done) => { setTimeout(done, time); });

// allowed() says whether this screen can be refreshed. refresh() does it and returns the words for the result.
export function startPull(app, { allowed, refresh }) {
  const sign = document.createElement('div');
  sign.id = 'pull';
  sign.setAttribute('role', 'status');
  sign.innerHTML = '<i class="spin" hidden></i><span></span>';
  document.body.append(sign);
  const [spinner, words] = sign.children;

  let from = null; // where the finger went down, while it may still become a pull
  let pulling = false;
  let timer = null;
  let current = null; // the refresh that is running

  function show(height, time = 0) {
    app.style.setProperty('--pull', height ? `0 ${height}px` : 'none');
    for (const { style } of [app, sign]) style.setProperty('--pull-time', `${time}ms`);
    sign.style.height = `${height}px`;
    sign.style.opacity = Math.min(1, height / READY);
  }
  function say(message, busy) {
    if (words.textContent !== message) words.textContent = message;
    spinner.hidden = !busy;
  }
  const main = () => app.querySelector('main');
  const forget = () => {
    clearTimeout(timer);
    timer = from = null;
    pulling = false;
    app.removeAttribute('data-pull');
  };

  async function start() {
    forget();
    const own = current = {};
    say(text('refreshing'), true);
    show(READY, 150);
    const [result] = await Promise.all([refresh().catch((error) => { console.error(error); return text('refreshFailed'); }), pause(600)]);
    if (current !== own) return;
    say(result, false);
    await pause(RESULT);
    if (current !== own) return;
    current = null;
    show(0, 250);
  }

  app.addEventListener('touchstart', (event) => {
    if (pulling) { // a second finger
      forget();
      show(0, 250);
      return;
    }
    from = null;
    if (current || event.touches.length > 1 || !allowed() || event.target.closest('input, textarea') || main().scrollTop > 0) return;
    from = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });

  app.addEventListener('touchmove', (event) => {
    if (!from) return;
    const x = event.touches[0].clientX - from.x;
    const y = event.touches[0].clientY - from.y;
    if (!pulling) {
      if (Math.hypot(x, y) < 5) return; // still a tap
      if (y <= Math.abs(x) || main().scrollTop > 0 || !event.cancelable) { from = null; return; }
      pulling = true;
      app.setAttribute('data-pull', '');
      sign.style.top = `${main().getBoundingClientRect().top}px`;
      say(text('refresh'), false);
    }
    event.preventDefault(); // or the iPhone bounces and Android reloads the page
    const height = Math.max(0, Math.min(MOST, y / 2));
    show(height);
    if (height < READY) {
      clearTimeout(timer);
      timer = null;
    } else timer ??= setTimeout(start, HOLD);
  }, { passive: false });

  for (const name of ['touchend', 'touchcancel']) {
    app.addEventListener(name, () => {
      if (pulling && timer && name === 'touchend') return start();
      if (pulling) show(0, 250);
      forget();
    });
  }

  return {
    // For when another screen opens. A refresh that is running finishes without showing it.
    reset() {
      current = null;
      forget();
      show(0);
    },
  };
}
