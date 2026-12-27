const $ = id => document.getElementById(id);

function makeCard(title, label) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = 'details.html?id=' + title.id;
  if (title.poster_url) {
    const img = document.createElement('img');
    img.src = title.poster_url;
    img.alt = title.name;
    img.loading = 'lazy';
    img.onerror = () => img.remove();
    card.append(img);
  }
  card.append(label);
  return card;
}

function showBanner(title) {
  $('banner').hidden = false;
  $('banner-name').textContent = title.name;
  $('banner-text').textContent = title.description || title.genre || '';
  $('banner-link').href = 'details.html?id=' + title.id;
  if (title.poster_url) {
    $('banner').style.backgroundImage = `linear-gradient(90deg, #111 15%, transparent), url("${title.poster_url}")`;
  }
}

// One row for each genre that has at least two titles
function showGenres(titles) {
  const genres = [...new Set(titles.map(t => t.genre).filter(Boolean))].sort();
  $('genres').replaceChildren(...genres.flatMap(genre => {
    const found = titles.filter(t => t.genre === genre);
    if (found.length < 2) return [];
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = genre;
    const row = document.createElement('div');
    row.className = 'row';
    row.append(...found.map(t => makeCard(t, t.name)));
    section.append(heading, row);
    return section;
  }));
}

async function load(search = '') {
  const res = await fetch('/api/titles?search=' + encodeURIComponent(search));
  if (!res.ok) { $('message').textContent = 'Could not load titles.'; return; }
  const titles = await res.json();
  $('message').textContent = titles.length ? '' : 'No results.';
  for (const [type, row] of [['movie', 'movies'], ['series', 'series']]) {
    const found = titles.filter(t => t.type === type);
    $(row).replaceChildren(...found.map(t => makeCard(t, t.name)));
    $(type + '-section').hidden = !found.length;
  }
  $('extras').hidden = !!search;
  showGenres(search ? [] : titles);
  if (!search && titles.length) showBanner(titles.find(t => t.poster_url) || titles[0]);
}
$('search').addEventListener('input', e => load(e.target.value));
load();
