const themePreference = window.matchMedia('(prefers-color-scheme: dark)');
let savedTheme;
try { savedTheme = localStorage.getItem('wanderlust-theme'); } catch {}

function applyTheme() {
  const theme = savedTheme || (themePreference.matches ? 'dark' : 'light');
  document.documentElement.dataset.bsTheme = theme;
  const button = document.querySelector('.theme-toggle');
  if (!button) return;
  const dark = theme === 'dark';
  button.hidden = false;
  button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  button.firstElementChild.className = dark ? 'bi bi-sun' : 'bi bi-moon';
}

applyTheme();
themePreference.addEventListener('change', applyTheme);
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  document.querySelector('.theme-toggle').addEventListener('click', () => {
    savedTheme = document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('wanderlust-theme', savedTheme); } catch {}
    applyTheme();
  });
});
