(function () {
  const nav = document.getElementById('l-nav');
  const burger = document.getElementById('l-burger');
  burger.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('.l-links a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));
  document.getElementById('year').textContent = new Date().getFullYear();
  // Logged-in visitors get a shortcut to the dashboard
  if (EM.getToken()) {
    const cta = nav.querySelector('.l-cta');
    cta.querySelectorAll('a').forEach((a) => a.remove());
    cta.insertAdjacentHTML('beforeend', '<a class="btn" href="dashboard.html">Open dashboard</a>');
  }
})();
