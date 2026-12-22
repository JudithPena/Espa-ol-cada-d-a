const VIDEO_TABS = ["videos", "video-level", "video-series", "video"];
const videoById = id => COURSE.videos.find(video => video.id === id);
const videoSeries = () => COURSE.videoSeries || [];
const videoSeriesById = id => videoSeries().find(series => series.id === id);
const videoSeriesFor = id => videoSeries().find(series => series.episodes.some(episode => episode.video === id));
const standaloneVideos = () => COURSE.videos.filter(video => !videoSeriesFor(video.id));

/* Раздел умещается на одной странице: старые адреса уровней и сериалов из истории открывают её же. */
function videoRoute(videoId) {
  view.video = videoById(videoId)?.id || null;
  view.tab = view.video ? "video" : "videos";
}

function videoGo(video) {
  videoRoute(video);
  render();
  window.scrollTo(0, 0);
}

function restoreVideoRoute(state) {
  if (VIDEO_TABS.includes(state.tab)) videoRoute(state.tab === "video" ? state.video : null);
}

const videoMinutes = video => video?.minutes ? `${video.minutes} ${plural(video.minutes, "минута", "минуты", "минут")}` : "";
const videoBack = (label, tab) => `<button class="ac-back" data-tab="${tab}">${uiIcon("back")}${label}</button>`;

function videoSeriesHero(series, index) {
  const {title, video} = series.episodes[index], minutes = videoMinutes(videoById(video));
  return `<section class="vid-hero"><img src="academy/video.webp" alt="" fetchpriority="high"><div class="vid-about">
    <p class="vid-kicker">Сериал, уровень ${esc(series.level)}</p><h2 lang="es">${esc(series.title)}</h2>
    ${series.description ? `<p>${esc(series.description)}</p>` : ""}
    <p>Серия ${index + 1}: <b lang="es">${esc(title)}</b>${minutes ? `, ${minutes}` : ""}</p>
    <button class="btn" data-video="${esc(video)}">${uiIcon("play")}Смотреть серию</button></div></section>`;
}

function videoTips() {
  const tip = (icon, title, text) => `<li>${uiIcon(icon)}<span><b>${title}</b>${text}</span></li>`;
  return `<ul class="vid-tips">${tip("captions", "Нажмите на слово", "Покажем перевод и грамматику")}${tip("repeat", "Не расслышали?", "Повторите реплику одной кнопкой")}${tip("speed", "Слишком быстро?", "Замедлите видео")}</ul>`;
}

function videoEpisodes(series) {
  const row = ({title, video}, index) => {
    const text = note => `<span class="vid-number">${index + 1}</span><span><b lang="es">${esc(title)}</b>${note ? `<small>${note}</small>` : ""}</span>`;
    return video ? `<li><button data-video="${esc(video)}">${text(videoMinutes(videoById(video)))}<span class="vid-go">Смотреть</span></button></li>` : `<li>${text("")}</li>`;
  };
  const rows = open => series.episodes.map((episode, index) => !!episode.video === open ? row(episode, index) : "").join("");
  const count = series.episodes.filter(episode => episode.video).length, soon = rows(false);
  return `<section class="vid-list"><header><h2>Серии</h2><span>${count === 1 ? "Открыта" : "Открыто"} ${count} из ${series.episodes.length}</span></header>
    <ul>${rows(true)}</ul>${soon ? `<h3>Пока недоступны</h3><ul class="vid-soon">${soon}</ul>` : ""}</section>`;
}

function videosView() {
  const alone = standaloneVideos();
  const series = videoSeries().map((item, index) => {
    const first = item.episodes.findIndex(episode => episode.video);
    return `${first < 0 ? `<h2 lang="es">${esc(item.title)}</h2>` : videoSeriesHero(item, first)}${index ? "" : videoTips()}${videoEpisodes(item)}`;
  }).join("");
  const cards = alone.map(video => {
    const count = video.segments.length;
    const detail = video.interactive ? "Интерактивные субтитры" : `${count} ${plural(count, "фраза", "фразы", "фраз")}`;
    return `<li><button data-video="${esc(video.id)}"><span class="vid-number">${uiIcon("play")}</span><span><b>${esc(video.interactive ? video.title : `№${video.n}. ${video.title}`)}</b><small>${esc(video.level)}, ${detail}</small></span><span class="vid-go">Смотреть</span></button></li>`;
  }).join("");
  return `<div class="vid">${videoBack("Главная", "home")}<h1>Разбор видео</h1>${series}
    ${cards ? `<section class="vid-list"><header><h2>${series ? "Другие видео" : "Все видео"}</h2></header><ul>${cards}</ul></section>` : ""}
    ${series || cards ? "" : '<p class="muted">Видео пока нет.</p>'}</div>`;
}

function videoView() {
  const v = videoById(view.video);
  if (!v) { videoRoute(); return videosView(); }
  if (v.interactive) return studyVideoView(v, videoSeriesFor(v.id));
  return `${videoBack("Все видео", "videos")}<h2>№${v.n}. ${esc(v.title)}</h2>
    <a class="btn wide" href="${esc(v.url)}" target="_blank" rel="noopener">▶ Смотреть видео</a>
    ${v.segments.map(s => `<section class="vseg">
      <div class="es">${playBtn(s.es)} ${esc(s.es)}</div>
      ${s.words.length ? `<ul>${s.words.map(w => `<li>${playBtn(w.say)} <b>${esc(w.es)}</b> — ${esc(w.ru)}</li>`).join("")}</ul>` : ""}
      ${s.notes.map(n => `<div class="nt">${n}</div>`).join("")}
      <details><summary>Перевод</summary><div>${s.ru}</div></details>
    </section>`).join("")}`;
}

const studyWordPattern = /\p{L}[\p{L}\p{M}]*/gu;

function studyVideoNext(series, index) {
  const next = series?.episodes[index + 1];
  if (!next) return "";
  const button = next.video ? `<button class="btn ghost" data-video="${esc(next.video)}">Смотреть</button>` : '<button class="btn ghost" data-tab="videos">Все серии</button>';
  return `<section class="study-video-next"><h2>Следующая серия</h2><b lang="es">${esc(next.title)}</b>
    <p>${next.video ? videoMinutes(videoById(next.video)) : "Пока недоступна"}</p>${button}</section>`;
}

/* Корень плеера включает карточку слова: на весь экран открывается он целиком, и перевод остаётся виден. */
function studyVideoView(lesson, series) {
  const {poster, automatic, youtube} = lesson.player;
  const index = series ? series.episodes.findIndex(episode => episode.video === lesson.id) : -1;
  const fullscreen = `<button type="button" class="study-video-icon" data-study-fullscreen
    aria-label="Во весь экран с субтитрами" title="Во весь экран с субтитрами">${uiIcon("expand")}</button>`;
  return `<div class="vid">${videoBack(series ? "Все серии" : "Все видео", "videos")}
    <header>${series ? `<p class="vid-place"><span lang="es">${esc(series.title)}</span>, серия ${index + 1} из ${series.episodes.length}</p>` : ""}
    <h1 lang="es">${esc(series ? series.episodes[index].title : lesson.title)}</h1>
    ${automatic ? '<p class="vid-place">Субтитры и перевод подготовлены автоматически.</p>' : ""}</header>
    <section class="study-video${youtube ? " study-video-online" : ""}" data-study-video aria-label="Учебный видеоплеер">
      <div class="study-video-box"><div class="study-video-stage">
        <div class="study-video-screen">
          ${youtube ? '<div data-study-youtube></div>' : `
          <div class="study-video-frame">
            <video playsinline disablepictureinpicture preload="metadata"
              aria-label="Учебная сцена"${poster ? ` poster="${esc(poster)}"` : ""}></video>
            <div class="study-video-playback" role="group" aria-label="Управление видео">
              <input class="study-video-seek" type="range" min="0" max="0" step="0.01" value="0" disabled
                data-study-seek aria-label="Перемотка">
              <div class="study-video-playback-actions">
                <button type="button" class="study-video-icon" data-study-play disabled
                  aria-label="Воспроизвести" title="Воспроизвести">${uiIcon("play")}</button>
                <span class="study-video-time" data-study-time aria-hidden="true">0:00 / 0:00</span>
                <button type="button" class="study-video-icon" data-study-mute
                  aria-label="Выключить звук" title="Выключить звук">${uiIcon("sound")}</button>
                <input class="study-video-volume" type="range" min="0" max="1" step="0.01" value="1"
                  data-study-volume aria-label="Громкость">
                <select class="study-video-speed" data-study-speed aria-label="Скорость воспроизведения"
                  title="Скорость воспроизведения">
                  ${[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(rate =>
                    `<option value="${rate}"${rate === 1 ? " selected" : ""}>${rate}×</option>`).join("")}
                </select>
                ${fullscreen}
              </div>
            </div>
          </div>`}
        </div>
        <div class="study-video-bar">
          <div class="study-video-captions" lang="es" aria-label="Испанские субтитры"></div>
          <button type="button" class="study-video-replay" data-replay-cue disabled
            title="Повторить реплику">${uiIcon("repeat")}<span>Повторить реплику</span></button>
          ${youtube ? fullscreen : ""}
        </div>
      </div>
      <div class="study-video-details">
        <p class="study-video-status" role="status">Загружаем видео…</p>
        ${youtube ? `<a class="study-video-source" href="https://www.youtube.com/watch?v=${esc(youtube)}" target="_blank" rel="noopener">Открыть на YouTube</a>` : ""}
      </div></div>
      <div class="study-video-side">
        <div class="study-video-word-card">
          <div class="study-video-popup" role="group" aria-label="Перевод и грамматика" hidden>
            <div id="study-video-definition" class="study-video-definition" aria-live="polite">
              <b lang="es" data-study-surface></b>
              <strong data-study-translation></strong>
              <span data-study-base>Словарная форма: <i lang="es" data-study-lemma></i></span>
              <span data-study-grammar></span>
            </div>
          </div>
          <p class="study-video-hint">Нажмите на слово в субтитрах. Здесь появятся перевод и грамматика.</p>
        </div>
        ${studyVideoNext(series, index)}
      </div>
    </section></div>`;
}

function studyCaption(cue) {
  const {es, spans} = cue;
  let html = "", at = 0;
  const entries = spans
    ? spans.map(([surface], index) => [surface, index])
    : Array.from(es.matchAll(studyWordPattern), ([word]) => [word, word.toLowerCase()]);
  for (const [surface, key] of entries) {
    const start = es.indexOf(surface, at);
    html += esc(es.slice(at, start));
    html += `<button type="button" class="study-video-word" aria-pressed="false" data-study-word="${esc(key)}">${esc(surface)}</button>`;
    at = start + surface.length;
  }
  // Знак препинания не отрываем от слова: иначе запятая уходит на новую строку одна.
  return (html + esc(es.slice(at))).replace(/([^\s<>]*)(<button[^>]*>[^<]*<\/button>)([^\s<>]*)/g,
    (all, before, button, after) => before || after ? `<span class="study-video-glue">${all}</span>` : all);
}

let studyYouTubeApi;
function loadStudyYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return studyYouTubeApi ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      studyYouTubeApi = undefined;
      reject(new Error("YouTube iframe API unavailable"));
    };
    const timeout = setTimeout(fail, 12000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      resolve(window.YT);
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.addEventListener("error", fail, {once: true});
    document.head.append(script);
  });
}

