(async () => {
  const res = await fetch('/api/recommendations');
  if (!res.ok) return;
  const titles = await res.json();
  if (!titles.length) return;
  document.getElementById('recommended').hidden = false;
  document.getElementById('picks').replaceChildren(...titles.map(t =>
    makeCard(t, t.score > 0 ? `${t.name} (because you watch ${t.genre})` : t.name)));
})();
