(() => {
  'use strict';
  // Glassmorphism is the default appearance. Add ?glass=0 when a plain
  // fallback is needed for debugging or very old browsers.
  if (new URLSearchParams(location.search).get('glass') === '0') return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('glassmorphism.css', document.baseURI).href;
  link.dataset.glassPreview = 'true';
  document.head.appendChild(link);
  document.documentElement.dataset.glassPreview = 'true';
})();
