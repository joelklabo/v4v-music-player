export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/audio') {
      return handleAudioProxy(url);
    }

    if (url.pathname === '/lnurlp') {
      return handleLnurlProxy(url);
    }

    if (url.pathname === '/' || url.pathname === '') {
      return new Response(HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};

async function handleAudioProxy(url) {
  const audioUrl = url.searchParams.get('url');
  if (!audioUrl) {
    return new Response(JSON.stringify({ error: 'Missing url parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
  try {
    new URL(audioUrl);
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid URL' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
  try {
    const resp = await fetch(audioUrl, {
      headers: { 'User-Agent': 'V4V-MusicPlayer/1.0', Range: url.searchParams.get('range') || '' },
    });
    const headers = new Headers(resp.headers);
    headers.set('Access-Control-Allow-Origin', '*');
    return new Response(resp.body, { status: resp.status, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Fetch failed: ' + err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}

async function handleLnurlProxy(url) {
  const addr = url.searchParams.get('addr');
  if (!addr) {
    return new Response(JSON.stringify({ error: 'Missing addr parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
  const parts = addr.split('@');
  if (parts.length !== 2) {
    return new Response(JSON.stringify({ error: 'Invalid Lightning Address' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
  const [user, domain] = parts;
  const lnurlUrl = url.searchParams.get('callback')
    ? url.searchParams.get('callback') + '?amount=' + url.searchParams.get('amount')
    : `https://${domain}/.well-known/lnurlp/${user}`;
  try {
    const resp = await fetch(lnurlUrl);
    const data = await resp.text();
    return new Response(data, {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'LNURL fetch failed: ' + err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}

const HTML = /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>V4V Music Player - Stream Sats to Artists</title>
<style>
  :root {
    --bg: #0d1117;
    --surface: #161b22;
    --surface2: #1c2333;
    --border: #30363d;
    --text: #e6edf3;
    --text-muted: #8b949e;
    --accent: #f7931a;
    --accent-hover: #ffb347;
    --green: #3fb950;
    --red: #f85149;
    --purple: #a371f7;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
    min-height: 100vh;
  }
  a { color: var(--accent); text-decoration: none; }
  a:hover { color: var(--accent-hover); }

  .header {
    text-align: center;
    padding: 2rem 1rem 1rem;
    border-bottom: 1px solid var(--border);
  }
  .header h1 { font-size: 1.8rem; }
  .header h1 span { color: var(--accent); }
  .header p { color: var(--text-muted); margin-top: 0.3rem; font-size: 0.9rem; }

  .container { max-width: 800px; margin: 0 auto; padding: 1rem; }

  .wallet-status {
    display: flex; align-items: center; justify-content: center; gap: 0.5rem;
    padding: 0.5rem 1rem; margin: 1rem 0;
    background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
    font-size: 0.85rem;
  }
  .wallet-status .dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: var(--red);
  }
  .wallet-status.connected .dot { background: var(--green); }
  .wallet-status button {
    background: var(--accent); color: #000; border: none; padding: 0.3rem 0.8rem;
    border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 0.8rem; margin-left: 0.5rem;
  }
  .wallet-status button:hover { background: var(--accent-hover); }

  .streaming-status {
    display: flex; align-items: center; justify-content: center; gap: 0.5rem;
    padding: 0.5rem; margin-bottom: 1rem; font-size: 0.85rem; color: var(--text-muted);
  }
  .streaming-status.active { color: var(--green); }
  .streaming-status .pulse {
    width: 6px; height: 6px; border-radius: 50%; background: var(--text-muted);
  }
  .streaming-status.active .pulse {
    background: var(--green);
    animation: pulse 1.5s infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  .player-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    overflow: hidden; margin-bottom: 1rem;
  }
  .now-playing {
    display: flex; gap: 1rem; padding: 1.2rem; align-items: center;
  }
  .album-art {
    width: 100px; height: 100px; border-radius: 8px; background: var(--surface2);
    display: flex; align-items: center; justify-content: center; font-size: 2.5rem;
    flex-shrink: 0; overflow: hidden;
  }
  .album-art img { width: 100%; height: 100%; object-fit: cover; }
  .track-info { flex: 1; min-width: 0; }
  .track-info .title { font-size: 1.1rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .track-info .artist { color: var(--text-muted); font-size: 0.9rem; }
  .track-info .recipients { color: var(--purple); font-size: 0.75rem; margin-top: 0.3rem; }

  .controls {
    display: flex; align-items: center; justify-content: center; gap: 1rem; padding: 0 1.2rem;
  }
  .controls button {
    background: none; border: none; color: var(--text); cursor: pointer;
    font-size: 1.5rem; padding: 0.5rem; border-radius: 50%; transition: background 0.2s;
  }
  .controls button:hover { background: var(--surface2); }
  .controls .play-btn {
    background: var(--accent); color: #000; width: 48px; height: 48px;
    display: flex; align-items: center; justify-content: center; font-size: 1.2rem;
  }
  .controls .play-btn:hover { background: var(--accent-hover); }

  .progress-bar {
    display: flex; align-items: center; gap: 0.5rem; padding: 0.8rem 1.2rem;
  }
  .progress-bar .time { font-size: 0.75rem; color: var(--text-muted); min-width: 36px; }
  .progress-bar .bar {
    flex: 1; height: 4px; background: var(--border); border-radius: 2px;
    cursor: pointer; position: relative;
  }
  .progress-bar .bar .fill {
    height: 100%; background: var(--accent); border-radius: 2px; width: 0; transition: width 0.3s linear;
  }

  .boost-section {
    display: flex; align-items: center; justify-content: center; gap: 0.5rem;
    padding: 0 1.2rem 1.2rem;
  }
  .boost-btn {
    background: var(--accent); color: #000; border: none; padding: 0.5rem 1.2rem;
    border-radius: 6px; cursor: pointer; font-weight: 700; font-size: 0.9rem;
    display: flex; align-items: center; gap: 0.4rem; transition: all 0.2s;
  }
  .boost-btn:hover { background: var(--accent-hover); transform: scale(1.05); }
  .boost-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
  .boost-amount {
    display: flex; gap: 0.3rem;
  }
  .boost-amount button {
    background: var(--surface2); color: var(--text); border: 1px solid var(--border);
    padding: 0.4rem 0.6rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;
  }
  .boost-amount button:hover { border-color: var(--accent); }
  .boost-amount button.selected { border-color: var(--accent); background: rgba(247, 147, 26, 0.15); }

  .stream-toggle {
    display: flex; align-items: center; gap: 0.5rem; padding: 0 1.2rem 1rem;
    justify-content: center;
  }
  .stream-toggle label { font-size: 0.85rem; color: var(--text-muted); cursor: pointer; }
  .toggle {
    position: relative; width: 40px; height: 22px;
  }
  .toggle input { opacity: 0; width: 0; height: 0; }
  .toggle .slider {
    position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
    background: var(--border); border-radius: 22px; transition: 0.3s;
  }
  .toggle .slider:before {
    content: ''; position: absolute; height: 16px; width: 16px; left: 3px; bottom: 3px;
    background: var(--text); border-radius: 50%; transition: 0.3s;
  }
  .toggle input:checked + .slider { background: var(--accent); }
  .toggle input:checked + .slider:before { transform: translateX(18px); }

  .playlist {
    margin-top: 1rem;
  }
  .playlist h3 {
    font-size: 0.9rem; color: var(--text-muted); text-transform: uppercase;
    letter-spacing: 0.05em; margin-bottom: 0.5rem; padding: 0 0.5rem;
  }
  .playlist-item {
    display: flex; align-items: center; gap: 0.8rem; padding: 0.7rem;
    border-radius: 8px; cursor: pointer; transition: background 0.2s;
  }
  .playlist-item:hover { background: var(--surface); }
  .playlist-item.active { background: var(--surface); border: 1px solid var(--accent); }
  .playlist-item .num { color: var(--text-muted); font-size: 0.8rem; width: 20px; text-align: center; }
  .playlist-item.active .num { color: var(--accent); }
  .playlist-item .info { flex: 1; min-width: 0; }
  .playlist-item .info .name { font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .playlist-item .info .meta { color: var(--text-muted); font-size: 0.75rem; }
  .playlist-item .sats-rate { color: var(--accent); font-size: 0.75rem; white-space: nowrap; }

  .stats {
    display: flex; justify-content: center; gap: 2rem; padding: 1rem;
    margin-top: 1rem; border-top: 1px solid var(--border);
    font-size: 0.85rem; color: var(--text-muted);
  }
  .stats .stat-val { color: var(--accent); font-weight: 700; }

  .add-track {
    margin-top: 1.5rem; background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 1.2rem;
  }
  .add-track h3 { font-size: 1rem; margin-bottom: 0.8rem; }
  .add-track .fields { display: grid; gap: 0.6rem; }
  .add-track input, .add-track textarea {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 6px;
    padding: 0.5rem 0.8rem; color: var(--text); font-size: 0.85rem; width: 100%;
  }
  .add-track input:focus, .add-track textarea:focus {
    outline: none; border-color: var(--accent);
  }
  .add-track .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
  .add-track button {
    background: var(--accent); color: #000; border: none; padding: 0.5rem 1rem;
    border-radius: 6px; cursor: pointer; font-weight: 600; margin-top: 0.3rem;
  }
  .add-track button:hover { background: var(--accent-hover); }

  .toast {
    position: fixed; bottom: 1.5rem; right: 1.5rem; background: var(--surface);
    border: 1px solid var(--green); color: var(--green); padding: 0.8rem 1.2rem;
    border-radius: 8px; font-size: 0.85rem; opacity: 0; transition: opacity 0.3s;
    z-index: 100; pointer-events: none;
  }
  .toast.show { opacity: 1; }
  .toast.error { border-color: var(--red); color: var(--red); }

  .footer {
    text-align: center; padding: 2rem 1rem; color: var(--text-muted); font-size: 0.8rem;
    border-top: 1px solid var(--border); margin-top: 2rem;
  }

  @media (max-width: 600px) {
    .now-playing { flex-direction: column; text-align: center; }
    .album-art { width: 150px; height: 150px; margin: 0 auto; }
    .boost-section { flex-wrap: wrap; }
    .add-track .row { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>

<div class="header">
  <h1><span>V4V</span> Music Player</h1>
  <p>Stream sats to artists while you listen. Value for Value.</p>
</div>

<div class="container">
  <div class="wallet-status" id="walletStatus">
    <div class="dot"></div>
    <span id="walletText">Wallet not connected</span>
    <button onclick="connectWallet()">Connect Alby</button>
  </div>

  <div class="streaming-status" id="streamStatus">
    <div class="pulse"></div>
    <span id="streamText">Streaming off</span>
  </div>

  <div class="player-card">
    <div class="now-playing">
      <div class="album-art" id="albumArt">&#127925;</div>
      <div class="track-info">
        <div class="title" id="trackTitle">No track selected</div>
        <div class="artist" id="trackArtist">Add a track or use the demo playlist</div>
        <div class="recipients" id="trackRecipients"></div>
      </div>
    </div>

    <div class="controls">
      <button onclick="prevTrack()" title="Previous">&#9664;&#9664;</button>
      <button class="play-btn" id="playBtn" onclick="togglePlay()" title="Play">&#9654;</button>
      <button onclick="nextTrack()" title="Next">&#9654;&#9654;</button>
    </div>

    <div class="progress-bar">
      <span class="time" id="currentTime">0:00</span>
      <div class="bar" id="progressBar" onclick="seek(event)">
        <div class="fill" id="progressFill"></div>
      </div>
      <span class="time" id="totalTime">0:00</span>
    </div>

    <div class="stream-toggle">
      <label class="toggle">
        <input type="checkbox" id="streamToggle" onchange="toggleStreaming()">
        <span class="slider"></span>
      </label>
      <label for="streamToggle">Stream sats while playing</label>
      <span style="color:var(--text-muted);font-size:0.8rem;margin-left:0.3rem" id="streamRate">(1 sat/min)</span>
    </div>

    <div class="boost-section">
      <div class="boost-amount">
        <button onclick="setBoost(10)" class="selected" data-amt="10">10</button>
        <button onclick="setBoost(100)" data-amt="100">100</button>
        <button onclick="setBoost(1000)" data-amt="1000">1k</button>
      </div>
      <button class="boost-btn" id="boostBtn" onclick="sendBoost()" disabled>
        &#9889; Boost <span id="boostAmt">10</span> sats
      </button>
    </div>
  </div>

  <div class="playlist" id="playlistSection">
    <h3>Playlist</h3>
    <div id="playlistItems"></div>
  </div>

  <div class="stats">
    <div>Streamed: <span class="stat-val" id="totalStreamed">0</span> sats</div>
    <div>Boosted: <span class="stat-val" id="totalBoosted">0</span> sats</div>
    <div>Tracks: <span class="stat-val" id="trackCount">0</span></div>
  </div>

  <div class="add-track">
    <h3>Add Track</h3>
    <div class="fields">
      <input id="addTitle" placeholder="Track title" />
      <div class="row">
        <input id="addArtist" placeholder="Artist name" />
        <input id="addUrl" placeholder="Audio URL (mp3, ogg, wav)" />
      </div>
      <input id="addArt" placeholder="Album art URL (optional)" />
      <input id="addLnAddr" placeholder="Lightning Address (e.g. artist@getalby.com)" />
      <textarea id="addSplits" rows="2" placeholder="Value splits (optional, one per line): name,lightning_address,percentage&#10;e.g. Producer,producer@getalby.com,30"></textarea>
      <button onclick="addTrack()">Add to Playlist</button>
    </div>
  </div>
</div>

<div class="footer">
  <p>V4V Music Player by <a href="https://maximumsats.com">MaximumSats</a></p>
  <p style="margin-top:0.3rem">Powered by <a href="https://www.webln.guide/">WebLN</a> &middot;
  <a href="https://github.com/joelklabo/v4v-music-player">Source</a></p>
</div>

<div class="toast" id="toast"></div>

<audio id="audioEl" preload="metadata"></audio>

<script>
const audio = document.getElementById('audioEl');
let playlist = [];
let currentIndex = -1;
let walletConnected = false;
let streamingEnabled = false;
let streamInterval = null;
let boostAmount = 10;
let totalStreamed = 0;
let totalBoosted = 0;

// Demo playlist with Creative Commons / freely-licensed tracks
const demoPlaylist = [
  {
    title: 'Demo Track - Add Your Own!',
    artist: 'V4V Music Player',
    url: 'https://actions.google.com/sounds/v1/cartoon/cartoon_boing.ogg',
    art: '',
    recipients: [{ name: 'Alby', address: 'hello@getalby.com', split: 100 }]
  }
];

function init() {
  playlist = [...demoPlaylist];
  renderPlaylist();
  updateStats();

  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('ended', nextTrack);
  audio.addEventListener('loadedmetadata', () => {
    document.getElementById('totalTime').textContent = formatTime(audio.duration);
  });

  // Auto-detect Alby/WebLN
  if (window.webln) {
    connectWallet();
  }
}

async function connectWallet() {
  try {
    if (!window.webln) {
      showToast('Install Alby or a WebLN-compatible wallet', true);
      return;
    }
    await window.webln.enable();
    walletConnected = true;
    const el = document.getElementById('walletStatus');
    el.classList.add('connected');
    document.getElementById('walletText').textContent = 'Wallet connected';
    el.querySelector('button').style.display = 'none';
    document.getElementById('boostBtn').disabled = false;
    showToast('Wallet connected!');
  } catch (err) {
    showToast('Wallet connection failed: ' + err.message, true);
  }
}

function renderPlaylist() {
  const container = document.getElementById('playlistItems');
  container.innerHTML = playlist.map((t, i) => {
    const recipientNames = t.recipients.map(r => r.name || r.address.split('@')[0]).join(', ');
    const isActive = i === currentIndex;
    return '<div class="playlist-item' + (isActive ? ' active' : '') + '" onclick="playTrack(' + i + ')">' +
      '<span class="num">' + (isActive ? '&#9654;' : (i + 1)) + '</span>' +
      '<div class="info"><div class="name">' + esc(t.title) + '</div>' +
      '<div class="meta">' + esc(t.artist) + ' &middot; ' + esc(recipientNames) + '</div></div>' +
      '<div class="sats-rate">1 sat/min</div></div>';
  }).join('');
  document.getElementById('trackCount').textContent = playlist.length;
}

function playTrack(index) {
  if (index < 0 || index >= playlist.length) return;
  currentIndex = index;
  const track = playlist[index];

  audio.src = track.url;
  audio.play().catch(() => {});

  document.getElementById('trackTitle').textContent = track.title;
  document.getElementById('trackArtist').textContent = track.artist;
  document.getElementById('trackRecipients').textContent =
    track.recipients.map(r => (r.name || r.address.split('@')[0]) + ' (' + r.split + '%)').join(' \u00b7 ');

  const artEl = document.getElementById('albumArt');
  if (track.art) {
    artEl.innerHTML = '<img src="' + esc(track.art) + '" alt="Album art" />';
  } else {
    artEl.innerHTML = '&#127925;';
  }

  document.getElementById('playBtn').innerHTML = '&#9646;&#9646;';
  renderPlaylist();

  if (streamingEnabled) startStreaming();
}

function togglePlay() {
  if (currentIndex === -1 && playlist.length > 0) {
    playTrack(0);
    return;
  }
  if (audio.paused) {
    audio.play();
    document.getElementById('playBtn').innerHTML = '&#9646;&#9646;';
    if (streamingEnabled) startStreaming();
  } else {
    audio.pause();
    document.getElementById('playBtn').innerHTML = '&#9654;';
    stopStreaming();
  }
}

function prevTrack() {
  if (playlist.length === 0) return;
  const idx = currentIndex <= 0 ? playlist.length - 1 : currentIndex - 1;
  playTrack(idx);
}

function nextTrack() {
  if (playlist.length === 0) return;
  const idx = currentIndex >= playlist.length - 1 ? 0 : currentIndex + 1;
  playTrack(idx);
}

function updateProgress() {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('currentTime').textContent = formatTime(audio.currentTime);
}

function seek(e) {
  if (!audio.duration) return;
  const bar = document.getElementById('progressBar');
  const rect = bar.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  audio.currentTime = pct * audio.duration;
}

function toggleStreaming() {
  streamingEnabled = document.getElementById('streamToggle').checked;
  if (streamingEnabled && !audio.paused) {
    startStreaming();
  } else {
    stopStreaming();
  }
}

function startStreaming() {
  stopStreaming();
  if (!walletConnected || !streamingEnabled) return;

  const statusEl = document.getElementById('streamStatus');
  statusEl.classList.add('active');
  document.getElementById('streamText').textContent = 'Streaming 1 sat/min';

  // Send 1 sat every 60 seconds
  streamInterval = setInterval(async () => {
    if (audio.paused || currentIndex === -1) {
      stopStreaming();
      return;
    }
    await sendStreamPayment();
  }, 60000);
}

function stopStreaming() {
  if (streamInterval) {
    clearInterval(streamInterval);
    streamInterval = null;
  }
  const statusEl = document.getElementById('streamStatus');
  statusEl.classList.remove('active');
  document.getElementById('streamText').textContent = streamingEnabled ? 'Streaming paused' : 'Streaming off';
}

async function sendStreamPayment() {
  if (currentIndex === -1 || !walletConnected) return;
  const track = playlist[currentIndex];
  const totalSats = 1; // 1 sat per minute

  for (const recipient of track.recipients) {
    const sats = Math.max(1, Math.round(totalSats * recipient.split / 100));
    try {
      await payLightningAddress(recipient.address, sats, 'V4V stream: ' + track.title);
      totalStreamed += sats;
      updateStats();
      showToast('Streamed ' + sats + ' sat to ' + (recipient.name || recipient.address));
    } catch (err) {
      console.error('Stream payment failed:', err);
    }
  }
}

async function sendBoost() {
  if (currentIndex === -1 || !walletConnected) return;
  const track = playlist[currentIndex];

  document.getElementById('boostBtn').disabled = true;
  document.getElementById('boostBtn').innerHTML = '&#9889; Sending...';

  for (const recipient of track.recipients) {
    const sats = Math.max(1, Math.round(boostAmount * recipient.split / 100));
    try {
      await payLightningAddress(recipient.address, sats, 'V4V boost: ' + track.title);
      totalBoosted += sats;
      updateStats();
      showToast('Boosted ' + sats + ' sats to ' + (recipient.name || recipient.address));
    } catch (err) {
      showToast('Boost failed: ' + err.message, true);
    }
  }

  document.getElementById('boostBtn').disabled = false;
  document.getElementById('boostBtn').innerHTML = '&#9889; Boost <span id="boostAmt">' + boostAmount + '</span> sats';
}

async function payLightningAddress(address, sats, memo) {
  // Fetch LNURL pay info via our proxy (avoid CORS)
  const infoResp = await fetch('/lnurlp?addr=' + encodeURIComponent(address));
  const info = await infoResp.json();

  if (info.error) throw new Error(info.error);
  if (!info.callback) throw new Error('No callback in LNURL response');

  const amountMsat = sats * 1000;
  if (info.minSendable && amountMsat < info.minSendable) {
    throw new Error('Amount below minimum (' + (info.minSendable / 1000) + ' sats)');
  }
  if (info.maxSendable && amountMsat > info.maxSendable) {
    throw new Error('Amount above maximum (' + (info.maxSendable / 1000) + ' sats)');
  }

  // Get invoice via proxy
  const sep = info.callback.includes('?') ? '&' : '?';
  const callbackUrl = info.callback + sep + 'amount=' + amountMsat;
  const invoiceResp = await fetch('/lnurlp?addr=' + encodeURIComponent(address) +
    '&callback=' + encodeURIComponent(info.callback) + '&amount=' + amountMsat);
  const invoiceData = await invoiceResp.json();

  if (invoiceData.error) throw new Error(invoiceData.error);
  if (!invoiceData.pr) throw new Error('No payment request in response');

  // Pay via WebLN
  await window.webln.sendPayment(invoiceData.pr);
}

function setBoost(amt) {
  boostAmount = amt;
  document.getElementById('boostAmt').textContent = amt >= 1000 ? (amt / 1000) + 'k' : amt;
  document.querySelectorAll('.boost-amount button').forEach(b => {
    b.classList.toggle('selected', parseInt(b.dataset.amt) === amt);
  });
}

function addTrack() {
  const title = document.getElementById('addTitle').value.trim();
  const artist = document.getElementById('addArtist').value.trim();
  const url = document.getElementById('addUrl').value.trim();
  const art = document.getElementById('addArt').value.trim();
  const lnAddr = document.getElementById('addLnAddr').value.trim();
  const splitsRaw = document.getElementById('addSplits').value.trim();

  if (!title || !url) {
    showToast('Title and audio URL required', true);
    return;
  }
  if (!lnAddr && !splitsRaw) {
    showToast('Lightning Address or splits required', true);
    return;
  }

  let recipients = [];
  if (splitsRaw) {
    for (const line of splitsRaw.split('\\n')) {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 3) {
        recipients.push({ name: parts[0], address: parts[1], split: parseFloat(parts[2]) || 0 });
      }
    }
  }
  if (recipients.length === 0 && lnAddr) {
    recipients = [{ name: artist || title, address: lnAddr, split: 100 }];
  }

  // Normalize splits to sum to 100
  const total = recipients.reduce((s, r) => s + r.split, 0);
  if (total > 0 && Math.abs(total - 100) > 0.1) {
    recipients = recipients.map(r => ({ ...r, split: (r.split / total) * 100 }));
  }

  playlist.push({ title, artist: artist || 'Unknown', url, art, recipients });
  renderPlaylist();
  updateStats();
  showToast('Track added: ' + title);

  // Clear form
  document.getElementById('addTitle').value = '';
  document.getElementById('addArtist').value = '';
  document.getElementById('addUrl').value = '';
  document.getElementById('addArt').value = '';
  document.getElementById('addLnAddr').value = '';
  document.getElementById('addSplits').value = '';
}

function updateStats() {
  document.getElementById('totalStreamed').textContent = totalStreamed;
  document.getElementById('totalBoosted').textContent = totalBoosted;
}

function formatTime(s) {
  if (!s || !isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + (sec < 10 ? '0' : '') + sec;
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function showToast(msg, isError) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => { el.className = 'toast'; }, 3000);
}

init();
</script>
</body>
</html>`;
