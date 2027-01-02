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
    link.href = siteUrl(link.dataset.viewer || path);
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

  const resumeViewer = document.querySelector('[data-resume-viewer]');
  const resume = content.resume.trim();
  if (resumeViewer && resume) {
    resumeViewer.querySelector('object').data = siteUrl(resume);
    resumeViewer.hidden = false;
    document.querySelector('[data-resume-empty]').hidden = true;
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
})();
