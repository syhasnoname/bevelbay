function musicPlayer(el) {
  el.classList.add('player');
  el.innerHTML = `
    <div class="amp-screen"><div class="scope"><time>00:00</time><div class="meter" aria-hidden="true"></div></div>
    <div class="song"><output></output><div class="format" role="status"></div>
    <label>VOL <input type="range" aria-label="音量" value="45"></label></div></div>
    <input type="range" class="seek" aria-label="播放位置" min="0" max="1000" value="0" disabled>
    <div class="transport">
      <button title="上一首">▮◀</button><button title="播放">▶</button><button title="暂停">❚❚</button>
      <button title="停止">■</button><button title="下一首">▶▮</button><button title="打开本地音频">⏏</button>
    </div>
    <div class="amp-list-title">WINAMP PLAYLIST</div>
    <div class="amp-list" role="group" aria-label="华语经典歌单"></div>
    <div class="amp-links"><span>CD · ${playlist98.length} TRACKS</span>
    <a target="_blank" rel="noopener noreferrer">Apple Music ↗</a>
    <button type="button">本地音频…</button></div>
    <input type="file" accept="audio/*" hidden>`;
  const [back, start, hold, stop, next, eject] = el.querySelectorAll('.transport button');
  for (const btn of [back, start, hold, stop, next, eject]) {
    btn.setAttribute('aria-label', btn.title);
    btn.className = 'rui-btn';
  }
  const audio = new Audio();
  const seek = el.querySelector('.seek');
  const clock = el.querySelector('time');
  const volume = el.querySelector('input');
  const display = el.querySelector('output');
  const format = el.querySelector('.format');
  const meter = el.querySelector('.meter');
  const file = el.querySelector('[type=file]');
  const link = el.querySelector('.amp-links a');
  const list = el.querySelector('.amp-list');
  const rows = playlist98.map((song, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.textContent = song.label;
    row.onclick = () => select(index);
    list.append(row);
    return row;
  });
  let current = 0;
  let localURL;
  let attempt = 0;
  audio.preload = 'none';
  audio.volume = volume.value / 100;
  function source() {
    return localURL || (playlist98[current] && (profile.musicFiles?.[current] || playlist98[current].preview));
  }
  function sourceLabel() {
    start.disabled = hold.disabled = stop.disabled = !source();
    if (start.disabled) {
      format.textContent = '';
      return;
    }
    format.textContent =
      localURL || profile.musicFiles?.[current] ? '本地音频' : 'Apple Music · 30 秒试听';
  }
  // Scroll the playlist alone, even when Winamp is smaller than the desktop.
  function revealTrack() {
    if (localURL || !rows.length || !list.clientHeight) return;
    const row = rows[current];
    const top = row.offsetTop;
    if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = top - (list.clientHeight - row.offsetHeight) / 2;
  }
  function select(index, autoplay = true) {
    if (!playlist98[index]) return;
    attempt++;
    if (audio.hasAttribute('src')) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      meter.classList.remove('playing');
    }
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = null;
    current = index;
    const song = playlist98[index];
    // Do not request a preview just because the player was opened.
    link.hidden = false;
    link.href = 'https://music.apple.com/us/song/' + song.id;
    display.textContent = display.title = song.label;
    rows.forEach((row, i) => row.setAttribute('aria-current', i === index));
    revealTrack();
    sourceLabel();
    update();
    if (autoplay && !start.disabled) play();
  }
  audio.onended = () => {
    if (audio.ended && !localURL && current + 1 < playlist98.length) select(current + 1);
  };
  for (let i = 0; i < 32; i++) {
    const bar = document.createElement('i');
    bar.style.height = 10 + Math.round(74 * Math.abs(Math.sin(i * 3.68))) + '%';
    bar.style.animationDelay = -(i % 7) * 0.13 + 's';
    meter.append(bar);
  }
  function update() {
    const seconds = audio.currentTime;
    clock.textContent = [seconds / 60, seconds % 60]
      .map((t) => String(Math.floor(t)).padStart(2, '0'))
      .join(':');
    seek.disabled = !Number.isFinite(audio.duration) || !audio.duration;
    seek.value = seek.disabled ? 0 : Math.round((1000 * seconds) / audio.duration);
    start.setAttribute('aria-pressed', !audio.paused);
    hold.setAttribute('aria-pressed', audio.paused && seconds > 0 && !audio.ended);
  }
  for (const event of [
    'timeupdate',
    'loadedmetadata',
    'pause',
    'ended',
    'emptied',
    'playing',
    'waiting',
  ]) {
    audio.addEventListener(event, () => {
      if (event !== 'timeupdate') meter.classList.toggle('playing', event === 'playing');
      update();
    });
  }
  function failed() {
    format.textContent = '无法播放，请选本地音频';
    meter.classList.remove('playing');
    update();
  }
  audio.onerror = () => { if (audio.error && audio.hasAttribute('src')) failed(); };
  function play() {
    const src = source();
    if (!src) return;
    const request = ++attempt;
    sourceLabel();
    if (!audio.hasAttribute('src')) audio.src = src;
    else if (audio.error) audio.load();
    audio.play().catch((e) => {
      if (request === attempt && e.name !== 'AbortError') failed();
    });
  }
  function reset() {
    attempt++;
    audio.pause();
    if (audio.hasAttribute('src')) audio.currentTime = 0;
    update();
  }
  start.onclick = play;
  hold.onclick = () => audio.pause();
  stop.onclick = reset;
  volume.oninput = () => (audio.volume = Number(volume.value) / 100);
  seek.oninput = () => (audio.currentTime = (Number(seek.value) * audio.duration) / 1000);
  back.onclick = () => select((current + playlist98.length - 1) % playlist98.length);
  next.onclick = () => select((current + 1) % playlist98.length);
  eject.onclick = el.querySelector('.amp-links button').onclick = () => file.click();
  file.onchange = () => {
    const track = file.files[0];
    if (!track) return;
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = URL.createObjectURL(track);
    audio.src = localURL;
    link.hidden = true;
    rows.forEach((row) => row.removeAttribute('aria-current'));
    display.textContent = display.title = track.name.replace(/\.[^.]+$/, '');
    file.value = '';
    play();
  };
  if (playlist98.length) select(0, false);
  else {
    back.disabled = next.disabled = true;
    link.hidden = true;
    sourceLabel();
  }
  return {
    select,
    onVisibility(visible, reason) {
      if (reason === 'close') reset();
      else if (visible) revealTrack();
    },
    destroy() {
      attempt++;
      audio.pause();
      if (localURL) URL.revokeObjectURL(localURL);
    },
  };
}
