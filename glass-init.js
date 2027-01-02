(() => {
  'use strict';
  if (new URLSearchParams(location.search).get('glass') !== '1') return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('glassmorphism.css', document.baseURI).href;
  link.dataset.glassPreview = 'true';
  document.head.appendChild(link);
  document.documentElement.dataset.glassPreview = 'true';
})();
