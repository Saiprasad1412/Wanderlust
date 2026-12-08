document.querySelectorAll('[data-show-more]').forEach(button => {
  const list = document.getElementById(button.dataset.showMore);
  const items = [...list.querySelectorAll('[data-more-item]')];
  items.forEach(item => { item.hidden = true; });
  button.hidden = false;
  button.addEventListener('click', () => {
    const shown = items.filter(item => item.hidden).slice(0, 30);
    shown.forEach(item => { item.hidden = false; });
    if (!items.some(item => item.hidden)) button.hidden = true;
    const next = shown[0]?.querySelector('a, button') || shown[0];
    if (next) {
      if (!next.matches('a, button')) next.tabIndex = -1;
      next.focus();
    }
  });
});