function studyVideoFullscreen(root, signal) {
  const button = root.querySelector("[data-study-fullscreen]");
  let viewport = false;

  function update() {
    const expanded = viewport || document.fullscreenElement === root;
    root.classList.toggle("study-video-expanded", expanded);
    root.classList.toggle("study-video-viewport", viewport);
    document.documentElement.classList.toggle("study-video-viewport-open", viewport);
    const label = expanded ? "Выйти из полного экрана" : "Во весь экран с субтитрами";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = uiIcon(expanded ? "close" : "expand");
    root.dispatchEvent(new Event("study-video-resize"));
  }
  function leaveViewport() {
    if (!viewport) return;
    viewport = false;
    update();
    button.focus({preventScroll: true});
  }
  async function toggleFullscreen() {
    if (viewport) return leaveViewport();
    if (document.fullscreenElement === root) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (document.fullscreenEnabled && root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        return;
      } catch (_) { /* Fall back to expanding within the browser viewport. */ }
    }
    if (signal.aborted) return;
    viewport = true;
    update();
  }
  button.addEventListener("click", toggleFullscreen, {signal});
  root.querySelector("video")?.addEventListener("dblclick", event => {
    event.preventDefault();
    toggleFullscreen();
  }, {signal});
  document.addEventListener("fullscreenchange", update, {signal});
  document.addEventListener("keydown", event => {
    if (!viewport) return;
    if (event.key === "Escape") {
      event.preventDefault();
      leaveViewport();
    }
  }, {signal});
  signal.addEventListener("abort", () => {
    if (viewport) document.documentElement.classList.remove("study-video-viewport-open");
    if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {});
  }, {once: true});
}

function studyVideoTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = String(total % 60).padStart(2, "0");
  return minutes < 60 ? `${minutes}:${remainder}` :
    `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${remainder}`;
}

function mountStudyVideoControls(root, video, play, signal) {
  const playButton = root.querySelector("[data-study-play]");
  const time = root.querySelector("[data-study-time]");
  const seek = root.querySelector("[data-study-seek]");
  const mute = root.querySelector("[data-study-mute]");
  const volume = root.querySelector("[data-study-volume]");
  const speed = root.querySelector("[data-study-speed]");
  let clickTimer;

  function updatePlay() {
    const paused = video.paused || video.ended;
    const label = paused ? "Воспроизвести" : "Пауза";
    playButton.disabled = !video.readyState || !!video.error;
    playButton.setAttribute("aria-label", label);
    playButton.title = label;
    playButton.innerHTML = uiIcon(paused ? "play" : "pause");
  }
  function updateTime(at) {
    const label = `${studyVideoTime(at)} / ${studyVideoTime(Number(seek.max))}`;
    time.textContent = label;
    seek.setAttribute("aria-valuetext", label);
  }
  function updateTimeline() {
    const duration = video.duration;
    const available = Number.isFinite(duration) && duration > 0 && !video.error;
    seek.disabled = !available;
    seek.max = available ? duration : 0;
    if (!seek.matches(":active")) {
      seek.value = available ? video.currentTime : 0;
      updateTime(Number(seek.value));
    }
  }
  function updateVolume() {
    const silent = video.muted || video.volume === 0;
    const label = silent ? "Включить звук" : "Выключить звук";
    mute.setAttribute("aria-label", label);
    mute.title = label;
    mute.innerHTML = uiIcon(silent ? "silent" : "sound");
    volume.value = video.muted ? 0 : video.volume;
  }
  function togglePlay() {
    if (playButton.disabled) return;
    if (video.paused || video.ended) play();
    else video.pause();
  }
  for (const event of ["loadedmetadata", "play", "pause", "ended", "emptied", "error"]) {
    video.addEventListener(event, updatePlay, {signal});
  }
  for (const event of ["durationchange", "timeupdate", "emptied", "error"]) {
    video.addEventListener(event, updateTimeline, {signal});
  }
  video.addEventListener("volumechange", updateVolume, {signal});
  video.addEventListener("ratechange", () => { speed.value = video.playbackRate; }, {signal});
  playButton.addEventListener("click", togglePlay, {signal});
  seek.addEventListener("input", () => updateTime(Number(seek.value)), {signal});
  seek.addEventListener("change", () => { video.currentTime = Number(seek.value); }, {signal});
  mute.addEventListener("click", () => {
    if (video.volume === 0) {
      video.volume = 1;
      video.muted = false;
    } else {
      video.muted = !video.muted;
    }
  }, {signal});
  volume.addEventListener("input", () => {
    video.volume = Number(volume.value);
    video.muted = false;
  }, {signal});
  speed.addEventListener("change", () => { video.playbackRate = Number(speed.value); }, {signal});
  video.addEventListener("click", event => {
    if (event.pointerType === "touch") return togglePlay();
    clearTimeout(clickTimer);
    if (event.detail === 1) clickTimer = setTimeout(togglePlay, 300);
  }, {signal});
  signal.addEventListener("abort", () => clearTimeout(clickTimer), {once: true});
}

