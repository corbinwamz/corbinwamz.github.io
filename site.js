(() => {
  const content = window.portfolioContent;
  const root = document.body.dataset.siteRoot;

  function read(key) {
    return key.split('.').reduce((value, part) => value?.[part], content);
  }

  function siteUrl(path) {
    return /^https?:\/\//i.test(path) ? path : `${root}${path}`;
  }

  if (content.name.trim()) {
    for (const element of document.querySelectorAll('[data-name]')) {
      element.lastElementChild.textContent = content.name;
    }
    document.title = document.title.replace('Portfolio', content.name);
  }

  for (const link of document.querySelectorAll('[data-link]')) {
    const path = read(link.dataset.link)?.trim();
    if (!path) continue;
    link.href = siteUrl(path);
    link.removeAttribute('aria-disabled');
  }

  for (const gallery of document.querySelectorAll('[data-gallery]')) {
    const photos = read(gallery.dataset.gallery).filter(photo => photo.src);
    if (!photos.length) continue;

    gallery.replaceChildren(...photos.map(photo => {
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = siteUrl(photo.src);
      image.alt = photo.alt || '';
      image.loading = 'lazy';
      figure.append(image);
      if (photo.caption) {
        const caption = document.createElement('figcaption');
        caption.textContent = photo.caption;
        figure.append(caption);
      }
      return figure;
    }));
  }

  const learning = document.querySelector('[data-list="learning"]');
  if (learning && content.learning.length) {
    for (const note of content.learning) {
      const item = document.createElement('article');
      const heading = document.createElement('h2');
      const description = document.createElement('p');
      heading.textContent = note.title;
      description.textContent = note.description;
      item.append(heading, description);
      learning.append(item);
    }
    document.querySelector('[data-empty="learning"]').hidden = true;
    learning.hidden = false;
  }

  const demo = document.querySelector('[data-demo]');
  const demoPath = content.runman.demo.trim();
  if (demo && demoPath) {
    if (/\.(mp4|webm|ogv)([?#].*)?$/i.test(demoPath)) {
      const video = document.createElement('video');
      video.src = siteUrl(demoPath);
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', 'Runman demo video');
      demo.replaceChildren(video);
    } else {
      const link = document.createElement('a');
      link.href = siteUrl(demoPath);
      link.className = 'text-link';
      link.textContent = 'Watch the demo video ↗';
      demo.replaceChildren(link);
    }
  }
})();
