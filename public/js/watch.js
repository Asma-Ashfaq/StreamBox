const player = document.getElementById('player');
const now = document.getElementById('now');
const id = new URLSearchParams(location.search).get('id');
let videos = [], current = 0, lastSaved = 0;

const length = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function save(time) {
  const video = videos[current];
  if (!video) return;
  fetch('/api/history/' + video.id, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ time }),
  });
}

function play(index) {
  current = index;
  lastSaved = 0;
  const video = videos[index];
  now.textContent = `${video.name} (${length(video.duration_seconds)})`;
  player.src = video.video_url;
  player.onloadedmetadata = () => {
    if (video.stopped_at < player.duration - 5) player.currentTime = video.stopped_at;
    player.play().catch(() => {}); // browser may wait for a click
  };
}

player.addEventListener('timeupdate', () => {
  if (Math.abs(player.currentTime - lastSaved) < 5) return;
  lastSaved = player.currentTime;
  videos[current].stopped_at = lastSaved;
  save(lastSaved);
});
player.addEventListener('pause', () => {
  if (player.ended) return;
  videos[current].stopped_at = player.currentTime;
  save(player.currentTime);
});
player.addEventListener('ended', () => {
  videos[current].stopped_at = 0;
  save(0);
  if (current + 1 < videos.length) play(current + 1);
});
player.addEventListener('error', () => { now.textContent = 'Video file not found or not supported.'; });

(async () => {
  const res = await fetch(`/api/titles/${encodeURIComponent(id)}/videos`);
  if (res.status === 401) { location.href = 'login.html'; return; }
  if (res.status === 403) {
    now.textContent = (await res.json()).error;
    const link = document.createElement('a');
    link.href = 'billing.html';
    link.textContent = 'Go to plans and billing';
    player.replaceWith(link);
    return;
  }
  videos = res.ok ? await res.json() : [];
  if (!videos.length) { now.textContent = 'No videos found.'; return; }
  document.getElementById('episodes').replaceChildren(...videos.map((v, i) => {
    const button = document.createElement('button');
    button.textContent = (v.episode ? `S${v.season} E${v.episode}: ` : '') + `${v.name} (${length(v.duration_seconds)})`;
    button.style.margin = '8px 8px 0 0';
    button.onclick = () => play(i);
    return button;
  }));
  const wanted = new URLSearchParams(location.search).get('v');
  play(Math.max(0, videos.findIndex(v => String(v.id) === wanted)));
})();