function mountStudyVideo(root, {cues, src, duration, youtube}) {
  const video = root.querySelector("video");
  const captions = root.querySelector(".study-video-captions");
  const popup = root.querySelector(".study-video-popup");
  const translation = popup.querySelector("[data-study-translation]");
  const surface = popup.querySelector("[data-study-surface]");
  const base = popup.querySelector("[data-study-base]");
  const lemma = popup.querySelector("[data-study-lemma]");
  const grammar = popup.querySelector("[data-study-grammar]");
  const status = root.querySelector(".study-video-status");
  const replay = root.querySelector("[data-replay-cue]");
  let cue = null, selected, hovered, hoverSelection = false;
  let resumeAfterHover = false;
  let objectUrl, youtubePlayer, youtubeTimer, youtubeReadyTimer;
  const controller = new AbortController();
  studyVideoFullscreen(root, controller.signal);

  function positionPopup() {
    popup.style.marginLeft = "";   // стрелка и сдвиг нужны только на весь экран, на странице карточка стоит на месте
    if (!selected || !root.classList.contains("study-video-expanded")) return;
    const bounds = root.getBoundingClientRect();
    const word = selected.getBoundingClientRect();
    const center = word.left + word.width / 2 - bounds.left;
    const width = popup.offsetWidth;
    const start = Math.max(8, Math.min(center - width / 2, bounds.width - width - 8));
    popup.style.marginLeft = `${start}px`;
    popup.style.setProperty("--study-popup-arrow", `${Math.max(10, Math.min(center - start, width - 10))}px`);
  }
  const resize = new ResizeObserver(positionPopup);
  resize.observe(root);
  root.addEventListener("study-video-resize", positionPopup, {signal: controller.signal});
  controller.signal.addEventListener("abort", () => resize.disconnect(), {once: true});

  function clearPopup() {
    if (!selected) return;
    selected.setAttribute("aria-pressed", "false");
    selected.removeAttribute("aria-describedby");
    selected = null;
    hoverSelection = false;
    resumeAfterHover = false;
    popup.hidden = true;
  }
  function finishHover() {
    if (!hoverSelection) return;
    const resume = resumeAfterHover;
    clearPopup();
    if (resume) play();
  }
  function syncCaptions(time) {
    const next = cues.find(line => line.start <= time && time < line.end);
    if (next === cue) return;
    cue = next;
    clearPopup();
    captions.innerHTML = cue ? studyCaption(cue) : "";
    replay.disabled = !cue || !!video?.error;
  }
  function inspect(button, fromHover = false) {
    if (!cue || !button) return;
    const key = button.dataset.studyWord;
    const entry = cue.spans ? cue.spans[key]?.slice(1) : cue.words[key];
    if (!entry) return;
    const resume = fromHover && (resumeAfterHover || (video ? !video.paused && !video.ended :
      youtubePlayer && youtubePlayer.getPlayerState() === window.YT.PlayerState.PLAYING));
    if (video) video.pause();
    else youtubePlayer?.pauseVideo();
    if (selected === button) {
      if (!fromHover) {
        hoverSelection = false;
        resumeAfterHover = false;
      }
      return;
    }
    clearPopup();
    selected = button;
    hoverSelection = fromHover;
    resumeAfterHover = resume;
    selected.setAttribute("aria-pressed", "true");
    selected.setAttribute("aria-describedby", "study-video-definition");
    popup.hidden = false;
    surface.textContent = button.textContent;
    lemma.textContent = entry[0];
    base.hidden = entry[0].toLowerCase() === button.textContent.toLowerCase();
    translation.textContent = entry[1];
    grammar.textContent = entry[2];
    positionPopup();
  }
  function play() {
    if (youtube) {
      youtubePlayer?.playVideo();
      return;
    }
    video.play().catch(() => {
      if (video.error) showError();
    });
  }
  function showError(message) {
    status.textContent = message || "Видео не загрузилось. Проверьте соединение и обновите страницу.";
    status.hidden = false;
    replay.disabled = true;
  }
  // Movement avoids pausing when the next subtitle appears under a stationary cursor.
  captions.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const button = event.target.closest("[data-study-word]");
    if (button === hovered) return;
    hovered = button;
    if (button) inspect(button, true);
    else finishHover();
  });
  captions.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse") return;
    hovered = null;
    finishHover();
  });
  captions.addEventListener("focusin", event => inspect(event.target.closest("[data-study-word]")));
  captions.addEventListener("click", event => {
    const button = event.target.closest("[data-study-word]");
    inspect(button);
    if (button && !popup.hidden && !root.classList.contains("study-video-expanded")) popup.parentElement.scrollIntoView({block: "nearest"});
  });
  replay.addEventListener("click", () => {
    if (!cue || video?.error) return;
    if (video) video.currentTime = cue.start;
    else youtubePlayer?.seekTo(cue.start, true);
    play();
  });
  syncCaptions(NaN);

  if (youtube) {
    const timeout = () => showError("YouTube не ответил. Можно открыть серию по ссылке ниже.");
    loadStudyYouTube().then(api => {
      if (controller.signal.aborted) return;
      youtubeReadyTimer = setTimeout(timeout, 15000);
      youtubePlayer = new api.Player(root.querySelector("[data-study-youtube]"), {
        videoId: youtube, playerVars: {playsinline: 1, fs: 0, origin: location.origin},
        events: {
          onReady({target}) {
            if (controller.signal.aborted) return;
            clearTimeout(youtubeReadyTimer);
            status.hidden = true;
            let mismatched = false;
            const sync = () => {
              const length = target.getDuration();
              if (length && Math.abs(length - duration) > 2) {
                if (!mismatched) {
                  mismatched = true;
                  syncCaptions(NaN);
                  showError("Таймкоды рассчитаны на другую версию серии.");
                }
                return;
              }
              if (mismatched) {
                mismatched = false;
                status.hidden = true;
              }
              syncCaptions(length && target.getPlayerState() !== api.PlayerState.ENDED ? target.getCurrentTime() : NaN);
            };
            youtubeTimer = setInterval(sync, 150);
            sync();
          },
          onStateChange({data}) {
            if (!controller.signal.aborted && data === api.PlayerState.PLAYING) clearPopup();
          },
          onError() {
            if (controller.signal.aborted) return;
            clearTimeout(youtubeReadyTimer);
            clearInterval(youtubeTimer);
            syncCaptions(NaN);
            showError("Не удалось воспроизвести видео на YouTube. Можно открыть серию по ссылке ниже.");
          }
        }
      });
    }).catch(() => { if (!controller.signal.aborted) timeout(); });
    return () => {
      controller.abort();
      clearTimeout(youtubeReadyTimer);
      clearInterval(youtubeTimer);
      youtubePlayer?.destroy();
    };
  }

  mountStudyVideoControls(root, video, play, controller.signal);
  for (const event of ["loadedmetadata", "seeking", "seeked", "timeupdate", "ended"]) {
    video.addEventListener(event, () => syncCaptions(video.readyState && !video.ended ? video.currentTime : NaN));
  }
  video.addEventListener("play", () => {
    if (!video.paused) clearPopup();
  });
  video.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(duration) && Math.abs(video.duration - duration) > 2) {
      video.removeAttribute("src");
      video.load();
      showError("Таймкоды рассчитаны на другую версию серии.");
      return;
    }
    status.hidden = true;
  });
  video.addEventListener("error", () => showError());
  // The static host returns full files for byte-range requests. Buffer bundled
  // clips once so playback and line replay can seek without range support.
  if (src.startsWith("v/")) {
    fetch(src, {signal: controller.signal})
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;
      })
      .catch(() => { if (!controller.signal.aborted) showError(); });
  } else {
    video.src = src;
  }
  return () => {
    controller.abort();
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  };
}

/* ---------- «Разбор книг»: раздел с полкой, маршрут серии, страница книги */
const bookBack = (label, data) => `<button class="ac-back" ${data}>${uiIcon("back")}${label}</button>`;
const bookCover = (book, cls, lazy = false) => book.cover
  ? `<img class="${cls}" src="${esc(book.cover)}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ""}>`
  : `<span class="${cls} bk-nocover" aria-hidden="true">${esc(book.story?.icon || book.icon || "📖")}</span>`;
