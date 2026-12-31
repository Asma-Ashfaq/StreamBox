const $ = id => document.getElementById(id);

async function loadTitles() {
  const titles = await (await fetch('/api/titles')).json();
  showContent(titles);
  $('titles').replaceChildren(...titles.map(t => new Option(`${t.name} (${t.type})`, t.id)));
}

function deleteButton(text, url, question) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = async () => {
    if (!confirm(question)) return;
    const res = await fetch(url, { method: 'DELETE' });
    $('message').textContent = res.ok ? 'Deleted.' : (await res.json()).error;
    loadTitles();
  };
  return b;
}

async function showContent(titles) {
  const items = await Promise.all(titles.map(async t => {
    const { videos } = await (await fetch('/api/titles/' + t.id)).json();
    const li = document.createElement('li');
    li.append(`${t.name} (${t.type}) `,
      deleteButton('Delete title', '/api/admin/titles/' + t.id, `Delete ${t.name} and all its videos?`));
    for (const v of videos) {
      const row = document.createElement('div');
      row.append(v.episode ? `S${v.season} E${v.episode}: ${v.name} ` : `${v.name} `,
        deleteButton('Remove video', '/api/admin/videos/' + v.id, `Remove the video ${v.name}?`));
      li.append(row);
    }
    return li;
  }));
  $('content').replaceChildren(...items);
}

// Read the video length in the browser
function duration(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.onloadedmetadata = () => resolve(video.duration);
    video.onerror = () => reject(new Error('This video cannot be played by the browser'));
    video.src = URL.createObjectURL(file);
  });
}

async function send(form, url) {
  const button = form.querySelector('button');
  button.disabled = true;
  $('message').textContent = 'Uploading...';
  try {
    const data = new FormData(form);
    if (url === 'videos') data.append('duration', await duration($('video').files[0]));
    const res = await fetch('/api/admin/' + url, { method: 'POST', body: data });
    const result = await res.json();
    $('message').textContent = res.ok ? 'Saved!' : result.error;
    if (res.ok) { form.reset(); loadTitles(); }
  } catch (err) {
    $('message').textContent = err.message;
  }
  button.disabled = false;
}

$('title-form').onsubmit = e => { e.preventDefault(); send(e.target, 'titles'); };
$('video-form').onsubmit = e => { e.preventDefault(); send(e.target, 'videos'); };
loadTitles();
