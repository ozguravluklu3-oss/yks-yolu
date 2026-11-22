/* Kaydedilmiş temayı ilk çizimden önce uygula. */
try {
 const theme=JSON.parse(localStorage.getItem('yks-yolu-v1'))?.appearance?.theme;
 if(['violet','ocean','forest','sunset','coffee','night'].includes(theme))document.documentElement.dataset.theme=theme;
} catch {}