const bookReadable = book => book.kind !== "collection" && Boolean(book.story || book.chapters.length);
const bookFinished = stats => stats.total > 0 && stats.read === stats.total;
const bookLevelBooks = level => (COURSE.books || []).filter(b => b.level === level && !b.collection);
// Полка уровня: книги серий стоят только в своей серии, рассказы сборников — внутри сборника.
const bookShelfBooks = level => bookLevelBooks(level).filter(b => !b.series || b.kind === "collection");
// Общая картинка серии. У серии без картинки остаётся веер обложек.
const BOOK_SERIES_ART = ["el-mediterraneo", "hotel-veramar", "lola-lago-detective", "pepa-villa"];
const bookSeriesArt = id => BOOK_SERIES_ART.includes(id) ? `academy/series-${id}.webp` : "";
const bookLevelTags = books => `<span class="bk-tags">${[...new Set(books.map(b => b.level))].map(level => `<span class="bk-tag">${esc(level)}</span>`).join("")}</span>`;
function booksView() {
  return `<div class="bk">${bookBack("Главная", 'data-tab="home"')}<h1>Разбор книг</h1>${bookNowCard()}${bookSeriesShelf()}${bookShelfView()}</div>`;
}
function bookReaderLevel() {
  const course = typeof lastLevel === "function" && lastLevel();
  return course === "A2" ? "A2" : "A1";
}
function bookSeriesPlace(book) {
  return book.series && !book.collection ? `<span lang="es">${esc(book.series.title)}</span>, книга&nbsp;${book.series.number}` : "";
}
/* Что открыть сейчас: последняя начатая книга, после дочитанной — продолжение серии или соседняя по уровню, новичку — первая книга его уровня. */
function bookNow() {
  const opened = (COURSE.books || []).filter(bookReadable).map(book => {
    const state = bookReading(book);
    let updatedAt = 0;
    try { updatedAt = Number(localStorage.getItem("book-updated:" + book.id)) || 0; } catch {}
    return {book, state, updatedAt, stats: bookReadingStats(book, state), position: bookResumePosition(book, state)};
  }).filter(item => item.stats.started).sort((a, b) => b.updatedAt - a.updatedAt);
  const current = opened.find(item => item.position);
  if (current) return {...current, kicker: "Вы читаете"};
  const last = opened[0]?.book;
  const fresh = book => bookReadable(book) && !bookReadingStats(book).started;
  const from = BOOK_LEVELS.indexOf(last?.level || bookReaderLevel());
  const book = (last?.series && !last.collection && bookSeriesGroups().get(last.series.id)?.find(b => b.series.number > last.series.number && fresh(b)))
    || BOOK_LEVELS.slice(from).flatMap(bookLevelBooks).find(b => fresh(b) && (!b.series || b.series.number === 1));
  return book ? {book, stats: bookReadingStats(book), kicker: last ? "Что читать дальше" : "С чего начать"} : null;
}
function bookResumeLabel(book, position) {
  const chapter = book.chapters.find(c => c.id === position.chapter);
  return chapter ? `Читать главу ${esc(chapter.number)}` : "Читать дальше";
}
function bookNowCard() {
  const now = bookNow();
  if (!now) return "";
  const {book, stats, position, kicker} = now;
  return `<section class="bk-now" aria-label="${kicker}"><img class="bk-art" src="academy/books-room.webp" alt="" fetchpriority="high"><div class="bk-about">
    <div class="bk-title">${bookCover(book, "bk-cover")}<div><p class="bk-kicker">${kicker}, ${esc(book.level)}</p><h2 lang="es">${esc(book.title)}</h2><p>${bookSeriesPlace(book) || esc(book.author)}</p></div></div>
    ${position && !book.story ? `<div class="bk-progress">${bookReadingMeter(stats)}<span>${stats.read} из ${stats.total} ${stats.total === 1 ? "главы" : "глав"}</span></div>` : ""}
    <button class="btn" ${position ? "data-series-resume" : "data-start-volume"}="${esc(book.id)}">${position ? bookResumeLabel(book, position) : "Начать читать"}</button></div></section>`;
}
function bookSeriesShelf() {
  const cards = Array.from(bookSeriesGroups().values(), books => {
    const {id, title} = books[0].series, art = bookSeriesArt(id);
    const covers = books.filter(b => b.cover).slice(0, 3).map(b => `<img src="${esc(b.cover)}" alt="" decoding="async">`).join("");
    const read = books.filter(b => bookFinished(bookReadingStats(b))).length;
    return `<li><button data-book-series="${esc(id)}">${art ? `<img class="bk-sart" src="${art}" alt="" decoding="async">` : `<span class="bk-fan" aria-hidden="true">${covers}</span>`}<b lang="es">${esc(title)}</b>
      <small>${books.length} ${plural(books.length, "книга", "книги", "книг")}</small>${bookLevelTags(books)}${read ? `<small class="bk-done">Прочитано ${read} из ${books.length}</small>` : ""}</button></li>`;
  });
  return cards.length ? `<section class="bk-series"><h2>Серии</h2><ul>${cards.join("")}</ul></section>` : "";
}
function bookShelfLevel() {
  const levels = BOOK_LEVELS.filter(level => bookShelfBooks(level).length);
  return [view.bookLevel, bookNow()?.book.level].find(level => levels.includes(level)) || levels[0];
}
function bookShelfView() {
  const current = bookShelfLevel();
  if (!current) return '<p class="muted">Книг пока нет.</p>';
  const chips = BOOK_LEVELS.map(level => [level, bookShelfBooks(level).length]).filter(([, count]) => count)
    .map(([level, count]) => `<button type="button" data-book-level="${level}" aria-pressed="${level === current}" aria-label="${level}, ${count} ${plural(count, "книга", "книги", "книг")}">${level}<span>${count}</span></button>`).join("");
  return `<section class="bk-shelf" data-book-shelf><h2>Отдельные книги</h2><div class="bk-filter"><div class="bk-levels" role="group" aria-label="Уровень">${chips}</div>
    <label class="bk-search">${uiIcon("search")}<input id="book-shelf-search" type="search" placeholder="Название или автор" aria-label="Найти книгу на любом уровне" autocomplete="off"></label></div>
    <p class="bk-found muted" role="status" data-book-found></p><div data-book-grid>${bookCardsView(bookShelfBooks(current))}</div></section>`;
}
// Уровень и поиск меняют только сетку: поле ввода остаётся на месте и не теряет фокус.
function bookFillShelf(level, query = "") {
  const grid = document.querySelector("[data-book-grid]");
  if (!grid) return;
  const q = query.trim().toLocaleLowerCase();
  const books = q ? (COURSE.books || []).filter(b => `${b.title} ${b.author} ${b.series?.title || ""}`.toLocaleLowerCase().includes(q)) : bookShelfBooks(level);
  grid.innerHTML = bookCardsView(books, Boolean(q));
  document.querySelector("[data-book-found]").textContent = !q ? "" : books.length ? `Найдено на всех уровнях: ${books.length}` : "Ничего не нашлось. Попробуйте другое слово из названия или имя автора.";
  document.querySelectorAll("button[data-book-level]").forEach(chip => chip.setAttribute("aria-pressed", String(!q && chip.dataset.bookLevel === level)));
}
function bookPickLevel(level) {
  view.tab = "book-level"; view.bookLevel = level;
  document.querySelector("#book-shelf-search").value = "";
  bookFillShelf(level);
  // Выбор уровня не добавляет шагов «Назад»: он уточняет адрес открытой страницы.
  navRestoring = true;
  try { navSync(); } finally { navRestoring = false; }
}
function bookFilterShelf(input) {
  bookFillShelf(bookShelfLevel(), input.value);
}
function bookShowShelf() {
  const shelf = document.querySelector("[data-book-shelf]");
  if (shelf) window.scrollTo(0, Math.max(0, window.scrollY + shelf.getBoundingClientRect().top - bookReadingOffset()));
}
function bookSize(book) {
  if (book.kind === "collection") return `${book.books.length} ${plural(book.books.length, "рассказ", "рассказа", "рассказов")}`;
  if (book.story) return "Один рассказ";
  if (book.kind === "story") return "Скоро";
  const count = (book.chapter_catalog || book.chapters).length;
  return `${count} ${plural(count, "глава", "главы", "глав")}`;
}
function bookCardsView(books, levels = false) {
  return `<ul class="bk-grid">${books.map((book, index) => {
    const stats = bookReadingStats(book), complete = bookFinished(stats), label = bookReadingLabel(book, stats);
    const status = complete ? `<small class="bk-done">${label}</small>` : label ? `${book.story ? "" : bookReadingMeter(stats)}<small class="bk-reading">${label}</small>` : `<small>${bookSize(book)}</small>`;
    return `<li><button class="book-card" data-book-id="${esc(book.id)}">${bookCover(book, "book-cover", index >= 5)}<b lang="es">${esc(book.title)}</b><small>${levels ? `${esc(book.level)}, ` : ""}${bookSeriesPlace(book) || esc(book.author)}</small>${status}</button></li>`;
  }).join("")}</ul>`;
}
/* Состояние чтения и кнопки на карточке книги: перерисовываются целиком после каждой отметки. */
function bookStatus(book, state = bookReading(book)) {
  const stats = bookReadingStats(book, state), label = bookReadingLabel(book, stats, true);
  const position = book.kind === "collection" ? null : bookResumePosition(book, state);
  const allRead = bookAllTextsRead(book, state);
  const main = position ? `<button class="btn" type="button" data-book-resume>${bookResumeLabel(book, position)}</button>`
    : !book.story && bookReadable(book) ? `<button class="btn" type="button" data-start-volume="${esc(book.id)}">${allRead ? "Читать сначала" : "Начать читать"}</button>` : "";
  const all = !book.story && bookHasReadableTexts(book) ? `<button class="btn ghost" type="button" data-book-toggle-all aria-pressed="${allRead}">${bookToggleAllLabel(book, allRead)}</button>` : "";
  return `${label ? `<div class="bk-progress">${book.story ? "" : bookReadingMeter(stats)}<span>${label}</span></div>` : ""}${main || all ? `<div class="bk-actions">${main}${all}</div>` : ""}`;
}
function bookIntro(book, state) {
  const volumes = book.series && !book.collection ? bookSeriesGroups().get(book.series.id) || [] : [];
  const whole = volumes.length > 1 && volumes.at(-1).series.number === volumes.length;
  const parent = book.collection && bookById(book.collection);
  const kicker = volumes.length ? `${bookSeriesPlace(book)}${whole ? `&nbsp;из&nbsp;${volumes.length}` : ""}` : parent ? `<span lang="es">${esc(parent.title)}</span>` : book.kind === "collection" ? "Сборник рассказов" : book.kind === "story" ? "Рассказ" : "";
  return `<section class="bk-intro">${bookCover(book, "book-cover-large")}<div class="bk-copy"><div class="bk-title">${kicker ? `<p class="bk-kicker">${kicker}</p>` : ""}<h1 lang="es">${esc(book.title)}</h1><p>${esc(book.author)}, уровень&nbsp;${esc(book.level)}${bookPublisherLevel(book)}</p></div>
    <div class="bk-more">${book.annotation ? `<p class="book-annotation">${esc(book.annotation)}</p>` : ""}<div class="bk-status" data-book-status>${book.kind === "story" && !book.story ? "<p>Разбор готовится</p>" : bookStatus(book, state)}</div></div></div></section>`;
}
// Куда ведёт «Назад» со страницы книги: в сборник, в открытый маршрут серии или на полку её уровня.
function bookParentBack(book) {
  if (book.collection) return bookBack("Рассказы сборника", `data-book-id="${esc(book.collection)}"`);
  if (view.bookSeries) return bookBack("Вся серия", `data-book-series="${esc(view.bookSeries)}"`);
  return bookBack("Все книги", 'data-book-nav="level"');
}
function bookCollectionView(book) {
  const members = book.books.map(bookById).filter(Boolean);
  return `<div class="bk">${bookParentBack(book)}${bookIntro(book)}<section class="bk-shelf"><h2>Рассказы сборника</h2>${bookCardsView(members)}</section></div>`;
}
function bookStoryOverview(book) {
  return `<div class="bk">${bookParentBack(book)}${bookIntro(book)}</div>`;
}
const BOOK_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const bookById = id => (COURSE.books || []).find(b => b.id === id);
// Открытый текст: рассказ целиком или выбранная глава книги.
const bookCurrentText = () => { const b = bookById(view.book); return b?.story || b?.chapters.find(c => c.id === view.bookChapter); };
const bookSessionReading = new Map();
let pendingBookResume = null;
const bookReadingKey = book => `book-reading:${book.id}`;
function bookReading(book) {
  if (bookSessionReading.has(book.id)) return bookSessionReading.get(book.id);
  try {
    const state = JSON.parse(localStorage.getItem(bookReadingKey(book)));
    if (Array.isArray(state?.read)) return state;
  } catch { /* Хранилище может быть недоступно. */ }
  return {read: [], position: null};
}
function bookSaveReading(book, state) {
  try { localStorage.setItem("book-updated:" + book.id, String(Date.now())); } catch {}
  try { localStorage.setItem(bookReadingKey(book), JSON.stringify(state)); bookSessionReading.delete(book.id); }
  catch { bookSessionReading.set(book.id, state); }
}
const bookTextKey = (book, chapter) => book.story ? "story" : chapter.id;
const BOOK_READ_LABEL = "Прочитано";
function bookReadingStats(book, state = bookReading(book)) {
  if (book.kind === "collection") {
    const members = book.books.map(bookById).filter(Boolean).map(b => bookReadingStats(b));
    return {read: members.filter(s => s.total > 0 && s.read === s.total).length, total: book.books.length, started: members.some(s => s.started)};
  }
  const texts = book.story ? [book.story] : book.chapters;
  const read = texts.filter(c => state.read.includes(bookTextKey(book, c))).length;
  const started = read > 0 || texts.some(c => bookTextKey(book, c) === state.position?.chapter);
  return {read, started, total: book.story ? 1 : (book.chapter_catalog || book.chapters).length};
}
function bookReadingLabel(book, {read, total, started}, overview = false) {
  if (!total || (!started && (!overview || book.kind === "collection"))) return "";
  if (read === total) return BOOK_READ_LABEL;
  if (book.story) return "Чтение начато";
  const noun = book.kind === "collection" ? (total === 1 ? "рассказа" : "рассказов") : (total === 1 ? "главы" : "глав");
  return `${overview ? "Прочитано " : ""}${read} из ${total} ${noun}`;
}
function bookReadingMeter({read, total}) {
  return `<progress class="book-reading-meter" value="${read}" max="${Math.max(total, 1)}" aria-hidden="true"></progress>`;
}
function bookResumePosition(book, state = bookReading(book)) {
  const {chapter, block} = state.position || {};
  const saved = (book.story ? [book.story] : book.chapters).find(c => bookTextKey(book, c) === chapter && !state.read.includes(chapter));
  if (saved && Number.isInteger(block) && block >= 0) return {chapter, block};
  if (!book.story && bookReadingStats(book, state).read > 0) {
    const next = book.chapters.find(c => !state.read.includes(c.id));
    if (next) return {chapter: next.id, block: 0};
  }
  return null;
}
function bookHasReadableTexts(book) {
  if (book.kind === "collection") return book.books.map(bookById).filter(Boolean).some(b => b.story || b.chapters.length > 0);
  return Boolean(book.story || book.chapters.length > 0);
}
function bookAllTextsRead(book, state = bookReading(book)) {
  if (book.kind === "collection") {
    const members = book.books.map(bookById).filter(b => b && (b.story || b.chapters.length > 0));
    return members.length > 0 && members.every(b => bookAllTextsRead(b));
  }
  if (book.story) return state.read.includes("story");
  return book.chapters.length > 0 && book.chapters.every(c => state.read.includes(c.id));
}
function bookToggleAllLabel(book, allRead) {
  if (book.kind === "collection") return allRead ? "Снять отметку со всего сборника" : "Отметить весь сборник прочитанным";
  return allRead ? "Снять отметку со всей книги" : "Отметить всю книгу прочитанной";
}
const bookPublisherLevel = book => book.publisher_level && book.publisher_level !== book.level ? ` · ${esc(book.publisher_level)} по каталогу издателя` : "";
function bookChapterLabel(chapter) {
  const raw = typeof chapter.title === "string" ? chapter.title.trim() : "";
  const placeholder = /^(?:sin t[ií]tulo|sin nombre|untitled|no title|без названия|без заголовка|нет названия|n\/a|none|null|[-—])\.?$/i.test(raw);
  const title = placeholder ? "" : raw;
  return `Глава ${chapter.number}${title ? `. ${title}` : ""}`;
}
function bookSeriesGroups() {
  const groups = new Map();
  for (const book of COURSE.books || []) {
    if (!book.series || book.collection || book.kind === "collection") continue;
    const id = book.series.id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(book);
  }
  for (const books of groups.values()) books.sort((a, b) => a.series.number - b.series.number);
  return groups;
}
function bookSeriesRouteView() {
  const books = bookSeriesGroups().get(view.bookSeries);
  if (!books) return booksView();
  let previous = 0, level = "";
  const read = books.filter(b => bookFinished(bookReadingStats(b))).length;
  const rows = books.map(book => {
    const {number} = book.series, start = previous + 1;
    const gap = number > start ? `<li class="bk-gap">${number === start + 1 ? `Книга ${start} пока недоступна` : `Книги ${start}–${number - 1} пока недоступны`}</li>` : "";
    previous = number;
    const heading = book.level !== level ? `<li class="bk-level"><h3>Уровень ${esc(book.level)}</h3></li>` : "";
    level = book.level;
    const state = bookReading(book), stats = bookReadingStats(book, state), done = bookFinished(stats);
    const resume = !done && bookResumePosition(book, state), label = bookReadingLabel(book, stats);
    return `${gap}${heading}<li class="${done ? "is-done" : resume ? "is-now" : ""}"><span class="bk-node" aria-hidden="true">${done ? uiIcon("check") : number}</span>
      <button class="bk-row" data-book-id="${esc(book.id)}">${bookCover(book, "bk-thumb", true)}<span><b lang="es">${esc(book.title)}</b><small>Книга ${number}</small><small class="${done ? "bk-done" : label ? "bk-reading" : ""}">${label || bookSize(book)}</small></span></button>
      ${resume ? `<button class="bk-go" data-series-resume="${esc(book.id)}">${bookResumeLabel(book, resume)}</button>` : ""}</li>`;
  }).join("");
  return `<div class="bk">${bookBack("Все книги", 'data-book-nav="levels"')}<section class="bk-shead">${bookSeriesArt(view.bookSeries) ? `<img src="${bookSeriesArt(view.bookSeries)}" alt="" fetchpriority="high">` : ""}<div><p class="bk-kicker">Серия, ${books.length} ${plural(books.length, "книга", "книги", "книг")}</p><h1 lang="es">${esc(books[0].series.title)}</h1>${bookLevelTags(books)}</div></section>
    <section class="bk-panel"><header><h2>Книги по порядку</h2><span>Прочитано ${read} из ${books.length}</span></header><ol class="bk-route">${rows}</ol></section></div>`;
}
function bookSeriesGo(id) {
  bookRoute(["books", "series", id]);
  render();
  window.scrollTo(0, 0);
}
function bookSeriesView(book) {
  if (!book.series || book.collection) return "";
  const books = bookSeriesGroups().get(book.series.id) || [];
  if (!books.includes(book) || books.length < 2) return "";
  const cards = books.map(b => {
    const done = bookFinished(bookReadingStats(b)), here = b === book;
    const inner = `${bookCover(b, "bk-volume", true)}<span><b lang="es">${b.series.number}. ${esc(b.title)}</b><small${done ? ' class="bk-done"' : ""}>${here ? "Вы здесь, " : ""}${esc(b.level)}${done ? ", прочитано" : ""}</small></span>`;
    return here ? `<li aria-current="true"><div>${inner}</div></li>` : `<li><button data-book-id="${esc(b.id)}">${inner}</button></li>`;
  }).join("");
  return `<section class="bk-panel bk-volumes"><header><h2>Серия <span lang="es">${esc(book.series.title)}</span></h2></header><ul>${cards}</ul></section>`;
}
function bookNextVolumeView(book, state) {
  if (!book.series || book.collection) return "";
  const next = bookSeriesGroups().get(book.series.id)?.find(b => b.series.number === book.series.number + 1);
  if (!next) return "";
  const resume = bookResumePosition(next), available = resume || bookReadable(next);
  return `<section class="bk-next" data-next-volume ${bookFinished(bookReadingStats(book, state)) ? "" : "hidden"}>${bookCover(next, "bk-thumb")}
    <div><p>Книга прочитана! Следующая в серии:</p><h2 lang="es">${esc(next.title)}</h2><p>Книга ${next.series.number}, уровень ${esc(next.level)}</p></div>
    <button class="btn" ${available ? "data-start-volume" : "data-book-id"}="${esc(next.id)}">${resume ? "Читать дальше" : available ? "Начать читать" : "Открыть книгу"}</button></section>`;
}
function bookChaptersList(book, state = bookReading(book)) {
  const catalog = book.chapter_catalog || book.chapters;
  const available = new Set(book.chapters.map(c => c.id));
  const current = bookResumePosition(book, state)?.chapter ?? (bookReadingStats(book, state).read ? null : book.chapters[0]?.id);
  return catalog.map(chapter => {
    const label = esc(bookChapterLabel(chapter)), number = esc(chapter.number);
    if (!available.has(chapter.id)) return `<li class="is-soon"><span class="bk-node" aria-hidden="true">${number}</span><div class="bk-row"><span><b>${label}</b><small>Скоро</small></span></div></li>`;
    const read = state.read.includes(chapter.id), now = chapter.id === current;
    return `<li class="${read ? "is-done" : now ? "is-now" : ""}"><button class="bk-node" type="button" data-book-toggle-read="${esc(chapter.id)}" aria-pressed="${read}" aria-label="Отметка о прочтении. ${label}" title="${read ? "Снять отметку о прочтении" : "Отметить прочитанной"}">${read ? uiIcon("check") : number}</button>
      <button class="bk-row" data-book-chapter="${esc(chapter.id)}"><span><b>${label}</b>${read ? '<small class="bk-done">Прочитана</small>' : ""}</span>${now ? '<span class="bk-go">Читать</span>' : ""}</button></li>`;
  }).join("");
}
function bookChaptersView() {
  const book = bookById(view.book);
  if (!book) return booksView();
  if (book.kind === "collection") return bookCollectionView(book);
  if (book.kind === "story") return bookStoryOverview(book);
  const state = bookReading(book), count = (book.chapter_catalog || book.chapters).length;
  return `<div class="bk">${bookParentBack(book)}${bookIntro(book, state)}
    <section class="bk-panel bk-chapters"><header><h2>Главы</h2>${book.chapters.length ? "<span>Кружок отмечает главу прочитанной</span>" : ""}</header>${count ? `<ol data-book-chapters>${bookChaptersList(book, state)}</ol>` : '<p class="muted">Опубликованных глав пока нет.</p>'}</section>${bookSeriesView(book)}</div>`;
}
// Переход по разделу книг: меняет экран, а запись в историю (адрес #books/…) делает navSync() в render().
function bookGo(level = null, book = null, chapter = null, block = null) {
  bookRoute(book && view.bookSeries ? ["books", "series", view.bookSeries, book, chapter] : ["books", level, book, chapter]);
  pendingBookResume = block;
  render();
  if (block === null) window.scrollTo(0, 0);
}
function bookRoute(parts) {
  pendingBookResume = null;
  pendingBookRoute = COURSE.resources?.books && !dataLoaded.has(COURSE.resources.books.url) ? parts.slice() : null;
  view.bookSeries = null;
  const series = parts[1] === "series";
  const b = bookById(parts[series ? 3 : 2]);
  const level = BOOK_LEVELS.includes(parts[1]) ? parts[1] : b?.level;
  view.tab = "books"; view.bookLevel = null; view.book = null; view.bookChapter = null;
  if (series) {
    const books = bookSeriesGroups().get(parts[2]);
    if (!books) return;
    view.bookSeries = parts[2];
    view.tab = "book-series";
    if (!books.includes(b)) return;
  } else {
    if (!BOOK_LEVELS.includes(level)) return;
    view.bookLevel = level; view.tab = "book-level";
  }
  if (!b) return;
  // При изменении уровня книги старые ссылки продолжают открывать ту же главу.
  view.bookLevel = b.level;
  view.book = b.id;
  // Рассказ без глав открывается сразу текстом.
  if (b.story) { view.tab = "book"; return; }
  view.tab = "book-chapters";
  const chapter = parts[series ? 4 : 3];
  if (b.chapters.some(c => c.id === chapter)) { view.bookChapter = chapter; view.tab = "book"; }
}
const BOOK_TABS = ["books", "book-series", "book-level", "book-chapters", "book"];
function bookHash() {
  if (!BOOK_TABS.includes(view.tab)) return "";
  const path = view.bookSeries ? ["series", view.bookSeries] : [view.bookLevel];
  return "#" + ["books", ...path, view.book, view.bookChapter].filter(x => x != null).map(encodeURIComponent).join("/");
}
// Адрес #books/… (ссылка или «Назад» к записи книг) → экран книг; false — адрес не про книги.
function bookSync() {
  const hash = typeof location === "undefined" ? "" : (location.hash || "");
  if (hash !== "#books" && !hash.startsWith("#books/")) return false;
  let parts;
  try { parts = hash.slice(1).split("/").map(decodeURIComponent); } catch (_) { parts = ["books"]; }
  bookRoute(parts);
  return true;
}
function bookNextChapter(book, chapter) {
  const catalog = book.chapter_catalog || book.chapters;
  const index = catalog.findIndex(c => c.id === chapter.id);
  return index < 0 ? undefined : book.chapters.find(c => c.id === catalog[index + 1]?.id);
}
function bookSetRead(book, key, read, next) {
  const state = bookReading(book);
  const entries = new Set(state.read);
  if (read) entries.add(key); else entries.delete(key);
  if (read && state.position?.chapter === key) state.position = null;
  if (next && !entries.has(next.id)) state.position = {chapter: next.id, block: 0};
  state.read = [...entries];
  bookSaveReading(book, state);
  return state;
}
// После отметки обновляются карточка книги и дорожка глав; фокус остаётся на нажатой кнопке.
function bookRefreshReading(book, state, focus) {
  const status = document.querySelector("[data-book-status]"), chapters = document.querySelector("[data-book-chapters]");
  if (status) status.innerHTML = bookStatus(book, state);
  if (chapters) chapters.innerHTML = bookChaptersList(book, state);
  if (focus) document.querySelector(focus)?.focus({preventScroll: true});
}
function bookToggleBookRead() {
  const book = bookById(view.book);
  if (view.tab !== "book-chapters" || !book || book.story || !bookHasReadableTexts(book)) return;
  const members = book.kind === "collection" ? book.books.map(bookById).filter(Boolean) : [book];
  const read = !bookAllTextsRead(book);
  for (const member of members) {
    const keys = member.story ? ["story"] : member.chapters.map(c => c.id);
    if (!keys.length) continue;
    const state = bookReading(member);
    state.read = read ? keys : [];
    if (read) state.position = null;
    bookSaveReading(member, state);
  }
  if (book.kind === "collection" && typeof render === "function") {
    render();
    document.querySelector("[data-book-toggle-all]")?.focus({preventScroll: true});
  } else bookRefreshReading(book, bookReading(book), "[data-book-toggle-all]");
}
function bookToggleRead(button) {
  const book = bookById(view.book), id = button.dataset.bookToggleRead;
  if (view.tab !== "book-chapters" || !book?.chapters.some(c => c.id === id)) return;
  const state = bookSetRead(book, id, button.getAttribute("aria-pressed") !== "true");
  bookRefreshReading(book, state, `[data-book-toggle-read="${CSS.escape(id)}"]`);
}
function bookFinishReading() {
  const book = bookById(view.book), chapter = bookCurrentText();
  if (view.tab !== "book" || !chapter) return;
  const key = bookTextKey(book, chapter);
  const read = book.story ? !bookReading(book).read.includes(key) : true;
  const next = book.story ? undefined : bookNextChapter(book, chapter);
  const state = bookSetRead(book, key, read, next);
  if (next) return bookGo(book.level, book.id, next.id);
  bookRefreshReading(book, state);
  const badge = document.querySelector("[data-book-current-read]");
  if (badge) badge.hidden = !read;
  document.querySelector("[data-book-finish-area]").innerHTML = bookFinishView(book, chapter, state);
  document.querySelector("[data-book-finish] button")?.focus({preventScroll: true});
}
function bookReadingOffset() {
  return Math.max(0, document.querySelector(".top")?.getBoundingClientRect().bottom || 0) + 16;
}
// Analysis blocks are in document order. Find the last one above the reading line.
function bookVisiblePartIndex(blocks, line) {
  let low = 0, high = blocks.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (blocks[mid].getBoundingClientRect().top <= line) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}
