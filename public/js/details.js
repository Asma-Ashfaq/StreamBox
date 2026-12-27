const $ = id => document.getElementById(id);
const id = encodeURIComponent(new URLSearchParams(location.search).get('id'));
const length = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

(async () => {
  const res = await fetch('/api/titles/' + id);
  if (!res.ok) { $('name').textContent = 'Title not found.'; return; }
  const { title, videos } = await res.json();
  $('name').textContent = title.name;
  $('info').textContent = `${title.type} | ${title.genre || ''}`;
  $('description').textContent = title.description || '';
  if (title.poster_url) {
    $('poster').src = title.poster_url;
    $('poster').alt = title.name;
    $('poster').hidden = false;
  }
  const listRes = await fetch('/api/mylist');
  if (listRes.ok) {
    let saved = (await listRes.json()).some(t => t.id === title.id);
    const button = $('list');
    const label = () => { button.textContent = saved ? 'Remove from My List' : '+ My List'; };
    label();
    button.hidden = false;
    button.onclick = async () => {
      const res = await fetch('/api/mylist/' + title.id, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saved: !saved }),
      });
      if (res.ok) { saved = !saved; label(); }
    };
  }
  if (!videos.length) return;
  $('play').href = 'watch.html?id=' + id;
  $('play').hidden = false;

  let season = null;
  for (const v of videos) {
    if (v.season && v.season !== season) {
      season = v.season;
      const heading = document.createElement('h2');
      heading.textContent = 'Season ' + season;
      $('episodes').append(heading);
    }
    const row = document.createElement('a');
    row.className = 'card episode';
    row.href = `watch.html?id=${id}&v=${v.id}`;
    row.textContent = (v.episode ? `${v.episode}. ` : '') + `${v.name} (${length(v.duration_seconds)})`;
    $('episodes').append(row);
  }
})();
