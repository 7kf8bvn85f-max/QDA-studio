// QDA Studio — Video bölməsi: YouTube / telefondakı video + SRT altyazı ilə öyrənmə
(function () {
  const LIB_KEY = 'qda_videos_v1';
  const host = document.getElementById('tab-video');
  if (!host) return;

  // ---------- Yaddaş ----------
  let lib = [];
  try { lib = JSON.parse(localStorage.getItem(LIB_KEY) || '[]') || []; } catch (e) {}
  const saveLib = () => { try { localStorage.setItem(LIB_KEY, JSON.stringify(lib)); } catch (e) { showToast('Yaddaş doludur — köhnə videoları silin'); } };
  let cur = null;          // aktiv video qeydi
  let cues = [];           // [{s, e, t}]
  let ytPlayer = null, ytReady = false, localUrl = null;
  let loopCue = null, loopOn = false, activeIdx = -1, autoScroll = true;
  const fmt = (sec) => { sec = Math.max(0, sec || 0); const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return `${m}:${String(s).padStart(2, '0')}`; };
  const pair = () => getPair();
  const TL_KEY = 'qda_vid_tl';
  const tgtLang = () => localStorage.getItem(TL_KEY) || 'az';
  // Videonun dili altyazıdan avtomatik təyin olunur (RU/EN/DE...), sənədin dil cütündən asılı deyil
  const vidSrc = () => (cur && cur.lang) || pair().split('|')[0] || 'de';
  function detectVidLang() {
    if (!cur || !cues.length) return;
    const g = window.qdaLang?.guess(cues.slice(0, 200).map(c => c.t).join(' '));
    if (g && g !== cur.lang) { cur.lang = g; saveLib(); }
  }
  const trPair = () => { const src = vidSrc(); let t = tgtLang(); if (t === src) t = src === 'en' ? 'az' : 'en'; return src + '|' + t; };
  const knownBtnHtml = (text) => window.qdaKnown ? window.qdaKnown.btn(text, 'shrink-0') : '';

  // ---------- Altyazı oxuma (SRT / VTT / transkript) ----------
  function toSec(ts) {
    const p = ts.replace(',', '.').split(':').map(Number);
    return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
  }
  const cleanText = (t) => t.replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  function parseSubs(raw) {
    const text = String(raw || '').replace(/\r/g, '').replace(/^\uFEFF/, '');
    const out = [];
    const re = /((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n\s*\n|\n\d+\s*\n(?:\d{1,2}:)?\d{1,2}:\d{2}|$)/g;
    let m;
    while ((m = re.exec(text))) {
      const t = cleanText(m[3].split('\n').filter(l => !/^\d+$/.test(l.trim())).join(' '));
      if (t) out.push({ s: toSec(m[1]), e: toSec(m[2]), t });
    }
    if (!out.length) {
      // YouTube transkripti: "0:12" sətri + mətn sətri (və ya eyni sətirdə)
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        const mm = lines[i].match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*(.*)$/);
        if (!mm) continue;
        let t = mm[2];
        if (!t && lines[i + 1] && !/^\d{1,2}:\d{2}/.test(lines[i + 1])) t = lines[++i];
        if (t) out.push({ s: toSec(mm[1] + '.0'), e: 0, t: cleanText(t) });
      }
      out.forEach((c, i) => { c.e = out[i + 1] ? out[i + 1].s : c.s + 4; });
    }
    // Avtomatik altyazıdakı təkrarları birləşdir
    const merged = [];
    out.sort((a, b) => a.s - b.s).forEach(c => {
      const last = merged[merged.length - 1];
      if (last && (last.t === c.t || last.t.endsWith(c.t))) { last.e = Math.max(last.e, c.e); return; }
      if (last && c.t.startsWith(last.t) && c.s - last.s < 3) { last.t = c.t; last.e = Math.max(last.e, c.e); return; }
      merged.push({ ...c });
    });
    return merged;
  }

  function ytIdFrom(url) {
    const u = String(url || '').trim();
    const m = u.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/) || u.match(/^([A-Za-z0-9_-]{11})$/);
    return m ? m[1] : null;
  }

  // ---------- Görünüş ----------
  host.innerHTML = `
  <div class="max-w-3xl mx-auto space-y-3">
    <div id="vidSetup" class="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
      <div class="flex items-center justify-between"><h3 class="text-sm font-bold text-slate-900">🎬 Video ilə öyrən</h3>
        <button type="button" id="vidLibToggle" class="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 text-slate-700">📚 Videolarım (<span id="vidLibCount">0</span>)</button></div>
      <div id="vidLib" class="hidden space-y-1 max-h-56 overflow-y-auto scroll-thin"></div>
      <button type="button" id="vidSetupShow" class="hidden w-full text-[11px] font-semibold py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">⚙ Başqa video / altyazı aç</button>
      <div id="vidSetupBody" class="space-y-3">
      <div class="space-y-1.5">
        <p class="text-[11px] font-bold text-slate-600">① Video</p>
        <div class="flex gap-1.5">
          <input id="vidUrl" type="url" inputmode="url" placeholder="YouTube linkini yapışdırın..." class="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500">
          <button type="button" id="vidOpenBtn" class="px-3 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Aç</button>
        </div>
        <label class="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg border border-dashed border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer">
          📁 və ya telefondan video seç (MP4)<input id="vidFile" type="file" accept="video/*" class="hidden"></label>
      </div>
      <div class="space-y-1.5">
        <p class="text-[11px] font-bold text-slate-600">② Altyazı (SRT)</p>
        <label class="flex items-center justify-center gap-1.5 w-full px-3 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold cursor-pointer">
          📄 Altyazı faylı seç (.srt)<input id="vidSrtFile" type="file" accept="text/plain,.srt,.vtt,.txt,application/x-subrip,text/vtt,application/octet-stream,.pdf,.docx,.epub,.odt,.rtf,.html,.md,application/pdf" class="hidden"></label>
        <div class="grid grid-cols-2 gap-1.5">
          <label class="flex items-center justify-center text-center px-2 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-semibold cursor-pointer">
            📁 Seçilmirsə — bura<input id="vidSrtFile2" type="file" class="hidden"></label>
          <button type="button" id="vidSrtClipBtn" class="px-2 py-2 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 text-[11px] font-semibold">📋 Kopyaladığımı yapışdır</button>
        </div>
        <p class="text-[10px] text-slate-500 leading-snug">iPhone menyu açarsa <b>"Faylı seç / Choose File"</b> seçin → <b>Gözdən keçir → Endirmələr</b>.</p>
        <details class="text-xs"><summary class="text-slate-500 cursor-pointer">və ya altyazı mətnini yapışdır</summary>
          <textarea id="vidSrtText" rows="4" placeholder="SRT və ya YouTube transkript mətnini bura yapışdırın..." class="mt-1.5 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none"></textarea>
          <button type="button" id="vidSrtPasteBtn" class="mt-1 w-full py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold">Altyazını yüklə</button>
        </details>
        <p id="vidSubInfo" class="text-[11px] text-slate-500"></p>
      </div>
      </div>
    </div>

    <div id="vidSpacer" class="hidden"></div>
    <div id="vidPlayerWrap" class="hidden bg-black rounded-xl overflow-hidden">
      <div id="vidFrameBox" class="mx-auto" style="width:100%;transition:width .15s"><div class="relative w-full" style="padding-top:56.25%"><div id="vidYt" class="absolute inset-0"></div>
        <video id="vidLocal" class="hidden absolute inset-0 w-full h-full bg-black" playsinline controls></video></div></div>
      <div class="flex items-center justify-between gap-1 px-2 py-1.5 bg-slate-900 text-white text-xs">
        <button type="button" data-vc="prev" class="px-2 py-1 rounded bg-slate-700">⏮ Əvvəlki</button>
        <button type="button" data-vc="back" class="px-2 py-1 rounded bg-slate-700">−5s</button>
        <button type="button" data-vc="play" id="vidPlayBtn" class="px-3 py-1 rounded bg-brand-600 font-bold">▶</button>
        <button type="button" data-vc="fwd" class="px-2 py-1 rounded bg-slate-700">+5s</button>
        <button type="button" data-vc="next" class="px-2 py-1 rounded bg-slate-700">Növbəti ⏭</button>
      </div>
      <div class="flex items-center justify-between gap-1 px-1.5 pb-1.5 bg-slate-900 text-white text-[11px] whitespace-nowrap">
        <button type="button" data-vc="loop" id="vidLoopBtn" class="px-2 py-1 rounded bg-slate-700">🔁 Təkrar</button>
        <button type="button" data-vc="speed" id="vidSpeedBtn" class="px-2 py-1 rounded bg-slate-700">1x</button>
        <button type="button" data-vc="ap" id="vidApBtn" class="px-2 py-1 rounded bg-slate-700">⏯ Dayan</button>
        <button type="button" data-vc="size" id="vidSizeBtn" class="px-2 py-1 rounded bg-slate-700">▭ Böyük</button>
        <button type="button" data-vc="pin" id="vidPinBtn" class="px-2 py-1 rounded bg-emerald-600">📌</button>
        <span class="flex items-center gap-1">Sinxron
          <button type="button" data-vc="offm" class="px-1.5 py-1 rounded bg-slate-700">−</button>
          <span id="vidOffset">0.0s</span>
          <button type="button" data-vc="offp" class="px-1.5 py-1 rounded bg-slate-700">+</button></span>
      </div>
      <div id="vidNowLine" class="px-3 py-2 bg-slate-800 text-white text-sm leading-snug min-h-[2.5rem]"></div>
      <div id="vidResume" class="hidden flex gap-1.5 px-2 pb-2 bg-slate-800">
        <button type="button" data-vc="resume" class="flex-1 h-11 rounded-lg bg-emerald-600 text-white font-bold text-sm">▶ Davam</button>
        <button type="button" data-vc="again" class="h-11 px-3 rounded-lg bg-slate-600 text-white font-bold text-sm">🔁 Yenə</button>
      </div>
    </div>

    <div id="vidWordPanel" class="hidden bg-white border border-amber-200 rounded-xl p-3 space-y-2"></div>

    <div id="vidCuesCard" class="hidden bg-white border border-slate-200 rounded-xl p-3">
      <div class="flex items-center gap-1.5 mb-2">
        <input id="vidSearch" type="search" placeholder="Altyazıda axtar..." class="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none">
        <select id="vidTl" title="Tərcümə dili" class="text-[11px] font-bold px-1 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800">
          <option value="az">→ AZ</option><option value="ru">→ RU</option><option value="tr">→ TR</option><option value="en">→ EN</option><option value="de">→ DE</option>
        </select>
        <button type="button" id="vidExplainBtn" title="Axtarışdakı sözü izah et" class="text-[11px] px-1.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200">ℹ️</button>
        <label class="text-[10px] font-semibold text-slate-600 flex items-center gap-1"><input id="vidAutoScroll" type="checkbox" checked> Izlə</label>
        <button type="button" id="vidToDocBtn" class="text-[10px] font-semibold px-2 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200" title="Altyazını Sənədlərə əlavə et (Analiz üçün)">→ Sənəd</button>
      </div>
      <div class="mb-1.5"><button type="button" id="vidToolsBtn" class="text-[11px] font-bold px-2.5 py-1 rounded-full border border-indigo-300 bg-indigo-50 text-indigo-800">🧩 Təhlil ▾</button>
      <div id="vidTools" class="hidden grid grid-cols-2 gap-1 mt-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-200"><button type="button" id="vidQBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800">❓ Yalnız suallar</button><button type="button" id="vidImpBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-800">❗ Əmr cümlələri</button><button type="button" id="vidTenseBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-violet-300 bg-violet-50 text-violet-800">⏱ Zamanlar</button><button type="button" id="vidPrepBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-cyan-300 bg-cyan-50 text-cyan-800">🔤 aus, auf, mit...</button><button type="button" id="vidPlanBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800">📅 Plan</button><button type="button" id="vidModalBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-pink-300 bg-pink-50 text-pink-800">💪 Modal fellər</button><button type="button" id="vidFreqBtn" class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-yellow-300 bg-yellow-50 text-yellow-800">⭐ Vacib sözlər</button><button type="button" data-lv-gender class="w-full text-left text-[11px] font-bold px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700">🎨 der/die/das</button></div></div>
      <p class="text-[10px] text-slate-400 mb-1.5">Sözə toxunun → hansı cümlələrdə keçir. Vaxta / cümləyə toxunun → video ora keçir.</p>
      <div id="vidCues" class="space-y-1 max-h-[55vh] overflow-y-auto scroll-thin"></div>
    </div>
  </div>`;

  const $ = (id) => document.getElementById(id);
  document.head.insertAdjacentHTML('beforeend', `<style>
    .vid-cue{display:flex;gap:8px;padding:6px 8px;border-radius:8px;border:1px solid #f1f5f9;background:#f8fafc;cursor:pointer}
    .vid-cue.active{background:#eef2ff;border-color:#a5b4fc;box-shadow:inset 3px 0 0 #6366f1}
    .vid-cue .vt{font-size:11px;font-weight:700;color:#fff;background:#6366f1;border-radius:6px;padding:3px 6px;height:fit-content;white-space:nowrap}
    #vidPlayerWrap.vid-fixed{position:fixed;top:0;left:0;right:0;z-index:45;border-radius:0;max-width:48rem;margin:0 auto;padding-top:env(safe-area-inset-top);box-shadow:0 6px 18px rgba(0,0,0,.35)}
    #tab-video .vid-cue, #vidCuesCard{scroll-margin-top:calc(var(--vidH,0px) + 8px)}
    #vidWordPanel.vid-sheet{position:fixed;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));z-index:44;max-width:48rem;margin:0 auto;
      max-height:calc(100vh - var(--vidH,0px) - 80px - env(safe-area-inset-bottom));overflow-y:auto;border-radius:16px 16px 0 0;box-shadow:0 -8px 24px rgba(15,23,42,.25)}
    @media (min-width:1024px){#vidWordPanel.vid-sheet{bottom:0}}
    .vid-cue p{font-size:13px;line-height:1.45;color:#1e293b}
    #vidNowLine .tap-word{cursor:pointer}
    html,#tab-video,#vidWordPanel,#vidWordPanel *{touch-action:manipulation}
    .vw-w{cursor:pointer;border-radius:3px}
    .tap-word.q-hl{background:#fef3c7;color:#92400e;font-weight:700;border-radius:3px}
    [data-vw-cue].vw-playing{background:#eef2ff!important;border-color:#818cf8!important;box-shadow:inset 3px 0 0 #6366f1}
    .vw-w.vw-on{background:#d1fae5;color:#065f46}
    .vw-tip{display:inline-block;margin:0 3px;padding:0 5px;border-radius:6px;background:#065f46;color:#fff;font-size:10.5px;font-weight:600;line-height:1.6;vertical-align:baseline}
    .vid-cue{content-visibility:auto;contain-intrinsic-size:auto 56px}
    .vid-close-bar{position:sticky;bottom:-12px;margin:4px -12px -12px;padding:6px 12px 8px;display:flex;justify-content:center;background:linear-gradient(to top,#fff 70%,rgba(255,255,255,0))}
    .vid-close-bar button{height:32px;padding:0 18px;border-radius:999px;background:#334155;color:#fff;font-weight:600;font-size:12px}
    .vid-x{width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:#f1f5f9;color:#334155;font-size:14px;flex-shrink:0}
  </style>`);

  // Oynatma mövqeyi ayrıca kiçik açarda (bütün kitabxananı yazmamaq üçün)
  const POS_KEY = 'qda_vid_pos_v1';
  let posMap = {};
  try { posMap = JSON.parse(localStorage.getItem(POS_KEY) || '{}') || {}; } catch (e) {}
  function posOf(rec) { return rec ? (posMap[rec.id] ?? rec.lastTime ?? 0) : 0; }
  function savePos() {
    if (!cur) return;
    const t = curTime();
    if (!isFinite(t)) return;
    posMap[cur.id] = Math.round(t * 10) / 10;
    try { localStorage.setItem(POS_KEY, JSON.stringify(posMap)); } catch (e) {}
  }

  // ---------- Pleyer ----------
  function loadYtApi() {
    return new Promise((res) => {
      if (window.YT && window.YT.Player) return res();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (e) {} res(); };
      if (!document.getElementById('ytApiScript')) {
        const sc = document.createElement('script');
        sc.id = 'ytApiScript'; sc.src = 'https://www.youtube.com/iframe_api';
        sc.onerror = () => showToast('YouTube yüklənmədi — internet bağlantısını yoxlayın');
        document.head.appendChild(sc);
      }
    });
  }
  const isYt = () => cur && cur.type === 'yt';
  const vEl = () => $('vidLocal');
  function curTime() {
    try { return isYt() ? (ytPlayer && ytReady ? ytPlayer.getCurrentTime() : 0) : vEl().currentTime; } catch (e) { return 0; }
  }
  function seek(t, play = true) {
    t = Math.max(0, t);
    if (isYt()) { if (ytPlayer && ytReady) { ytPlayer.seekTo(t, true); if (play) ytPlayer.playVideo(); } }
    else { const v = vEl(); if (v.src) { v.currentTime = t; if (play) v.play().catch(() => {}); } }
  }
  function isPlaying() {
    try { return isYt() ? ytPlayer && ytReady && ytPlayer.getPlayerState() === 1 : !vEl().paused; } catch (e) { return false; }
  }
  function togglePlay() {
    if (isYt()) { if (!ytPlayer || !ytReady) return; isPlaying() ? ytPlayer.pauseVideo() : ytPlayer.playVideo(); }
    else { const v = vEl(); if (!v.src) return; v.paused ? v.play().catch(() => {}) : v.pause(); }
  }
  function setRate(r) {
    try { if (isYt()) ytPlayer && ytPlayer.setPlaybackRate(r); else vEl().playbackRate = r; } catch (e) {}
  }

  async function openYt(id) {
    $('vidPlayerWrap').classList.remove('hidden');
    vEl().classList.add('hidden'); vEl().pause?.();
    $('vidYt').classList.remove('hidden');
    await loadYtApi();
    if (ytPlayer && ytReady) { ytPlayer.cueVideoById({ videoId: id, startSeconds: posOf(cur) }); return; }
    $('vidYt').innerHTML = '<div id="vidYtInner" class="w-full h-full"></div>';
    ytReady = false;
    ytPlayer = new YT.Player('vidYtInner', {
      videoId: id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, start: Math.floor(posOf(cur)) },
      events: {
        onReady: () => { ytReady = true; },
        onError: (e) => showToast(e.data === 101 || e.data === 150 ? 'Bu videonun sahibi başqa saytlarda göstərilməsini bağlayıb' : 'Video açılmadı')
      }
    });
  }
  function openLocal(file) {
    if (localUrl) URL.revokeObjectURL(localUrl);
    localUrl = URL.createObjectURL(file);
    $('vidPlayerWrap').classList.remove('hidden');
    $('vidYt').classList.add('hidden');
    try { ytPlayer && ytReady && ytPlayer.pauseVideo(); } catch (e) {}
    const v = vEl();
    v.classList.remove('hidden');
    v.src = localUrl;
    v.onloadedmetadata = () => { const p = posOf(cur); if (p) v.currentTime = p; };
  }

  // ---------- Kitabxana ----------
  function upsert(rec) {
    const i = lib.findIndex(x => x.id === rec.id);
    if (i >= 0) lib[i] = rec; else lib.unshift(rec);
    saveLib(); renderLib();
  }
  function renderLib() {
    $('vidLibCount').textContent = lib.length;
    $('vidLib').innerHTML = lib.length ? lib.map(v => `
      <div class="flex items-center gap-2 p-2 rounded-lg border ${cur && cur.id === v.id ? 'border-brand-300 bg-brand-50' : 'border-slate-100 bg-slate-50'}" data-vlib="${v.id}">
        <span class="text-lg">${v.type === 'yt' ? '▶️' : '🎞'}</span>
        <div class="flex-1 min-w-0"><p class="text-xs font-semibold text-slate-800 truncate">${escapeHtml(v.title)}</p>
          <p class="text-[10px] text-slate-500">${v.cues?.length || 0} cümlə • ${fmt(posOf(v))}-də qalmısınız</p></div>
        <button type="button" data-vlib-del="${v.id}" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-700">Sil</button>
      </div>`).join('') : '<p class="text-xs text-slate-400 text-center py-3">Hələ video yoxdur.</p>';
  }
  function selectRec(rec) {
    cur = rec;
    cues = rec.cues || [];
    activeIdx = -1;
    $('vidOffset').textContent = (rec.offset || 0).toFixed(1) + 's';
    if (rec.type === 'yt') openYt(rec.ytId);
    else {
      $('vidPlayerWrap').classList.add('hidden');
      showToast(`"${rec.title}" videosunu yenidən seçin (📁 düyməsi) — altyazı yadda qalıb`);
    }
    renderCues(); renderLib(); updateSubInfo();
  }
  function setSetupCollapsed(c) {
    $('vidSetupBody').classList.toggle('hidden', c);
    $('vidSetupShow').classList.toggle('hidden', !c);
  }
  function updateSubInfo() {
    setSetupCollapsed(!!(cur && cues.length && !$('vidPlayerWrap').classList.contains('hidden')));
    $('vidSubInfo').innerHTML = cur
      ? (cues.length ? `✅ <b>${escapeHtml(cur.title)}</b>: ${cues.length} cümlə yükləndi.` : `⚠️ <b>${escapeHtml(cur.title)}</b>: altyazı hələ yüklənməyib.`)
      : 'Əvvəl videonu açın, sonra altyazını seçin.';
  }

  // ---------- Altyazı siyahısı ----------
  const cueBtns = (t) => `<div data-cue-kn class="flex flex-wrap gap-1 mt-1">${knownBtnHtml(t)}${window.qdaUnknown ? window.qdaUnknown.btn(t) + window.qdaUnknown.explainBtn(t) : ''}</div>`;
  let qOnly = false, impOnly = false, tMode = '', pMode = '', mMode = '';
  // Altyazını tam cümlələrə yığ (bir cümlə bir neçə altyazı sətrinə bölünə bilər) və sualları tap
  const END_RE = /[.!?…？]["»”')\]]*$/;
  function questionSentences() {
    if (window.qdaJoinCues) return window.qdaJoinCues(cues).filter(x => impOnly ? window.qdaSentType(x.text) === 'imperative' : window.qdaIsQuestion(x.text));
    const out = [];
    let buf = '', start = -1, end = -1;
    const flush = () => {
      const t = buf.trim();
      if (t && (/[?？¿]/.test(t) || window.qdaIsQuestion?.(t))) out.push({ text: t, i: start, j: end });
      buf = ''; start = -1;
    };
    cues.forEach((c, i) => {
      const parts = String(c.t).replace(/\s+/g, ' ').trim().split(/(?<=[.!?…？]["»”')\]]*)\s+/);
      parts.forEach(pt => {
        if (!pt) return;
        if (start < 0) start = i;
        end = i;
        buf += (buf ? ' ' : '') + pt;
        if (END_RE.test(pt)) flush();
      });
      // durğu işarəsi olmayan altyazıda çox uzanmasın
      if (start >= 0 && i - start >= 3) flush();
    });
    flush();
    return out;
  }
  let qWord = '';
  const qHl = (html, words) => html.replace(/<span class="tap-word" data-tap-word="([^"]+)">/g, (m, w) => words.includes(w.toLowerCase()) ? `<span class="tap-word q-hl" data-tap-word="${w}">` : m);
  function renderQuestions(q) {
    const all = questionSentences().map(x => ({ ...x, words: window.qdaQuestionWords?.(x.text) || [], mark: /[?？¿]/.test(x.text) }));
    const counts = new Map();
    all.forEach(x => { if (x.mark) counts.set('?', (counts.get('?') || 0) + 1); x.words.forEach(w => counts.set(w, (counts.get(w) || 0) + 1)); });
    if (qWord && !counts.has(qWord)) qWord = '';
    const list = all.filter(x => (!q || x.text.toLowerCase().includes(q)) && (!qWord || (qWord === '?' ? x.mark : x.words.includes(qWord))));
    const chip = (k, label, n) => `<button type="button" data-qw="${escapeHtml(k)}" class="text-[11px] font-semibold px-2 py-0.5 rounded-full border ${qWord === k ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-amber-800 border-amber-300'}">${label} <span class="opacity-70">${n}</span></button>`;
    if (impOnly) {
      $('vidCues').innerHTML = `<p class="text-[11px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1.5">❗ ${list.length} əmr cümləsi (komm, geh, warte, sag mir... / go, wait... / иди, скажи...)</p>` + list.map(x => `
      <div class="vid-cue" data-cue="${x.i}" data-qtext="${escapeHtml(x.text)}" style="content-visibility:visible">
        <span class="vt">▶ ${fmt(cues[x.i].s)}</span><div class="flex-1 min-w-0"><p>${wrapWordsForTap(escapeHtml(x.text))}</p><div data-q-trbox class="hidden"><p data-q-tr class="text-[12px] text-emerald-800 mt-0.5"></p>${cueBtns(x.text)}</div></div><button type="button" data-q-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`).join('');
      return list.length;
    }
    $('vidCues').innerHTML = `<div class="bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">
        <p class="text-[11px] font-semibold text-amber-800 mb-1">❓ ${all.length} sual cümləsi (işarəli və sual sözlü). Sual sözünə görə seçin:</p>
        <div class="flex flex-wrap gap-1">${chip('', 'Hamısı', all.length)}${counts.has('?') ? chip('?', '„?” işarəli', counts.get('?')) : ''}${[...counts.entries()].filter(([k]) => k !== '?').sort((a, b) => b[1] - a[1]).map(([k, n]) => chip(k, k, n)).join('')}</div>
      </div>` +
      list.map(x => `
      <div class="vid-cue" data-cue="${x.i}" data-qtext="${escapeHtml(x.text)}" style="content-visibility:visible">
        <span class="vt">▶ ${fmt(cues[x.i].s)}</span><div class="flex-1 min-w-0"><p>${qHl(wrapWordsForTap(escapeHtml(x.text)), x.words)}</p><div data-q-trbox class="hidden"><p data-q-tr class="text-[12px] text-emerald-800 mt-0.5"></p>${cueBtns(x.text)}</div></div><button type="button" data-q-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`).join('');
    return all.length;
  }
  function renderPreps(q) {
    const P = window.qdaPrep;
    if (!P) return;
    const sents = (window.qdaJoinCues ? window.qdaJoinCues(cues) : []).map(x => ({ ...x, hits: P.find(x.text) })).filter(x => x.hits.length);
    const cnt = new Map();
    sents.forEach(x => [...new Set(x.hits.map(h => h.w))].forEach(w => cnt.set(w, (cnt.get(w) || 0) + 1)));
    if (pMode !== '*' && !cnt.has(pMode)) pMode = '*';
    const list = sents.filter(x => (pMode === '*' || x.hits.some(h => h.w === pMode)) && (!q || x.text.toLowerCase().includes(q)));
    const chip = (k, label, n) => `<button type="button" data-prep="${k}" class="text-[11px] font-bold px-2 py-0.5 rounded-full border" style="${pMode === k ? 'background:#0891b2;color:#fff;border-color:#0891b2' : 'background:#fff;color:#0e7490;border-color:#67e8f9'}">${label} <span style="opacity:.7">${n}</span></button>`;
    $('vidCues').innerHTML = `<div class="bg-cyan-50 border border-cyan-200 rounded-lg px-2 py-1.5">
        <p class="text-[11px] font-semibold text-cyan-800 mb-1">🔤 Alman sözönüləri və ayrılan fel hissələri (aus, auf, an, mit...). Seçin:</p>
        <div class="flex flex-wrap gap-1">${chip('*', 'Hamısı', sents.length)}${[...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([w, n]) => chip(w, w, n)).join('')}</div>
        ${pMode !== '*' ? `<div class="mt-1.5 text-[11.5px] text-slate-700 bg-white rounded-md p-1.5 border border-cyan-100">${P.infoHtml(pMode)}</div>` : ''}
      </div>` +
      (list.length ? list.map(x => {
        const hs = x.hits.filter(h => pMode === '*' || h.w === pMode);
        const words = hs.map(h => h.w);
        return `
      <div class="vid-cue" data-cue="${x.i}" data-qtext="${escapeHtml(x.text)}" style="content-visibility:visible">
        <span class="vt">▶ ${fmt(cues[x.i].s)}</span><div class="flex-1 min-w-0"><p>${wrapWordsForTap(escapeHtml(x.text)).replace(/<span class="tap-word" data-tap-word="([^"]+)">/g, (m, w) => words.includes(w.toLowerCase()) ? `<span class="tap-word" style="background:#cffafe;color:#155e75;font-weight:700;border-radius:3px" data-tap-word="${w}">` : m)}</p>
        <p class="text-[10.5px] text-cyan-700 mt-0.5">${hs.map(h => escapeHtml(h.note)).join(' · ')}</p>
        <div data-q-trbox class="hidden"><p data-q-tr class="text-[12px] text-emerald-800 mt-0.5"></p>${cueBtns(x.text)}</div></div><button type="button" data-q-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`; }).join('') : '<p class="text-xs text-slate-400 text-center py-4">Alman cümləsində sözönü tapılmadı.</p>');
  }
  function renderModals(q) {
    const M = window.qdaModal;
    if (!M) return;
    const sents = (window.qdaJoinCues ? window.qdaJoinCues(cues) : []).map(x => ({ ...x, hits: M.find(x.text) })).filter(x => x.hits.length);
    const cnt = new Map();
    sents.forEach(x => x.hits.forEach(h => cnt.set(h.w, (cnt.get(h.w) || 0) + 1)));
    if (mMode !== '*' && !cnt.has(mMode)) mMode = '*';
    const list = sents.filter(x => (mMode === '*' || x.hits.some(h => h.w === mMode)) && (!q || x.text.toLowerCase().includes(q)));
    const chip = (k, label, n) => `<button type="button" data-modal="${k}" class="text-[11px] font-bold px-2 py-0.5 rounded-full border" style="${mMode === k ? 'background:#be185d;color:#fff;border-color:#be185d' : 'background:#fff;color:#9d174d;border-color:#f9a8d4'}">${label} <span style="opacity:.7">${n}</span></button>`;
    $('vidCues').innerHTML = `<div class="bg-pink-50 border border-pink-200 rounded-lg px-2 py-1.5">
        <p class="text-[11px] font-semibold text-pink-800 mb-1">💪 Modal fellər (können, müssen, wollen, sollen, dürfen, mögen). Seçin:</p>
        <div class="flex flex-wrap gap-1">${chip('*', 'Hamısı', sents.length)}${M.list.filter(k => cnt.has(k)).map(k => chip(k, k, cnt.get(k))).join('')}</div>
        ${mMode !== '*' ? `<div class="mt-1.5 text-[11.5px] text-slate-700 bg-white rounded-md p-1.5 border border-pink-100">${M.infoHtml(mMode)}</div>` : ''}
      </div>` +
      (list.length ? list.map(x => {
        const hs = x.hits.filter(h => mMode === '*' || h.w === mMode);
        const forms = hs.map(h => h.form);
        return `
      <div class="vid-cue" data-cue="${x.i}" data-qtext="${escapeHtml(x.text)}" style="content-visibility:visible">
        <span class="vt">▶ ${fmt(cues[x.i].s)}</span><div class="flex-1 min-w-0"><p>${wrapWordsForTap(escapeHtml(x.text)).replace(/<span class="tap-word" data-tap-word="([^"]+)">/g, (m, w) => forms.includes(w.toLowerCase()) ? `<span class="tap-word" style="background:#fce7f3;color:#9d174d;font-weight:700;border-radius:3px" data-tap-word="${w}">` : m)}</p>
        <p class="text-[10.5px] text-pink-700 mt-0.5">${hs.map(h => escapeHtml(h.note)).join(' · ')}</p>
        <div data-q-trbox class="hidden"><p data-q-tr class="text-[12px] text-emerald-800 mt-0.5"></p>${cueBtns(x.text)}</div></div><button type="button" data-q-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`; }).join('') : '<p class="text-xs text-slate-400 text-center py-4">Alman cümləsində modal fel tapılmadı.</p>');
  }
  function renderTenses(q) {
    const all = (window.qdaJoinCues ? window.qdaJoinCues(cues) : cues.map((c, i) => ({ text: c.t, i }))).map(x => ({ ...x, tense: window.qdaTense?.(x.text) })).filter(x => x.tense);
    const cnt = { past: 0, present: 0, future: 0 };
    const dcnt = {};
    all.forEach(x => { cnt[x.tense.t]++; if (x.tense.de) dcnt[x.tense.de] = (dcnt[x.tense.de] || 0) + 1; });
    const list = all.filter(x => (tMode.startsWith('de:') ? x.tense.de === tMode.slice(3) : x.tense.t === tMode) && (!q || x.text.toLowerCase().includes(q)));
    $('vidCues').innerHTML = `<div class="bg-violet-50 border border-violet-200 rounded-lg px-2 py-1.5">
        <p class="text-[11px] font-semibold text-violet-800 mb-1">⏱ Zamana görə seçin (təxmini təhlil):</p>
        <div class="flex flex-wrap gap-1">${['past', 'present', 'future'].map(k => window.qdaTenseChip(k, cnt[k], tMode === k)).join('')}</div>
        ${Object.keys(dcnt).length ? `<p class="text-[10.5px] font-semibold text-violet-700 mt-1.5 mb-0.5">🇩🇪 Alman dilinin 6 zamanı:</p><div class="flex flex-wrap gap-1">${window.qdaDeTenses.map(k => window.qdaDeTenseChip(k, dcnt[k] || 0, tMode === 'de:' + k)).join('')}</div>` : ''}</div>` +
      (list.length ? list.map(x => `
      <div class="vid-cue" data-cue="${x.i}" data-qtext="${escapeHtml(x.text)}" style="content-visibility:visible">
        <span class="vt">▶ ${fmt(cues[x.i].s)}</span><div class="flex-1 min-w-0"><p>${wrapWordsForTap(escapeHtml(x.text))}</p><p class="text-[10px] text-violet-600 mt-0.5">${escapeHtml(x.tense.d)}</p><div data-q-trbox class="hidden"><p data-q-tr class="text-[12px] text-emerald-800 mt-0.5"></p>${cueBtns(x.text)}</div></div><button type="button" data-q-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`).join('') : '<p class="text-xs text-slate-400 text-center py-4">Bu zamanda cümlə tapılmadı.</p>');
  }
  function renderCues() {
    const card = $('vidCuesCard');
    if (!cues.length) { card.classList.add('hidden'); $('vidNowLine').innerHTML = ''; return; }
    card.classList.remove('hidden');
    const q = ($('vidSearch').value || '').trim().toLowerCase();
    if (pMode) { renderPreps(q); return; }
    if (mMode) { renderModals(q); return; }
    if (tMode) { renderTenses(q); return; }
    if (qOnly || impOnly) { renderQuestions(q); return; }
    $('vidCues').innerHTML = cues.map((c, i) => (q && !c.t.toLowerCase().includes(q)) ? '' : `
      <div class="vid-cue ${i === activeIdx ? 'active' : ''}" data-cue="${i}">
        <span class="vt">▶ ${fmt(c.s)}</span><div class="flex-1 min-w-0"><p>${wrapWordsForTap(escapeHtml(c.t))}</p><div data-cue-trbox class="${c.tr && c.trOpen ? '' : 'hidden'}"><p data-cue-tr class="text-[12px] text-emerald-800 mt-0.5">${escapeHtml(c.tr || '')}</p>${c.tr && c.trOpen ? cueBtns(c.t) : ''}</div></div><button type="button" data-cue-trbtn class="shrink-0 self-start text-[10px] font-semibold px-1.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
      </div>`).join('');
  }
  // Elementi görünən sahənin (yuxarıdakı video ilə aşağıdakı menyu arasında) ortasına gətir
  function centerInView(el) {
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vidH')) || 0) + 8;
    const bottom = window.innerHeight - 72;
    const box = $('vidCues');
    const r = el.getBoundingClientRect(), br = box.getBoundingClientRect();
    // əvvəlcə siyahının öz içində ortala
    if (r.top < br.top || r.bottom > br.bottom) box.scrollTo({ top: box.scrollTop + (r.top - br.top) - (br.height - r.height) / 2, behavior: 'smooth' });
    // sonra səhifəni elə sürüşdür ki, siyahının bu hissəsi görünsün
    const r2 = el.getBoundingClientRect();
    if (r2.top < top || r2.bottom > bottom) {
      const mid = top + (bottom - top) / 2;
      window.scrollBy({ top: Math.max(br.top - top, Math.min(r2.top - mid + r2.height / 2, br.bottom - bottom)) , behavior: 'smooth' });
    }
  }
  function centerInPanel(row) {
    const panel = $('vidWordPanel');
    const target = row.offsetTop - (panel.clientHeight - row.offsetHeight) / 2;
    panel.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  }
  function setActive(i) {
    if (i === activeIdx) return;
    const box = $('vidCues');
    box.querySelector('.vid-cue.active')?.classList.remove('active');
    activeIdx = i;
    const el = box.querySelector(`[data-cue="${i}"]`);
    const sheetOpen = !$('vidWordPanel').classList.contains('hidden');
    if (el) {
      el.classList.add('active');
      if (autoScroll && !sheetOpen && $('vidCuesCard').getBoundingClientRect().top < window.innerHeight) centerInView(el);
    }
    // Söz panelində də oynayan cümləni işarələ və ortada saxla
    if (sheetOpen) {
      const panel = $('vidWordPanel');
      panel.querySelector('.vw-playing')?.classList.remove('vw-playing');
      const pr = panel.querySelector(`[data-vw-cue="${i}"]`);
      if (pr) { pr.classList.add('vw-playing'); centerInPanel(pr); }
    }
    $('vidNowLine').innerHTML = i >= 0 && cues[i] ? wrapWordsForTap(escapeHtml(cues[i].t)) : '';
  }
  function cueAt(t) {
    for (let i = cues.length - 1; i >= 0; i--) if (t >= cues[i].s - 0.05) return t <= Math.max(cues[i].e, cues[i].s + 0.5) + 0.3 ? i : (cues[i + 1] ? -1 : i);
    return -1;
  }
  function playCue(i) {
    const c = cues[i]; if (!c) return;
    apDone = -1; apCue = i;
    loopCue = i;
    setActive(i);
    seek(c.s + (cur?.offset || 0) - 0.15);
  }

  // ---------- Videonu yuxarıda sabitləmək ----------
  let pinned = localStorage.getItem('qda_vid_pin') !== '0';
  function layoutPin() {
    const wrap = $('vidPlayerWrap'), sp = $('vidSpacer');
    const can = pinned && !wrap.classList.contains('hidden') && state.activeTab === 'video';
    // Səhifənin yuxarısında video öz yerində durur (link/altyazı hissəsi görünsün); aşağı sürüşdürəndə yuxarıda sabitlənir
    const isFixed = wrap.classList.contains('vid-fixed');
    const natTop = isFixed ? sp.getBoundingClientRect().top : wrap.getBoundingClientRect().top;
    const on = can && natTop <= 0;
    if (on !== isFixed) wrap.classList.toggle('vid-fixed', on);
    if (on) {
      const h = wrap.offsetHeight;
      sp.style.height = h + 'px'; sp.classList.remove('hidden');
    } else sp.classList.add('hidden');
    document.documentElement.style.setProperty('--vidH', can ? wrap.offsetHeight + 'px' : '0px');
    const pb = $('vidPinBtn'); if (pb) pb.className = `px-2 py-1 rounded ${pinned ? 'bg-emerald-600' : 'bg-slate-700'}`;
  }
  let pinRaf = 0;
  window.addEventListener('scroll', () => { if (pinRaf) return; pinRaf = requestAnimationFrame(() => { pinRaf = 0; layoutPin(); }); }, { passive: true });
  new ResizeObserver(() => layoutPin()).observe($('vidPlayerWrap'));
  window.addEventListener('resize', layoutPin);
  new MutationObserver(layoutPin).observe($('vidPlayerWrap'), { attributes: true, attributeFilter: ['class'] });

  // Zaman izləyicisi
  let saveTick = 0;
  // Avto-dayan: hər cümlənin sonunda video dayanır, toxunanda davam edir
  let autoPause = localStorage.getItem('qda_vid_ap') === '1';
  let apCue = -1, apDone = -1;
  function apUi() {
    const b = $('vidApBtn'); if (b) b.className = `px-2 py-1 rounded ${autoPause ? 'bg-emerald-600' : 'bg-slate-700'}`;
  }
  function showResume(on) { $('vidResume').classList.toggle('hidden', !on); }
  function resume() { showResume(false); if (!isPlaying()) togglePlay(); }
  apUi();
  setInterval(() => {
    if (!cur || !cues.length || state.activeTab !== 'video') return;
    const t = curTime() - (cur.offset || 0);
    const i = cueAt(t);
    if (i !== -1) setActive(i);
    const playing = isPlaying();
    $('vidPlayBtn').textContent = playing ? '⏸' : '▶';
    if (playing) {
      if (i !== -1 && i !== apCue) apCue = i;
      if (!$('vidResume').classList.contains('hidden')) showResume(false);
      if (autoPause && !loopOn && apCue >= 0 && apCue !== apDone && cues[apCue] && t >= cues[apCue].e - 0.08 && t < cues[apCue].e + 1.5) {
        apDone = apCue; togglePlay(); showResume(true);
      }
    }
    if (loopOn && loopCue != null && cues[loopCue]) {
      const c = cues[loopCue];
      if (t > Math.max(c.e, c.s + 1) + 0.15 || t < c.s - 1.5) seek(c.s + (cur.offset || 0) - 0.15);
    }
    if (++saveTick % 40 === 0 && isPlaying()) savePos();
  }, 120);

  // ---------- Söz paneli ----------
  function wordRegex(w) {
    const safe = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}])(${safe})(?=$|[^\\p{L}])`, 'giu');
  }
  const HIT_MAX = 40;
  let panelMore = null;
  const moreBtnHtml = (n, shown) => n > shown ? `<div data-vw-morebox class="flex gap-1.5 justify-center py-1.5">
      <button type="button" data-vw="more" class="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">Daha ${Math.min(HIT_MAX, n - shown)} göstər</button>
      <button type="button" data-vw="all" class="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700">Hamısı (${n})</button>
    </div>` : '';
  function showMoreHits(all) {
    const panel = $('vidWordPanel');
    if (!panelMore) return;
    const { hits, rowHtml } = panelMore;
    const to = all ? hits.length : Math.min(hits.length, panelMore.shown + HIT_MAX);
    panel.querySelector('[data-vw-morebox]')?.remove();
    panel.querySelector('[data-vw-list]').insertAdjacentHTML('beforeend', hits.slice(panelMore.shown, to).map(rowHtml).join('') + moreBtnHtml(hits.length, to));
    panelMore.shown = to;
  }
  // Paneldəki cümlələrdə hər söz toxunula bilir → yanında qısa tərcümə
  // Sözün formaları (Hund → Hunde, Hundes; собака → собаки, собаку)
  let formsOn = localStorage.getItem('qda_vid_forms') !== '0';
  function makeMatcher(word) {
    const lw = (word || '').toLowerCase();
    if (!formsOn) return (t) => t === lw;
    const stem = lw.length >= 6 ? lw.slice(0, -2) : lw.length >= 5 ? lw.slice(0, -1) : lw;
    return (t) => t === lw || (t.startsWith(stem) && t.length <= lw.length + 4);
  }
  function tapWords(text, word, match) {
    match = match || makeMatcher(word);
    return escapeHtml(text).replace(/(<[^>]+>)|(&#?\w+;)|([^<&]+)/g, (m, tag, ent, tx) => {
      if (tag || ent) return m;
      return tx.replace(/(\p{L}[\p{L}'’-]*)/gu, (w) => `<span class="vw-w${match(w.toLowerCase()) ? ' search-hit' : ''}">${w}</span>`);
    });
  }
  const wordTrCache = new Map();
  async function toggleWordTip(span) {
    const nx = span.nextElementSibling;
    if (nx && nx.classList.contains('vw-tip')) { nx.remove(); span.classList.remove('vw-on'); return; }
    const w = span.textContent.trim();
    const tp = trPair();
    const tip = document.createElement('span');
    tip.className = 'vw-tip'; tip.textContent = '…';
    span.after(tip); span.classList.add('vw-on');
    window.qdaUnknown?.add(w);
    span.classList.add('unk-word');
    const key = tp + '|' + w.toLowerCase();
    let tr = wordTrCache.get(key);
    if (tr == null) { tr = (await fetchTranslation(w, tp)) || '—'; wordTrCache.set(key, tr); }
    tip.textContent = tr;
  }
  async function showWord(word, fromIdx) {
    const panel = $('vidWordPanel');
    const match = makeMatcher(word);
    const hits = [];
    let total = 0;
    const forms = new Set();
    cues.forEach((c, i) => {
      let n = 0;
      (c.t.toLowerCase().match(/\p{L}[\p{L}'’-]*/gu) || []).forEach(t => { if (match(t)) { n++; forms.add(t); } });
      if (n) { hits.push(i); total += n; }
    });
    const rowHtml = (i) => `
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-100" data-vw-cue="${i}">
            <div class="flex items-start gap-2">
              <button type="button" data-vw="play" class="shrink-0 text-[10px] font-bold px-1.5 py-1 rounded bg-brand-600 text-white">▶ ${fmt(cues[i].s)}</button>
              <p class="text-xs text-slate-800 flex-1 leading-relaxed">${tapWords(cues[i].t, word, match)}</p>
            </div>
            <p data-vw-out class="hidden text-[11px] text-emerald-800 mt-1"></p>
            <div class="flex flex-wrap gap-1 mt-1">
              <button type="button" data-vw="ctr" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700">Tərcümə</button>
              <button type="button" data-vw="cspeak" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700">🔊</button>
              ${knownBtnHtml(cues[i].t)}
              ${window.qdaUnknown ? window.qdaUnknown.btn(cues[i].t) + window.qdaUnknown.explainBtn(cues[i].t) : ''}
            </div>
          </div>`;
    panelMore = { hits, rowHtml, shown: Math.min(HIT_MAX, hits.length) };
    const src = vidSrc();
    const langs = ['az', 'ru', 'tr', 'en', 'de'].filter(l => l !== src);
    panel.classList.remove('hidden');
    panel.classList.add('vid-sheet');
    panel.innerHTML = `
      <div class="w-10 h-1 rounded-full bg-slate-300 mx-auto -mt-1 mb-1"></div>
      <div class="flex items-start justify-between gap-2">
        <div><p class="text-base font-bold text-slate-900">${escapeHtml(word)}</p>
          <p class="text-[11px] text-indigo-700 font-semibold">${total}× • ${hits.length} cümlədə (bütün altyazıda)</p>
          ${formsOn && forms.size > 1 ? `<p class="text-[10px] text-slate-500">Formalar: ${[...forms].slice(0, 8).map(escapeHtml).join(', ')}${forms.size > 8 ? '…' : ''}</p>` : ''}</div>
        <button type="button" data-vw="close" class="vid-x" aria-label="Bağla">✕</button>
      </div>
      <div class="flex flex-wrap gap-1">${langs.map(l => `<span class="ml-chip"><b>${l}</b><span data-vw-tr="${l}">…</span></span>`).join('')}</div>
      <div class="flex flex-wrap gap-1">
        ${knownBtnHtml(word)}
        <button type="button" data-vw="save" class="text-[10px] font-bold px-1.5 py-0.5 rounded border border-amber-300 bg-white text-amber-700">★ Dəftər</button>
        <button type="button" data-vw="speak" class="text-[10px] font-bold px-1.5 py-0.5 rounded border border-indigo-200 bg-white text-indigo-700">🔊</button>
        <button type="button" data-vw="copy" class="text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-700">Kopyala</button>
        ${window.qdaUnknown ? window.qdaUnknown.btn(word) + window.qdaUnknown.explainBtn(word, cues[fromIdx]?.t || '') : ''}
        <select data-vw-tl style="font-size:11px;height:24px" class="font-bold px-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800" title="Cümlə tərcüməsinin dili">
          ${['az', 'ru', 'tr', 'en', 'de'].map(l => `<option value="${l}" ${l === tgtLang() ? 'selected' : ''}>Tərcümə → ${l.toUpperCase()}</option>`).join('')}
        </select>
        <button type="button" data-vw="forms" class="text-[10px] font-bold px-1.5 py-0.5 rounded border ${formsOn ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-indigo-700 border-indigo-200'}">${formsOn ? '✓ Formaları ilə' : 'Yalnız bu forma'}</button>
      </div>
      <div class="space-y-1" data-vw-list>
        ${hits.slice(0, HIT_MAX).map(rowHtml).join('')}
        ${moreBtnHtml(hits.length, Math.min(HIT_MAX, hits.length))}
      </div>
      <div class="vid-close-bar"><button type="button" data-vw="close">✕ Bağla</button></div>`;
    panel.scrollTop = 0;
    panel.dataset.word = word;
    if (document.getElementById('autoSpeakToggle')?.checked) speakText(word, vidSrc() + '|az');
    langs.forEach(async (l) => {
      const tr = await fetchTranslation(word, `${src}|${l}`);
      const el = panel.querySelector(`[data-vw-tr="${l}"]`);
      if (el && panel.dataset.word === word) el.textContent = tr || '—';
    });
  }

  // ---------- Hadisələr ----------
  $('vidOpenBtn').onclick = () => {
    const id = ytIdFrom($('vidUrl').value);
    if (!id) { showToast('YouTube linki tanınmadı'); return; }
    let rec = lib.find(x => x.type === 'yt' && x.ytId === id);
    if (!rec) rec = { id: 'yt_' + id, type: 'yt', ytId: id, title: 'YouTube: ' + id, cues: [], offset: 0, lastTime: 0, added: Date.now() };
    upsert(rec);
    selectRec(rec);
    $('vidUrl').value = '';
    showToast(rec.cues.length ? 'Video açıldı — altyazı yadda idi' : 'Video açıldı. İndi ② Altyazı faylını seçin');
  };
  $('vidUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('vidOpenBtn').click(); });
  $('vidFile').onchange = (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    let rec = lib.find(x => x.type === 'local' && x.fileName === f.name);
    if (!rec) rec = { id: 'lc_' + Date.now(), type: 'local', fileName: f.name, title: f.name.replace(/\.[^.]+$/, ''), cues: [], offset: 0, lastTime: 0, added: Date.now() };
    cur = rec; cues = rec.cues || []; activeIdx = -1; if (!cur.lang) detectVidLang();
    $('vidOffset').textContent = (rec.offset || 0).toFixed(1) + 's';
    upsert(rec); openLocal(f); renderCues(); updateSubInfo();
    showToast(cues.length ? 'Video açıldı — altyazı yadda idi' : 'Video açıldı. İndi ② Altyazı faylını seçin');
  };
  function applySubs(raw, name) {
    const parsed = parseSubs(raw);
    if (!parsed.length) { showToast('Altyazı oxunmadı — SRT/VTT formatını yoxlayın'); return; }
    if (!cur) {
      cur = { id: 'sub_' + Date.now(), type: 'none', title: (name || 'Altyazı').replace(/\.[^.]+$/, ''), cues: [], offset: 0, lastTime: 0, added: Date.now() };
    }
    if (name && /^YouTube: /.test(cur.title)) cur.title = name.replace(/\.(srt|vtt|txt)$/i, '').replace(/^\[[^\]]*\]\s*/, '').slice(0, 80);
    cur.cues = parsed; cues = parsed; activeIdx = -1; cur.lang = ''; detectVidLang();
    upsert(cur); renderCues(); updateSubInfo();
    showToast(`✅ ${parsed.length} cümlə yükləndi. Sözə toxunun!`);
    $('vidCuesCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // Sənəd faylıdırsa (PDF, Word, EPUB, adi mətn) — Sənədlər bölməsinə göndər
  async function sendToDocs(f) {
    try { switchTab('workspace'); } catch (er) {}
    await handleFiles([f]);
    showToast(`📄 "${f.name}" sənəd faylıdır — Sənədlər bölməsində açıldı`);
  }
  $('vidSrtFile').onchange = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (/^(pdf|docx|epub|odt|rtf|html?|md)$/.test(ext) || /^video\//.test(f.type)) {
      if (/^video\//.test(f.type)) { showToast('Bu video faylıdır — onu yuxarıdakı ① "video seç" ilə açın'); return; }
      return sendToDocs(f);
    }
    const raw = await f.text();
    if (ext !== 'srt' && ext !== 'vtt' && !parseSubs(raw).length) return sendToDocs(f);
    applySubs(raw, f.name);
  };
  $('vidSrtPasteBtn').onclick = () => applySubs($('vidSrtText').value, '');
  $('vidSrtFile2').onchange = $('vidSrtFile').onchange;
  $('vidSrtClipBtn').onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t && t.trim()) { applySubs(t, ''); return; }
      showToast('Bufer boşdur — əvvəl altyazı mətnini kopyalayın');
    } catch (e) {
      const d = host.querySelector('details'); if (d) d.open = true;
      $('vidSrtText').focus();
      showToast('Xanaya basıb saxlayın → "Yapışdır" seçin');
    }
  };
  $('vidSearch').oninput = () => renderCues();
  // Rejimlər: suallar / əmr / zamanlar / sözönülər — eyni anda biri
  const MODES = {
    q: ['vidQBtn', '❓ Yalnız suallar', '❓ Suallar — hamısını göstər', '#f59e0b'],
    imp: ['vidImpBtn', '❗ Əmr cümlələri', '❗ Əmr — hamısını göstər', '#f43f5e'],
    tense: ['vidTenseBtn', '⏱ Zamanlar', '⏱ Zaman — hamısını göstər', '#7c3aed'],
    prep: ['vidPrepBtn', '🔤 aus, auf, mit...', '🔤 Sözönülər — hamısını göstər', '#0891b2'],
    modal: ['vidModalBtn', '💪 Modal fellər', '💪 Modal — hamısını göstər', '#be185d']
  };
  let curMode = '';
  function setMode(m) {
    curMode = curMode === m ? '' : m;
    qOnly = curMode === 'q'; impOnly = curMode === 'imp'; qWord = '';
    tMode = curMode === 'tense' ? (tMode || 'past') : '';
    pMode = curMode === 'prep' ? (pMode || '*') : '';
    mMode = curMode === 'modal' ? (mMode || '*') : '';
    Object.entries(MODES).forEach(([k, [id, off, on, col]]) => {
      const b = $(id); if (!b) return;
      const act = k === curMode;
      b.textContent = act ? on : off;
      b.style.cssText = act ? `background:${col};color:#fff;border-color:${col}` : '';
    });
    const tb = $('vidToolsBtn');
    if (tb) { tb.textContent = curMode ? '🧩 ' + MODES[curMode][1] + ' ▾' : '🧩 Təhlil ▾'; tb.style.cssText = curMode ? `background:${MODES[curMode][3]};color:#fff;border-color:${MODES[curMode][3]}` : ''; }
    renderCues();
  }
  Object.entries(MODES).forEach(([k, [id]]) => { const b = $(id); if (b) b.onclick = () => setMode(k); });
  $('vidToolsBtn').onclick = () => $('vidTools').classList.toggle('hidden');
  $('vidTools').addEventListener('click', (e) => { if (e.target.closest('button')) setTimeout(() => $('vidTools').classList.add('hidden'), 0); });
  $('vidPlanBtn').onclick = () => {
    if (!cur || !cues.length) { showToast('Əvvəl altyazı yükləyin'); return; }
    window.qdaPlan?.open('vid:' + cur.id);
  };
  $('vidFreqBtn').onclick = () => {
    if (!cur || !cues.length) { showToast('Əvvəl altyazı yükləyin'); return; }
    window.qdaFreq?.open('vid:' + cur.id);
  };
  $('vidExplainBtn').onclick = () => {
    const t = ($('vidSearch').value || '').trim();
    if (!t) { showToast('Axtarış xanasına söz yazın, sonra ℹ️ basın'); $('vidSearch').focus(); return; }
    window.qdaExplain?.(t, cues.find(c => c.t.toLowerCase().includes(t.toLowerCase()))?.t || '');
  };
  $('vidAutoScroll').onchange = (e) => { autoScroll = e.target.checked; };
  $('vidLibToggle').onclick = () => $('vidLib').classList.toggle('hidden');
  $('vidSetupShow').onclick = () => setSetupCollapsed(false);
  $('vidLib').onclick = (e) => {
    const del = e.target.closest('[data-vlib-del]');
    if (del) {
      if (!confirm('Bu video siyahıdan silinsin?')) return;
      lib = lib.filter(x => x.id !== del.dataset.vlibDel); saveLib();
      if (cur && cur.id === del.dataset.vlibDel) { cur = null; cues = []; renderCues(); $('vidPlayerWrap').classList.add('hidden'); updateSubInfo(); }
      renderLib(); return;
    }
    const row = e.target.closest('[data-vlib]');
    if (row) { const rec = lib.find(x => x.id === row.dataset.vlib); if (rec) selectRec(rec); }
  };
  $('vidToDocBtn').onclick = () => {
    if (!cues.length) return;
    const text = cues.map(c => c.t).join('\n');
    const chunks = []; let b = '';
    text.split('\n').forEach(l => { if (b && b.length + l.length > 2500) { chunks.push(b); b = ''; } b += (b ? '\n' : '') + l; });
    if (b) chunks.push(b);
    pushUndo('Video altyazısı sənədə əlavə olundu');
    const doc = { id: uid('doc'), name: `🎬 ${cur?.title || 'Video'}`, type: 'txt', pages: chunks.map((t, i) => ({ page: i + 1, text: t })), memo: '', createdAt: new Date().toISOString() };
    state.docs.push(doc);
    state.activeDocId = doc.id;
    saveState(); renderAll();
    try { switchTab('workspace'); } catch (er) {}
    showToast('Altyazı Sənədlərə əlavə olundu və açıldı');
  };

  async function translateCue(i, row) {
    const c = cues[i]; if (!c) return;
    const out = row.querySelector('[data-cue-tr]');
    const box = row.querySelector('[data-cue-trbox]');
    const tp = trPair();
    if (c.tr && c.trL === tp && !box.classList.contains('hidden')) { box.classList.add('hidden'); c.trOpen = false; saveLib(); return; }
    box.classList.remove('hidden'); c.trOpen = true;
    if (!box.querySelector('[data-cue-kn]')) box.insertAdjacentHTML('beforeend', cueBtns(c.t));
    if (!c.tr || c.trL !== tp) {
      out.textContent = 'Tərcümə edilir...';
      const tr = await fetchTranslation(c.t, tp);
      c.tr = tr || ''; c.trL = tp; out.textContent = tr || 'Tərcümə tapılmadı';
    } else out.textContent = c.tr;
    saveLib();
  }

  // Tərcümə dili seçimi
  $('vidTl').value = tgtLang();
  $('vidTl').onchange = (e) => {
    localStorage.setItem(TL_KEY, e.target.value);
    // açıq tərcümələri yeni dildə yenilə
    document.querySelectorAll('#vidCues [data-cue]').forEach(row => {
      const c = cues[+row.dataset.cue];
      if (c && c.trOpen && c.tr) { c.trOpen = false; c.tr = ''; translateCue(+row.dataset.cue, row); }
    });
  };

  // Altyazı siyahısında toxunuş
  $('vidCues').onclick = async (e) => {
    const pz = e.target.closest('[data-prep]');
    if (pz) { pMode = pz.dataset.prep; renderCues(); return; }
    const mz = e.target.closest('[data-modal]');
    if (mz) { mMode = mz.dataset.modal; renderCues(); return; }
    const tz = e.target.closest('[data-tense]');
    if (tz) { tMode = tz.dataset.tense; renderCues(); return; }
    const qw = e.target.closest('[data-qw]');
    if (qw) { qWord = qw.dataset.qw; renderCues(); return; }
    const w = e.target.closest('.tap-word');
    const row = e.target.closest('[data-cue]');
    if (!row) return;
    if (e.target.closest('[data-q-trbtn]')) {
      const box = row.querySelector('[data-q-trbox]'), out = row.querySelector('[data-q-tr]');
      if (!box.classList.contains('hidden') && out.dataset.tp === trPair()) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden'); out.dataset.tp = trPair(); out.textContent = 'Tərcümə edilir...';
      out.textContent = (await fetchTranslation(row.dataset.qtext, trPair())) || 'Tərcümə tapılmadı';
      return;
    }
    const i = +row.dataset.cue;
    if (e.target.closest('[data-cue-trbtn]')) { translateCue(i, row); return; }
    if (w) { showWord((w.dataset.tapWord || w.textContent).trim(), i); return; }
    playCue(i);
  };
  $('vidNowLine').onclick = (e) => {
    const w = e.target.closest('.tap-word');
    if (w) { try { isPlaying() && togglePlay(); } catch (x) {} showWord((w.dataset.tapWord || w.textContent).trim(), activeIdx); return; }
    if (!isPlaying() && !$('vidResume').classList.contains('hidden')) resume();
  };

  // Söz paneli düymələri
  $('vidWordPanel').onchange = async (e) => {
    const sel = e.target.closest('[data-vw-tl]');
    if (!sel) return;
    localStorage.setItem(TL_KEY, sel.value); $('vidTl').value = sel.value;
    const panel = $('vidWordPanel');
    panel.querySelectorAll('.vw-tip').forEach(t => { t.previousElementSibling?.classList.remove('vw-on'); t.remove(); });
    panel.querySelectorAll('[data-vw-out]:not(.hidden)').forEach(async (out) => {
      const ci = +out.closest('[data-vw-cue]').dataset.vwCue;
      out.textContent = 'Tərcümə edilir...';
      out.textContent = (await fetchTranslation(cues[ci].t, trPair())) || 'Tərcümə tapılmadı';
    });
  };
  $('vidWordPanel').onclick = async (e) => {
    const ww = e.target.closest('.vw-w');
    if (ww) { toggleWordTip(ww); return; }
    const b = e.target.closest('[data-vw]');
    if (!b) return;
    const panel = $('vidWordPanel');
    const word = panel.dataset.word;
    const cueEl = b.closest('[data-vw-cue]');
    const ci = cueEl ? +cueEl.dataset.vwCue : -1;
    const act = b.dataset.vw;
    if (act === 'close') { panel.classList.add('hidden'); return; }
    if (act === 'more' || act === 'all') { showMoreHits(act === 'all'); return; }
    if (act === 'forms') { formsOn = !formsOn; localStorage.setItem('qda_vid_forms', formsOn ? '1' : '0'); showWord(word); return; }
    if (act === 'save') addWordToVocab(word, '', cues[ci]?.t || cues.find(c => wordRegex(word).test(c.t))?.t || '');
    else if (act === 'speak') speakText(word, vidSrc() + '|az');
    else if (act === 'copy') copyToClipboard(word, 'Kopyalandı');
    else if (act === 'play') {
      playCue(ci);
      panel.querySelector('.vw-playing')?.classList.remove('vw-playing');
      if (cueEl) { cueEl.classList.add('vw-playing'); centerInPanel(cueEl); }
    }
    else if (act === 'cspeak') speakText(cues[ci].t, vidSrc() + '|az');
    else if (act === 'ctr') {
      const out = cueEl.querySelector('[data-vw-out]');
      out.classList.remove('hidden'); out.textContent = 'Tərcümə edilir...';
      out.textContent = (await fetchTranslation(cues[ci].t, trPair())) || 'Tərcümə tapılmadı';
    }
  };

  // Pleyer düymələri
  // Video ölçüsü: Böyük / Orta / Kiçik
  const SIZES = [['Böyük', 100], ['Orta', 70], ['Kiçik', 48]];
  let sizeI = Math.min(2, Math.max(0, +(localStorage.getItem('qda_vid_size') || 0)));
  function applySize() {
    $('vidFrameBox').style.width = SIZES[sizeI][1] + '%';
    $('vidSizeBtn').textContent = '▭ ' + SIZES[sizeI][0];
    setTimeout(layoutPin, 200);
  }
  applySize();

  const SPEEDS = [1, 0.75, 0.5];
  let speedI = 0;
  document.getElementById('vidPlayerWrap').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vc]');
    if (!b) return;
    const a = b.dataset.vc;
    const t = curTime();
    if (a === 'play') { showResume(false); togglePlay(); }
    else if (a === 'resume') resume();
    else if (a === 'again') { showResume(false); playCue(apDone >= 0 ? apDone : Math.max(0, activeIdx)); }
    else if (a === 'ap') {
      autoPause = !autoPause; localStorage.setItem('qda_vid_ap', autoPause ? '1' : '0'); apUi();
      apDone = -1; if (!autoPause) showResume(false);
      showToast(autoPause ? 'Hər cümlədən sonra dayanacaq. Davam üçün toxunun.' : 'Avto-dayan söndürüldü');
    }
    else if (a === 'back') seek(t - 5);
    else if (a === 'fwd') seek(t + 5);
    else if (a === 'prev') playCue(Math.max(0, (activeIdx >= 0 ? activeIdx : 0) - 1));
    else if (a === 'next') playCue(Math.min(cues.length - 1, activeIdx + 1));
    else if (a === 'loop') {
      loopOn = !loopOn; loopCue = activeIdx >= 0 ? activeIdx : loopCue;
      b.className = `px-2 py-1 rounded ${loopOn ? 'bg-emerald-600' : 'bg-slate-700'}`;
      showToast(loopOn ? 'Cari cümlə təkrarlanacaq' : 'Təkrar dayandırıldı');
    } else if (a === 'size') { sizeI = (sizeI + 1) % SIZES.length; localStorage.setItem('qda_vid_size', sizeI); applySize(); }
    else if (a === 'speed') { speedI = (speedI + 1) % SPEEDS.length; setRate(SPEEDS[speedI]); b.textContent = SPEEDS[speedI] + 'x'; }
    else if (a === 'offm' || a === 'offp') {
      if (!cur) return;
      cur.offset = Math.round(((cur.offset || 0) + (a === 'offp' ? 0.5 : -0.5)) * 10) / 10;
      $('vidOffset').textContent = cur.offset.toFixed(1) + 's'; saveLib();
    }
  });

  // Video dəyişəndə səsli tərcümə zamanı videonu saxla; tab dəyişəndə dayandır
  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      if (tab !== 'video' && isPlaying()) { try { togglePlay(); } catch (e) {} savePos(); }
      return origSwitch.apply(this, arguments);
    };
  }
  window.addEventListener('pagehide', () => { if (cur && (cur.type === 'yt' || vEl().src)) savePos(); });

  renderLib(); updateSubInfo();
  if (lib[0] && lib[0].type === 'yt') { cur = lib[0]; cues = cur.cues || []; renderCues(); renderLib(); updateSubInfo(); }
  if (state.activeTab === 'video' && cur && cur.type === 'yt') openYt(cur.ytId);
  // Video tabına ilk keçəndə son YouTube videosunu aç
  const origSwitch2 = window.switchTab;
  window.switchTab = switchTab = function (tab) {
    const r = origSwitch2.apply(this, arguments);
    if (tab === 'video' && cur && cur.type === 'yt' && !ytPlayer) openYt(cur.ytId);
    setTimeout(layoutPin, 30);
    return r;
  };
  window.__qdaVideo = { parseSubs, ytIdFrom, get cues() { return cues; }, get cur() { return cur; } };
})();