function bookSavePosition() {
  if (view.tab !== "book") return;
  const panel = document.querySelector('[data-book-panel="analysis"]');
  if (!panel || panel.hidden) return;
  const book = bookById(view.book), chapter = bookCurrentText();
  if (!chapter) return;
  const key = bookTextKey(book, chapter), state = bookReading(book);
  if (state.read.includes(key)) return;
  const line = bookReadingOffset() + 1;
  const blocks = panel.querySelectorAll(".book-block");
  const block = bookVisiblePartIndex(blocks, line);
  if (block < 0 || (state.position?.chapter === key && state.position.block === block)) return;
  state.position = {chapter: key, block};
  bookSaveReading(book, state);
}
function bookResume() {
  const book = bookById(view.book), position = book && bookResumePosition(book);
  if (!position) return;
  if (!book.story) return bookGo(book.level, book.id, position.chapter, position.block);
  bookSetPanel("analysis");
  bookScrollToPart(position.block);
}
function bookScrollToPart(block) {
  const blocks = document.querySelectorAll('[data-book-panel="analysis"] .book-block');
  const section = blocks[Math.min(block, blocks.length - 1)];
  if (!section) return;
  const heading = section.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  window.scrollTo(0, Math.max(0, window.scrollY + section.getBoundingClientRect().top - bookReadingOffset()));
}
function bookMarkMatches(text, spec) {
  const mark = typeof spec === "string" ? spec : spec?.text;
  const selected = typeof spec === "object" && spec ? spec.occurrences : null;
  if (typeof mark !== "string" || !mark) return [];
  const word = c => c != null && /[\p{L}\p{M}\p{Nd}_]/u.test(c);
  const matches = [];
  let occurrence = 0;
  for (let at = text.indexOf(mark); at !== -1; at = text.indexOf(mark, at + 1)) {
    const end = at + mark.length;
    if ((word(mark[0]) && at > 0 && word(text[at - 1])) ||
        (word(mark[mark.length - 1]) && end < text.length && word(text[end]))) continue;
    const index = occurrence++;
    if (Array.isArray(selected) && !selected.includes(index)) continue;
    matches.push({at, end});
  }
  return matches;
}
// Номер определяется лексическим пунктом и его первым употреблением, а не порядком notes.
function bookLexicon(block, blockIndex) {
  const text = String(block.es ?? "");
  const links = (block.notes || []).map((note, noteIndex) => {
    if (!note || typeof note !== "object" || !Array.isArray(note.es)) return null;
    const spans = note.es.flatMap(mark => bookMarkMatches(text, {text: mark, occurrences: note.occurrences?.es?.[mark]}));
    if (!spans.length) return null;
    return {note, noteIndex, key: `${blockIndex}-${noteIndex}`, first: Math.min(...spans.map(span => span.at))};
  }).filter(Boolean).sort((a, b) => a.first - b.first || a.noteIndex - b.noteIndex);
  links.forEach((link, i) => { link.number = i + 1; });
  return links;
}
// Повторения и отдельные части одной конструкции используют одинаковый номер её notes.
function bookNumberedText(text, legacyMarks = [], links = []) {
  text = String(text ?? "");
  const ranges = [];
  for (const mark of legacyMarks) for (const span of bookMarkMatches(text, mark)) ranges.push({...span, link: null});
  for (const link of links) for (const mark of link.note.es) {
    const spec = {text: mark, occurrences: link.note.occurrences?.es?.[mark]};
    for (const span of bookMarkMatches(text, spec)) ranges.push({...span, link});
  }
  ranges.sort((a, b) => a.at - b.at || b.end - a.end || Number(!!b.link) - Number(!!a.link));
  let html = "", cursor = 0;
  const seen = new Set();
  for (const {at, end, link} of ranges) {
    if (at < cursor) continue;
    html += esc(text.slice(cursor, at));
    const phrase = esc(text.slice(at, end));
    if (link) {
      const first = !seen.has(link.key);
      seen.add(link.key);
      html += `<button type="button" class="book-term-link" data-book-jump="book-note-${esc(link.key)}"${first ? ` id="book-word-${esc(link.key)}"` : ""} aria-label="${phrase}${link.number} — показать разбор"><strong>${phrase}</strong><sup class="book-number" aria-hidden="true">${link.number}</sup></button>`;
    } else {
      html += `<strong>${phrase}</strong>`;
    }
    cursor = end;
  }
  return html + esc(text.slice(cursor));
}
function bookNoteOrder(block, links) {
  const byIndex = new Map(links.map(link => [link.noteIndex, link]));
  return (block.notes || []).map((note, index) => ({note, index, link: byIndex.get(index) || null}))
    .sort((a, b) => a.link && b.link ? a.link.number - b.link.number : a.link ? -1 : b.link ? 1 : a.index - b.index);
}
function bookText(text, marks = []) {
  // Совпадения ищутся в исходном тексте; каждый фрагмент экранируется до вставки.
  text = String(text ?? "");
  // Надстрочные номера примечаний (¹, ²…) не являются частью слова.
  const word = c => c != null && /[\p{L}\p{M}\p{Nd}_]/u.test(c);
  const candidates = [];
  for (const spec of marks || []) {
    const mark = typeof spec === "string" ? spec : spec?.text;
    const selected = typeof spec === "object" ? spec.occurrences : null;
    if (typeof mark !== "string" || !mark) continue;
    let occurrence = 0;
    for (let at = text.indexOf(mark); at !== -1; at = text.indexOf(mark, at + 1)) {
      const end = at + mark.length;
      if ((word(mark[0]) && at > 0 && word(text[at - 1])) ||
          (word(mark[mark.length - 1]) && end < text.length && word(text[end]))) continue;
      const index = occurrence++;
      if (selected && !selected.includes(index)) continue;
      candidates.push({at, end});
    }
  }
  // На одном месте побеждает более длинное выделение; пересекающиеся не вкладываются.
  candidates.sort((a, b) => a.at - b.at || b.end - a.end);
  let html = "", cursor = 0;
  for (const {at, end} of candidates) {
    if (at < cursor) continue;
    html += esc(text.slice(cursor, at)) + "<strong>" + esc(text.slice(at, end)) + "</strong>";
    cursor = end;
  }
  return html + esc(text.slice(cursor));
}
function bookFigure(im) {
  return `<figure class="book-figure"><img src="${esc(im.src)}" alt="${esc(im.alt || "")}" loading="lazy" decoding="async"></figure>`;
}
// Оригинал блока с иллюстрациями: без before — перед текстом, с before — перед этой строкой.
// Место отмечается служебным символом, чтобы выделения и их номера считались по всему тексту.
function bookOriginal(block, links = null) {
  const CUT = "\u0001", text = String(block.es ?? ""), images = Array.isArray(block.images) ? block.images : [];
  const placed = images.map(im => ({im, at: im.before ? text.indexOf(im.before) : -1})).filter(x => x.at > 0).sort((a, b) => a.at - b.at);
  let marked = text;
  for (const {at} of [...placed].reverse()) marked = marked.slice(0, at).replace(/\n+$/, "") + CUT + marked.slice(at);
  const parts = (links ? bookNumberedText(marked, block.marks?.es || [], links) : bookText(marked, bookMarks(block, "es"))).split(CUT);
  return images.filter(im => !(placed.some(x => x.im === im))).map(bookFigure).join("")
    + parts.map((part, i) => (i ? bookFigure(placed[i - 1].im) : "") + `<p lang="es">${part}</p>`).join("");
}
function bookMarks(block, lang) {
  return [...(block.marks?.[lang] || []), ...block.notes.flatMap(n => typeof n === "object" && n ? (n[lang] || []).map(text => n.occurrences?.[lang]?.[text] ? {text, occurrences: n.occurrences[lang][text]} : text) : [])];
}
function bookNote(note, link = null) {
  if (typeof note === "string") return esc(note);
  const back = link ? `<button type="button" class="book-note-index" data-book-jump="book-word-${esc(link.key)}" aria-label="${link.number} — вернуться к слову">${link.number}</button>` : "";
  return `${back}<span><strong lang="es">${esc(note.term)}</strong> <span>${esc(note.explanation)}</span></span>`;
}
function bookPronouns(pronouns) {
  if (typeof pronouns === "string") return `<p>${esc(pronouns)}</p>`;
  if (!Array.isArray(pronouns)) return "";
  return `<div class="book-pronoun-list">${pronouns.map(item => `<div class="book-pronoun-item"><strong lang="es">${esc(item.es)}</strong>${item.translation ? `<p>${esc(item.translation)}</p>` : ""}${item.base ? `<p>Базовая конструкция: ${esc(item.base)}</p>` : ""}${item.explanation ? `<p>${esc(item.explanation)}</p>` : ""}</div>`).join("")}</div>`;
}
function bookReflectionKey(chapter, exercise, index) {
  return `book-reflection:${view.book}:${chapter.id}:${exercise.id}:${index}`;
}
function bookReflectionValue(key) {
  try { return localStorage.getItem(key) || ""; } catch { return ""; }
}
function bookExercises(chapter) {
  if (!chapter.exercises?.length) return "";
  return `<h2>Задания из книги</h2>${chapter.exercises.map(ex => `<section class="book-exercise"><p lang="es">${esc(ex.instruction)}</p>${ex.passage ? `<p class="book-exercise-passage" lang="es">${esc(ex.passage)}</p>` : ""}${(ex.images || []).map(bookFigure).join("")}${ex.questions.map((q, i) => q.kind === "reflection" ? `<fieldset class="book-question" data-book-exercise="${esc(ex.id)}" data-book-question="${i}"><legend lang="es">${esc(q.prompt)}</legend><p class="muted">Поделитесь своей версией: здесь нет единственного правильного ответа.</p><textarea class="book-reflection" aria-label="Ваш ответ" lang="es">${esc(bookReflectionValue(bookReflectionKey(chapter, ex, i)))}</textarea><button class="btn ghost" type="button" data-book-save-reflection>Сохранить ответ</button><div class="book-feedback" role="status" aria-live="polite"></div></fieldset>` : `<fieldset class="book-question" data-book-exercise="${esc(ex.id)}" data-book-question="${i}"><legend lang="es">${esc(q.prompt)}</legend><div class="book-choices">${q.options.map((option, j) => `<button class="btn ghost" type="button" data-book-choice="${j}" aria-pressed="false" lang="es"><span>${esc(option)}</span><span class="book-choice-status" data-book-choice-status></span></button>`).join("")}</div><button type="button" class="btn book-check" data-book-check disabled>Проверить</button><div class="book-feedback" role="status" aria-live="polite"></div></fieldset>`).join("")}</section>`).join("")}`;
}
function bookSetPanel(name, focus = false) {
  if (typeof closeBookPopover === "function") closeBookPopover();
  if (typeof stopBookAudio === "function") stopBookAudio();
  const root = document.querySelector("[data-book-chapter-view]");
  if (!root || !["analysis", "exercises"].includes(name)) return;
  root.querySelectorAll("[data-book-panel]").forEach(panel => { panel.hidden = panel.dataset.bookPanel !== name; });
  root.querySelectorAll("[data-book-panel-tab]").forEach(tab => {
    const active = tab.dataset.bookPanelTab === name;
    tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus();
  });
}
function closeBookPopover() {
  if (typeof document === "undefined") return;
  document.querySelectorAll?.(".book-popover").forEach(el => el.remove());
  document.querySelectorAll?.(".book-term-link.is-open").forEach(btn => {
    btn.classList.remove("is-open");
    btn.removeAttribute?.("aria-expanded");
  });
  document.querySelectorAll?.(".book-note-item.is-open").forEach(item => item.classList.remove("is-open"));
}
// Разбор стоит рядом с текстом (широкий экран): пояснение подсвечивается в колонке, прокручивается только она.
function bookShowBeside(note) {
  const card = note.closest?.("[data-book-lexicon]");
  if (!card || getComputedStyle(card).position !== "sticky") return false;
  card.scrollTop += note.getBoundingClientRect().top - card.getBoundingClientRect().top - Math.max(0, (card.clientHeight - note.offsetHeight) / 2);
  const box = note.getBoundingClientRect(), bar = document.querySelector(".tabs");   // нижняя панель сайта закрывает низ экрана
  return box.top >= bookReadingOffset() - 16 && box.bottom <= (bar ? bar.getBoundingClientRect().top : window.innerHeight);
}
function bookPopover(trigger, targetId) {
  const root = document.querySelector?.("[data-book-chapter-view]");
  const target = document.getElementById?.(targetId);
  if (!root || !target || !root.contains(target) || !trigger) return;
  if (trigger.classList?.contains("is-open")) { closeBookPopover(); return; }
  closeBookPopover();
  trigger.classList?.add("is-open");
  target.classList?.add("is-open");
  if (bookShowBeside(target)) return;
  const key = String(targetId || "").replace(/^book-note-/, "");
  const [bIdx, nIdx] = key.split("-").map(Number);
  const chapter = typeof bookCurrentText === "function" ? bookCurrentText() : null;
  const note = chapter?.blocks?.[bIdx]?.notes?.[nIdx];
  const num = trigger.querySelector?.(".book-number")?.textContent || target.querySelector?.(".book-note-index")?.textContent || "";
  const term = note?.term || target.querySelector?.("strong")?.textContent || "";
  const explanation = note?.explanation || String(target.textContent || "").replace(/^\s*\d+\s*/, "").replace(new RegExp(`^\\s*${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[—–-]\\s*`), "").trim();
  const pop = document.createElement("div");
  pop.className = "book-popover";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", term ? `Разбор слова: ${term}` : "Разбор слова");
  pop.innerHTML = `<div class="book-popover-head">${num ? `<span class="book-popover-num">${esc(num)}</span>` : ""}<strong class="book-popover-term" lang="es">${esc(term)}</strong><button type="button" class="book-popover-close" data-book-popover-close aria-label="Закрыть подсказку">×</button></div><p class="book-popover-body">${esc(explanation)}</p>`;
  document.body.appendChild(pop);
  trigger.setAttribute?.("aria-expanded", "true");
  const rects = trigger.getClientRects?.();
  const rect = (rects && rects.length ? rects[0] : null) || trigger.getBoundingClientRect?.() || {top: 120, bottom: 144, left: 40, width: 80};
  const popRect = pop.getBoundingClientRect?.() || {width: 260, height: 96};
  const vw = (typeof window !== "undefined" && window.innerWidth) || document.documentElement?.clientWidth || 390;
  const stickyBottom = Math.max(0, document.querySelector?.(".top")?.getBoundingClientRect?.().bottom || 0) + 8;
  const above = rect.top - popRect.height - 12 >= stickyBottom;
  const scrollY = (typeof window !== "undefined" && window.scrollY) || 0;
  const top = scrollY + (above ? rect.top - popRect.height - 10 : rect.bottom + 10);
  const center = rect.left + rect.width / 2;
  const margin = 12;
  const maxLeft = Math.max(margin, vw - popRect.width - margin);
  const left = Math.max(margin, Math.min(maxLeft, Math.round(center - popRect.width / 2)));
  const arrowX = Math.max(18, Math.min(Math.max(18, popRect.width - 18), Math.round(center - left)));
  pop.dataset.placement = above ? "top" : "bottom";
  pop.style.top = `${Math.max(8, Math.round(top))}px`;
  pop.style.left = `${left}px`;
  pop.style.setProperty?.("--arrow-x", `${arrowX}px`);
}
// Внутренняя навигация сохраняет адрес главы, положение вкладок и открытые спойлеры.
function bookJump(targetId) {
  if (typeof closeBookPopover === "function") closeBookPopover();
  const root = document.querySelector("[data-book-chapter-view]");
  const target = document.getElementById(targetId);
  if (!root || !target || !root.contains(target)) return;
  const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - bookReadingOffset());
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top, behavior: reduced ? "auto" : "smooth"});
  target.focus?.({preventScroll: true});
  const flash = target.closest(".book-note-item") || target;
  flash.classList.remove("book-jump-highlight");
  void flash.offsetWidth;
  flash.classList.add("book-jump-highlight");
  setTimeout(() => flash.classList.remove("book-jump-highlight"), 1700);
}
function bookFinishView(book, chapter, state) {
  const read = state.read.includes(bookTextKey(book, chapter)), next = book.story ? undefined : bookNextChapter(book, chapter);
  const text = read ? (book.story ? "Рассказ прочитан" : "Глава прочитана") : next ? `Дочитали? Дальше глава ${esc(next.number)}.` : book.story ? "Дочитали рассказ?" : "Дочитали главу?";
  const mark = (label, ghost) => `<button type="button" class="btn${ghost ? " ghost" : ""}" data-book-mark-read>${label}</button>`;
  const button = book.story ? (read ? mark("Снять отметку о прочтении", true) : mark("Отметить прочитанным"))
    : !read ? mark(next ? "Прочитано, читать дальше" : "Отметить прочитанной")
    : next ? `<button type="button" class="btn" data-book-chapter="${esc(next.id)}">Следующая глава</button>` : '<button type="button" class="btn" data-book-nav="chapters">Главы книги</button>';
  return `<footer class="bk-finish" data-book-finish><p role="status" data-book-finish-status>${text}</p>${button}</footer>${next ? "" : bookNextVolumeView(book, state)}`;
}
function bookCopyFallback(text) {
  if (typeof document === "undefined") return false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = typeof document.execCommand === "function" && document.execCommand("copy");
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}
function bookCopyText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true, () => bookCopyFallback(text));
  }
  return Promise.resolve(bookCopyFallback(text));
}
function bookCopyBlock(button) {
  if (typeof ownerAccess === "undefined" || !ownerAccess) return;
  const index = Number(button?.dataset?.bookCopy);
  const chapter = bookCurrentText();
  const block = Number.isInteger(index) ? chapter?.blocks?.[index] : null;
  if (!block) return;
  const text = String(block.es ?? "");
  return bookCopyText(text).then(ok => {
    if (ok) {
      if (button) {
        const orig = button.dataset.origLabel || button.textContent;
        button.dataset.origLabel = orig;
        button.textContent = "✓ Скопировано";
        button.classList.add("is-copied");
        clearTimeout(button._copyTimer);
        button._copyTimer = setTimeout(() => {
          button.textContent = orig;
          button.classList.remove("is-copied");
        }, 1600);
      }
      if (typeof toast === "function") toast("Текст скопирован без номеров");
    } else if (typeof toast === "function") {
      toast("Не удалось скопировать текст");
    }
    return ok;
  });
}
function bookAudio(block, index) {
  const src = typeof block?.audio === "string" ? block.audio.trim() : "";
  if (!src) return "";
  return `<div class="book-audio" data-book-audio-wrap><audio class="book-audio-el" controls preload="none" src="${esc(src)}" aria-label="Озвучка части ${index + 1}"></audio><div class="book-audio-rates" role="group" aria-label="Скорость воспроизведения"><button type="button" class="book-audio-rate" data-book-rate="0.75" aria-pressed="false">0.75×</button><button type="button" class="book-audio-rate" data-book-rate="1" aria-pressed="true">1×</button><button type="button" class="book-audio-rate" data-book-rate="1.25" aria-pressed="false">1.25×</button></div></div>`;
}
function stopBookAudio(except = null) {
  if (typeof document === "undefined") return;
  document.querySelectorAll?.(".book-audio-el").forEach(el => {
    if (el !== except && !el.paused) el.pause();
  });
}
function bookSetAudioRate(button) {
  const rate = Number(button?.dataset?.bookRate);
  const wrap = button?.closest?.("[data-book-audio-wrap]");
  const audio = wrap?.querySelector?.(".book-audio-el");
  if (!audio || !Number.isFinite(rate) || rate <= 0) return;
  audio.defaultPlaybackRate = audio.playbackRate = rate;
  audio.preservesPitch = audio.webkitPreservesPitch = true;
  wrap.querySelectorAll("[data-book-rate]").forEach(btn => {
    btn.setAttribute("aria-pressed", String(btn === button));
  });
}
function bookPartView(block, index, total) {
  const links = bookLexicon(block, index), notes = bookNoteOrder(block, links);
  const copy = typeof ownerAccess !== "undefined" && ownerAccess ? `<button type="button" class="btn ghost sm book-copy-btn" data-book-copy="${index}" aria-label="Скопировать текст части ${index + 1} без номеров" title="Скопировать текст без номеров">📋 Скопировать</button>` : "";
  const items = notes.map(({note, link}) => `<li class="book-note-item"${link ? ` id="book-note-${esc(link.key)}" tabindex="-1"` : ""}>${bookNote(note, link)}</li>`).join("");
  const pronouns = block.pronouns && (!Array.isArray(block.pronouns) || block.pronouns.length) ? `<details class="book-pronouns"><summary>Местоимения в этой части</summary>${bookPronouns(block.pronouns)}</details>` : "";
  return `<section class="book-block"><div class="book-page"><div class="book-part-head"><h2 class="book-part">Часть ${index + 1} из ${total}</h2>${copy}</div>${bookAudio(block, index)}${bookOriginal(block, links)}
    <details class="book-translation"><summary>Перевод</summary><p>${bookText(block.ru, bookMarks(block, "ru"))}</p></details></div>
    ${items || pronouns ? `<aside class="book-lexicon" aria-label="Разбор части ${index + 1}"><div class="book-lexicon-card" tabindex="0" data-book-lexicon>${items ? `<h3>Разбор</h3><ul>${items}</ul>` : ""}${pronouns}</div></aside>` : ""}</section>`;
}
function bookView() {
  const book = bookById(view.book), chapter = book?.story || book?.chapters.find(c => c.id === view.bookChapter);
  if (!chapter) return book ? bookChaptersView() : booksView();
  const state = bookReading(book), hasExercises = Boolean(chapter.exercises?.length);
  const total = (chapter.exercises || []).flatMap(ex => ex.questions).filter(q => q.kind !== "reflection").length;
  const tab = (name, label, on) => `<button type="button" id="book-tab-${name}" role="tab" aria-controls="book-panel-${name}" aria-selected="${on}"${on ? "" : ' tabindex="-1"'} data-book-panel-tab="${name}">${label}</button>`;
  const tabs = hasExercises ? `<div class="book-tabs" role="tablist" aria-label="Содержание главы">${tab("analysis", "Разбор", true)}${tab("exercises", "Упражнения", false)}</div>` : "";
  const head = book.story ? `${bookParentBack(book)}${bookIntro(book, state)}${tabs}`
    : `${bookBack("Главы книги", 'data-book-nav="chapters"')}<header class="bk-head"><div><p lang="es">${esc(book.title)}</p><h1>${esc(bookChapterLabel(chapter))}</h1><p class="bk-done" data-book-current-read ${state.read.includes(chapter.id) ? "" : "hidden"}>${BOOK_READ_LABEL}</p></div>${tabs}</header>`;
  return `<div class="bk" data-book-chapter-view>${head}
    <div class="book-panel" data-book-panel="analysis" ${hasExercises ? 'id="book-panel-analysis" role="tabpanel" aria-labelledby="book-tab-analysis" tabindex="0"' : ""}>${chapter.blocks.map((block, index) => bookPartView(block, index, chapter.blocks.length)).join("")}<div data-book-finish-area>${bookFinishView(book, chapter, state)}</div></div>
    ${hasExercises ? `<div class="book-panel" data-book-panel="exercises" id="book-panel-exercises" role="tabpanel" aria-labelledby="book-tab-exercises" tabindex="0" hidden>${total ? `<p data-book-progress role="status" aria-live="polite">Выполнено: 0 из ${total}</p>` : ""}${bookExercises(chapter)}</div>` : ""}</div>`;
}

