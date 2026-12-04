// Loaded in <head> (blocking) so the saved theme is applied before first paint.
(function () {
  var t = null;
  try { t = localStorage.getItem('et_theme'); } catch (e) { /* storage unavailable */ }
  if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
})();
