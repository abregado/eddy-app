// The start page goes straight to the visitor's language.
if ('choose' in document.body.dataset) {
  location.replace(navigator.language.toLowerCase().startsWith('de') ? 'de.html' : 'en.html');
}

// A copy button on every code block.
if (navigator.clipboard) {
  const { copy, copied } = document.body.dataset;
  for (const block of document.querySelectorAll('.code')) {
    const button = document.createElement('button');
    button.textContent = copy;
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(block.querySelector('code').textContent);
      button.textContent = copied;
      setTimeout(() => { button.textContent = copy; }, 2000);
    });
    block.append(button);
  }
}

// Marks the chapter that is being read in the list of chapters.
const chapters = [...document.querySelectorAll('article h2')];
const links = new Map([...document.querySelectorAll('nav a')].map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
function mark() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? chapters.at(-1) : chapters.findLast((h) => h.getBoundingClientRect().top < innerHeight / 3);
  for (const [id, a] of links) a.setAttribute('aria-current', id === current?.id);
}
if (chapters.length) {
  addEventListener('scroll', mark, { passive: true });
  mark();
}
