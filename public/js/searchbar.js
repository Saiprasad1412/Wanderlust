const search = document.querySelector('[data-stay-search]');
const input = search.querySelector('input[type="search"]');
const suggestions = search.querySelector('ul');
const status = search.querySelector('[role="status"]');
let request;
let timer;

function clearSuggestions() {
  clearTimeout(timer);
  request?.abort();
  suggestions.hidden = true;
  suggestions.replaceChildren();
  status.textContent = '';
}

input.addEventListener('input', () => {
  clearSuggestions();
  const query = input.value.trim();
  if (query.length < 2) return;
  timer = setTimeout(async () => {
    const pending = new AbortController();
    request = pending;
    status.textContent = 'Loading suggestions';
    try {
      const response = await fetch('/listing/suggestions?q=' + encodeURIComponent(query), { signal: pending.signal });
      if (!response.ok) throw new Error('Suggestion request failed');
      const results = await response.json();
      if (pending.signal.aborted) return;
      for (const result of results) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = result.type === 'destination' ? '/listing?search=' + encodeURIComponent(result.search) : '/listing/' + encodeURIComponent(result._id);
        link.textContent = result.title + (result.subtitle ? ' · ' + result.subtitle : '');
        item.append(link);
        suggestions.append(item);
      }
      suggestions.hidden = !results.length;
      status.textContent = results.length ? results.length + ' suggestions available. Press Down Arrow to navigate.' : 'No suggestions';
    } catch {
      if (!pending.signal.aborted) status.textContent = 'Suggestions unavailable. Submit to search.';
    }
  }, 220);
});

search.addEventListener('keydown', event => {
  const links = [...suggestions.querySelectorAll('a')];
  if (event.key === 'Escape' && !suggestions.hidden) {
    event.preventDefault();
    input.focus();
    clearSuggestions();
  }
  if (!links.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const index = links.indexOf(document.activeElement);
  const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
  (links[next] || input).focus();
});

search.addEventListener('focusout', event => {
  if (!search.contains(event.relatedTarget) || (event.relatedTarget !== input && !suggestions.contains(event.relatedTarget))) clearSuggestions();
});

search.addEventListener('submit',clearSuggestions);
