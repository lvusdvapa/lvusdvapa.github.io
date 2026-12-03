async function loadPhotos(container) {
  try {
    const response = await fetch(container.dataset.media);
    if (!response.ok) throw new Error();
    const photos = await response.json();
    for (const photo of photos) {
      if (!/^data:image\/jpeg;base64,/.test(photo.src)) continue;
      const figure = document.createElement('figure');
      const image = new Image();
      image.alt = photo.caption;
      image.src = photo.src;
      image.loading = 'lazy';
      const caption = document.createElement('figcaption');
      caption.textContent = photo.caption;
      figure.append(image, caption);
      container.append(figure);
    }
  } catch {
    container.textContent = 'Photos could not be loaded. ';
    const retry = document.createElement('button');
    retry.textContent = 'Try again';
    retry.onclick = () => { container.replaceChildren(); loadPhotos(container); };
    container.append(retry);
  }
}
const boxes = document.querySelectorAll('[data-media]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { observer.unobserve(entry.target); loadPhotos(entry.target); }
  }), {rootMargin: '400px'});
  boxes.forEach(box => observer.observe(box));
} else boxes.forEach(loadPhotos);
