    function computeWordNetworkData(maxNodes = 22) {
      const freq = {};
      const cooc = {};
      const phraseMap = {};
      let totalTokens = 0;

      state.docs.forEach(doc => {
        (doc.pages || []).forEach(p => {
          splitIntoSentences(p.text).forEach(sent => {
            const clean = sent.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
            const words = clean.split(/\s+/).filter(w => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w) && matchesAnalysisLanguage(w));
            totalTokens += words.length;
            words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });

            const uniq = [...new Set(words)];
            for (let i = 0; i < uniq.length; i++) {
              for (let j = i + 1; j < uniq.length; j++) {
                const key = [uniq[i], uniq[j]].sort().join('__');
                cooc[key] = (cooc[key] || 0) + 1;
              }
            }

            for (let i = 0; i < words.length - 1; i++) {
              const w1 = words[i];
              const w2 = words[i + 1];
              const pKey = `${w1} ${w2}`;
              if (!phraseMap[w1]) phraseMap[w1] = {};
              if (!phraseMap[w2]) phraseMap[w2] = {};
              phraseMap[w1][pKey] = (phraseMap[w1][pKey] || 0) + 1;
              phraseMap[w2][pKey] = (phraseMap[w2][pKey] || 0) + 1;
            }
          });
        });
      });

      const topWords = Object.entries(freq)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, maxNodes)
        .map(([word, count]) => ({
          word,
          count,
          pct: totalTokens > 0 ? (count / totalTokens) * 100 : 0
        }));

      const topSet = new Set(topWords.map(x => x.word));
      const links = [];
      const neighbors = {};
      topWords.forEach(x => { neighbors[x.word] = []; });

      Object.entries(cooc).forEach(([key, value]) => {
        const [a, b] = key.split('__');
        if (topSet.has(a) && topSet.has(b) && value >= 1) {
          links.push({ source: 'wn-' + a, target: 'wn-' + b, value, a, b });
          neighbors[a].push({ word: b, count: value });
          neighbors[b].push({ word: a, count: value });
        }
      });

      topWords.forEach(x => {
        neighbors[x.word].sort((p, q) => q.count - p.count || p.word.localeCompare(q.word));
        const ph = Object.entries(phraseMap[x.word] || {})
          .sort((p, q) => q[1] - p[1])
          .slice(0, 3)
          .map(([phrase, count]) => ({ phrase, count }));
        x.related = neighbors[x.word].slice(0, 6);
        x.phrases = ph;
      });

      return { topWords, links, totalTokens };
    }

    function focusGraphNodeById(nodeId) {
      const svg = d3.select('#graphSvg');
      const links = svg.selectAll('line').data();
      const connected = new Set([nodeId]);
      links.forEach(l => {
        const sId = typeof l.source === 'object' ? l.source.id : l.source;
        const tId = typeof l.target === 'object' ? l.target.id : l.target;
        if (sId === nodeId) connected.add(tId);
        if (tId === nodeId) connected.add(sId);
      });
      svg.selectAll('g.graph-node').classed('graph-dimmed', n => !connected.has(n.id));
      svg.selectAll('line').classed('graph-dimmed', l => {
        const sId = typeof l.source === 'object' ? l.source.id : l.source;
        const tId = typeof l.target === 'object' ? l.target.id : l.target;
        return sId !== nodeId && tId !== nodeId;
      });
    }

    function renderWordNetTable() {
      const table = document.getElementById('wordNetTable');
      if (!table) return;
      const { topWords } = computeWordNetworkData(30);
      const q = (document.getElementById('wordNetSearch')?.value || '').trim().toLowerCase();
      const filtered = q ? topWords.filter(item => item.word.includes(q) || item.related.some(r => r.word.includes(q))) : topWords;

      if (!filtered.length) {
        table.innerHTML = '<tbody><tr><td class="p-4 text-center text-slate-400 text-xs">Uyğun söz əlaqəsi tapılmadı.</td></tr></tbody>';
        return;
      }

      const rows = filtered.map((item, idx) => {
        const relPills = item.related.length
          ? item.related.map(r => `<button type="button" data-wn-jump-word="${escapeHtml(r.word)}" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition">${escapeHtml(r.word)} <span class="text-emerald-500">(${r.count})</span></button>`).join(' ')
          : '<span class="text-slate-300">—</span>';

        const phrasePills = item.phrases.length
          ? item.phrases.map(p => `<button type="button" data-wn-kwic="${escapeHtml(p.phrase)}" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-indigo-50 border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition">${escapeHtml(p.phrase)} <span class="text-indigo-400">(${p.count}×)</span></button>`).join(' ')
          : '<span class="text-slate-300">—</span>';

        return `
          <tr class="hover:bg-slate-50 transition" data-wn-row="${escapeHtml(item.word)}">
            <td class="px-3 py-2 border-b border-slate-100 text-slate-400 w-8">${idx + 1}</td>
            <td class="px-3 py-2 border-b border-slate-100 whitespace-nowrap">
              <div class="flex items-center gap-1.5">
                <button type="button" data-wn-speak="${escapeHtml(item.word)}" class="text-indigo-500 hover:text-indigo-700" title="Sözü səsləndir">🔊</button>
                <button type="button" data-wn-focus="${escapeHtml(item.word)}" class="font-bold text-slate-900 hover:text-brand-700 hover:underline" title="Sxemdə göstər">${escapeHtml(item.word)}</button>
                <button type="button" data-wn-kwic="${escapeHtml(item.word)}" class="text-[10px] px-1 py-0.5 rounded border border-slate-200 text-slate-500 hover:text-brand-700 hover:border-brand-300" title="KWIC kontekstinə keç">KWIC</button>
                <button type="button" data-wn-yt="${escapeHtml(item.word)}" class="text-[10px] px-1 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" title="YouTube / YouGlish-də tap">▶</button>
              </div>
            </td>
            <td class="px-3 py-2 border-b border-slate-100 text-right whitespace-nowrap">
              <span class="font-bold text-brand-700">${item.count}×</span>
              <span class="text-[10px] text-slate-400 ml-1">(${item.pct.toFixed(1)}%)</span>
            </td>
            <td class="px-3 py-2 border-b border-slate-100">
              <div class="flex flex-wrap gap-1">${relPills}</div>
            </td>
            <td class="px-3 py-2 border-b border-slate-100">
              <div class="flex flex-wrap gap-1">${phrasePills}</div>
            </td>
          </tr>
        `;
      }).join('');

      table.innerHTML = `
        <thead class="sticky top-0 bg-slate-50 z-10">
          <tr>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-600">#</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Söz</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700 text-right">Tezlik</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Əlaqəli sözlər (eyni cümlədə)</th>
            <th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Sıx işlənən ifadələr</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      `;

      table.querySelectorAll('[data-wn-yt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pair = document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
          openInYouTube(btn.dataset.wnYt, pair);
        });
      });

      table.querySelectorAll('[data-wn-speak]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pair = document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
          speakText(btn.dataset.wnSpeak, pair);
        });
      });

      const focusWord = (w) => {
        if (state.graphMode !== 'wordnet') {
          state.graphMode = 'wordnet';
          document.getElementById('graphMode').value = 'wordnet';
          renderGraph();
          setTimeout(() => focusGraphNodeById('wn-' + w), 120);
        } else {
          focusGraphNodeById('wn-' + w);
        }
        const pair = document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
        showGlobalFloat(w, pair);
      };

      table.querySelectorAll('[data-wn-focus]').forEach(btn => {
        btn.addEventListener('click', () => {
          focusWord(btn.dataset.wnFocus);
          document.getElementById('graphContainer').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });

      table.querySelectorAll('[data-wn-jump-word]').forEach(btn => {
        btn.addEventListener('click', () => focusWord(btn.dataset.wnJumpWord));
      });

      table.querySelectorAll('[data-wn-kwic]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qText = btn.dataset.wnKwic;
          document.getElementById('kwicInput').value = qText;
          switchTab('analysis');
          setTimeout(() => {
            renderKWIC(qText);
            document.getElementById('kwicPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 80);
        });
      });
    }

    function exportWordNetCSV() {
      const { topWords } = computeWordNetworkData(50);
      if (!topWords.length) {
        showToast('İxrac etmək üçün söz yoxdur');
        return;
      }
      const rows = [['Söz', 'Tezlik', 'Faiz (%)', 'Əlaqəli sözlər', 'Sıx ifadələr']];
      topWords.forEach(item => {
        rows.push([
          item.word,
          item.count,
          item.pct.toFixed(2) + '%',
          item.related.map(r => `${r.word} (${r.count})`).join(', '),
          item.phrases.map(p => `${p.phrase} (${p.count})`).join(', ')
        ]);
      });
      const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      downloadBlob(csv, 'soz_elaqeleri_sxemi.csv', 'text/csv;charset=utf-8;');
      showToast('Söz əlaqələri CSV faylı endirildi');
    }

    function renderGraph() {
      const svgEl = document.getElementById('graphSvg');
      const container = document.getElementById('graphContainer');
      const width = container.clientWidth || 720;
      const height = container.clientHeight || 460;
      if (!window.d3) return;
      const svg = d3.select(svgEl);
      svg.selectAll('*').remove();

      const nodes = [];
      const links = [];
      const nodeMap = new Map();

      if (state.graphMode === 'codes') {
        state.docs.forEach(d => {
          const n = { id: d.id, label: d.name.replace(/\.pdf.*$/i, ''), group: 'doc', color: '#0f172a', radius: 14 };
          nodes.push(n);
          nodeMap.set(n.id, n);
        });
        state.codes.forEach(c => {
          const count = state.segments.filter(s => s.codeId === c.id).length;
          const n = { id: c.id, label: c.name, group: 'code', color: c.color, radius: Math.min(20, 10 + count * 1.6) };
          nodes.push(n);
          nodeMap.set(n.id, n);
        });
        const pairMap = {};
        state.segments.forEach(s => {
          const key = `${s.docId}__${s.codeId}`;
          pairMap[key] = (pairMap[key] || 0) + 1;
        });
        Object.entries(pairMap).forEach(([k, val]) => {
          const [source, target] = k.split('__');
          if (nodeMap.has(source) && nodeMap.has(target)) links.push({ source, target, value: val });
        });
      } else if (state.graphMode === 'cooccurrence') {
        state.codes.forEach(c => {
          const count = state.segments.filter(s => s.codeId === c.id).length;
          const n = { id: c.id, label: c.name, group: 'code', color: c.color, radius: Math.min(22, 11 + count * 1.8) };
          nodes.push(n);
          nodeMap.set(n.id, n);
        });
        const docCodes = state.docs.map(d => [...new Set(state.segments.filter(s => s.docId === d.id).map(s => s.codeId))]);
        const pairMap = {};
        docCodes.forEach(codesInDoc => {
          for (let i = 0; i < codesInDoc.length; i++) {
            for (let j = i + 1; j < codesInDoc.length; j++) {
              const pair = [codesInDoc[i], codesInDoc[j]].sort().join('__');
              pairMap[pair] = (pairMap[pair] || 0) + 1;
            }
          }
        });
        Object.entries(pairMap).forEach(([k, val]) => {
          const [source, target] = k.split('__');
          if (nodeMap.has(source) && nodeMap.has(target)) links.push({ source, target, value: val });
        });
      } else if (state.graphMode === 'wordnet') {
        const { topWords, links: wnLinks } = computeWordNetworkData(22);
        topWords.forEach(item => {
          const n = {
            id: 'wn-' + item.word,
            label: `${item.word} (${item.count})`,
            group: 'word',
            color: item.count >= 3 ? '#059669' : '#10b981',
            radius: Math.min(22, 8 + item.count * 2)
          };
          nodes.push(n);
          nodeMap.set(n.id, n);
        });
        wnLinks.forEach(l => {
          if (nodeMap.has(l.source) && nodeMap.has(l.target)) links.push(l);
        });
      } else {
        state.docs.forEach(d => {
          const n = { id: d.id, label: d.name.replace(/\.pdf.*$/i, ''), group: 'doc', color: '#0f172a', radius: 14 };
          nodes.push(n);
          nodeMap.set(n.id, n);
        });
        const kwDocMap = {};
        state.docs.forEach(d => {
          extractKeywords(getAllText(d), 8).forEach(([word, count]) => {
            if (!kwDocMap[word]) kwDocMap[word] = [];
            kwDocMap[word].push({ docId: d.id, count });
          });
        });
        Object.entries(kwDocMap).slice(0, 16).forEach(([word, entries]) => {
          const kwId = 'kw-' + word;
          const isShared = entries.length > 1;
          nodes.push({ id: kwId, label: word, group: 'kw', color: isShared ? '#4f46e5' : '#94a3b8', radius: isShared ? 13 : 9 });
          entries.forEach(e => links.push({ source: e.docId, target: kwId, value: e.count }));
        });
      }

      if (nodes.length) {
        const sim = d3.forceSimulation(nodes)
          .force('link', d3.forceLink(links).id(d => d.id).distance(120))
          .force('charge', d3.forceManyBody().strength(-340))
          .force('center', d3.forceCenter(width / 2, height / 2))
          .force('collision', d3.forceCollide().radius(d => d.radius + 24));

        const link = svg.append('g')
          .selectAll('line')
          .data(links)
          .enter().append('line')
          .attr('stroke', '#cbd5e1')
          .attr('stroke-width', d => Math.min(7, 1.5 + d.value * 1.2));

        const node = svg.append('g')
          .selectAll('g')
          .data(nodes)
          .enter().append('g')
          .attr('class', 'graph-node')
          .style('cursor', 'pointer')
          .on('click', (event, d) => {
            event.stopPropagation();
            focusGraphNodeById(d.id);
            if (d.group === 'word' || d.group === 'kw') {
              const cleanWord = d.id.replace(/^(wn|kw)-/, '');
              const pair = document.getElementById('kwicLangPair')?.value || document.getElementById('translateLangPair')?.value || 'de|az';
              showGlobalFloat(cleanWord, pair);
            }
          })
          .call(d3.drag()
            .on('start', (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
            .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
            .on('end', (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
          );

        node.append('circle')
          .attr('r', d => d.radius)
          .attr('fill', d => d.color)
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2);

        node.append('text')
          .attr('class', 'node-label')
          .attr('dx', d => d.radius + 6)
          .attr('dy', 4)
          .text(d => d.label);

        svg.on('click', () => {
          node.classed('graph-dimmed', false);
          link.classed('graph-dimmed', false);
        });

        sim.on('tick', () => {
          link
            .attr('x1', d => d.source.x)
            .attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x)
            .attr('y2', d => d.target.y);
          node.attr('transform', d => `translate(${Math.max(24, Math.min(width - 24, d.x))},${Math.max(24, Math.min(height - 24, d.y))})`);
        });
      }

      renderWordNetTable();

      const sharedContainer = document.getElementById('sharedLinksList');
      const sharedCodes = state.codes.map(c => {
        const docIds = [...new Set(state.segments.filter(s => s.codeId === c.id).map(s => s.docId))];
        return { code: c, docs: docIds.map(id => state.docs.find(d => d.id === id)?.name).filter(Boolean) };
      }).filter(x => x.docs.length > 0);

      if (!sharedCodes.length) {
        sharedContainer.innerHTML = '<p class="text-xs text-slate-400">Hələ sənədlər arasında kod əlaqəsi yoxdur.</p>';
      } else {
        sharedContainer.innerHTML = sharedCodes.map(item => `
          <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
            <div class="flex items-center gap-2 mb-1">
              <span class="w-2.5 h-2.5 rounded-full" style="background:${item.code.color}"></span>
              <span class="text-xs font-bold text-slate-800">${escapeHtml(item.code.name)}</span>
              <span class="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">${item.docs.length} sənəd</span>
            </div>
            <p class="text-[11px] text-slate-500">${item.docs.map(escapeHtml).join(' ↔ ')}</p>
          </div>
        `).join('');
      }
    }

    function renderCooccurrenceTable() {
      const table = document.getElementById('cooccurTable');
      if (!table) return;
      if (state.codes.length < 2) {
        table.innerHTML = '<tbody><tr><td class="p-4 text-center text-slate-400 text-xs">Birgə işlənmə matrisi üçün ən azı 2 kod lazımdır.</td></tr></tbody>';
        return;
      }
      const headers = state.codes.map(c => `<th class="px-3 py-2 border-b border-slate-200 font-semibold text-slate-700 whitespace-nowrap"><span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>${escapeHtml(c.name)}</span></th>`).join('');
      const docCodeSets = state.docs.map(d => new Set(state.segments.filter(s => s.docId === d.id).map(s => s.codeId)));
      const rows = state.codes.map(c1 => {
        const cells = state.codes.map(c2 => {
          if (c1.id === c2.id) return `<td class="px-3 py-2 border-b border-slate-100 text-center text-slate-300">—</td>`;
          let count = 0;
          docCodeSets.forEach(set => { if (set.has(c1.id) && set.has(c2.id)) count++; });
          const badge = count === 0 ? 'bg-white text-slate-300' : count === 1 ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'bg-emerald-600 text-white font-bold';
          return `<td class="px-3 py-2 border-b border-slate-100 text-center"><span class="inline-block min-w-[28px] px-2 py-0.5 rounded-md ${badge}">${count}</span></td>`;
        }).join('');
        return `<tr><td class="px-3 py-2 border-b border-slate-100 font-medium text-slate-800 whitespace-nowrap"><span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full" style="background:${c1.color}"></span>${escapeHtml(c1.name)}</span></td>${cells}</tr>`;
      }).join('');
      table.innerHTML = `<thead><tr class="bg-slate-50"><th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Kod</th>${headers}</tr></thead><tbody>${rows}</tbody>`;
    }

    function jaccard(setA, setB) {
      if (!setA.size && !setB.size) return 0;
      let inter = 0;
      setA.forEach(x => { if (setB.has(x)) inter++; });
      const union = setA.size + setB.size - inter;
      return union === 0 ? 0 : inter / union;
    }

    function renderSimilarityTable() {
      const table = document.getElementById('similarityTable');
      if (state.docs.length < 2) {
        table.innerHTML = '<tbody><tr><td class="p-4 text-center text-slate-400 text-xs">Oxşarlığı müqayisə etmək üçün ən azı 2 sənəd lazımdır.</td></tr></tbody>';
        return;
      }
      const kwSets = {};
      const codeSets = {};
      state.docs.forEach(d => {
        kwSets[d.id] = getKeywordSet(getAllText(d));
        codeSets[d.id] = new Set(state.segments.filter(s => s.docId === d.id).map(s => s.codeId));
      });
      const headers = state.docs.map(d => `<th class="px-3 py-2 border-b border-slate-200 font-semibold text-slate-700 truncate max-w-[160px]">${escapeHtml(d.name)}</th>`).join('');
      const rows = state.docs.map(d1 => {
        const cells = state.docs.map(d2 => {
          if (d1.id === d2.id) return `<td class="px-3 py-2 border-b border-slate-100 text-center"><span class="inline-block min-w-[44px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-semibold">100%</span></td>`;
          const codeSim = jaccard(codeSets[d1.id], codeSets[d2.id]);
          const kwSim = jaccard(kwSets[d1.id], kwSets[d2.id]);
          const hasAnyCodes = codeSets[d1.id].size > 0 || codeSets[d2.id].size > 0;
          const pct = Math.round((hasAnyCodes ? (codeSim * 0.6 + kwSim * 0.4) : kwSim) * 100);
          const badge = pct >= 60 ? 'bg-emerald-600 text-white font-bold' : pct >= 30 ? 'bg-emerald-100 text-emerald-800 font-semibold' : 'bg-slate-50 text-slate-500';
          return `<td class="px-3 py-2 border-b border-slate-100 text-center"><span class="inline-block min-w-[44px] px-2 py-0.5 rounded-md ${badge}">${pct}%</span></td>`;
        }).join('');
        return `<tr><td class="px-3 py-2 border-b border-slate-100 font-medium text-slate-800 whitespace-nowrap">${escapeHtml(d1.name)}</td>${cells}</tr>`;
      }).join('');
      table.innerHTML = `<thead><tr class="bg-slate-50"><th class="px-3 py-2 border-b border-slate-200 font-bold text-slate-700">Sənəd</th>${headers}</tr></thead><tbody>${rows}</tbody>`;
    }

    function getFullWordFrequencies() {
      const scope = document.getElementById('freqScope')?.value || 'all';
      const includeStop = document.getElementById('freqIncludeStopwords')?.checked || false;
      const docs = scope === 'active' ? state.docs.filter(d => d.id === state.activeDocId) : state.docs;
      const text = docs.map(getAllText).join(' ');
      const clean = text.toLowerCase().replace(/[^a-zəğıöşüçäößа-яё0-9\s-]/gi, ' ');
      const allTokens = clean.split(/\s+/).filter(w => w.length >= 2 && !/^\d+$/.test(w) && matchesAnalysisLanguage(w));
      const tokens = includeStop ? allTokens : allTokens.filter(w => w.length >= 3 && !STOPWORDS.has(w));
      const freq = {};
      tokens.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
      const total = tokens.length;
      const list = Object.entries(freq)
        .map(([word, count]) => ({ word, count, pct: total > 0 ? (count / total) * 100 : 0 }))
        .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
      return { list, total, unique: list.length };
    }

    function matchesFreqFilter(count) {
      const mode = document.getElementById('freqCountFilter')?.value || 'all';
      if (mode === 'lte5') return count <= 5;
      if (mode === 'lt5') return count < 5;
      if (mode === 'eq1') return count === 1;
      if (mode === 'gt5') return count > 5;
      return true;
    }

    function getFreqFilterLabel() {
      const mode = document.getElementById('freqCountFilter')?.value || 'all';
      if (mode === 'lte5') return ' (≤ 5 dəfə)';
      if (mode === 'lt5') return ' (< 5 dəfə)';
      if (mode === 'eq1') return ' (= 1 dəfə)';
      if (mode === 'gt5') return ' (> 5 dəfə)';
      return '';
    }

    function getScopedDocsForFreq() {
      const scope = document.getElementById('freqScope')?.value || 'all';
      return scope === 'active' ? state.docs.filter(d => d.id === state.activeDocId) : state.docs;
    }
