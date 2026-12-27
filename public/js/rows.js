// Continue watching and My List (only for logged-in users)
(async () => {
  async function fill(url, section, row, toCard) {
    const res = await fetch(url);
    if (!res.ok) return;
    const items = await res.json();
    if (!items.length) return;
    $(section).hidden = false;
    $(row).replaceChildren(...items.map(toCard));
  }
  fill('/api/mylist/continue', 'continue-section', 'continue', t => {
    const card = makeCard(t, t.video_name === t.name ? t.name : `${t.name}: ${t.video_name}`);
    card.href = `watch.html?id=${t.id}&v=${t.video_id}`;
    return card;
  });
  fill('/api/mylist', 'mylist-section', 'mylist', t => makeCard(t, t.name));
})();
