(function () {
  const form = document.getElementById('auth-form');
  if (EM.getToken()) { location.replace('dashboard.html'); return; }
  const mode = form.dataset.mode;
  const formError = document.getElementById('form-error');
  const btn = document.getElementById('submit-btn');
  const label = btn.textContent;

  // Password visibility toggle
  document.querySelectorAll('[data-toggle-password]').forEach((b) => {
    const input = b.parentElement.querySelector('input');
    b.innerHTML = EM.svg('eye');
    b.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.innerHTML = EM.svg(show ? 'eyeoff' : 'eye');
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  const setError = (name, msg) => {
    const field = form.elements[name].closest('.field');
    field.classList.toggle('invalid', !!msg);
    field.querySelector('.field-error').textContent = msg || '';
  };

  function validate() {
    const v = Object.fromEntries(new FormData(form).entries());
    let ok = true;
    const check = (name, bad, msg) => { setError(name, bad ? msg : ''); if (bad) ok = false; };
    if (mode === 'register') check('name', v.name.trim().length < 2, 'Please enter your name (2+ characters)');
    check('email', !/^\S+@\S+\.\S+$/.test(v.email.trim()), 'Enter a valid email address');
    if (mode === 'register') {
      check('password', v.password.length < 8 || !/[A-Za-z]/.test(v.password) || !/\d/.test(v.password), 'Use 8+ characters with a letter and a number');
      check('confirm', v.confirm !== v.password, 'Passwords do not match');
    } else {
      check('password', !v.password, 'Enter your password');
    }
    return ok ? v : null;
  }

  form.addEventListener('input', (e) => { if (e.target.name) setError(e.target.name, ''); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.hidden = true;
    const v = validate();
    if (!v) return;
    btn.disabled = true;
    btn.textContent = mode === 'login' ? 'Logging in…' : 'Creating account…';
    try {
      const body = mode === 'login'
        ? { email: v.email.trim(), password: v.password }
        : { name: v.name.trim(), email: v.email.trim(), password: v.password, currency: v.currency };
      const data = await EM.api(`/auth/${mode}`, { method: 'POST', body });
      EM.setSession(data.token, data.user);
      location.href = 'dashboard.html';
    } catch (err) {
      formError.textContent = err.message;
      formError.hidden = false;
      btn.disabled = false;
      btn.textContent = label;
    }
  });
})();
