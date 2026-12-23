    if (window.pdfjsLib) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const STORAGE_KEY = 'qda_studio_state_v3';
    const STOPWORDS = new Set([
      'və','ilə','bu','bir','ki','üçün','olar','olan','oldu','olur','edir','edən','deyil','daha','çox','az','həm','ya','da','də','isə','ama','amma','lakin','çünki','kimi','görə','haqqında','üzrə','sonra','əvvəl','bütün','bəzi','hər','heç','öz','onu','onun','mənim','sənin','bizim','sizin','mən','sən','biz','siz','o','bunlar','onlar','var','yox','yoxdur','nə','necə','niyə','harada','zaman','il','gün','əsas','sadəcə','yalnız','artıq','indi','hələ','qədər','için','üst','alt',
      'the','and','for','that','this','with','from','are','was','were','have','has','had','not','but','you','your','can','will','about','into','than','then','also','more','most','other','some','such','only','over','very',
      'der','die','das','und','ist','in','zu','den','von','mit','sich','auf','für','ein','eine','einen','dem','des','nicht','als','auch','es','an','werden','aus','er','sie','wir','ihr','ich','du','hat','haben','sind','war','bei','nach','über','oder','aber','wie','wenn','noch','nur','kann',
      'и','в','во','не','что','он','на','я','с','со','как','а','то','все','она','так','его','но','да','ты','к','у','же','вы','за','бы','по','только','ее','её','мне','было','вот','от','меня','еще','ещё','нет','о','из','ему','теперь','когда','даже','ну','ли','если','уже','или','ни','быть','был','были','была','него','до','вас','опять','вам','ведь','там','потом','себя','ничего','ей','может','они','тут','где','есть','надо','ней','для','мы','тебя','их','чем','сам','чтоб','чтобы','без','чего','тоже','себе','под','будет','тогда','кто','этот','это','эта','эти','этого','этой','того','потому','какой','здесь','этом','один','мой','тем','сейчас','куда','всех','никогда','можно','при','об','другой','после','над','больше','тот','через','нас','про','всего','них','много','хорошо','перед','иногда','лучше','такой','им','более','всегда','конечно','между','очень','просто','также'
    ]);

    function createSampleState() {
      return {
        docs: [
          {
            id: 'doc-1',
            name: 'Müsahibə_1_Tələbə.pdf (nümunə)',
            type: 'sample',
            memo: 'Tələbə praktiki danışıq çatışmazlığını vurğulayır, amma onlayn resurslara müsbət baxır.',
            pages: [
              {
                page: 1,
                text: 'Universitetdə təhsil alarkən xarici dil öyrənmək mənim üçün ən böyük prioritetdir. Xüsusilə alman dili kurslarında praktiki danışığın az olması tələbələr üçün çətinlik yaradır. Lakin qrup layihələri və onlayn resurslar motivasiyanı yüksək saxlayır. Gələcəkdə xaricdə magistratura oxumaq və yaxşı karyera qurmaq istəyirəm.'
              },
              {
                page: 2,
                text: 'Vaxtın düzgün planlaşdırılması iş və təhsil balansını qorumaqda əsas rolu oynayır. İmtahan sessiyalarında stress artsa da, kitabxanada dostlarla birlikdə hazırlaşmaq daha effektiv nəticə verir. Texnologiyadan düzgün istifadə etməklə öyrənmə prosesi sürətlənir.'
              }
            ]
          },
          {
            id: 'doc-2',
            name: 'Müsahibə_2_İşçi.pdf (nümunə)',
            type: 'sample',
            memo: 'İş yükü əsas maneədir, lakin hibrid rejim motivasiyanı artırır.',
            pages: [
              {
                page: 1,
                text: 'İş həyatında yeni bacarıqlar və xarici dil bilikləri karyera imkanlarını birbaşa genişləndirir. Şirkətimizdə beynəlxalq komanda ilə işlədiyimiz üçün ingilis və alman dili bilmək böyük üstünlükdür. Amma gündəlik iş yükü çox olduğu üçün dil kurslarına vaxt ayırmaq çətinlik yaradır.'
              },
              {
                page: 2,
                text: 'Hibrid iş rejimi və çevik qrafik işçilərin motivasiyasını artırır. Rəqəmsal alətlər və avtomatlaşdırma gündəlik tapşırıqları daha sürətli yerinə yetirməyə kömək edir. Effektiv ünsiyyət komanda daxilində problemlərin tez həllinə imkan verir.'
              }
            ]
          }
        ],
        codes: [
          { id: 'c-1', name: 'Xarici dil və təhsil', color: '#4f46e5', description: 'Dil öyrənmə, kurslar və təhsil prioritetləri.' },
          { id: 'c-2', name: 'Motivasiya və karyera', color: '#059669', description: 'Hədəflər, iş imkanları və motivasiya mənbələri.' },
          { id: 'c-3', name: 'Çətinliklər və vaxt', color: '#dc2626', description: 'Vaxt çatışmazlığı, stress və maneələr.' },
          { id: 'c-4', name: 'Texnologiya və effektivlik', color: '#d97706', description: 'Rəqəmsal alətlər və məhsuldarlıq.' }
        ],
        segments: [
          { id: 's-1', docId: 'doc-1', page: 1, codeId: 'c-1', text: 'xarici dil öyrənmək mənim üçün ən böyük prioritetdir', memo: 'Motivasiya mənbəyi kimi birbaşa göstərilib.', translation: '' },
          { id: 's-2', docId: 'doc-1', page: 1, codeId: 'c-3', text: 'praktiki danışığın az olması tələbələr üçün çətinlik yaradır', memo: '', translation: '' },
          { id: 's-3', docId: 'doc-1', page: 1, codeId: 'c-2', text: 'xaricdə magistratura oxumaq və yaxşı karyera qurmaq istəyirəm', memo: '', translation: '' },
          { id: 's-4', docId: 'doc-1', page: 2, codeId: 'c-4', text: 'Texnologiyadan düzgün istifadə etməklə öyrənmə prosesi sürətlənir', memo: '', translation: '' },
          { id: 's-5', docId: 'doc-2', page: 1, codeId: 'c-1', text: 'ingilis və alman dili bilmək böyük üstünlükdür', memo: 'Tələbə müsahibəsi ilə tam üst-üstə düşür.', translation: '' },
          { id: 's-6', docId: 'doc-2', page: 1, codeId: 'c-2', text: 'karyera imkanlarını birbaşa genişləndirir', memo: '', translation: '' },
          { id: 's-7', docId: 'doc-2', page: 1, codeId: 'c-3', text: 'gündəlik iş yükü çox olduğu üçün dil kurslarına vaxt ayırmaq çətinlik yaradır', memo: '', translation: '' },
          { id: 's-8', docId: 'doc-2', page: 2, codeId: 'c-4', text: 'Rəqəmsal alətlər və avtomatlaşdırma gündəlik tapşırıqları daha sürətli yerinə yetirməyə kömək edir', memo: '', translation: '' }
        ],
        vocab: [
          { id: 'v-1', word: 'xarici dil', translation: 'Xarici dil', example: 'Universitetdə təhsil alarkən xarici dil öyrənmək mənim üçün ən böyük prioritetdir.', freq: 2 },
          { id: 'v-2', word: 'karyera', translation: 'Karyera', example: 'İş həyatında yeni bacarıqlar və xarici dil bilikləri karyera imkanlarını birbaşa genişləndirir.', freq: 2 }
        ],
        activeDocId: 'doc-1'
      };
    }

    let state = {
      ...createSampleState(),
      activeTab: 'workspace',
      searchQuery: '',
      segmentFilter: 'all',
      graphMode: 'codes'
    };

    let freqChartInstance = null;
    let codeChartInstance = null;
    let editingMemoSegId = null;
    let editingCodeId = null;
    let lastSelectedText = '';
    let undoStack = [];
    let redoStack = [];
    let __idbPromise = null;
    const IDB_NAME = 'qda_studio_db_v1';
    const IDB_STATE_STORE = 'stateStore';
    const IDB_FILE_STORE = 'fileBlobs';
    const IDB_STATE_KEY = 'main_state';
    let flashDeck = [];
    let flashIndex = 0;
    let flashFlipped = false;
    let flashKnownCount = 0;
    let autoTranslateTimer = null;
    let globalTranslateTimer = null;
    let lastGlobalSelectedText = '';
    const translationCache = new Map();

    const DE_CORE_WORDS = new Set([
      'der','die','das','den','dem','des','ein','eine','einen','einem','einer','eines','und','oder','aber','nicht','kein','keine','keinen','ich','du','er','sie','es','wir','ihr','mein','dein','sein','unser','euer','ist','sind','war','waren','hat','haben','wird','werden','kann','können','muss','müssen','soll','will','darf','möchte','geht','gehen','kommt','kommen','macht','machen','sagt','sagen','gibt','geben','mit','für','von','bei','nach','aus','auf','über','unter','vor','zwischen','durch','ohne','gegen','um','zu','zum','zur','im','in','am','an','als','wie','wenn','weil','dass','noch','nur','auch','schon','sehr','viel','mehr','immer','heute','morgen','gestern','hier','dort','gut','schlecht','groß','klein','neu','alt','zeit','tag','jahr','haus','auto','buch','schule','arbeit','geld','leben','mensch','frau','mann','kind','freund','stadt','land','welt','frage','antwort','beispiel','lernen','sprechen','lesen','schreiben','hören','verstehen','wohnen','essen','trinken','kaufen','fahren','fliegen','spielen','arbeiten','brauchen','nehmen','sehen','finden','denken','wissen','glauben','bleiben','laufen','schlafen'
    ]);
    const TR_AZ_ASCII_STOP = new Set([
      've','ile','bir','bu','ki','de','da','ama','fakat','lakin','ise','gibi','kadar','sonra','once','tum','her','hic','cok','daha','ben','sen','biz','siz','onlar','var','yok','ne','nasil','neden','niye','nerede','zaman','gun','yil','evet','hayir','yeni','eski','iyi','kotu','buyuk','kucuk','bunu','buna','onu','ona','bize','size','icin','uzere','olan','olarak','oldu','olur','etmek','yapmak','gelmek','gitmek','almak','vermek','biliyor','demek','sadece','yalniz','artik','simdi','bazi','eger','cunku'
    ]);
    const EN_CORE_WORDS = new Set([
      'the','and','for','that','this','with','from','are','was','were','have','has','had','not','but','you','your','can','will','about','into','than','then','also','more','most','other','some','such','only','over','very','what','when','where','which','who','why','how','there','their','they','them','she','him','his','her','our','out','all','one','two','time','year','people','way','day','man','woman','child','world','life','work','school','good','bad','new','old','big','small','make','know','take','come','think','look','want','give','use','find','tell','ask','feel','try','leave','call','need','learn','speak','read','write','house','book','food','water'
    ]);
    const RU_REGEX = /[а-яё]/i;
    const AZ_TR_SPECIFIC = /[əğıİşç]/;
    const DE_SPECIFIC = /[äöß]/i;
    const DE_SUFFIX_RE = /(ung|heit|keit|schaft|lich|isch|ieren|chen|lein|tion|ment|ismus|bar|sam)$/i;

    function getAnalysisLang() {
      return document.getElementById('analysisLangFilter')?.value || 'all';
    }

    function matchesAnalysisLanguage(rawWord) {
      const lang = getAnalysisLang();
      if (lang === 'all') return true;
      const w = String(rawWord || '').trim().toLowerCase();
      if (!w) return false;
      const hasCyr = RU_REGEX.test(w);
      if (lang === 'ru') return hasCyr;
      if (hasCyr) return false;

      if (lang === 'de') {
        if (AZ_TR_SPECIFIC.test(w)) return false;
        if (TR_AZ_ASCII_STOP.has(w)) return false;
        if (EN_CORE_WORDS.has(w) && !DE_CORE_WORDS.has(w)) return false;
        if (DE_SPECIFIC.test(w) || DE_CORE_WORDS.has(w) || DE_SUFFIX_RE.test(w)) return true;
        return /^[a-zäöüß-]+$/i.test(w);
      }
      if (lang === 'en') {
        if (DE_SPECIFIC.test(w) || AZ_TR_SPECIFIC.test(w)) return false;
        if (DE_CORE_WORDS.has(w) && !EN_CORE_WORDS.has(w)) return false;
        if (TR_AZ_ASCII_STOP.has(w)) return false;
        return /^[a-z-]+$/i.test(w);
      }
      if (lang === 'az') {
        if (/ß/i.test(w)) return false;
        if (DE_CORE_WORDS.has(w) || EN_CORE_WORDS.has(w)) return false;
        return /^[a-zəğıöşüç-]+$/i.test(w);
      }
      if (lang === 'tr') {
        if (/[əß]/i.test(w)) return false;
        if (DE_CORE_WORDS.has(w) || EN_CORE_WORDS.has(w)) return false;
        return /^[a-zğıöşüç-]+$/i.test(w);
      }
      return true;
    }

    function getAnalysisLangLabel() {
      const lang = getAnalysisLang();
      const map = { de: 'Alman', en: 'İngilis', ru: 'Rus', tr: 'Türk', az: 'Azərbaycan' };
      return map[lang] || '';
    }

    const SPEECH_LANG_MAP = {
      de: 'de-DE',
      en: 'en-US',
      tr: 'tr-TR',
      ru: 'ru-RU',
      az: 'az-AZ'
    };

    function getSourceLangFromPair(langPair) {
      const pair = langPair || document.getElementById('translateLangPair')?.value || 'de|az';
      const src = String(pair).split('|')[0] || 'de';
      return SPEECH_LANG_MAP[src] || 'de-DE';
    }

    const YOUGLISH_LANG_MAP = {
      de: 'german',
      en: 'english',
      tr: 'turkish',
      ru: 'russian'
    };

    function getYouGlishUrl(text, langPair) {
      const clean = String(text || '').trim().replace(/[.!?,;:]+$/g, '');
      const src = String(langPair || document.getElementById('translateLangPair')?.value || 'de|az').split('|')[0];
      const ygLang = YOUGLISH_LANG_MAP[src];
      const wordsCount = clean.split(/\s+/).filter(Boolean).length;
      if (ygLang && wordsCount > 0 && wordsCount <= 6) {
        return `https://youglish.com/pronounce/${encodeURIComponent(clean)}/${ygLang}`;
      }
      return `https://www.youtube.com/results?search_query=${encodeURIComponent('"' + clean.slice(0, 80) + '"')}`;
    }

    function getYouTubeSearchUrl(text) {
      const clean = String(text || '').trim().replace(/[.!?,;:]+$/g, '');
      return `https://www.youtube.com/results?search_query=${encodeURIComponent('"' + clean.slice(0, 80) + '"')}`;
    }

    function openInYouTube(text, langPair) {
      const clean = String(text || '').trim().replace(/[.!?,;:]+$/g, '');
      if (!clean) {
        showToast('Axtarmaq üçün söz və ya ifadə seçin');
        return;
      }
      const ygUrl = getYouGlishUrl(clean, langPair);
      const ytUrl = getYouTubeSearchUrl(clean);
      const googleUrl = `https://www.google.com/search?q=${encodeURIComponent('"' + clean.slice(0, 80) + '"')}`;

      document.getElementById('ytModalQuery').textContent = clean;
      document.getElementById('ytModalYouGlishLink').href = ygUrl;
      document.getElementById('ytModalYouTubeLink').href = ytUrl;
      document.getElementById('ytModalGoogleLink').href = googleUrl;
      document.getElementById('ytModalUrlInput').value = ygUrl;
      document.getElementById('ytModal').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    }

    function closeYtModal() {
      document.getElementById('ytModal').classList.add('hidden');
    }

    function speakText(text, langPair) {
      const clean = String(text || '').trim();
      if (!clean) {
        showToast('Səsləndirmək üçün mətn seçin');
        return;
      }
      if (!('speechSynthesis' in window)) {
        showToast('Bu brauzer səsli oxunuşu dəstəkləmir');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        const targetLang = getSourceLangFromPair(langPair);
        utter.lang = targetLang;
        utter.rate = 0.94;
        const voices = window.speechSynthesis.getVoices() || [];
        const prefix = targetLang.split('-')[0].toLowerCase();
        const exactMatch = voices.find(v => v.lang && v.lang.toLowerCase() === targetLang.toLowerCase());
        const prefixMatch = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(prefix));
        if (exactMatch || prefixMatch) utter.voice = exactMatch || prefixMatch;
        window.speechSynthesis.speak(utter);
      } catch (e) {
        showToast('Səsli oxunuş başlatıla bilmədi');
      }
    }

    function openIDB() {
      if (__idbPromise) return __idbPromise;
      __idbPromise = new Promise((resolve) => {
        if (!('indexedDB' in window)) {
          resolve(null);
          return;
        }
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = (ev) => {
            const db = ev.target.result;
            if (!db.objectStoreNames.contains(IDB_STATE_STORE)) {
              db.createObjectStore(IDB_STATE_STORE);
            }
            if (!db.objectStoreNames.contains(IDB_FILE_STORE)) {
              db.createObjectStore(IDB_FILE_STORE);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
      return __idbPromise;
    }

    async function idbSaveState(payload) {
      const db = await openIDB();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STATE_STORE, 'readwrite');
          tx.objectStore(IDB_STATE_STORE).put(payload, IDB_STATE_KEY);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }

    async function idbLoadState() {
      const db = await openIDB();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STATE_STORE, 'readonly');
          const req = tx.objectStore(IDB_STATE_STORE).get(IDB_STATE_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    async function idbSaveFileBlob(docId, fileObj) {
      const db = await openIDB();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_FILE_STORE, 'readwrite');
          tx.objectStore(IDB_FILE_STORE).put(fileObj, docId);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }

    async function idbGetFileBlob(docId) {
      const db = await openIDB();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_FILE_STORE, 'readonly');
          const req = tx.objectStore(IDB_FILE_STORE).get(docId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    function applyParsedState(parsed) {
      if (!parsed || !Array.isArray(parsed.docs) || !Array.isArray(parsed.codes)) return false;
      state.docs = parsed.docs.map(d => ({ ...d, memo: typeof d.memo === 'string' ? d.memo : '' }));
      state.codes = parsed.codes.map(c => ({ ...c, description: typeof c.description === 'string' ? c.description : '', parentId: c.parentId || null }));
      state.segments = Array.isArray(parsed.segments)
        ? parsed.segments.map(s => ({ ...s, memo: typeof s.memo === 'string' ? s.memo : '', translation: typeof s.translation === 'string' ? s.translation : '' }))
        : [];
      state.vocab = Array.isArray(parsed.vocab) ? parsed.vocab : state.vocab;
      state.activeDocId = state.docs.some(d => d.id === parsed.activeDocId)
        ? parsed.activeDocId
        : (state.docs[0]?.id || null);
      return true;
    }

    let __viewerPageStart = 0;
    let __viewerPageSize = 2;
    let __viewerLastDocId = null;
    let __viewerShowAll = false;
    let __wordCountCache = new Map();
    let __wordSentCountCache = new Map();
    let __sentenceIndex = null;
    let __saveTimer = null;

    function invalidateCaches() {
      __wordCountCache.clear();
      __wordSentCountCache.clear();
      __sentenceIndex = null;
    }

    function getSentenceIndex() {
      if (__sentenceIndex) return __sentenceIndex;
      const idx = [];
      (state.docs || []).forEach(doc => {
        (doc.pages || []).forEach(p => {
          const raw = p.text || '';
          if (!raw) return;
          splitIntoSentences(raw).forEach(sent => {
            idx.push({
              docId: doc.id,
              docName: doc.name,
              page: p.page,
              text: sent,
              lower: sent.toLowerCase()
            });
          });
        });
      });
      __sentenceIndex = idx;
      return idx;
    }

    function getPerDocWordStats(word, scopedDocs) {
      const qLower = (word || '').trim().toLowerCase();
      if (!qLower) return [];
      const safe = qLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let rx;
      try {
        rx = new RegExp(`(?<![\\p{L}\\p{N}_])${safe}(?![\\p{L}\\p{N}_])`, 'giu');
      } catch (e) {
        rx = new RegExp(`\\b${safe}\\b`, 'gi');
      }
      const docs = scopedDocs || state.docs || [];
      const stats = [];
      const allSents = getSentenceIndex();
      docs.forEach(doc => {
        let wordHits = 0;
        (doc.pages || []).forEach(p => {
          const m = (p.text || '').match(rx);
          if (m) wordHits += m.length;
        });
        let sentCount = 0;
        for (let i = 0; i < allSents.length; i++) {
          if (allSents[i].docId === doc.id && allSents[i].lower.indexOf(qLower) !== -1) {
            sentCount++;
          }
        }
        if (wordHits > 0 || sentCount > 0) {
          stats.push({ docId: doc.id, docName: doc.name, wordHits: wordHits || sentCount, sentCount });
        }
      });
      return stats;
    }

    function emphasizeWordForShare(text, word) {
      const target = (word || '').trim();
      if (!target) return text;
      const safe = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(`(${safe})`, 'gi');
      return String(text || '').replace(rx, (m) => `**«${m.toUpperCase()}»**`);
    }

    function findSentencesFast(word, scopedDocs, limit = 30) {
      const qLower = (word || '').trim().toLowerCase();
      if (!qLower) return { matches: [], total: 0 };
      const allowedIds = scopedDocs ? new Set(scopedDocs.map(d => d.id)) : null;
      const all = getSentenceIndex();
      const matches = [];
      let total = 0;
      for (let i = 0; i < all.length; i++) {
        const s = all[i];
        if (allowedIds && !allowedIds.has(s.docId)) continue;
        if (s.lower.indexOf(qLower) !== -1) {
          total++;
          if (matches.length < limit) matches.push(s);
        }
      }
      return { matches, total };
    }

    function snapshotState(label) {
      return {
        label: label || 'Dəyişiklik',
        docs: state.docs.map(d => ({ ...d, pages: (d.pages || []).map(p => ({ page: p.page, text: p.text })) })),
        codes: JSON.parse(JSON.stringify(state.codes)),
        segments: JSON.parse(JSON.stringify(state.segments)),
        vocab: JSON.parse(JSON.stringify(state.vocab || [])),
        activeDocId: state.activeDocId
      };
    }

    function restoreSnapshot(snap) {
      state.docs = snap.docs;
      state.codes = snap.codes;
      state.segments = snap.segments;
      state.vocab = snap.vocab || [];
      state.activeDocId = snap.activeDocId;
    }

    function pushUndo(label) {
      try {
        undoStack.push(snapshotState(label));
        if (undoStack.length > 30) undoStack.shift();
        redoStack = [];
        updateUndoRedoBtns();
      } catch (e) {}
    }

    function updateUndoRedoBtns() {
      const undoBtn = document.getElementById('undoBtn');
      const redoBtn = document.getElementById('redoBtn');
      if (undoBtn) {
        const has = undoStack.length > 0;
        undoBtn.disabled = !has;
        undoBtn.classList.toggle('text-slate-400', !has);
        undoBtn.classList.toggle('text-brand-700', has);
        undoBtn.classList.toggle('border-brand-200', has);
        undoBtn.classList.toggle('bg-brand-50', has);
        undoBtn.title = has
          ? `Geri al: ${undoStack[undoStack.length - 1].label} (Ctrl+Z)`
          : 'Geri qaytarılacaq əməliyyat yoxdur (Ctrl+Z)';
      }
      if (redoBtn) {
        const hasR = redoStack.length > 0;
        redoBtn.disabled = !hasR;
        redoBtn.classList.toggle('text-slate-400', !hasR);
        redoBtn.classList.toggle('text-emerald-700', hasR);
        redoBtn.classList.toggle('border-emerald-200', hasR);
        redoBtn.classList.toggle('bg-emerald-50', hasR);
        redoBtn.title = hasR
          ? `İrəli / bərpa et: ${redoStack[redoStack.length - 1].label} (Ctrl+Y)`
          : 'İrəli gediləcək əməliyyat yoxdur (Ctrl+Y)';
      }
    }

    function updateUndoBtn() {
      updateUndoRedoBtns();
    }

    function performUndo() {
      if (!undoStack.length) {
        showToast('Geri qaytarılacaq əməliyyat yoxdur');
        return;
      }
      const snap = undoStack.pop();
      redoStack.push(snapshotState(snap.label));
      if (redoStack.length > 30) redoStack.shift();
      restoreSnapshot(snap);
      saveState();
      updateUndoRedoBtns();
      renderAll();
      showToast(`Geri alındı: ${snap.label}`);
    }

    function performRedo() {
      if (!redoStack.length) {
        showToast('Bərpa ediləcək (irəli) əməliyyat yoxdur');
        return;
      }
      const snap = redoStack.pop();
      undoStack.push(snapshotState(snap.label));
      if (undoStack.length > 30) undoStack.shift();
      restoreSnapshot(snap);
      saveState();
      updateUndoRedoBtns();
      renderAll();
      showToast(`Bərpa edildi: ${snap.label}`);
    }

    function loadState() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('qda_studio_state_v2') || localStorage.getItem('qda_studio_state_v1');
        if (saved) {
          applyParsedState(JSON.parse(saved));
        }
      } catch (e) {}
      updateUndoRedoBtns();
    }

    async function hydrateStateFromIDB() {
      try {
        const saved = await idbLoadState();
        if (saved && applyParsedState(saved)) {
          updateUndoRedoBtns();
          renderAll();
        }
      } catch (e) {}
    }

    function buildSerializableState() {
      return {
        docs: state.docs,
        codes: state.codes,
        segments: state.segments,
        vocab: state.vocab || [],
        activeDocId: state.activeDocId
      };
    }

    function estimateDocsChars() {
      let total = 0;
      for (let i = 0; i < state.docs.length; i++) {
        const pages = state.docs[i].pages || [];
        for (let j = 0; j < pages.length; j++) {
          total += (pages[j].text || '').length;
          if (total > 350000) return total;
        }
      }
      return total;
    }

    function saveState() {
      invalidateCaches();
      clearTimeout(__saveTimer);
      __saveTimer = setTimeout(() => {
        const payload = buildSerializableState();
        idbSaveState(payload).catch(() => {});
        if (estimateDocsChars() <= 350000) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
          } catch (e) {}
        }
      }, 120);
    }

    async function saveStateAsync() {
      invalidateCaches();
      clearTimeout(__saveTimer);
      const payload = buildSerializableState();
      const ok = await idbSaveState(payload);
      if (estimateDocsChars() <= 350000) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {}
      }
      return ok;
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
    }

    function setLoading(show, text = 'PDF oxunur...') {
      const overlay = document.getElementById('loadingOverlay');
      document.getElementById('loadingText').textContent = text;
      overlay.classList.toggle('hidden', !show);
    }

    function uid(prefix) {
      return prefix + '-' + Math.random().toString(36).slice(2, 9);
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function hexToRgba(hex, alpha = 0.22) {
      let c = String(hex || '#6366f1').replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function getAllText(doc) {
      return (doc.pages || []).map(p => p.text || '').join(' ');
    }

    function countWords(text) {
      return String(text || '').trim().split(/\s+/).filter(Boolean).length;
    }

    function getKeywordSet(text) {
      const clean = String(text || '').toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
      return new Set(clean.split(/\s+/).filter(w => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w)));
    }

    function extractKeywords(text, topN = 12) {
      const clean = String(text || '').toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
      const words = clean.split(/\s+/).filter(w => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
      const freq = {};
      words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, topN);
    }

    function splitIntoSentences(text) {
      return String(text || '').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
    }

    function findWordOccurrences(rawWord, maxItems = 12) {
      const q = String(rawWord || '').trim().toLowerCase();
      if (!q || q.length < 2) return { total: 0, items: [] };
      const all = [];
      state.docs.forEach(d => {
        (d.pages || []).forEach(p => {
          splitIntoSentences(p.text).forEach(sent => {
            if (sent.toLowerCase().includes(q)) {
              all.push({ docId: d.id, docName: d.name, page: p.page, text: sent });
            }
          });
        });
      });
      return { total: all.length, items: all.slice(0, maxItems) };
    }

    function wrapWordsForTap(html) {
      return html.replace(/(<[^>]+>)|(&#?\w+;)|([^<&]+)/g, (match, tag, ent, textPart) => {
        if (tag || ent) return match;
        return textPart.replace(/(\p{L}{2,})/gu, (w) => {
          return `<span class="tap-word" data-tap-word="${w}">${w}</span>`;
        });
      });
    }

    function countWordInAllDocs(word) {
      const clean = (word || '').trim().toLowerCase();
      if (!clean) return 0;
      if (__wordCountCache.has(clean)) return __wordCountCache.get(clean);
      const safe = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let rx;
      try {
        rx = new RegExp(`(?<![\\p{L}\\p{N}_])${safe}(?![\\p{L}\\p{N}_])`, 'giu');
      } catch (e) {
        rx = new RegExp(`\\b${safe}\\b`, 'gi');
      }
      let total = 0;
      (state.docs || []).forEach(doc => {
        (doc.pages || []).forEach(p => {
          const m = (p.text || '').match(rx);
          if (m) total += m.length;
        });
      });
      if (__wordCountCache.size > 500) __wordCountCache.clear();
      __wordCountCache.set(clean, total);
      return total;
    }

    function countWordSentencesInAllDocs(word) {
      const clean = (word || '').trim().toLowerCase();
      if (!clean) return 0;
      if (__wordSentCountCache.has(clean)) return __wordSentCountCache.get(clean);
      const safe = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let rx;
      try {
        rx = new RegExp(`(?<![\\p{L}\\p{N}_])${safe}(?![\\p{L}\\p{N}_])`, 'iu');
      } catch (e) {
        rx = new RegExp(`\\b${safe}\\b`, 'i');
      }
      const all = getSentenceIndex();
      let sentCount = 0;
      for (let i = 0; i < all.length; i++) {
        const lower = all[i].lower;
        if (lower.indexOf(clean) !== -1 && rx.test(all[i].text)) {
          sentCount++;
        }
      }
      if (__wordSentCountCache.size > 500) __wordSentCountCache.clear();
      __wordSentCountCache.set(clean, sentCount);
      return sentCount;
    }

    function formatWordCountBadge(el, word) {
      if (!el) return;
      const n = countWordInAllDocs(word);
      const sc = countWordSentencesInAllDocs(word);
      el.textContent = `${n}× • ${sc} cümlə`;
      el.title = `"${word}" mətndə cəmi ${n} dəfə, ${sc} cümlədə işlənib`;
    }

    async function handleFiles(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      setLoading(true, `${files.length} fayl oxunur...`);
      let added = 0;

      try {
        for (const file of files) {
          try {
            const ext = file.name.split('.').pop().toLowerCase();
            let pages = [];
            const newDocId = uid('doc');
            const rawBuf = await file.arrayBuffer();

            const idbCopy = new Uint8Array(rawBuf).slice().buffer;
            const saveBlobPromise = idbSaveFileBlob(newDocId, {
              name: file.name,
              type: file.type || (ext === 'pdf' ? 'application/pdf' : 'text/plain'),
              size: file.size,
              buffer: idbCopy
            });

            if (ext === 'pdf' && window.pdfjsLib) {
              const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(rawBuf) }).promise;
              for (let i = 1; i <= pdf.numPages; i++) {
                if (i === 1 || i % 3 === 0 || i === pdf.numPages) {
                  setLoading(true, `"${file.name}" — səhifə ${i}/${pdf.numPages}`);
                  await new Promise(r => setTimeout(r, 0));
                }
                const page = await pdf.getPage(i);
                const tc = await page.getTextContent();
                const text = tc.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
                pages.push({ page: i, text: text || '(Bu səhifədə çıxarıla bilən mətn tapılmadı — skan olunmuş şəkil ola bilər.)' });
              }
            } else {
              let txt = (window.qdaExtractText && /^(docx|epub|html?|xhtml|srt|vtt|rtf|odt)$/.test(ext))
                ? await window.qdaExtractText(ext, rawBuf, (m) => setLoading(true, `"${file.name}" — ${m}`))
                : new TextDecoder('utf-8').decode(rawBuf);
              // Böyük mətni ~2500 simvolluq səhifələrə böl (abzas/sətir sərhədində)
              const parts = txt.split(/\n+/).map(t => t.trim()).filter(Boolean);
              const chunks = [];
              let cur = '';
              parts.forEach(part => {
                if (cur && (cur.length + part.length) > 2500) { chunks.push(cur); cur = ''; }
                if (part.length > 2500) {
                  const sents = part.match(/[^.!?…]+[.!?…]*\s*/g) || [part];
                  sents.forEach(sn => { if (cur && cur.length + sn.length > 2500) { chunks.push(cur); cur = ''; } cur += sn; });
                } else {
                  cur += (cur ? '\n' : '') + part;
                }
              });
              if (cur.trim()) chunks.push(cur);
              pages = chunks.length
                ? chunks.map((t, idx) => ({ page: idx + 1, text: t.trim() }))
                : [{ page: 1, text: txt.trim() || '(Boş fayl)' }];
            }

            const hasStoredBinary = await saveBlobPromise;
            const newDoc = {
              id: newDocId,
              name: file.name,
              type: ext,
              size: file.size,
              addedAt: Date.now(),
              hasBinary: hasStoredBinary,
              memo: '',
              pages
            };
            state.docs.push(newDoc);
            state.activeDocId = newDoc.id;
            __viewerPageStart = 0;
            __viewerShowAll = false;
            added++;
            invalidateCaches();
          } catch (err) {
            showToast(`Xəta (${file.name}): fayl oxunmadı`);
          }
        }
      } finally {
        setLoading(false);
      }

      if (added > 0) {
        renderAll();
        saveStateAsync().then(savedOk => {
          showToast(savedOk
            ? `${added} sənəd əlavə olundu və yaddaşda saxlanıldı!`
            : `${added} sənəd əlavə olundu!`);
        });
      }
    }

    function applyHighlights(rawText, docId, pageNum) {
      let html = escapeHtml(rawText);
      const segs = state.segments.filter(s => s.docId === docId && s.page === pageNum);
      segs.forEach(seg => {
        const code = state.codes.find(c => c.id === seg.codeId);
        if (!code) return;
        const target = escapeHtml(seg.text);
        if (target && html.includes(target)) {
          const bg = hexToRgba(code.color, 0.24);
          const memoHint = seg.memo ? ` | Memo: ${seg.memo}` : '';
          html = html.replace(
            target,
            `<mark class="code-highlight" data-seg-id="${seg.id}" title="Kod: ${escapeHtml(code.name)}${escapeHtml(memoHint)} (silmək üçün kliklə)" style="background:${bg}; border-bottom:2px solid ${code.color}">${target}</mark>`
          );
        }
      });

      const q = state.searchQuery.trim();
      if (q.length >= 2) {
        const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${safeQ})`, 'gi');
        html = html.replace(/(<mark[^>]*>.*?<\/mark>)|([^<]+)/g, (match, mark, textPart) => {
          if (mark) return mark;
          return textPart.replace(regex, '<span class="search-hit">$1</span>');
        });
      }
      return html;
    }

    function renderStats() {
      document.getElementById('statDocs').textContent = state.docs.length;
      document.getElementById('statCodes').textContent = state.codes.length;
      document.getElementById('statSegments').textContent = state.segments.length;
      const totalWords = state.docs.reduce((sum, d) => sum + countWords(getAllText(d)), 0);
      document.getElementById('statWords').textContent = totalWords.toLocaleString('az-AZ');
    }

    function renderDocList() {
      const container = document.getElementById('docList');
      if (!state.docs.length) {
        container.innerHTML = '<div class="p-4 text-center text-xs text-slate-400">Hələ sənəd yoxdur. PDF və ya TXT əlavə edin.</div>';
        return;
      }
      container.innerHTML = state.docs.map(doc => {
        const isActive = doc.id === state.activeDocId;
        const segCount = state.segments.filter(s => s.docId === doc.id).length;
        const wCount = countWords(getAllText(doc));
        const hasMemo = Boolean(doc.memo && doc.memo.trim());
        return `
          <div class="group flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer transition ${isActive ? 'bg-brand-50 border-l-4 border-brand-600' : 'hover:bg-slate-50'}" data-doc-id="${doc.id}">
            <div class="min-w-0 flex-1">
              <p class="text-xs font-semibold truncate flex items-center gap-1 ${isActive ? 'text-brand-700' : 'text-slate-800'}">
                <span class="truncate">${escapeHtml(doc.name)}</span>
                ${hasMemo ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="Memo mövcuddur"></span>' : ''}
              </p>
              <p class="text-[10px] text-slate-500 mt-0.5">${doc.pages.length} səh • ${wCount} söz • ${segCount} kod</p>
            </div>
            <button type="button" data-delete-doc="${doc.id}" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 transition shrink-0" title="Sənədi tamamilə sil">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;
      }).join('');
      if (window.lucide) lucide.createIcons();

      container.querySelectorAll('[data-doc-id]').forEach(el => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-delete-doc]')) return;
          state.activeDocId = el.dataset.docId;
          saveState();
          renderAll();
          if (window.innerWidth < 1024) {
            document.getElementById('docViewer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });

      container.querySelectorAll('[data-delete-doc]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteDocumentCompletely(btn.dataset.deleteDoc);
        });
      });
    }
