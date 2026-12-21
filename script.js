/* Portfolio-only day/night theme. Never modifies streaming access or session data. */
(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;
  const key = 'tony-portfolio-theme';
  function apply(theme) {
    root.dataset.portfolioTheme = theme;
    const label = theme === 'day' ? 'Switch to Night theme' : 'Switch to Day theme';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'day' ? '#faf5ee' : '#0d0d10');
  }
  apply(root.dataset.portfolioTheme === 'day' ? 'day' : 'night');
  toggle.addEventListener('click', () => {
    const theme = root.dataset.portfolioTheme === 'day' ? 'night' : 'day';
    apply(theme);
    try { localStorage.setItem(key, theme); } catch {}
  });
  window.addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue === 'day' ? 'day' : 'night');
  });
})();
