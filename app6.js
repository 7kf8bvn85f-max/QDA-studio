
    // Bind Undo, Redo, Original File, Report, Vocab, Flashcard, Compare events
    document.getElementById('undoBtn').addEventListener('click', performUndo);
    document.getElementById('redoBtn').addEventListener('click', performRedo);
    document.getElementById('openOriginalFileBtn')?.addEventListener('click', async () => {
      const doc = state.docs.find(d => d.id === state.activeDocId);
      if (!doc) return;
      const saved = await idbGetFileBlob(doc.id);
      if (!saved || !saved.buffer) {
        showToast('Bu sənədin orijinal faylı tapılmadı');
        return;
      }
      const blob = new Blob([saved.buffer], { type: saved.type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = saved.name || doc.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      showToast(`"${doc.name}" açılır...`);
    });
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        performUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        performRedo();
      }
    });
    document.getElementById('exportReportBtn').addEventListener('click', exportHtmlReport);
    document.getElementById('globalFloatSaveBtn').addEventListener('click', () => {
      if (!lastGlobalSelectedText) return;
      const tr = document.getElementById('globalFloatResult')?.textContent || '';
      const cleanTr = tr && !tr.startsWith('Tərcümə edilir') && !tr.startsWith('Tərcümə tapılmadı') ? tr : '';
      addWordToVocab(lastGlobalSelectedText, cleanTr);
    });

    document.getElementById('addVocabForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const w = document.getElementById('newVocabWord').value.trim();
      const tr = document.getElementById('newVocabTrans').value.trim();
      if (!w) return;
      addWordToVocab(w, tr);
      document.getElementById('newVocabWord').value = '';
      document.getElementById('newVocabTrans').value = '';
    });
    document.getElementById('vocabSearchInput').addEventListener('input', renderVocabList);
    document.getElementById('shareVocabBtn').addEventListener('click', () => openShareModal('vocab'));
    function buildVocabShareText() {
      const items = state.vocab || [];
      if (!items.length) return '';
      return items.map((v, idx) => {
        const head = v.translation ? `${idx + 1}. **«${v.word.toUpperCase()}»** — ${v.translation}` : `${idx + 1}. **«${v.word.toUpperCase()}»**`;
        return v.example ? `${head}\n${v.example}` : head;
      }).join('\n\n');
    }
    function buildFlashDeckShareText() {
      const items = flashDeck || [];
      if (!items.length) return '';
      return items.map((c, idx) => {
        const head = c.back ? `${idx + 1}. **«${String(c.front || '').toUpperCase()}»** — ${c.back}` : `${idx + 1}. **«${String(c.front || '').toUpperCase()}»**`;
        return c.extra ? `${head}\n${c.extra}` : head;
      }).join('\n\n');
    }
    document.getElementById('exportVocabTxtBtn')?.addEventListener('click', () => {
      const txt = buildVocabShareText();
      exportTextAsFileOrShare(txt, 'soz_defteri.txt', 'Şəxsi Söz Dəftəri');
    });
    document.getElementById('flashShareAllBtn')?.addEventListener('click', () => {
      const txt = buildFlashDeckShareText();
      if (!txt) { showToast('Fleşkart dəstəsi boşdur.'); return; }
      shareSingleText(txt);
    });
    document.getElementById('flashExportTxtBtn')?.addEventListener('click', () => {
      const txt = buildFlashDeckShareText();
      exportTextAsFileOrShare(txt, 'fleskartlar.txt', 'Fleşkartlar');
    });
    document.getElementById('clearVocabBtn').addEventListener('click', () => {
      if (!state.vocab?.length) return;
      pushUndo('Söz Dəftəri təmizləndi');
      state.vocab = [];
      saveState();
      renderVocabList();
      buildFlashDeck();
      showToast('Söz Dəftəri təmizləndi');
    });

    document.getElementById('flashSource').addEventListener('change', buildFlashDeck);
    document.getElementById('flashCard').addEventListener('click', () => {
      if (!flashDeck.length) return;
      flashFlipped = !flashFlipped;
      renderFlashCard();
    });
    document.getElementById('flashAgainBtn').addEventListener('click', () => {
      if (!flashDeck.length) return;
      const c = flashDeck.shift();
      flashDeck.push(c);
      flashFlipped = false;
      renderFlashCard();
    });
    document.getElementById('flashKnownBtn').addEventListener('click', () => {
      if (!flashDeck.length) return;
      flashDeck.shift();
      flashKnownCount++;
      flashFlipped = false;
      renderFlashCard();
    });
    document.getElementById('flashSpeakBtn').addEventListener('click', () => {
      if (!flashDeck.length) return;
      speakText(flashDeck[0].front, document.getElementById('translateLangPair')?.value || 'de|az');
    });
    document.getElementById('flashShareBtn').addEventListener('click', () => {
      if (!flashDeck.length) return;
      const c = flashDeck[0];
      shareSingleText(c.back ? `${c.front} — ${c.back}` : c.front);
    });
    document.getElementById('flashDeleteBtn').addEventListener('click', () => {
      if (!flashDeck.length) return;
      const c = flashDeck.shift();
      if (c.type === 'vocab') {
        pushUndo('Kart (söz) silindi');
        state.vocab = state.vocab.filter(v => v.id !== c.id);
        saveState();
        renderVocabList();
      } else if (c.type === 'segment') {
        pushUndo('Kart (sitat) silindi');
        state.segments = state.segments.filter(s => s.id !== c.id);
        saveState();
        renderSegments();
      }
      flashFlipped = false;
      renderFlashCard();
      showToast('Kart silindi');
    });
    document.getElementById('flashResetBtn').addEventListener('click', buildFlashDeck);

    document.getElementById('compareDocA').addEventListener('change', renderCompare);
    document.getElementById('compareDocB').addEventListener('change', renderCompare);
    document.getElementById('shareCompareBtn').addEventListener('click', () => {
      const a = state.docs.find(d => d.id === document.getElementById('compareDocA').value);
      const b = state.docs.find(d => d.id === document.getElementById('compareDocB').value);
      if (!a || !b) return;
      const badge = document.getElementById('compareSimBadge').textContent;
      shareSingleText(`Müqayisə: ${a.name} ↔ ${b.name} (${badge})`);
    });
    document.getElementById('compareShareABtn').addEventListener('click', () => {
      const a = state.docs.find(d => d.id === document.getElementById('compareDocA').value);
      if (a) shareSingleText(getAllText(a));
    });
    document.getElementById('compareShareBBtn').addEventListener('click', () => {
      const b = state.docs.find(d => d.id === document.getElementById('compareDocB').value);
      if (b) shareSingleText(getAllText(b));
    });
    document.getElementById('compareDeleteABtn').addEventListener('click', () => {
      const id = document.getElementById('compareDocA').value;
      if (!id) return;
      pushUndo('Sənəd silindi');
      state.docs = state.docs.filter(d => d.id !== id);
      state.segments = state.segments.filter(s => s.docId !== id);
      if (state.activeDocId === id) state.activeDocId = state.docs[0]?.id || null;
      saveState();
      renderAll();
      showToast('Sənəd silindi');
    });
    document.getElementById('compareDeleteBBtn').addEventListener('click', () => {
      const id = document.getElementById('compareDocB').value;
      if (!id) return;
      pushUndo('Sənəd silindi');
      state.docs = state.docs.filter(d => d.id !== id);
      state.segments = state.segments.filter(s => s.docId !== id);
      if (state.activeDocId === id) state.activeDocId = state.docs[0]?.id || null;
      saveState();
      renderAll();
      showToast('Sənəd silindi');
    });

    const TOPIC_LEXICONS = [
      {
        name: 'Yemək və Qida',
        color: '#ea580c',
        keywords: ['yemək','qida','mətbəx','çörək','su','çay','qəhvə','şorba','salat','meyvə','tərəvəz','ət','balıq','bişirmək','resept','restoran','kafe','dad','səhər','nahar','şam','essen','küche','brot','wasser','kaffee','tee','obst','gemüse','fleisch','fisch','kochen','rezept','restaurant','frühstück','mittag','abendessen','gericht','food','eat','meal','cook','kitchen','recipe','breakfast','lunch','dinner','coffee','tea','fruit','bread','restaurant','еда','питание','кухня','хлеб','вода','чай','кофе','суп','салат','фрукт','овощ','мясо','рыба','готовить','рецепт','ресторан','кафе','вкус','завтрак','обед','ужин','блюдо','продукт']
      },
      {
        name: 'Təhsil və Dil',
        color: '#4f46e5',
        keywords: ['təhsil','universitet','məktəb','müəllim','tələbə','dərs','kurs','imtahan','kitab','kitabxana','öyrənmək','dil','alman','ingilis','söz','cümlə','danışıq','magistratura','qrammatika','bildung','schule','universität','lehrer','student','kurs','prüfung','buch','lernen','sprache','deutsch','englisch','wort','satz','sprechen','studium','grammatik','education','school','university','teacher','student','lesson','course','exam','book','learn','language','german','english','study','grammar','образование','университет','школа','учитель','преподаватель','студент','урок','курс','экзамен','книга','библиотека','учить','учиться','изучать','язык','немецкий','английский','русский','слово','предложение','речь','грамматика','учёба','учеба','задание']
      },
      {
        name: 'İş və Karyera',
        color: '#059669',
        keywords: ['iş','karyera','şirkət','ofis','komanda','layihə','müsahibə','təcrübə','bacarıq','vəzifə','maaş','beynəlxalq','hibrid','işçi','müdir','arbeit','beruf','karriere','firma','büro','team','projekt','erfahrung','fähigkeit','stelle','gehalt','international','chef','mitarbeiter','work','job','career','company','office','team','project','experience','skill','salary','manager','employee','работа','карьера','компания','фирма','офис','команда','проект','собеседование','опыт','навык','должность','зарплата','сотрудник','руководитель','начальник','бизнес','задача','профессия']
      },
      {
        name: 'Texnologiya və Rəqəmsal',
        color: '#0284c7',
        keywords: ['texnologiya','kompüter','telefon','proqram','tətbiq','internet','onlayn','rəqəmsal','avtomatlaşdırma','sistem','data','alət','ekran','süni','intellekt','technologie','computer','handy','programm','app','online','digital','automatisierung','system','daten','tool','ki','technology','computer','phone','software','app','internet','online','digital','automation','system','data','tool','ai','технология','компьютер','телефон','программа','приложение','интернет','онлайн','цифровой','автоматизация','система','данные','инструмент','экран','сайт','искусственный','интеллект','алгоритм','сеть']
      },
      {
        name: 'Sağlamlıq və İdman',
        color: '#dc2626',
        keywords: ['sağlamlıq','həkim','xəstə','dərman','idman','qaçmaq','yuxu','stress','xəstəxana','bədən','qayğı','gesundheit','arzt','krank','medizin','sport','laufen','schlaf','krankenhaus','körper','fitness','health','doctor','sick','medicine','sport','run','sleep','stress','hospital','body','fitness','здоровье','врач','доктор','болезнь','больной','лекарство','спорт','бег','бегать','сон','спать','стресс','больница','тело','тренировка','фитнес','иммунитет']
      },
      {
        name: 'Səyahət və Nəqliyyat',
        color: '#0d9488',
        keywords: ['səyahət','şəhər','ölkə','xaric','hava','liman','təyyarə','qatar','avtobus','maşın','yol','otel','bilet','reise','stadt','land','ausland','flughafen','flugzeug','zug','bus','auto','straße','hotel','ticket','travel','city','country','abroad','airport','plane','train','bus','car','road','hotel','ticket','путешествие','поездка','город','страна','граница','аэропорт','самолёт','самолет','поезд','автобус','машина','дорога','отель','гостиница','билет','туризм','маршрут','отпуск']
      },
      {
        name: 'Ailə və Sosial Həyat',
        color: '#db2777',
        keywords: ['ailə','ana','ata','uşaq','dost','sevgi','ev','insan','cəmiyyət','ünsiyyət','söhbət','yardım','birlikdə','familie','mutter','vater','kind','freund','liebe','haus','mensch','gesellschaft','gespräch','hilfe','zusammen','family','mother','father','child','friend','love','home','house','people','society','communication','together','семья','мама','мать','папа','отец','ребёнок','ребенок','дети','друг','друзья','любовь','дом','человек','люди','общество','общение','разговор','помощь','вместе','родители']
      },
      {
        name: 'Vaxt və Planlaşdırma',
        color: '#d97706',
        keywords: ['vaxt','zaman','plan','qrafik','gün','həftə','ay','saat','balans','sürət','gec','tez','çevik','prioritet','zeit','plan','termin','tag','woche','monat','stunde','balans','schnell','spät','früh','flexibel','priorität','time','plan','schedule','day','week','month','hour','balance','fast','late','early','flexible','priority','время','план','график','расписание','день','неделя','месяц','год','час','минута','баланс','скорость','быстро','поздно','рано','гибкий','приоритет','встреча','срок']
      },
      {
        name: 'Maliyyə və İqtisadiyyat',
        color: '#7c3aed',
        keywords: ['pul','qiymət','xərc','büdcə','bank','kredit','iqtisadiyyat','bazar','biznes','gəlir','vergi','ödəniş','geld','preis','kosten','budget','bank','kredit','wirtschaft','markt','geschäft','einkommen','steuer','zahlung','money','price','cost','budget','bank','credit','economy','market','business','income','tax','payment','деньги','цена','стоимость','расход','бюджет','банк','кредит','экономика','рынок','доход','налог','оплата','платёж','платеж','покупка','продажа','счёт','счет']
      }
    ];

    const AUTO_TOPIC_PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#ef4444', '#14b8a6'];
    let lastAutoTopics = [];

    function analyzeTopics(scope = 'all') {
      const targetDocs = scope === 'active'
        ? state.docs.filter(d => d.id === state.activeDocId)
        : state.docs;

      const allSents = [];
      targetDocs.forEach(doc => {
        (doc.pages || []).forEach(p => {
          splitIntoSentences(p.text).forEach(sent => {
            if (sent.trim().length >= 5) {
              allSents.push({ docId: doc.id, docName: doc.name, page: p.page, text: sent.trim() });
            }
          });
        });
      });

      if (!allSents.length) return [];

      const topicMap = new Map();
      const unmatched = [];

      allSents.forEach(item => {
        const lower = item.text.toLowerCase();
        const words = lower.replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ').split(/\s+/).filter(Boolean);

        let bestTopic = null;
        let bestScore = 0;

        TOPIC_LEXICONS.forEach(topic => {
          let score = 0;
          topic.keywords.forEach(kw => {
            if (words.some(w => w === kw || (kw.length >= 4 && w.startsWith(kw)))) {
              score++;
            }
          });
          if (score > bestScore) {
            bestScore = score;
            bestTopic = topic;
          }
        });

        if (bestTopic && bestScore > 0) {
          if (!topicMap.has(bestTopic.name)) {
            topicMap.set(bestTopic.name, { name: bestTopic.name, color: bestTopic.color, sentences: [] });
          }
          topicMap.get(bestTopic.name).sentences.push(item);
        } else {
          unmatched.push(item);
        }
      });

      // Dynamic keyword clustering for unmatched sentences
      if (unmatched.length > 0) {
        const uFreq = {};
        unmatched.forEach(item => {
          const clean = item.text.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
          const toks = [...new Set(clean.split(/\s+/).filter(w => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w)))];
          toks.forEach(w => { uFreq[w] = (uFreq[w] || 0) + 1; });
        });

        const topDynamic = Object.entries(uFreq).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 6);
        const stillLeft = [];
        const dynGroups = new Map();

        unmatched.forEach(item => {
          const lower = item.text.toLowerCase();
          const hit = topDynamic.find(kw => lower.includes(kw));
          if (hit) {
            if (!dynGroups.has(hit)) dynGroups.set(hit, []);
            dynGroups.get(hit).push(item);
          } else {
            stillLeft.push(item);
          }
        });

        let cIdx = 0;
        dynGroups.forEach((sents, kw) => {
          const label = `Mövzu: ${kw.charAt(0).toUpperCase() + kw.slice(1)}`;
          topicMap.set(label, {
            name: label,
            color: AUTO_TOPIC_PALETTE[cIdx % AUTO_TOPIC_PALETTE.length],
            sentences: sents
          });
          cIdx++;
        });

        if (stillLeft.length > 0) {
          topicMap.set('Digər cümlələr', {
            name: 'Digər cümlələr',
            color: '#64748b',
            sentences: stillLeft
          });
        }
      }

      const totalCount = allSents.length;
      const topics = [...topicMap.values()].map(t => {
        const kwFreq = {};
        let topicTotalWords = 0;
        t.sentences.forEach(sObj => {
          const clean = sObj.text.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
          clean.split(/\s+/).forEach(w => {
            if (w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w)) {
              topicTotalWords++;
              kwFreq[w] = (kwFreq[w] || 0) + 1;
            }
          });
        });
        const keywordStats = Object.entries(kwFreq)
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 8)
          .map(([word, count]) => ({
            word,
            count,
            pct: topicTotalWords > 0 ? (count / topicTotalWords) * 100 : 0
          }));
        const topKeywords = keywordStats.map(x => x.word);
        return {
          ...t,
          count: t.sentences.length,
          pct: totalCount > 0 ? Math.round((t.sentences.length / totalCount) * 100) : 0,
          keywords: topKeywords,
          keywordStats,
          topicTotalWords,
          kwFreq
        };
      }).sort((a, b) => b.count - a.count);

      return topics;
    }

    function applyTopicAsCode(topic) {
      if (!topic || !topic.sentences.length) return;
      let code = state.codes.find(c => c.name.toLowerCase() === topic.name.toLowerCase());
      if (!code) {
        code = { id: uid('c'), name: topic.name, color: topic.color, description: `Avto-mövzu (${topic.keywords.join(', ')})`, parentId: null };
        state.codes.push(code);
      }
      let added = 0;
      topic.sentences.forEach(sObj => {
        const exists = state.segments.some(seg => seg.docId === sObj.docId && seg.page === sObj.page && seg.codeId === code.id && seg.text === sObj.text);
        if (!exists) {
          state.segments.unshift({
            id: uid('seg'),
            docId: sObj.docId,
            page: sObj.page,
            codeId: code.id,
            text: sObj.text,
            memo: 'Avto-mövzu analizi',
            translation: ''
          });
          added++;
        }
      });
      saveState();
      renderStats();
      renderCodeList();
      renderSegments();
      renderDocViewer();
      showToast(`"${topic.name}" kodu üzrə ${added} cümlə əlavə edildi!`);
    }

    function renderAutoTopics() {
      const container = document.getElementById('autoTopicResults');
      const applyAllBtn = document.getElementById('applyAllTopicsAsCodesBtn');
      const shareBtn = document.getElementById('shareAutoTopicsBtn');
      if (!container) return;

      if (!lastAutoTopics.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 md:col-span-2 py-2">Mətn tapılmadı. Əvvəlcə PDF və ya TXT faylı yükləyin.</p>';
        applyAllBtn?.classList.add('hidden');
        shareBtn?.classList.add('hidden');
        return;
      }

      applyAllBtn?.classList.remove('hidden');
      shareBtn?.classList.remove('hidden');

      container.innerHTML = lastAutoTopics.map((t, tIdx) => {
        const kwHtml = (t.keywordStats || []).map(k => `<button type="button" data-topic-kw-pill="${tIdx}" data-topic-kw-word="${escapeHtml(k.word)}" class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition">${escapeHtml(k.word)} <span class="text-indigo-500">${k.count}× (${k.pct.toFixed(1)}%)</span></button>`).join(' ');
        const sentHtml = t.sentences.map((sObj, sIdx) => {
          const tid = `${tIdx}-${sIdx}`;
          return `
            <div class="p-2 rounded-lg bg-slate-50 hover:bg-indigo-50/40 border border-slate-100 text-[11px] text-slate-700 leading-snug space-y-1 cursor-pointer transition" data-topic-card="${tid}" data-topic-tidx="${tIdx}" data-topic-sidx="${sIdx}">
              <p class="leading-relaxed">${wrapWordsForTap(escapeHtml(sObj.text))}</p>
              <div id="topicWordRow-${tid}" class="hidden flex items-center justify-between gap-2 px-2 py-1 rounded bg-amber-50 border border-amber-200/70">
                <div class="text-[11px] text-amber-900 min-w-0">
                  <span id="topicWordOrig-${tid}" class="font-bold"></span>
                  <span id="topicWordCount-${tid}" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold"></span>
                  <span class="mx-1 text-amber-500">→</span>
                  <span id="topicWordTrans-${tid}" class="font-semibold text-emerald-900"></span>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-topic-word-save="${tid}" class="text-[10px] px-1 py-0.5 rounded bg-white border border-amber-200 text-amber-700" title="Söz Dəftərinə əlavə et">★</button>
                  <button type="button" data-topic-word-speak="${tid}" class="text-[10px] px-1 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700" title="Sözü səsləndir">🔊</button>
                  <button type="button" data-topic-word-yt="${tid}" class="text-[10px] px-1 py-0.5 rounded bg-white border border-rose-200 text-rose-700" title="YouGlish / YouTube / Google">▶</button>
                </div>
              </div>
              <p id="topicSentTrans-${tid}" class="hidden text-[11px] font-medium text-emerald-900 bg-emerald-50 border border-emerald-100 rounded px-2 py-1"></p>
              <div class="flex items-center justify-between gap-2 text-[9px] text-slate-400">
                <span class="truncate">${escapeHtml(sObj.docName)} • s. ${sObj.page}</span>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" data-topic-speak="${tid}" class="text-indigo-600 hover:underline font-semibold" title="Cümləni səsləndir">🔊 Səs</button>
                  <button type="button" data-topic-share="${tid}" class="text-emerald-700 hover:underline font-semibold">Paylaş</button>
                  <button type="button" data-topic-sent-del="${tid}" class="text-rose-700 hover:underline font-semibold" title="Cümləni bu mövzudan sil">Sil</button>
                </div>
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="rounded-xl border border-slate-200 bg-white p-3 space-y-2 flex flex-col">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${t.color}"></span>
                  <h3 class="text-xs font-bold text-slate-900 truncate">${escapeHtml(t.name)}</h3>
                </div>
                <p class="text-[10px] text-slate-500 mt-0.5">${t.sentences.length} cümlə • <b>${t.pct}%</b></p>
              </div>
              <div class="flex flex-wrap items-center justify-end gap-1 shrink-0">
                <button type="button" data-topic-apply="${tIdx}" class="text-[10px] font-semibold px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200">Koda çevir</button>
                <button type="button" data-topic-card-share="${tIdx}" class="text-[10px] font-semibold px-1.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200" title="Bu mövzunu paylaş">Paylaş</button>
                <button type="button" data-topic-del="${tIdx}" class="text-[10px] font-semibold px-1.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200" title="Bu mövzunu sil">Sil</button>
              </div>
            </div>
            <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full" style="width:${Math.max(4, t.pct)}%; background:${t.color}"></div>
            </div>
            <div class="flex flex-wrap gap-1">${kwHtml}</div>
            <div id="topicKwDetail-${tIdx}" class="hidden p-2 rounded-lg bg-indigo-50/80 border border-indigo-200 space-y-1"></div>
            <div class="space-y-1.5 max-h-60 overflow-y-auto scroll-thin flex-1">${sentHtml}</div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('[data-topic-card]').forEach(card => {
        card.addEventListener('click', async (e) => {
          if (e.target.closest('button')) return;
          const sel = window.getSelection()?.toString().trim() || '';
          if (sel.length >= 2) return;
          const tid = card.dataset.topicCard;
          const tIdx = parseInt(card.dataset.topicTidx, 10);
          const sIdx = parseInt(card.dataset.topicSidx, 10);
          const sObj = lastAutoTopics[tIdx]?.sentences[sIdx];
          if (!sObj) return;
          const pair = document.getElementById('translateLangPair')?.value || 'de|az';
          const wRow = document.getElementById(`topicWordRow-${tid}`);
          const wOrig = document.getElementById(`topicWordOrig-${tid}`);
          const wTrans = document.getElementById(`topicWordTrans-${tid}`);
          const sTrans = document.getElementById(`topicSentTrans-${tid}`);
          const clickedWordEl = e.target.closest('.tap-word');
          const clickedWord = clickedWordEl ? clickedWordEl.dataset.tapWord : '';

          card.querySelectorAll('.active-word').forEach(w => w.classList.remove('active-word'));
          if (clickedWordEl) clickedWordEl.classList.add('active-word');

          if (clickedWord) {
            wRow.classList.remove('hidden');
            wOrig.textContent = clickedWord;
            formatWordCountBadge(document.getElementById(`topicWordCount-${tid}`), clickedWord);
            wTrans.textContent = '...';
            card.dataset.lastTopicWord = clickedWord;
            if (document.getElementById('autoSpeakToggle')?.checked) {
              speakText(clickedWord, pair);
            }
            fetchTranslation(clickedWord, pair).then(tr => {
              wTrans.textContent = tr || 'tapılmadı';
            }).catch(() => { wTrans.textContent = 'xəta'; });

          } else {
            if (document.getElementById('autoSpeakToggle')?.checked) {
              speakText(sObj.text, pair);
            }
          }

          if (sTrans.classList.contains('hidden') || !sTrans.textContent.trim()) {
            sTrans.classList.remove('hidden');
            sTrans.textContent = 'Tərcümə edilir...';
            try {
              const tr = await fetchTranslation(sObj.text, pair);
              sTrans.textContent = tr || 'Tərcümə tapılmadı.';
            } catch (err) {
              sTrans.textContent = 'Tərcümə xidmətinə qoşulmaq olmadı.';
            }
          }
        });
      });

      container.querySelectorAll('[data-topic-kw-pill]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tIdx = parseInt(btn.dataset.topicKwPill, 10);
          const word = btn.dataset.topicKwWord;
          const t = lastAutoTopics[tIdx];
          const detailBox = document.getElementById(`topicKwDetail-${tIdx}`);
          if (!t || !detailBox) return;
          const matchedCount = t.sentences.filter(x => x.text.toLowerCase().includes(word.toLowerCase())).length;
          const totalOcc = findWordOccurrences(word, 1).total;
          const freqVal = t.kwFreq?.[word] || matchedCount;
          const pct = t.topicTotalWords > 0 ? (freqVal / t.topicTotalWords * 100).toFixed(1) : '0.0';
          detailBox.classList.remove('hidden');
          detailBox.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-indigo-900">"${escapeHtml(word)}" — mövzuda ${freqVal}× (${pct}%), cəmi ${totalOcc} cümlədə</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-tkw-speak="${escapeHtml(word)}" class="text-[10px] font-semibold text-indigo-700 hover:underline">🔊</button>
                <button type="button" data-tkw-close="${tIdx}" class="text-[10px] font-semibold text-slate-500 hover:text-slate-800">✕</button>
              </div>
            </div>
          `;
          detailBox.querySelector('[data-tkw-close]')?.addEventListener('click', () => detailBox.classList.add('hidden'));
          detailBox.querySelector('[data-tkw-speak]')?.addEventListener('click', () => {
            speakText(word, document.getElementById('translateLangPair')?.value || 'de|az');
          });
        });
      });

      container.querySelectorAll('[data-topic-word-save]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tid = btn.dataset.topicWordSave;
          const card = container.querySelector(`[data-topic-card="${tid}"]`);
          const w = card?.dataset.lastTopicWord || '';
          const tr = document.getElementById(`topicWordTrans-${tid}`)?.textContent || '';
          const cleanTr = tr && tr !== '...' && tr !== 'tapılmadı' && tr !== 'xəta' ? tr : '';
          const tIdx = parseInt(card?.dataset.topicTidx || '0', 10);
          const sIdx = parseInt(card?.dataset.topicSidx || '0', 10);
          addWordToVocab(w, cleanTr, lastAutoTopics[tIdx]?.sentences[sIdx]?.text || '');
        });
      });
      container.querySelectorAll('[data-topic-word-speak]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tid = btn.dataset.topicWordSpeak;
          const card = container.querySelector(`[data-topic-card="${tid}"]`);
          speakText(card?.dataset.lastTopicWord || '', document.getElementById('translateLangPair')?.value || 'de|az');
        });
      });
      container.querySelectorAll('[data-topic-word-yt]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tid = btn.dataset.topicWordYt;
          const card = container.querySelector(`[data-topic-card="${tid}"]`);
          openInYouTube(card?.dataset.lastTopicWord || '', document.getElementById('translateLangPair')?.value || 'de|az');
        });
      });
      container.querySelectorAll('[data-topic-apply]').forEach(btn => {
        btn.addEventListener('click', () => {
          const t = lastAutoTopics[parseInt(btn.dataset.topicApply, 10)];
          applyTopicAsCode(t);
        });
      });
      container.querySelectorAll('[data-topic-card-share]').forEach(btn => {
        btn.addEventListener('click', () => {
          const t = lastAutoTopics[parseInt(btn.dataset.topicCardShare, 10)];
          if (!t) return;
          const txt = `${t.name} (${t.sentences.length} cümlə)\n` + t.sentences.map(x => `- ${x.text}`).join('\n');
          shareSingleText(txt);
        });
      });
      container.querySelectorAll('[data-topic-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          lastAutoTopics.splice(parseInt(btn.dataset.topicDel, 10), 1);
          renderAutoTopics();
          showToast('Mövzu qrupu silindi');
        });
      });
      container.querySelectorAll('[data-topic-speak]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const [tIdx, sIdx] = btn.dataset.topicSpeak.split('-').map(Number);
          const sObj = lastAutoTopics[tIdx]?.sentences[sIdx];
          if (sObj) speakText(sObj.text, document.getElementById('translateLangPair')?.value || 'de|az');
        });
      });
      container.querySelectorAll('[data-topic-share]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tid = btn.dataset.topicShare;
          const [tIdx, sIdx] = tid.split('-').map(Number);
          const sObj = lastAutoTopics[tIdx]?.sentences[sIdx];
          if (!sObj) return;
          const trEl = document.getElementById(`topicSentTrans-${tid}`);
          const tr = trEl && !trEl.classList.contains('hidden') && !trEl.textContent.startsWith('Tərcümə') ? trEl.textContent.trim() : '';
          shareSingleText(tr ? `${sObj.text} — ${tr}` : sObj.text);
        });
      });
      container.querySelectorAll('[data-topic-sent-del]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const [tIdx, sIdx] = btn.dataset.topicSentDel.split('-').map(Number);
          const topic = lastAutoTopics[tIdx];
          if (!topic) return;
          topic.sentences.splice(sIdx, 1);
          if (!topic.sentences.length) {
            lastAutoTopics.splice(tIdx, 1);
          }
          renderAutoTopics();
          showToast('Cümlə mövzudan silindi');
        });
      });
    }

    function runAutoTopicUI(scope) {
      const targetScope = scope || document.getElementById('autoTopicScope')?.value || 'all';
      lastAutoTopics = analyzeTopics(targetScope);
      renderAutoTopics();
      if (lastAutoTopics.length) {
        showToast(`${lastAutoTopics.length} mövzu aşkar edildi!`);
      }
    }

    document.getElementById('runAutoTopicBtn').addEventListener('click', () => runAutoTopicUI());
    document.getElementById('quickAutoTopicBtn').addEventListener('click', () => {
      switchTab('analysis');
      setTimeout(() => {
        runAutoTopicUI('active');
        document.getElementById('autoTopicResults').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    });
    document.getElementById('applyAllTopicsAsCodesBtn').addEventListener('click', () => {
      lastAutoTopics.forEach(t => applyTopicAsCode(t));
      showToast('Bütün mövzular kod kimi əlavə edildi!');
    });
    document.getElementById('shareAutoTopicsBtn').addEventListener('click', () => {
      if (!lastAutoTopics.length) return;
      const report = lastAutoTopics.map(t =>
        `## ${t.name} (${t.count} cümlə, ${t.pct}%)\n` +
        t.sentences.map(x => `- ${x.text}`).join('\n')
      ).join('\n\n');
      shareSingleText(report);
    });

    let splitCategory = 'high'; // 'high' | 'low'
    let splitKind = 'all';      // 'all' | 'word' | 'sentence'
    const splitHiddenSet = new Set();
    const splitDeletedSet = new Set();

    const SPLIT_EXCLUDE_KEY = 'qda_split_excluded_v1';
    let splitExcludedSet = new Set();
    let splitExcludeDigits = false;
    try {
      const savedEx = JSON.parse(localStorage.getItem(SPLIT_EXCLUDE_KEY) || '{}');
      if (Array.isArray(savedEx.words)) splitExcludedSet = new Set(savedEx.words.map(w => String(w).toLowerCase()));
      if (typeof savedEx.digits === 'boolean') splitExcludeDigits = savedEx.digits;
    } catch (e) {}

    function saveSplitExcluded() {
      try {
        localStorage.setItem(SPLIT_EXCLUDE_KEY, JSON.stringify({
          words: [...splitExcludedSet],
          digits: splitExcludeDigits
        }));
      } catch (e) {}
    }

    function renderSplitExcludeChips() {
      const wrap = document.getElementById('splitExcludeChips');
      const clearBtn = document.getElementById('splitExcludeClearBtn');
      const digCb = document.getElementById('splitExcludeDigitsToggle');
      if (digCb) digCb.checked = splitExcludeDigits;
      if (!wrap) return;
      const items = [...splitExcludedSet];
      if (clearBtn) clearBtn.classList.toggle('hidden', items.length === 0);
      wrap.innerHTML = items.map(w => `
        <button type="button" data-unexclude="${escapeHtml(w)}" class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 transition" title="Geri qaytar">
          ${escapeHtml(w)} <span>×</span>
        </button>
      `).join('');
      wrap.querySelectorAll('[data-unexclude]').forEach(btn => {
        btn.addEventListener('click', () => {
          splitExcludedSet.delete(btn.dataset.unexclude);
          saveSplitExcluded();
          renderSplitExcludeChips();
          renderSplitStudy();
        });
      });
    }

    function computeSplitStudyData() {
      const mode = document.getElementById('splitThreshold')?.value || '2';
      const docs = getScopedDocsForFreq();
      const wordData = getFullWordFrequencies().list;

      // Sentence frequency across scoped docs
      const sentFreqMap = new Map();
      docs.forEach(d => {
        (d.pages || []).forEach(p => {
          splitIntoSentences(p.text).forEach(sent => {
            const clean = sent.trim();
            if (clean.length < 5) return;
            const key = clean.toLowerCase();
            if (!sentFreqMap.has(key)) {
              sentFreqMap.set(key, { text: clean, count: 0, docName: d.name, page: p.page });
            }
            sentFreqMap.get(key).count++;
          });
        });
      });

      const threshold = mode === '5'
        ? 6
        : mode === 'auto'
          ? Math.max(2, Math.ceil((wordData[0]?.count || 2) / 2))
          : 2;

      const makeWordKey = (w) => `w::${w.toLowerCase()}`;
      const makeSentKey = (t) => `s::${t.toLowerCase()}`;

      const highItems = [];
      const lowItems = [];

      wordData.forEach(item => {
        const wLow = item.word.toLowerCase();
        if (splitExcludedSet.has(wLow)) return;
        if (splitExcludeDigits && /\d/.test(wLow)) return;
        const key = makeWordKey(item.word);
        if (splitDeletedSet.has(key)) return;
        const entry = {
          key,
          kind: 'word',
          text: item.word,
          count: item.count,
          meta: `${item.pct.toFixed(1)}%`
        };
        if (item.count >= threshold) highItems.push(entry);
        else lowItems.push(entry);
      });

      // Score sentences by max repeated content-word count when sentence count itself is 1
      sentFreqMap.forEach(sObj => {
        const key = makeSentKey(sObj.text);
        if (splitDeletedSet.has(key)) return;
        const cleanToks = sObj.text.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ').split(/\s+/).filter(w => w.length >= 3 && !STOPWORDS.has(w));
        let repeatedScore = sObj.count;
        if (repeatedScore === 1 && cleanToks.length) {
          let sumFreq = 0;
          cleanToks.forEach(tok => {
            const hit = wordData.find(x => x.word === tok);
            if (hit) sumFreq += hit.count;
          });
          const avgFreq = sumFreq / cleanToks.length;
          repeatedScore = avgFreq >= threshold ? Math.round(avgFreq) : 1;
        }
        const entry = {
          key,
          kind: 'sentence',
          text: sObj.text,
          count: sObj.count,
          score: repeatedScore,
          meta: `${sObj.docName} • s. ${sObj.page}`
        };
        if (repeatedScore >= threshold) highItems.push(entry);
        else lowItems.push(entry);
      });

      highItems.sort((a, b) => (b.count - a.count) || (b.score || 0) - (a.score || 0) || a.text.localeCompare(b.text));
      lowItems.sort((a, b) => (a.count - b.count) || a.text.localeCompare(b.text));

      return { highItems, lowItems };
    }

    function renderSplitStudy() {
      const container = document.getElementById('splitStudyList');
      if (!container) return;

      const { highItems, lowItems } = computeSplitStudyData();
      const visibleHigh = highItems.filter(x => !splitHiddenSet.has(x.key));
      const visibleLow = lowItems.filter(x => !splitHiddenSet.has(x.key));

      document.getElementById('splitHighCount').textContent = visibleHigh.length;
      document.getElementById('splitLowCount').textContent = visibleLow.length;

      const hiddenBtn = document.getElementById('splitRestoreHiddenBtn');
      const hiddenCountEl = document.getElementById('splitHiddenCount');
      if (hiddenBtn && hiddenCountEl) {
        hiddenCountEl.textContent = splitHiddenSet.size;
        hiddenBtn.classList.toggle('hidden', splitHiddenSet.size === 0);
      }

      const highBtn = document.getElementById('splitTabHigh');
      const lowBtn = document.getElementById('splitTabLow');
      if (splitCategory === 'high') {
        highBtn.className = 'py-2.5 px-3 rounded-xl border-2 border-indigo-600 bg-indigo-50 text-indigo-900 text-xs font-bold transition flex items-center justify-center gap-1.5';
        lowBtn.className = 'py-2.5 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-600 text-xs font-bold transition flex items-center justify-center gap-1.5 hover:border-emerald-300';
      } else {
        lowBtn.className = 'py-2.5 px-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-900 text-xs font-bold transition flex items-center justify-center gap-1.5';
        highBtn.className = 'py-2.5 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-600 text-xs font-bold transition flex items-center justify-center gap-1.5 hover:border-indigo-300';
      }

      const activePool = (splitCategory === 'high' ? visibleHigh : visibleLow)
        .filter(x => splitKind === 'all' || x.kind === splitKind)
        .slice(0, 60);

      if (!activePool.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 md:col-span-2 text-center py-6">Bu kateqoriya və filtr üzrə söz/cümlə tapılmadı.</p>';
        return;
      }

      const pair = document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
      container.innerHTML = activePool.map((item, idx) => {
        const badgeClass = splitCategory === 'high'
          ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
          : 'bg-emerald-100 text-emerald-800 border-emerald-200';
        const cacheKey = `${pair}::${item.text.trim().slice(0, 450)}`;
        const cachedTr = translationCache.get(cacheKey) || '';
        return `
          <div class="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition flex flex-col gap-1.5" data-split-key="${escapeHtml(item.key)}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${badgeClass}">${item.count}×</span>
                  <span class="text-[10px] font-semibold text-slate-400">${item.kind === 'word' ? 'Söz' : 'Cümlə'} • ${escapeHtml(item.meta)}</span>
                </div>
                <p class="text-xs font-semibold text-slate-900 leading-relaxed break-words ${item.kind === 'word' ? 'cursor-pointer hover:text-indigo-700 hover:underline' : ''}" ${item.kind === 'word' ? `data-split-sents="${idx}" title="Keçdiyi cümlələri göstər"` : ''}>${escapeHtml(item.text)}</p>
              </div>
            </div>
            <p id="splitTr-${idx}" class="text-[11px] font-medium text-emerald-900 bg-emerald-50 border border-emerald-100 rounded px-2 py-1 ${cachedTr ? '' : 'hidden'}">${escapeHtml(cachedTr)}</p>
            <div id="splitOccBox-${idx}" class="hidden rounded-lg bg-indigo-50/70 border border-indigo-200 p-2 space-y-1.5"></div>
            <div class="flex flex-wrap items-center gap-1 pt-0.5">
              ${item.kind === 'word' ? `<button type="button" data-split-sents="${idx}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white">Cümlələr</button>` : ''}
              <button type="button" data-split-tr="${idx}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200">Tərcümə</button>
              <button type="button" data-split-speak="${idx}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200">🔊 Səs</button>
              <button type="button" data-split-save="${idx}" class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200" title="Söz Dəftərinə əlavə et">★</button>
              <button type="button" data-split-share="${idx}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200">Paylaş</button>
              <button type="button" data-split-hide="${escapeHtml(item.key)}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-500 border border-slate-200">Gizlət</button>
              <button type="button" data-split-del="${escapeHtml(item.key)}" class="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200">Sil</button>
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('[data-split-sents]').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = parseInt(el.dataset.splitSents, 10);
          const item = activePool[i];
          const box = document.getElementById(`splitOccBox-${i}`);
          if (!item || !box || item.kind !== 'word') return;
          if (!box.classList.contains('hidden') && box.innerHTML.trim()) {
            box.classList.add('hidden');
            return;
          }
          const w = item.text;
          const safeQ = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const rxHi = new RegExp(`(${safeQ})`, 'gi');
          const { matches: shown, total: totalSents } = findSentencesFast(w, getScopedDocsForFreq(), 15);
          const matches = { length: totalSents };
          const totalHits = countWordInAllDocs(w) || item.count;
          box.classList.remove('hidden');
          box.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold text-indigo-900">"${escapeHtml(w)}" — ${totalHits}× • ${totalSents} cümlədə</span>
              <button type="button" data-split-occ-close="${i}" class="text-[10px] font-semibold text-slate-500 hover:text-slate-800">✕</button>
            </div>
            <div class="space-y-1 max-h-44 overflow-y-auto scroll-thin">
              ${shown.length ? shown.map((m, si) => `
                <div class="p-1.5 rounded bg-white border border-indigo-100 text-[11px] text-slate-800 space-y-1">
                  <p class="leading-snug">${escapeHtml(m.text).replace(rxHi, '<span class="search-hit">$1</span>')}</p>
                  <div class="flex items-center justify-between text-[9px] text-slate-400">
                    <span class="truncate">${escapeHtml(m.docName)} • s. ${m.page}</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-sp-occ-sp="${si}" class="text-indigo-700 font-semibold">🔊</button>
                      <button type="button" data-sp-occ-tr="${si}" class="text-emerald-700 font-semibold">Tərcümə</button>
                    </div>
                  </div>
                  <p id="spOccTr-${i}-${si}" class="hidden text-[10px] text-emerald-900 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5"></p>
                </div>
              `).join('') : '<p class="text-[10px] text-slate-400">Uyğun cümlə tapılmadı.</p>'}
              ${matches.length > 15 ? `<p class="text-[9px] text-center text-slate-500">İlk 15 cümlə göstərilir (cəmi ${matches.length}).</p>` : ''}
            </div>
          `;
          box.querySelector('[data-split-occ-close]')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            box.classList.add('hidden');
          });
          box.querySelectorAll('[data-sp-occ-sp]').forEach(sp => {
            sp.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const m = shown[parseInt(sp.dataset.spOccSp, 10)];
              if (m) speakText(m.text, pair);
            });
          });
          box.querySelectorAll('[data-sp-occ-tr]').forEach(tb => {
            tb.addEventListener('click', async (ev) => {
              ev.stopPropagation();
              const si = parseInt(tb.dataset.spOccTr, 10);
              const m = shown[si];
              const out = document.getElementById(`spOccTr-${i}-${si}`);
              if (!m || !out) return;
              out.classList.remove('hidden');
              out.textContent = 'Tərcümə edilir...';
              const res = await fetchTranslation(m.text, pair);
              out.textContent = res || 'Tərcümə tapılmadı.';
            });
          });
        });
      });

      container.querySelectorAll('[data-split-tr]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const i = parseInt(btn.dataset.splitTr, 10);
          const item = activePool[i];
          const out = document.getElementById(`splitTr-${i}`);
          if (!item || !out) return;
          if (!out.classList.contains('hidden') && out.textContent.trim() && !out.textContent.startsWith('Tərcümə edilir')) {
            out.classList.add('hidden');
            return;
          }
          out.classList.remove('hidden');
          out.textContent = 'Tərcümə edilir...';
          const tr = await fetchTranslation(item.text, pair);
          out.textContent = tr || 'Tərcümə tapılmadı.';
        });
      });

      container.querySelectorAll('[data-split-speak]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = activePool[parseInt(btn.dataset.splitSpeak, 10)];
          if (item) speakText(item.text, pair);
        });
      });

      container.querySelectorAll('[data-split-save]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.dataset.splitSave, 10);
          const item = activePool[i];
          if (!item) return;
          const trEl = document.getElementById(`splitTr-${i}`);
          const tr = trEl && !trEl.classList.contains('hidden') && !trEl.textContent.startsWith('Tərcümə') ? trEl.textContent.trim() : '';
          addWordToVocab(item.text, tr, item.kind === 'sentence' ? item.text : '');
        });
      });

      container.querySelectorAll('[data-split-share]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.dataset.splitShare, 10);
          const item = activePool[i];
          if (!item) return;
          const trEl = document.getElementById(`splitTr-${i}`);
          const tr = trEl && !trEl.classList.contains('hidden') && !trEl.textContent.startsWith('Tərcümə') ? trEl.textContent.trim() : '';
          shareSingleText(tr ? `${item.text} — ${tr}` : item.text);
        });
      });

      container.querySelectorAll('[data-split-hide]').forEach(btn => {
        btn.addEventListener('click', () => {
          splitHiddenSet.add(btn.dataset.splitHide);
          renderSplitStudy();
          showToast('Element gizlədildi');
        });
      });

      container.querySelectorAll('[data-split-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          splitDeletedSet.add(btn.dataset.splitDel);
          renderSplitStudy();
          showToast('Element siyahıdan silindi');
        });
      });
    }

    document.getElementById('splitTabHigh').addEventListener('click', () => {
      splitCategory = 'high';
      __freqSortDir = 'desc';
      renderSplitStudy();
      renderWordFreqTable();
    });
    document.getElementById('splitTabLow').addEventListener('click', () => {
      splitCategory = 'low';
      __freqSortDir = 'asc';
      renderSplitStudy();
      renderWordFreqTable();
    });
    document.getElementById('splitThreshold').addEventListener('change', renderSplitStudy);
    function addExcludedFromInput() {
      const inp = document.getElementById('splitExcludeInput');
      if (!inp) return;
      const tokens = inp.value.split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
      if (!tokens.length) return;
      tokens.forEach(t => splitExcludedSet.add(t));
      inp.value = '';
      saveSplitExcluded();
      renderSplitExcludeChips();
      renderSplitStudy();
      renderWordFreqTable();
      showToast(`${tokens.length} söz/rəqəm hesablamadan çıxarıldı`);
    }
    document.getElementById('splitExcludeAddBtn')?.addEventListener('click', addExcludedFromInput);
    document.getElementById('splitExcludeInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addExcludedFromInput(); }
    });
    document.getElementById('splitExcludeDigitsToggle')?.addEventListener('change', (e) => {
      splitExcludeDigits = e.target.checked;
      saveSplitExcluded();
      renderSplitStudy();
    });
    document.getElementById('splitExcludeClearBtn')?.addEventListener('click', () => {
      splitExcludedSet.clear();
      saveSplitExcluded();
      renderSplitExcludeChips();
      renderSplitStudy();
      renderWordFreqTable();
      showToast('Çıxarılan sözlər geri qaytarıldı');
    });
    renderSplitExcludeChips();

    document.getElementById('splitRestoreHiddenBtn').addEventListener('click', () => {
      splitHiddenSet.clear();
      renderSplitStudy();
      showToast('Gizlədilən elementlər geri qaytarıldı');
    });
    document.querySelectorAll('.split-kind-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        splitKind = btn.dataset.splitKind;
        document.querySelectorAll('.split-kind-btn').forEach(b => {
          const act = b.dataset.splitKind === splitKind;
          b.className = act
            ? 'split-kind-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 text-white'
            : 'split-kind-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200';
        });
        renderSplitStudy();
      });
    });
    document.getElementById('splitShareAllBtn').addEventListener('click', () => {
      const { highItems, lowItems } = computeSplitStudyData();
      const pool = (splitCategory === 'high' ? highItems : lowItems)
        .filter(x => !splitHiddenSet.has(x.key) && (splitKind === 'all' || x.kind === splitKind))
        .slice(0, 60);
      if (!pool.length) { showToast('Paylaşmaq üçün element yoxdur'); return; }
      const title = splitCategory === 'high' ? 'Ən çox təkrarlananlar' : 'Ən az təkrarlananlar';
      shareSingleText(`${title}:\n` + pool.map(x => `- ${x.text} (${x.count}×)`).join('\n'));
    });

    const toggleFsBtn = document.getElementById('toggleFullscreenReaderBtn');
    const docReaderCard = document.getElementById('docReaderCard');
    if (toggleFsBtn && docReaderCard) {
      toggleFsBtn.addEventListener('click', () => {
        const isFs = docReaderCard.classList.toggle('reader-fullscreen-card');
        document.body.classList.toggle('reader-fullscreen', isFs);
        toggleFsBtn.innerHTML = isFs
          ? '<i data-lucide="minimize-2" class="w-3 h-3 text-brand-600"></i> Kiçilt'
          : '<i data-lucide="maximize-2" class="w-3 h-3 text-brand-600"></i> Tam ekran';
        if (window.lucide) lucide.createIcons();
      });
    }

    // Event bindings
    document.querySelectorAll('.tab-btn, .tab-btn-mobile').forEach(btn => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.getElementById('fileInput').addEventListener('change', (e) => {
      handleFiles(e.target.files);
      e.target.value = '';
    });

    document.getElementById('importJsonInput').addEventListener('change', (e) => {
      importJSON(e.target.files?.[0]);
      e.target.value = '';
    });

    const dropZone = document.getElementById('dropZone');
    dropZone.addEventListener('click', () => document.getElementById('fileInput').click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drop-active'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drop-active'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drop-active');
      handleFiles(e.dataTransfer.files);
    });

    document.getElementById('addCodeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newCodeName');
      const color = document.getElementById('newCodeColor').value;
      const name = input.value.trim();
      if (!name) return;
      const parentId = document.getElementById('newCodeParent')?.value || null;
      state.codes.push({ id: uid('c'), name, color, description: '', parentId });
      input.value = '';
      saveState();
      renderAll();
      showToast(`"${name}" kodu yaradıldı`);
    });

    document.getElementById('autoCodeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const kw = document.getElementById('autoCodeKeyword').value;
      const codeId = document.getElementById('autoCodeTarget').value;
      const scope = document.getElementById('autoCodeScope').value;
      runAutoCode(kw, codeId, scope);
      document.getElementById('autoCodeKeyword').value = '';
    });

    document.getElementById('tapTranslateToggle').addEventListener('change', () => renderDocViewer());
    document.getElementById('toggleDocMemoBtn').addEventListener('click', () => {
      document.getElementById('docMemoPanel').classList.toggle('hidden');
    });

    document.getElementById('docMemoTextarea').addEventListener('input', (e) => {
      const doc = state.docs.find(d => d.id === state.activeDocId);
      if (!doc) return;
      doc.memo = e.target.value;
      saveState();
      renderDocList();
    });

    document.getElementById('closeMemoModal').addEventListener('click', closeMemoModal);
    document.getElementById('cancelMemoModal').addEventListener('click', closeMemoModal);
    document.getElementById('saveMemoModal').addEventListener('click', () => {
      if (!editingMemoSegId) return;
      const seg = state.segments.find(s => s.id === editingMemoSegId);
      if (seg) {
        seg.memo = document.getElementById('memoModalText').value.trim();
        saveState();
        renderAll();
        showToast('Memo saxlanıldı');
      }
      closeMemoModal();
    });

    let __docSearchTimer = null;
    document.getElementById('docSearchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      clearTimeout(__docSearchTimer);
      __docSearchTimer = setTimeout(renderDocViewer, 150);
    });

    document.getElementById('segmentFilter').addEventListener('change', (e) => {
      state.segmentFilter = e.target.value;
      renderSegments();
    });

    document.getElementById('graphMode').addEventListener('change', (e) => {
      state.graphMode = e.target.value;
      renderGraph();
    });

    document.getElementById('resetGraphFocusBtn').addEventListener('click', () => {
      d3.select('#graphSvg').selectAll('.graph-dimmed').classed('graph-dimmed', false);
    });

    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
    document.getElementById('exportJsonBtn').addEventListener('click', exportJSON);
    document.getElementById('openShareModalBtn').addEventListener('click', () => openShareModal());

    document.getElementById('deleteActiveDocBtn').addEventListener('click', () => {
      if (!state.activeDocId) {
        showToast('Aktiv sənəd yoxdur');
        return;
      }
      deleteDocumentCompletely(state.activeDocId);
    });

    document.getElementById('shareActiveDocBtn').addEventListener('click', () => openShareModal('activeDoc'));
    document.getElementById('shareSegmentsBtn').addEventListener('click', () => openShareModal('segments'));
    document.getElementById('shareWordFreqBtn').addEventListener('click', () => openShareModal('wordFreq'));
    document.getElementById('kwicShareAllBtn').addEventListener('click', () => openShareModal('kwic'));
    document.getElementById('shareSelectionBtn').addEventListener('click', () => {
      const selText = window.getSelection()?.toString().trim() || lastSelectedText;
      if (!selText) { showToast('Paylaşmaq üçün mətn seçin'); return; }
      const tr = document.getElementById('inlineTranslateText')?.textContent || '';
      const cleanTr = tr && !tr.startsWith('Tərcümə edilir') && !tr.startsWith('Tərcümə tapılmadı') ? tr : '';
      shareSingleText(cleanTr ? `${selText} — ${cleanTr}` : selText);
    });
    document.getElementById('globalFloatShareBtn').addEventListener('click', () => {
      if (!lastGlobalSelectedText) return;
      const tr = document.getElementById('globalFloatResult')?.textContent || '';
      const cleanTr = tr && !tr.startsWith('Tərcümə edilir') && !tr.startsWith('Tərcümə tapılmadı') ? tr : '';
      shareSingleText(cleanTr ? `${lastGlobalSelectedText} — ${cleanTr}` : lastGlobalSelectedText);
    });
    document.getElementById('closeShareModal').addEventListener('click', closeShareModal);
    document.getElementById('shareSource').addEventListener('change', updateSharePreview);
    document.getElementById('shareFormat').addEventListener('change', updateSharePreview);
    document.getElementById('shareIncludeTrans').addEventListener('change', updateSharePreview);

    document.getElementById('shareAutoFillTransBtn').addEventListener('click', async () => {
      const items = getShareItems().slice(0, 20);
      const pair = document.getElementById('translateLangPair')?.value || 'de|az';
      const missing = items.filter(it => !it.trans);
      if (!missing.length) {
        showToast('Bütün tərcümələr artıq hazırdır');
        return;
      }
      showToast(`${missing.length} sətir tərcümə edilir...`);
      for (const it of missing) {
        const tr = await fetchTranslation(it.orig, pair);
        if (tr) {
          const seg = state.segments.find(s => s.text === it.orig);
          if (seg) seg.translation = tr;
        }
      }
      saveState();
      updateSharePreview();
      showToast('Tərcümələr əlavə olundu!');
    });

    document.getElementById('shareCopyBtn').addEventListener('click', () => {
      const val = buildShareOutput();
      if (!val) { showToast('Kopyalamaq üçün məlumat yoxdur'); return; }
      copyToClipboard(val, 'Paylaşma mətni kopyalandı!');
    });

    document.getElementById('shareNativeBtn').addEventListener('click', () => {
      const val = buildShareOutput();
      if (!val) { showToast('Paylaşmaq üçün məlumat yoxdur'); return; }
      shareSingleText(val);
    });

    document.getElementById('shareDownloadBtn').addEventListener('click', () => {
      const fmt = document.getElementById('shareFormat')?.value || 'shortcuts';
      const val = buildShareOutput();
      if (!val) { showToast('Endirmək üçün məlumat yoxdur'); return; }
      const mime = fmt === 'csv' ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;';
      const name = fmt === 'anki' ? 'qda_anki_kartlar.txt' : fmt === 'csv' ? 'qda_cedvel.csv' : 'qda_shortcuts_metn.txt';
      downloadBlob(val, name, mime);
      showToast(`${name} endirildi`);
    });

    document.getElementById('wordNetSearch').addEventListener('input', renderWordNetTable);
    document.getElementById('exportWordNetCsvBtn').addEventListener('click', exportWordNetCSV);
    document.getElementById('exportWordFreqBtn').addEventListener('click', exportWordFreqCSV);
    document.getElementById('freqScope').addEventListener('change', () => {
      renderWordFreqTable();
      renderNgrams();
      renderKWIC(document.getElementById('kwicInput').value);
    });
    document.getElementById('freqSearch').addEventListener('input', renderWordFreqTable);
    document.getElementById('analysisLangFilter').addEventListener('change', () => {
      const label = getAnalysisLangLabel();
      showToast(label ? `İkidilli filtr aktivdir: yalnız ${label} sözlər` : 'Bütün dillər analiz olunur');
      if (state.activeTab === 'graph') renderGraph();
      if (state.activeTab === 'analysis') renderAnalysis();
      if (state.activeTab === 'study') buildFlashDeck();
      if (lastAutoTopics.length) runAutoTopicUI();
    });

    document.getElementById('freqCountFilter').addEventListener('change', () => {
      renderWordFreqTable();
      renderNgrams();
      const topWords = getFullWordFrequencies().list
        .filter(item => matchesFreqFilter(item.count))
        .slice(0, 12)
        .map(item => [item.word, item.count]);
      if (freqChartInstance) {
        freqChartInstance.data.labels = topWords.map(w => w[0]);
        freqChartInstance.data.datasets[0].data = topWords.map(w => w[1]);
        freqChartInstance.update();
      }
    });
    document.getElementById('freqIncludeStopwords').addEventListener('change', () => {
      renderWordFreqTable();
      renderNgrams();
    });
    document.getElementById('ngramSize').addEventListener('change', () => renderNgrams());
    document.getElementById('kwicRunBtn').addEventListener('click', () => renderKWIC(document.getElementById('kwicInput').value));
    document.getElementById('kwicInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); renderKWIC(e.target.value); }
    });

    document.getElementById('clearAllBtn').addEventListener('click', () => {
      pushUndo('Bütün sənədlər təmizləndi');
      state.docs = [];
      state.segments = [];
      state.activeDocId = null;
      saveState();
      renderAll();
      showToast('Bütün sənədlər təmizləndi');
    });

    document.getElementById('restoreSampleBtn').addEventListener('click', () => {
      const sample = createSampleState();
      state.docs = sample.docs;
      state.codes = sample.codes;
      state.segments = sample.segments;
      state.activeDocId = sample.activeDocId;
      state.segmentFilter = 'all';
      saveState();
      renderAll();
      showToast('Nümunə layihə yükləndi');
    });

    document.getElementById('docViewer').addEventListener('mouseup', updateSelectionBar);
    document.getElementById('docViewer').addEventListener('touchend', () => setTimeout(updateSelectionBar, 80));

    document.getElementById('translateLangPair').addEventListener('change', () => {
      if (lastSelectedText && document.getElementById('autoTranslateToggle')?.checked) {
        runInlineAutoTranslate(lastSelectedText);
      }
    });

    document.getElementById('autoTranslateToggle').addEventListener('change', (e) => {
      if (e.target.checked && lastSelectedText) {
        runInlineAutoTranslate(lastSelectedText);
      } else {
        document.getElementById('inlineTranslateBox').classList.add('hidden');
      }
    });

    document.getElementById('copyInlineTranslateBtn').addEventListener('click', () => {
      const val = document.getElementById('inlineTranslateText').textContent;
      if (val) copyToClipboard(val, 'Tərcümə kopyalandı');
    });



    document.addEventListener('mouseup', handleGlobalTextSelection);
    document.addEventListener('touchend', () => setTimeout(handleGlobalTextSelection, 120));

    document.getElementById('globalFloatLang').addEventListener('change', (e) => {
      document.getElementById('translateLangPair').value = e.target.value;
      document.getElementById('kwicLangPair').value = e.target.value;
      if (lastGlobalSelectedText) showGlobalFloat(lastGlobalSelectedText, e.target.value);
    });
    document.getElementById('globalFloatSpeakBtn').addEventListener('click', () => {
      speakText(lastGlobalSelectedText, document.getElementById('globalFloatLang').value);
    });
    document.getElementById('globalFloatCopyBtn').addEventListener('click', () => {
      const val = document.getElementById('globalFloatResult').textContent;
      if (val) copyToClipboard(val, 'Tərcümə kopyalandı');
    });
    document.getElementById('globalFloatCloseBtn').addEventListener('click', () => {
      document.getElementById('globalFloatBar').classList.add('hidden');
    });

    document.getElementById('globalFloatYtBtn').addEventListener('click', () => {
      openInYouTube(lastGlobalSelectedText, document.getElementById('globalFloatLang').value);
    });
    document.getElementById('ytSelectionBtn').addEventListener('click', () => {
      const selText = window.getSelection()?.toString().trim() || lastSelectedText;
      openInYouTube(selText, document.getElementById('translateLangPair').value);
    });
    document.getElementById('kwicYtBtn').addEventListener('click', () => {
      const w = document.getElementById('kwicInput').value.trim();
      openInYouTube(w, document.getElementById('kwicLangPair').value);
    });

    document.getElementById('speakSelectionBtn').addEventListener('click', () => {
      const selText = window.getSelection()?.toString().trim() || lastSelectedText;
      speakText(selText, document.getElementById('translateLangPair').value);
    });
    document.getElementById('kwicSpeakBtn').addEventListener('click', () => {
      const w = document.getElementById('kwicInput').value.trim();
      speakText(w, document.getElementById('kwicLangPair').value);
    });
    document.getElementById('speakTranslateBtn').addEventListener('click', () => {
      const src = document.getElementById('translateSourceText').textContent;
      speakText(src, document.getElementById('translateModalLang').value);
    });

    document.getElementById('translateSelectionBtn').addEventListener('click', () => {
      const selText = window.getSelection()?.toString().trim() || lastSelectedText;
      const pair = document.getElementById('translateLangPair').value;
      translateTextInModal(selText, pair);
    });

    document.getElementById('kwicLangPair').addEventListener('change', (e) => {
      document.getElementById('translateLangPair').value = e.target.value;
      renderKWIC(document.getElementById('kwicInput').value);
    });

    document.getElementById('kwicTranslateBtn').addEventListener('click', () => {
      const w = document.getElementById('kwicInput').value.trim();
      const pair = document.getElementById('kwicLangPair').value;
      translateTextInModal(w, pair);
    });

    document.getElementById('kwicTranslateAllBtn').addEventListener('click', async () => {
      const matches = window.__currentKwicMatches || [];
      const pair = document.getElementById('kwicLangPair').value;
      if (!matches.length) {
        showToast('Tərcümə üçün cümlə yoxdur');
        return;
      }
      const limit = Math.min(15, matches.length);
      showToast(`${limit} cümlə tərcümə olunur...`);
      for (let i = 0; i < limit; i++) {
        const out = document.getElementById(`kwicTrans-${i}`);
        if (!out) continue;
        out.classList.remove('hidden');
        out.textContent = 'Tərcümə edilir...';
        try {
          const tr = await fetchTranslation(matches[i].text, pair);
          out.textContent = tr || 'Tərcümə tapılmadı.';
        } catch (err) {
          out.textContent = 'Bağlantı xətası.';
        }
      }
    });

    document.getElementById('translateModalLang').addEventListener('change', (e) => {
      const src = document.getElementById('translateSourceText').textContent;
      document.getElementById('translateLangPair').value = e.target.value;
      translateTextInModal(src, e.target.value);
    });

    document.getElementById('closeYtModal').addEventListener('click', closeYtModal);
    document.getElementById('ytModal').addEventListener('click', (e) => {
      if (e.target.id === 'ytModal') closeYtModal();
    });
    document.getElementById('copyYtUrlBtn').addEventListener('click', () => {
      const url = document.getElementById('ytModalUrlInput').value;
      if (url) copyToClipboard(url, 'YouGlish / YouTube linki kopyalandı!');
    });

    document.getElementById('closeTranslateModal').addEventListener('click', closeTranslateModal);
    document.getElementById('okTranslateBtn').addEventListener('click', closeTranslateModal);
    document.getElementById('copyTranslateBtn').addEventListener('click', () => {
      const val = document.getElementById('translateResultText').textContent;
      if (val) copyToClipboard(val, 'Tərcümə kopyalandı');
    });

    document.getElementById('closeEditCodeModal').addEventListener('click', closeEditCodeModal);
    document.getElementById('cancelEditCodeModal').addEventListener('click', closeEditCodeModal);
    document.getElementById('saveEditCodeModal').addEventListener('click', () => {
      if (!editingCodeId) return;
      const code = state.codes.find(c => c.id === editingCodeId);
      const newName = document.getElementById('editCodeNameInput').value.trim();
      const newColor = document.getElementById('editCodeColorInput').value;
      const newDesc = document.getElementById('editCodeDescInput').value.trim();
      if (!newName) {
        showToast('Kod adı boş ola bilməz');
        return;
      }
      if (code) {
        code.name = newName;
        code.color = newColor;
        code.description = newDesc;
        code.parentId = document.getElementById('editCodeParentInput')?.value || null;
        saveState();
        renderAll();
        showToast(`Kod "${newName}" olaraq yeniləndi`);
      }
      closeEditCodeModal();
    });

    window.addEventListener('resize', () => {
      if (state.activeTab === 'graph') renderGraph();
    });







    document.getElementById('openNotifyModalBtn').addEventListener('click', () => {
      document.getElementById('notifyModal').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
    document.getElementById('closeNotifyModal').addEventListener('click', () => {
      document.getElementById('notifyModal').classList.add('hidden');
    });
    document.getElementById('notifyModal').addEventListener('click', (e) => {
      if (e.target.id === 'notifyModal') document.getElementById('notifyModal').classList.add('hidden');
    });
    document.getElementById('notifySource').addEventListener('change', (e) => {
      document.getElementById('notifyCustomWrap').classList.toggle('hidden', e.target.value !== 'custom');
    });
    document.getElementById('notifyInterval').addEventListener('change', (e) => {
      document.getElementById('notifyDailyTimeWrap').classList.toggle('hidden', e.target.value !== 'daily');
    });
    document.getElementById('testNotifyBtn').addEventListener('click', showWordNotification);
    document.getElementById('startNotifyBtn').addEventListener('click', () => {
      startWordNotifications();
      document.getElementById('notifyModal').classList.add('hidden');
    });
    document.getElementById('stopNotifyBtn').addEventListener('click', () => {
      stopWordNotifications();
      showToast('Bildirişlər dayandırıldı');
    });
    document.getElementById('closeWordNotifyPopup').addEventListener('click', () => {
      document.getElementById('wordNotifyPopup').classList.add('hidden');
    });
    document.getElementById('wordNotifyNextBtn').addEventListener('click', showWordNotification);
    document.getElementById('wordNotifySpeakBtn').addEventListener('click', () => {
      const pair = document.getElementById('translateLangPair')?.value || 'de|az';
      speakText(currentNotifyWord, pair);
    });
    document.getElementById('wordNotifyYtBtn').addEventListener('click', () => {
      const pair = document.getElementById('translateLangPair')?.value || 'de|az';
      openInYouTube(currentNotifyWord, pair);
    });







    loadState();
    if (window.lucide) lucide.createIcons();
    renderAll();
    hydrateStateFromIDB();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
