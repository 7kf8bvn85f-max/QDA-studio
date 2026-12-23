// QDA Studio — öyrənmə alətləri: der/die/das rəngləri, fel cədvəli, modal fellər, gündəlik hədəf, vacib sözlər
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m) => { try { showToast(m); } catch (e) {} };
  const isDe = (t) => /[äöüß]/i.test(t) || (window.qdaLang?.guess(t) || '') === 'de';
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .lv-g .g-m{color:#2563eb!important;font-weight:600}.lv-g .g-f{color:#dc2626!important;font-weight:600}.lv-g .g-n{color:#16a34a!important;font-weight:600}
    .lv-tbl{width:100%;font-size:12px;border-collapse:collapse}.lv-tbl td{padding:2px 4px;border-bottom:1px solid #f1f5f9}.lv-tbl td:first-child{color:#64748b;width:30%}
    .lv-row{display:flex;align-items:center;gap:6px;padding:6px 2px;border-bottom:1px solid #f1f5f9}
  </style>`);

  // ================= 6. der / die / das =================
  const GD = {};
  const addG = (g, s) => s.split(' ').forEach(w => { if (w) GD[w] = g; });
  addG('m', 'Mann Tag Hund Tisch Stuhl Vater Bruder Sohn Freund Lehrer Arzt Baum Zug Bus Weg Name Kopf Fuß Arm Mund Hals Rücken Bauch Morgen Abend Mittag Monat Winter Sommer Frühling Herbst Regen Schnee Wind Himmel Mond Berg Fluss Wald Garten Park Platz Markt Laden Kaffee Tee Saft Wein Käse Apfel Kuchen Zucker Teller Löffel Computer Fernseher Schrank Brief Stift Schlüssel Film Sport Beruf Chef Kunde Kollege Nachbar Mensch Junge Herr Gast Preis Termin Urlaub Flughafen Bahnhof Hunger Durst Fehler Satz Text Unterricht Kurs Raum Boden Wagen Koffer Pass Schuh Rock Mantel Hut Anfang Grund Moment Augenblick Krieg Frieden Staat Körper Plan Wunsch Traum Teil Schmerz Verkehr Eingang Ausgang Erfolg Spaß Rat Mut Sinn Gott Hof Turm Stern Stein Sand Fisch Vogel Fall Wert Student Polizist Onkel Opa Großvater Ehemann Mitarbeiter Tisch Löwe Kuss Tanz Witz Strom Markt Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Samstag Januar Februar März April Mai Juni Juli August September Oktober November Dezember Ort Dank Besuch Blick Schritt Stil Typ Zweck Vertrag Bericht Beitrag Vorschlag Unfall Schaden Gedanke Glaube Wille Buchstabe Hase Affe Elefant Bär Käfer Euro Cent Kilometer Meter Liter');
  addG('f', 'Frau Mutter Schwester Tochter Freundin Familie Stadt Straße Schule Arbeit Zeit Woche Nacht Uhr Tür Wand Küche Wohnung Hand Nase Stimme Sprache Frage Antwort Welt Sonne Luft Erde Blume Katze Milch Butter Suppe Wurst Tasche Hose Jacke Brille Zeitung Seite Liebe Musik Polizei Bank Post Kirche Firma Idee Geschichte Reise Farbe Minute Stunde Sekunde Hilfe Angst Ruhe Freude Kraft Lust Nummer Adresse Klasse Prüfung Pause Party Rechnung Nachricht Gruppe Meinung Hälfte Mitte Ecke Kasse Karte Treppe Tafel Lampe Flasche Tasse Gabel Haut Brust Insel Regel Heimat Natur Ehe Oma Großmutter Tante Ehefrau Kuh Maus Ente Bahn Tür Stelle Sache Art Weise Form Zahl Liste Lage Rolle Kultur Politik Wirtschaft Wissenschaft Universität Gesellschaft Information Situation Person Nation Region Zukunft Vergangenheit Gegenwart Fahrt Kunst Macht Mannschaft Wahl Wahrheit Ware Miete Tomate Kartoffel Banane Orange Birne Zwiebel Pizza Schokolade Toilette Dusche Garage Arbeit Grenze Gefahr Gegend');
  addG('n', 'Kind Haus Auto Buch Wasser Brot Bier Essen Zimmer Bett Fenster Land Jahr Geld Leben Wort Bild Spiel Problem Beispiel Gesicht Auge Ohr Herz Bein Haar Mädchen Baby Tier Pferd Hotel Restaurant Kino Theater Büro Geschäft Ende Glück Wetter Fahrrad Flugzeug Schiff Telefon Handy Radio Licht Feuer Meer Obst Gemüse Fleisch Ei Salz Glas Messer Hemd Kleid Ziel Ergebnis Recht Thema System Programm Gespräch Lied Dorf Volk Mittel Paar Stück Fest Konto Tor Dach Krankenhaus Frühstück Mittagessen Abendessen Wochenende Datum Gefühl Gebäude Gesetz Gold Eis Tal Internet Video Foto Ticket Zentrum Museum Studium Visum Prozent Jahrhundert Kilo Papier Schwein Huhn Schaf Getränk Wohnzimmer Schlafzimmer Badezimmer Bad Sofa Regal Bild Fach Formular Interesse Angebot Verhältnis Gebiet Unternehmen Mitglied Ding Werk Netz Gerät Gesundheitssystem Wissen Vertrauen Verständnis Problem Detail Zuhause');
  const SUF = [['ung', 'f'], ['heit', 'f'], ['keit', 'f'], ['schaft', 'f'], ['ion', 'f'], ['tät', 'f'], ['ie', 'f'], ['ik', 'f'], ['enz', 'f'], ['anz', 'f'], ['erei', 'f'], ['chen', 'n'], ['lein', 'n'], ['ment', 'n'], ['um', 'n'], ['ling', 'm'], ['ismus', 'm'], ['ist', 'm'], ['eur', 'm'], ['or', 'm']];
  const GSTOP = new Set('Ich Du Er Sie Es Wir Ihr Der Die Das Dem Den Des Ein Eine Einen Einem Einer Eines Und Oder Aber Wenn Dass Als Wie Wo Was Wer Warum Mein Dein Sein Unser Euer Kein Keine Nicht Ja Nein Auch Noch Schon Dann Hier Dort Heute Morgen Mit Von Zu Auf In An Aus Bei Nach Für Um Über Unter Vor Danke Bitte Hallo'.split(' '));
  GSTOP.delete('Morgen');
  let corpusG = null, corpusSig = '';
  function buildCorpus() {
    let lib = lsGet('qda_videos_v1', []);
    const sig = ((typeof state !== "undefined" ? state : {}).docs || []).length + ':' + lib.length + ':' + (window.__qdaVideo?.cues || []).length;
    if (corpusG && sig === corpusSig) return corpusG;
    corpusSig = sig; corpusG = {};
    const texts = [];
    ((typeof state !== "undefined" ? state : {}).docs || []).forEach(d => d.pages.forEach(p => texts.push(p.text)));
    lib.forEach(v => (v.cues || []).forEach(c => texts.push(c.t)));
    (window.__qdaVideo?.cues || []).forEach(c => texts.push(c.t));
    const V = { das: { n: 3 }, die: { f: 1 }, der: { m: 1 }, eine: { f: 2 }, einen: { m: 3 }, keinen: { m: 3 }, keine: { f: 1 }, dem: { m: 1, n: 1 }, des: { m: 1, n: 1 }, ein: { m: 1, n: 1 }, kein: { m: 1, n: 1 } };
    const re = /\b(der|die|das|dem|des|ein|eine|einen|kein|keine|keinen)\s+(?:\p{Ll}+\s+)?(\p{Lu}\p{Ll}{2,})/gu;
    texts.join('\n').replace(re, (m, a, n) => { const s = corpusG[n] || (corpusG[n] = { m: 0, f: 0, n: 0 }); Object.entries(V[a.toLowerCase()] || {}).forEach(([g, v]) => s[g] += v); return m; });
    return corpusG;
  }
  function genderOf(word) {
    const w = String(word || '').replace(/[^\p{L}-]/gu, '');
    if (w.length < 3 || !/^\p{Lu}\p{Ll}/u.test(w) || GSTOP.has(w)) return '';
    if (GD[w]) return GD[w];
    const c = buildCorpus()[w];
    if (c) { const best = Object.entries(c).sort((a, b) => b[1] - a[1]); if (best[0][1] >= 3 && best[0][1] - best[1][1] >= 2) return best[0][0]; }
    for (let i = 1; i <= w.length - 3; i++) { const tail = w[i].toUpperCase() + w.slice(i + 1); if (GD[tail] && tail.length >= 3) return GD[tail]; }
    const lw = w.toLowerCase();
    for (const [s, g] of SUF) if (lw.endsWith(s) && lw.length > s.length + 2) return g;
    if (c) { const best = Object.entries(c).sort((a, b) => b[1] - a[1]); if (best[0][1] > best[1][1]) return best[0][0]; }
    return '';
  }
  const ART = { m: 'der', f: 'die', n: 'das' }, GAZ = { m: 'kişi cinsi', f: 'qadın cinsi', n: 'orta cins' }, GCOL = { m: '#2563eb', f: '#dc2626', n: '#16a34a' };
  const G_KEY = 'qda_gender_on';
  let gOn = localStorage.getItem(G_KEY) === '1';
  const GSEL = '.tap-word, .vw-w';
  function paintG(el) {
    el.classList.remove('g-m', 'g-f', 'g-n');
    if (!gOn) return;
    const g = genderOf(el.dataset.tapWord || el.textContent);
    if (g) el.classList.add('g-' + g);
  }
  function paintGAll() { document.body.classList.toggle('lv-g', gOn); document.querySelectorAll(GSEL).forEach(paintG); syncGBtns(); }
  function syncGBtns() {
    document.querySelectorAll('[data-lv-gender]').forEach(b => { b.style.cssText = gOn ? 'background:#1e293b;color:#fff;border-color:#1e293b' : ''; b.innerHTML = gOn ? '🎨 <span style="color:#93c5fd">der</span> <span style="color:#fca5a5">die</span> <span style="color:#86efac">das</span> ✓' : '🎨 der/die/das'; });
  }
  function toggleGender() {
    gOn = !gOn; localStorage.setItem(G_KEY, gOn ? '1' : '0'); paintGAll();
    toast(gOn ? 'İsimlər rənglənir: mavi = der, qırmızı = die, yaşıl = das' : 'Rəngləmə söndürüldü');
  }
  let gp = [], gs = false;
  new MutationObserver((ms) => {
    if (!gOn) return;
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) gp.push(n); }));
    if (gs || !gp.length) return;
    gs = true;
    requestAnimationFrame(() => { gs = false; const l = gp; gp = []; l.forEach(n => { if (!n.isConnected) return; if (n.matches?.(GSEL)) paintG(n); n.querySelectorAll?.(GSEL).forEach(paintG); }); });
  }).observe(document.body, { childList: true, subtree: true });
  document.body.classList.toggle('lv-g', gOn);
  window.qdaGender = { of: genderOf, toggle: toggleGender, isOn: () => gOn };

  // ================= 7. Fel cədvəli =================
  const STRONG = {};
  ('gehen|geht|ging|gegangen|s;kommen|kommt|kam|gekommen|s;sehen|sieht|sah|gesehen|h;lesen|liest|las|gelesen|h;essen|isst|aß|gegessen|h;geben|gibt|gab|gegeben|h;nehmen|nimmt|nahm|genommen|h;' +
   'sprechen|spricht|sprach|gesprochen|h;helfen|hilft|half|geholfen|h;treffen|trifft|traf|getroffen|h;werfen|wirft|warf|geworfen|h;sterben|stirbt|starb|gestorben|s;vergessen|vergisst|vergaß|vergessen|h;' +
   'fahren|fährt|fuhr|gefahren|s;schlafen|schläft|schlief|geschlafen|h;tragen|trägt|trug|getragen|h;laufen|läuft|lief|gelaufen|s;fallen|fällt|fiel|gefallen|s;halten|hält|hielt|gehalten|h;' +
   'lassen|lässt|ließ|gelassen|h;fangen|fängt|fing|gefangen|h;waschen|wäscht|wusch|gewaschen|h;wachsen|wächst|wuchs|gewachsen|s;schlagen|schlägt|schlug|geschlagen|h;finden|findet|fand|gefunden|h;' +
   'trinken|trinkt|trank|getrunken|h;singen|singt|sang|gesungen|h;beginnen|beginnt|begann|begonnen|h;schwimmen|schwimmt|schwamm|geschwommen|s;gewinnen|gewinnt|gewann|gewonnen|h;' +
   'schreiben|schreibt|schrieb|geschrieben|h;bleiben|bleibt|blieb|geblieben|s;steigen|steigt|stieg|gestiegen|s;scheinen|scheint|schien|geschienen|h;schreien|schreit|schrie|geschrien|h;' +
   'bitten|bittet|bat|gebeten|h;sitzen|sitzt|saß|gesessen|h;liegen|liegt|lag|gelegen|h;stehen|steht|stand|gestanden|h;verstehen|versteht|verstand|verstanden|h;fliegen|fliegt|flog|geflogen|s;' +
   'ziehen|zieht|zog|gezogen|h;verlieren|verliert|verlor|verloren|h;schließen|schließt|schloss|geschlossen|h;rufen|ruft|rief|gerufen|h;heißen|heißt|hieß|geheißen|h;tun|tut|tat|getan|h;' +
   'bringen|bringt|brachte|gebracht|h;denken|denkt|dachte|gedacht|h;kennen|kennt|kannte|gekannt|h;nennen|nennt|nannte|genannt|h;rennen|rennt|rannte|gerannt|s;springen|springt|sprang|gesprungen|s;' +
   'binden|bindet|band|gebunden|h;greifen|greift|griff|gegriffen|h;schneiden|schneidet|schnitt|geschnitten|h;bieten|bietet|bot|geboten|h;riechen|riecht|roch|gerochen|h;lügen|lügt|log|gelogen|h;' +
   'fließen|fließt|floss|geflossen|s;genießen|genießt|genoss|genossen|h;schießen|schießt|schoss|geschossen|h;raten|rät|riet|geraten|h;empfehlen|empfiehlt|empfahl|empfohlen|h;' +
   'stehlen|stiehlt|stahl|gestohlen|h;brechen|bricht|brach|gebrochen|h;treten|tritt|trat|getreten|s;messen|misst|maß|gemessen|h;geschehen|geschieht|geschah|geschehen|s;gelten|gilt|galt|gegolten|h;' +
   'hängen|hängt|hing|gehangen|h;stoßen|stößt|stieß|gestoßen|h;wenden|wendet|wandte|gewandt|h;senden|sendet|sandte|gesandt|h;leiden|leidet|litt|gelitten|h;steigen|steigt|stieg|gestiegen|s;' +
   'reiten|reitet|ritt|geritten|s;streiten|streitet|stritt|gestritten|h;frieren|friert|fror|gefroren|h;wiegen|wiegt|wog|gewogen|h;ziehen|zieht|zog|gezogen|h;sinken|sinkt|sank|gesunken|s;' +
   'stinken|stinkt|stank|gestunken|h;zwingen|zwingt|zwang|gezwungen|h;leihen|leiht|lieh|geliehen|h;weisen|weist|wies|gewiesen|h;preisen|preist|pries|gepriesen|h;meiden|meidet|mied|gemieden|h')
    .split(';').forEach(r => { const [i, p3, pt, pp, a] = r.split('|'); STRONG[i] = { p3, pt, pp, a }; });
  const P6 = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'];
  const SPEC = {
    sein: { pr: 'bin bist ist sind seid sind', pt: 'war warst war waren wart waren', pp: 'gewesen', a: 's', imp: 'sei! · seid! · seien Sie!' },
    haben: { pr: 'habe hast hat haben habt haben', pt: 'hatte hattest hatte hatten hattet hatten', pp: 'gehabt', a: 'h', imp: 'hab(e)! · habt! · haben Sie!' },
    werden: { pr: 'werde wirst wird werden werdet werden', pt: 'wurde wurdest wurde wurden wurdet wurden', pp: 'geworden', a: 's', imp: 'werde! · werdet! · werden Sie!' },
    wissen: { pr: 'weiß weißt weiß wissen wisst wissen', pt: 'wusste wusstest wusste wussten wusstet wussten', pp: 'gewusst', a: 'h', imp: 'wisse! · wisst! · wissen Sie!' },
    können: { pr: 'kann kannst kann können könnt können', pt: 'konnte konntest konnte konnten konntet konnten', pp: 'gekonnt', a: 'h', k2: 'könnte' },
    müssen: { pr: 'muss musst muss müssen müsst müssen', pt: 'musste musstest musste mussten musstet mussten', pp: 'gemusst', a: 'h', k2: 'müsste' },
    wollen: { pr: 'will willst will wollen wollt wollen', pt: 'wollte wolltest wollte wollten wolltet wollten', pp: 'gewollt', a: 'h', k2: 'wollte' },
    sollen: { pr: 'soll sollst soll sollen sollt sollen', pt: 'sollte solltest sollte sollten solltet sollten', pp: 'gesollt', a: 'h', k2: 'sollte' },
    dürfen: { pr: 'darf darfst darf dürfen dürft dürfen', pt: 'durfte durftest durfte durften durftet durften', pp: 'gedurft', a: 'h', k2: 'dürfte' },
    mögen: { pr: 'mag magst mag mögen mögt mögen', pt: 'mochte mochtest mochte mochten mochtet mochten', pp: 'gemocht', a: 'h', k2: 'möchte' }
  };
  const SEPP = ['zurück', 'zusammen', 'weiter', 'heraus', 'herein', 'hinaus', 'vorbei', 'statt', 'teil', 'fest', 'fern', 'nach', 'auf', 'aus', 'ein', 'mit', 'vor', 'weg', 'los', 'her', 'hin', 'zu', 'ab', 'an', 'bei', 'da'];
  const INSEP = ['miss', 'emp', 'ent', 'ver', 'zer', 'be', 'ge', 'er'];
  const needE = (st) => /[td]$/.test(st) || /[^lrmnh][mn]$/.test(st);
  const sib = (st) => /(s|ß|z|x)$/.test(st);
  function splitPrefix(inf) {
    if (STRONG[inf] || SPEC[inf]) return { sep: '', ins: '', base: inf };
    for (const p of SEPP) { const r = inf.slice(p.length); if (inf.startsWith(p) && r.length >= 5 && (STRONG[r] || SPEC[r] || (/[^e]en$|eln$|ern$/.test(r) && /^(?:[aeiouäöü]|sch[aeiouäöü]|s[tp][aeiouäöür]|(?:pf|kl|kr|gr|br|bl|fr|fl|pl|tr|dr|zw|gl)|[bcdfghjklmnpqrstvwz][aeiouäöüy])/.test(r)))) return { sep: p, ins: '', base: r }; }
    for (const p of INSEP) { const r = inf.slice(p.length); if (inf.startsWith(p) && STRONG[r]) return { sep: '', ins: p, base: r }; }
    return { sep: '', ins: '', base: inf };
  }
  function conj(inf0) {
    const inf = String(inf0 || '').toLowerCase().trim();
    if (!/^\p{Ll}+(en|n)$/u.test(inf)) return null;
    const { sep, ins, base } = splitPrefix(inf);
    const pre = ins; // inseparable prefix stays attached
    let pr, pt, pp, aux, imp, k2 = '';
    const sp = SPEC[base];
    if (sp) {
      pr = sp.pr.split(' ').map(x => pre + x); pt = sp.pt.split(' ').map(x => pre + x); pp = sp.pp; aux = sp.a; k2 = sp.k2 || '';
      imp = sp.imp ? sp.imp.split(' · ') : null;
    } else {
      const st = base.replace(/(e?n)$/, '') || base;
      const stem = /(el|er)n$/.test(base) ? base.slice(0, -1) : st;
      const sg = STRONG[base];
      const e = needE(stem) ? 'e' : '';
      const ich = /eln$/.test(base) ? stem.slice(0, -2) + 'le' : stem + 'e';
      const wir = base;
      let du, er3;
      if (sg) {
        er3 = sg.p3;
        du = /(st|ßt|zt|xt)$/.test(sg.p3) && sib(stem) ? sg.p3 : (/[td]$/.test(stem) && !/et$/.test(sg.p3) ? sg.p3 + 'st' : sg.p3.replace(/t$/, '') + 'st');
        if (/[td]$/.test(stem) && /et$/.test(sg.p3)) du = sg.p3.replace(/et$/, 'est');
      } else {
        er3 = stem + e + 't';
        du = sib(stem) ? stem + 't' : stem + e + 'st';
      }
      pr = [ich, du, er3, wir, stem + e + 't', wir].map(x => pre + x);
      if (sg && !/te$/.test(sg.pt)) {
        const P = sg.pt, wn = /e$/.test(P) ? P + 'n' : P + 'en';
        pt = [P, /(s|ß|z|d|t)$/.test(P) ? P + 'est' : P + 'st', P, wn, /[dt]$/.test(P) ? P + 'et' : P + 't', wn].map(x => pre + x);
      } else {
        const P = sg ? sg.pt.replace(/e$/, '') : stem + e + 't';
        pt = [P + 'e', P + 'est', P + 'e', P + 'en', P + 'et', P + 'en'].map(x => pre + x);
      }
      if (sg) { pp = ins ? ins + sg.pp.replace(/^ge/, '') : sg.pp; aux = ins ? 'h' : sg.a; }
      else { pp = (/ieren$/.test(base) || ins || INSEP.some(p => base.startsWith(p) && base.length > p.length + 3) ? '' : 'ge') + stem + e + 't'; aux = 'h'; }
      const eToI = sg && /i/.test(sg.p3) && !/i/.test(stem) && /e/.test(stem);
      const duImp = eToI ? (/tt$/.test(sg.p3) ? sg.p3 : sg.p3.replace(/t$/, '')) : (/eln$/.test(base) ? ich : e ? stem + 'e' : stem);
      imp = [pre + duImp + '!', pre + stem + e + 't!', pre + base + ' Sie!'];
    }
    const S = sep ? ' … ' + sep : '';
    const full = sep + (pre ? inf.slice(sep.length) : base);
    return {
      inf: sep + (ins ? ins + base : base), sep,
      praes: pr.map(x => x + S), praet: pt.map(x => x + S),
      perf: (aux === 's' ? 'ist' : 'hat') + ' ' + sep + pp, aux,
      fut: 'wird ' + full, k2,
      imp: (imp || []).map(x => sep ? x.replace(/!$/, '').replace(/ Sie$/, '') + (x.includes(' Sie') ? ' Sie' : '') + ' ' + sep + '!' : x),
      known: !!(STRONG[base] || SPEC[base])
    };
  }
  let FIDX = null;
  function formIndex() {
    if (FIDX) return FIDX;
    FIDX = new Map();
    [...Object.keys(SPEC), ...Object.keys(STRONG)].forEach(inf => {
      const c = conj(inf); if (!c) return;
      [inf, ...c.praes, ...c.praet, c.perf.split(' ').pop(), c.k2, ...(c.imp || []).map(x => x.replace(/!.*$/, '').split(' ')[0])].forEach(f => { if (f) { const k = f.toLowerCase().replace(/!$/, ''); if (!FIDX.has(k)) FIDX.set(k, inf); } });
    });
    ['möchte', 'möchtest', 'möchten', 'möchtet'].forEach(f => FIDX.set(f, 'mögen'));
    return FIDX;
  }
  function lemma(word) {
    const w = String(word || '').toLowerCase().replace(/[^\p{L}]/gu, '');
    if (w.length < 2) return null;
    const I = formIndex();
    if (I.has(w)) return { inf: I.get(w), sure: true };
    for (const p of [...SEPP, ...INSEP]) if (w.startsWith(p) && I.has(w.slice(p.length))) return { inf: p + I.get(w.slice(p.length)), sure: true };
    const cands = [];
    const add = (x) => { if (x && x.length > 3 && !/een$/.test(x) && !cands.includes(x)) cands.push(x); };
    const addSt = (st) => { if (/[^aeiouäöü](el|er)$/.test(st)) { add(st + 'n'); add(st + 'en'); } else if (/e$/.test(st)) add(st + 'n'); else add(st + 'en'); };
    const sepRe = new RegExp('^(' + SEPP.join('|') + ')?ge(\\p{Ll}{2,})t$', 'u');
    let m = w.match(sepRe);
    if (m) addSt((m[1] || '') + m[2].replace(/([td])e$/, '$1'));
    if (/ieren$|[^e]en$|eln$|ern$/.test(w) && w.length > 4) add(w);
    ['etest', 'eten', 'etet', 'ete', 'est', 'et'].forEach(suf => { if (w.endsWith(suf)) { const st = w.slice(0, -suf.length); if (/[td]$/.test(st)) addSt(st); } });
    ['test', 'ten', 'tet', 'te', 'st', 't', 'e', 'en'].forEach(suf => { if (w.endsWith(suf)) addSt(w.slice(0, -suf.length)); });
    for (const c of cands) {
      const cj = conj(c); if (!cj) continue;
      const forms = [...cj.praes, ...cj.praet, cj.perf.split(' ').pop()].map(f => f.split(' … ')[0].toLowerCase());
      if (cj.sep) forms.push(...[...cj.praes, ...cj.praet].map(f => (cj.sep + f.split(' … ')[0]).toLowerCase()));
      if (forms.includes(w) || c === w) return { inf: c, sure: false };
    }
    return null;
  }
  function conjHtml(inf, note) {
    const c = conj(inf);
    if (!c) return `<p class="text-xs text-slate-500">"${esc(inf)}" üçün cədvəl qurula bilmədi.</p>`;
    const rows = (arr) => arr.map((f, i) => `<tr><td>${P6[i]}</td><td><b>${esc(f)}</b></td></tr>`).join('');
    return `<div class="text-[12px]">
      <p class="font-bold text-slate-900 text-sm">${esc(c.inf)} ${c.known ? '' : '<span class="text-[10px] font-normal text-amber-700">(qaydalı fel kimi hesablanıb — təxmini)</span>'}</p>
      ${note ? `<p class="text-[10.5px] text-slate-500">${esc(note)}</p>` : ''}
      ${c.sep ? `<p class="text-[10.5px] text-cyan-700">Ayrılan fel: "${esc(c.sep)}" cümlənin sonuna keçir.</p>` : ''}
      <p class="mt-1.5 font-semibold text-indigo-700">Präsens (indiki)</p><table class="lv-tbl">${rows(c.praes)}</table>
      <p class="mt-1.5 font-semibold text-indigo-700">Präteritum (keçmiş)</p><table class="lv-tbl">${rows(c.praet)}</table>
      <p class="mt-1.5 font-semibold text-indigo-700">Digər formalar</p><table class="lv-tbl">
        <tr><td>Perfekt</td><td><b>er ${esc(c.perf)}</b> <span class="text-slate-400">(${c.aux === 's' ? 'sein' : 'haben'} ilə)</span></td></tr>
        <tr><td>Futur I</td><td><b>er ${esc(c.fut)}</b></td></tr>
        ${c.k2 ? `<tr><td>Konjunktiv II</td><td><b>ich ${esc(c.k2)}</b> (nəzakətli/şərt)</td></tr>` : ''}
        ${c.imp.length ? `<tr><td>Əmr</td><td><b>${c.imp.map(esc).join(' · ')}</b></td></tr>` : ''}
      </table></div>`;
  }
  window.qdaVerb = { conj, lemma, html: conjHtml };

  // ================= 8. Modal fellər =================
  const MODAL = {
    können: ['bacarmaq, -a bilmək; imkan', 'Ich kann schwimmen. — Üzə bilirəm.'],
    müssen: ['məcbur olmaq, lazımdır', 'Ich muss arbeiten. — İşləməliyəm (məcburam).'],
    wollen: ['istəmək, niyyətində olmaq', 'Er will Arzt werden. — Həkim olmaq istəyir.'],
    sollen: ['-malı (başqasının tələbi, məsləhəti)', 'Du sollst mehr schlafen. — Daha çox yatmalısan.'],
    dürfen: ['icazəsi olmaq (olar)', 'Darf ich hier sitzen? — Burada otura bilərəmmi?'],
    mögen: ['xoşlamaq', 'Ich mag Kaffee. — Qəhvəni xoşlayıram.'],
    möchten: ['istərdim (nəzakətli istək)', 'Ich möchte einen Tee. — Bir çay istərdim.']
  };
  const MIDX = new Map();
  ['können', 'müssen', 'wollen', 'sollen', 'dürfen', 'mögen'].forEach(m => { const s = SPEC[m]; [m, ...s.pr.split(' '), ...s.pt.split(' '), s.pp].forEach(f => MIDX.set(f, m)); const k = s.k2; if (m !== 'mögen' && m !== 'wollen' && m !== 'sollen') ['', 'st', 'n', 't'].forEach(x => MIDX.set(k + x, m)); });
  ['möchte', 'möchtest', 'möchten', 'möchtet'].forEach(f => MIDX.set(f, 'möchten'));
  function findModals(text) {
    if (!isDe(text)) return [];
    const toks = String(text).toLowerCase().match(/\p{L}+/gu) || [];
    const out = [];
    toks.forEach(t => { const m = MIDX.get(t); if (m && !out.some(o => o.w === m)) out.push({ w: m, form: t, note: `${t} → ${m}: ${MODAL[m][0]}` }); });
    return out;
  }
  function modalInfoHtml(m) {
    const d = MODAL[m]; if (!d) return '';
    const base = m === 'möchten' ? 'mögen' : m;
    const s = SPEC[base];
    const pr = m === 'möchten' ? 'möchte möchtest möchte möchten möchtet möchten' : s.pr;
    return `<b>${esc(m)}</b> — ${esc(d[0])}<br><span class="text-slate-500">${pr.split(' ').map((f, i) => P6[i].split('/')[0] + ' ' + f).join(', ')}</span><br>
      <span class="text-slate-500">Keçmiş: ${esc(s.pt.split(' ')[0])}</span><br>Nümunə: <i>${esc(d[1])}</i><br>
      <span class="text-[10.5px] text-indigo-700">Qayda: modal fel 2-ci yerdə dəyişir, əsas fel məsdər formasında cümlənin sonuna gedir.</span>`;
  }
  window.qdaModal = { find: findModals, infoHtml: modalInfoHtml, list: Object.keys(MODAL) };

  // Söz izahı pəncərəsinə əlavə (cins + fel)
  window.qdaWordExtra = function (text, src) {
    if (src !== 'de' && !isDe(text) && !genderOf(text)) return '';
    let h = '';
    const g = genderOf(text);
    if (g) h += `<h4>Cinsi (artikl)</h4><div class="qx-box"><b style="color:${GCOL[g]}">${ART[g]} ${esc(text)}</b> — ${GAZ[g]}${GD[text] ? '' : ' <span class="text-[10px] text-slate-400">(təxmini)</span>'}</div>`;
    const mo = MIDX.get(String(text).toLowerCase());
    if (mo) h += `<h4>Modal fel</h4><div class="qx-box text-xs">${modalInfoHtml(mo)}</div>`;
    if (!/^\p{Lu}/u.test(text) || /^\p{Lu}/u.test(text) && !g) {
      const l = lemma(text);
      if (l) h += `<h4>Fel formaları</h4><div class="qx-box" data-lv-verbbox><button type="button" data-lv-verb="${esc(l.inf)}" class="sl-btn">🔁 ${esc(l.inf)} — cədvəli göstər</button>${l.sure ? '' : '<span class="text-[10px] text-slate-400"> (fel olduğu təxminidir)</span>'}</div>`;
    }
    return h;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lv-verb]');
    if (b) { const box = b.closest('[data-lv-verbbox]') || b.parentElement; box.innerHTML = conjHtml(b.dataset.lvVerb); return; }
    const g = e.target.closest('[data-lv-gender]');
    if (g) { e.preventDefault(); toggleGender(); }
  }, true);

  // ================= 9. Gündəlik hədəf və seriya =================
  const D_KEY = 'qda_daily_v1';
  const day = (d) => { const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  let D = lsGet(D_KEY, null) || { goalW: 10, goalM: 15, days: {}, last: -1 };
  const saveD = () => lsSet(D_KEY, D);
  const today = () => D.days[day()] || (D.days[day()] = { w: 0, m: 0, done: false });
  const learnedCount = () => { let k = 0; try { k = JSON.parse(localStorage.getItem('qda_known_words_v1') || '[]').length; } catch (e) {} return k + ((typeof state !== "undefined" && Array.isArray(state.vocab)) ? state.vocab.length : 0); };
  const metGoal = (r) => r && (r.w >= D.goalW || r.m >= D.goalM);
  function streak() {
    let n = 0; const d = new Date();
    if (!metGoal(D.days[day(d)])) d.setDate(d.getDate() - 1);
    while (metGoal(D.days[day(d)])) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  function tick(addMin) {
    const t = today();
    const c = learnedCount();
    if (D.last < 0 || D.last > c) D.last = c;
    if (c > D.last) { t.w += c - D.last; D.last = c; }
    if (addMin) t.m = Math.round((t.m + addMin) * 100) / 100;
    if (!t.done && metGoal(t)) { t.done = true; setTimeout(() => toast(`🎉 Bugünkü hədəf tamamlandı! Seriya: 🔥 ${streak()} gün`), 300); }
    const keys = Object.keys(D.days).sort(); if (keys.length > 120) keys.slice(0, keys.length - 120).forEach(k => delete D.days[k]);
    saveD(); updateDailyUI();
  }
  setInterval(() => {
    const vid = [...document.querySelectorAll('video')].some(v => !v.paused);
    const active = document.visibilityState === 'visible' && (Date.now() - lastAct < 120000 || vid);
    tick(active ? 0.25 : 0);
  }, 15000);
  setTimeout(() => tick(0), 1500);
  function dailyHtml() {
    const t = today(), s = streak();
    const bar = (v, g, col) => `<div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-2 rounded-full" style="width:${Math.min(100, v / g * 100)}%;background:${col}"></div></div>`;
    const week = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const r = D.days[day(d)]; week.push(`<div class="flex-1 text-center"><div class="mx-auto w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center" style="${metGoal(r) ? 'background:#f97316;color:#fff' : r && (r.w || r.m >= 1) ? 'background:#fed7aa;color:#9a3412' : 'background:#f1f5f9;color:#94a3b8'}">${metGoal(r) ? '✓' : d.getDate()}</div><div class="text-[9px] text-slate-400">${['B.', 'B.e', 'Ç.a', 'Ç.', 'C.a', 'C.', 'Ş.'][d.getDay()]}</div></div>`); }
    const opt = (arr, v, unit) => arr.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x} ${unit}</option>`).join('');
    return `<div class="flex items-center justify-between gap-2 mb-2"><h3 class="text-sm font-bold text-slate-900">🎯 Gündəlik hədəf</h3>
        <span class="text-sm font-black" style="color:${s ? '#ea580c' : '#94a3b8'}">🔥 ${s} gün</span></div>
      <div class="grid grid-cols-2 gap-2 mb-2 text-[11px]">
        <div><div class="flex justify-between mb-0.5"><span>📚 Söz: <b>${t.w}</b>/${D.goalW}</span></div>${bar(t.w, D.goalW, '#10b981')}</div>
        <div><div class="flex justify-between mb-0.5"><span>⏱ Dəqiqə: <b>${Math.floor(t.m)}</b>/${D.goalM}</span></div>${bar(t.m, D.goalM, '#6366f1')}</div>
      </div>
      <div class="flex gap-1 mb-2">${week.join('')}</div>
      <div class="flex gap-1.5 items-center text-[11px] text-slate-600">Hədəf:
        <select data-lv-goal="w" class="text-[11px] px-1 py-1 rounded border border-slate-200 bg-white">${opt([5, 10, 15, 20, 30, 50], D.goalW, 'söz')}</select>
        və ya <select data-lv-goal="m" class="text-[11px] px-1 py-1 rounded border border-slate-200 bg-white">${opt([5, 10, 15, 20, 30, 45, 60], D.goalM, 'dəq')}</select></div>
      <p class="text-[10px] text-slate-400 mt-1">Söz: "Bilirəm" və ya Dəftərə (Bilmirəm, ★) əlavə etdiyiniz hər söz sayılır. Dəqiqə: proqramda aktiv olduğunuz vaxt. İkisindən biri tamamlananda gün 🔥 seriyaya yazılır.</p>`;
  }
  function renderDaily(host, id, where) {
    if (!host) return;
    let c = $(id);
    if (!c) { host.insertAdjacentHTML(where || 'afterbegin', `<div id="${id}" class="bg-white border border-orange-200 rounded-xl p-3 mb-4 max-w-3xl mx-auto"><div data-lv-daily></div></div>`); c = $(id); }
    c.querySelector('[data-lv-daily]').innerHTML = dailyHtml();
  }
  function updateDailyUI() { document.querySelectorAll('[data-lv-daily]').forEach(c => { if (!c.contains(document.activeElement)) c.innerHTML = dailyHtml(); }); }
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-lv-goal]'); if (!s) return;
    if (s.dataset.lvGoal === 'w') D.goalW = +s.value; else D.goalM = +s.value;
    const t = today(); t.done = metGoal(t); saveD(); s.blur(); updateDailyUI();
  }, true);
  window.qdaDaily = { tick, streak, data: () => D };

  // ================= 10. Ən vacib sözlər (tezliyə görə) =================
  const F_KEY = 'qda_freq_src';
  function freqData(text) {
    const toks = String(text).toLowerCase().match(/\p{L}{2,}/gu) || [];
    const cnt = new Map(); toks.forEach(t => cnt.set(t, (cnt.get(t) || 0) + 1));
    const has = (w) => window.qdaKnown?.has(w);
    let kn = 0; cnt.forEach((n, w) => { if (has(w)) kn += n; });
    const list = [...cnt.entries()].filter(([w]) => !has(w)).sort((a, b) => b[1] - a[1]);
    return { total: toks.length, kn, list };
  }
  function freqHtml(srcId, limit, fixed) {
    const srcs = window.qdaPlan?.sources ? window.qdaPlan.sources() : [];
    let src = srcId, text, label;
    if (src !== 'all' && !srcs.some(o => o.id === src)) src = 'all';
    if (src === 'all') { text = srcs.map(o => o.text()).join('\n'); label = 'Bütün sənəd və videolar'; } else { const o = srcs.find(x => x.id === src); text = o.text(); label = o.name; }
    if (!String(text || '').trim()) return '<p class="text-xs text-slate-500 py-2">Əvvəl sənəd və ya altyazı yükləyin.</p>';
    const F = freqData(text);
    const pct = (a) => F.total ? Math.round(a / F.total * 1000) / 10 : 0;
    let acc = F.kn;
    const top = F.list.slice(0, limit);
    const rows = top.map(([w, n], i) => { acc += n; return `<div class="lv-row" data-lv-fw="${esc(w)}">
        <span class="w-6 text-[10px] text-slate-400 text-right shrink-0">${i + 1}</span>
        <button type="button" data-lv-fexp="${esc(w)}" class="flex-1 min-w-0 text-left"><b class="text-sm text-slate-900 tap-word" data-tap-word="${esc(w)}">${esc(w)}</b> <span class="text-[10px] text-slate-400">${n}× · →${pct(acc)}%</span><br><span data-lv-ftr class="text-[11px] text-emerald-700"></span></button>
        <button type="button" data-lv-fspk="${esc(w)}" class="sl-btn shrink-0">🔊</button>
        ${window.qdaKnown ? window.qdaKnown.btn(w) : ''}${window.qdaUnknown ? window.qdaUnknown.btn(w) : ''}</div>`; }).join('');
    return `<div data-lv-freq data-src="${esc(src)}" data-limit="${limit}" data-fixed="${fixed ? 1 : ''}">
      ${fixed ? `<p class="text-[11px] text-slate-500 mb-1">${esc(label)}</p>` : `<select data-lv-fsrc class="w-full text-xs px-2 py-1.5 mb-2 rounded-lg border border-slate-200 bg-white"><option value="all" ${src === 'all' ? 'selected' : ''}>Bütün sənəd və videolar</option>${srcs.map(o => `<option value="${esc(o.id)}" ${o.id === src ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`}
      <div class="rounded-lg p-2 mb-2 text-[12px]" style="background:#fefce8;border:1px solid #fde68a">İndi mətnin <b>${pct(F.kn)}%</b>-ni bilirsiniz. Aşağıdakı ${top.length} sözü öyrənsəniz → <b>${pct(acc)}%</b>.
        <span class="block text-[10.5px] text-amber-800 mt-0.5">Ən çox işlənən sözlər əvvəldir — hər biri mətnin böyük hissəsini açır. Sözə toxunun → tərcümə; "Bilirəm" → siyahıdan çıxır.</span></div>
      ${rows || '<p class="text-xs text-slate-500 text-center py-3">Bu mətndəki bütün sözləri bilirsiniz 🎉</p>'}
      ${F.list.length > limit ? `<button type="button" data-lv-fmore class="w-full mt-2 text-xs font-semibold py-2 rounded-lg bg-slate-100 text-slate-700">Daha 30 göstər (${F.list.length - limit} qalıb)</button>` : ''}
    </div>`;
  }
  function trPairFor(w) {
    const tl = localStorage.getItem('qda_vid_tl') || 'az';
    const sl = window.qdaLang?.guess(w) || (document.getElementById('translateLangPair')?.value || 'de|az').split('|')[0];
    return sl + '|' + tl;
  }
  document.addEventListener('click', async (e) => {
    const root = e.target.closest('[data-lv-freq]'); if (!root) return;
    const host = root.parentElement;
    const rerender = (lim) => { host.innerHTML = freqHtml(root.dataset.src, lim || +root.dataset.limit, !!root.dataset.fixed); };
    if (e.target.closest('[data-lv-fmore]')) { rerender(+root.dataset.limit + 30); return; }
    const sp = e.target.closest('[data-lv-fspk]'); if (sp) { try { speakText(sp.dataset.lvFspk, trPairFor(sp.dataset.lvFspk)); } catch (er) {} return; }
    const ex = e.target.closest('[data-lv-fexp]');
    if (ex) {
      e.stopPropagation();
      const w = ex.dataset.lvFexp, box = ex.querySelector('[data-lv-ftr]');
      if (box.textContent) { window.qdaExplain?.(w, ''); return; }
      box.textContent = '…';
      try { box.textContent = (await fetchTranslation(w, trPairFor(w))) || '—'; } catch (er) { box.textContent = '—'; }
      box.insertAdjacentHTML('beforeend', ' <span class="text-[10px] text-indigo-600">(yenə toxunun → ətraflı)</span>');
    }
  }, true);
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-lv-fsrc]'); if (!s) return;
    localStorage.setItem(F_KEY, s.value);
    const root = s.closest('[data-lv-freq]'); root.parentElement.innerHTML = freqHtml(s.value, 30, false);
  });
  function openFreq(srcId) {
    window.qdaSheet?.open(`<p class="text-base font-bold text-slate-900 mb-1">⭐ Ən vacib sözlər</p><div>${freqHtml(srcId, 30, true)}</div>`);
  }
  window.qdaFreq = { open: openFreq, data: freqData };


  // ================= Söz kartı: söz harada, hansı formada, hansı funksiyada keçir =================
  const QWD = new Set('wer wen wem wessen wo wohin woher wann warum weshalb wieso wie welche welcher welches welchen welchem wozu womit wofür worüber woran worauf wovon what who whom whose where when why how which'.split(' '));
  const ARTD = { der: 'müəyyən artikl (der — kişi cinsi; həmçinin qadın cinsi Dativ/Genitiv)', die: 'müəyyən artikl (die — qadın cinsi və ya cəm)', das: 'müəyyən artikl (das — orta cins)', dem: 'artikl — Dativ (kişi/orta cins)', den: 'artikl — Akkusativ (kişi) və ya Dativ cəm', des: 'artikl — Genitiv (kişi/orta)', ein: 'qeyri-müəyyən artikl (kişi/orta)', eine: 'qeyri-müəyyən artikl (qadın)', einen: 'qeyri-müəyyən artikl — Akkusativ (kişi)', einem: 'qeyri-müəyyən artikl — Dativ', einer: 'qeyri-müəyyən artikl — Dativ/Genitiv (qadın)' };
  function wordRoles(w) {
    const lw = w.toLowerCase(), out = [];
    if (ARTD[lw]) out.push(['Artikl', ARTD[lw]]);
    if (QWD.has(lw)) out.push(['Sual sözü', 'cümləni sual edir']);
    const mo = MIDX.get(lw); if (mo) out.push(['Modal fel', `${mo} — ${MODAL[mo][0]}`]);
    if (window.qdaPrep && window.qdaPrep.list.includes(lw)) out.push(['Sözönü / ayrılan hissə', window.qdaPrep.infoHtml(lw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160)]);
    const cap = w[0] + lw.slice(1);
    const g = genderOf(/^\p{Lu}/u.test(w) ? w : cap);
    if (g && /^\p{Lu}/u.test(w)) out.push(['İsim', `<b style="color:${GCOL[g]}">${ART[g]} ${esc(w)}</b> — ${GAZ[g]}`]);
    if (!ARTD[lw] && !mo && !QWD.has(lw)) { const l = lemma(lw); if (l && (l.sure || !/^\p{Lu}/u.test(w))) out.push(['Fel' + (l.sure ? '' : ' (ehtimal)'), `məsdər: <b>${esc(l.inf)}</b> <button type="button" data-lv-verb="${esc(l.inf)}" class="sl-btn">🔁 cədvəl</button>`]); }
    return out;
  }
  function formsOf(w, tokens) {
    const lw = w.toLowerCase();
    const lem = lemma(lw);
    const st = lw.length >= 4 ? lw.replace(/(en|er|es|e|n|s)$/, '') : lw;
    const set = new Map();
    tokens.forEach(t => {
      let ok = t === lw || (st.length >= 3 && t.startsWith(st) && t.length - st.length <= 4);
      if (!ok && lem && lem.sure && t[0] === lw[0]) { const l2 = lemma(t); ok = !!(l2 && l2.sure && l2.inf === lem.inf); }
      if (ok) set.set(t, (set.get(t) || 0) + 1);
    });
    return [...set.entries()].sort((a, b) => b[1] - a[1]);
  }
  function openWordCard(word) {
    let w = String(word || '').trim();
    if (!w || !window.qdaSheet) return;
    const docs = window.qdaAllSentences ? window.qdaAllSentences('docs') : [];
    const vids = window.qdaAllSentences ? window.qdaAllSentences('video') : [];
    const all = [...docs, ...vids];
    // Kiçik hərflə gəlibsə, amma mətndə həmişə böyük hərflə yazılırsa — isimdir (Hund)
    if (/^\p{Ll}/u.test(w)) {
      let low = 0, cap = 0; const C = w[0].toUpperCase() + w.slice(1);
      all.forEach(x => (x.text.match(/\p{L}+/gu) || []).forEach((t, i) => { if (t === w) low++; else if (t === C && i > 0) cap++; }));
      if (cap > 0 && low === 0) w = C;
    }
    const tokens = []; all.forEach(x => (x.text.toLowerCase().match(/\p{L}+/gu) || []).forEach(t => tokens.push(t)));
    const forms = formsOf(w, tokens);
    let onlyExact = false;
    const render = () => {
      const fset = new Set(onlyExact ? [w.toLowerCase()] : forms.map(f => f[0]));
      const hit = (t) => (t.toLowerCase().match(/\p{L}+/gu) || []).some(x => fset.has(x));
      const list = all.filter(x => hit(x.text));
      const bySrc = new Map(); list.forEach(x => { const k = x.meta.replace(/ · (səh\. \d+|\d+:\d+)$/, ''); bySrc.set(k, (bySrc.get(k) || 0) + 1); });
      const roles = wordRoles(w);
      window.qdaSheet.open(`<div data-lv-wcard>
        <div class="flex items-start justify-between gap-2"><div><p class="text-lg font-bold text-slate-900">${esc(w)}</p>
          <p class="text-[11px] text-indigo-700 font-semibold">${list.length} cümlədə · ${tokens.filter(t => fset.has(t)).length}× işlənib</p></div>
          <button type="button" data-lv-wexp class="sl-btn">ℹ️ Ətraflı izah</button></div>
        <p data-lv-wtr class="text-sm text-emerald-800 font-semibold mt-1">…</p>
        <div class="flex flex-wrap gap-1 mt-2">${window.qdaKnown ? window.qdaKnown.btn(w) : ''}${window.qdaUnknown ? window.qdaUnknown.btn(w) : ''}<button type="button" data-lv-wspk class="sl-btn">🔊</button></div>
        ${roles.length ? `<h4>Cümlədə funksiyası</h4><div class="qx-box text-xs space-y-1" data-lv-verbbox>${roles.map(r => `<p><b>${r[0]}:</b> ${r[1]}</p>`).join('')}</div>` : ''}
        ${forms.length > 1 ? `<h4>Formaları</h4><div class="qx-box flex flex-wrap gap-1">${forms.slice(0, 20).map(([f, n]) => `<span class="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800">${esc(f)} <b>${n}</b></span>`).join('')}
          <button type="button" data-lv-wexact class="text-[11px] px-2 py-0.5 rounded-full border border-slate-300 bg-white">${onlyExact ? '✓ Yalnız bu forma' : 'Bütün formalar ✓'}</button></div>` : ''}
        <h4>Harada keçir</h4><div class="qx-box text-xs">${bySrc.size ? [...bySrc.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<p>${esc(k)} — <b>${n}</b> cümlə</p>`).join('') : 'Tapılmadı'}</div>
        <h4>Cümlələr</h4><div data-lv-wlist>${window.qdaSentList ? window.qdaSentList(list, 'Cümlə tapılmadı.') : ''}</div></div>`);
      const sheet = document.getElementById('qdaSheet');
      const hl = () => sheet.querySelectorAll('.sl-item p.text-xs').forEach(p => { if (p.dataset.lvHl) return; p.dataset.lvHl = '1'; p.innerHTML = p.innerHTML.replace(/(\p{L}+)(?![^<]*>)/gu, (m) => fset.has(m.toLowerCase()) ? `<mark style="background:#fde68a;border-radius:3px;padding:0 1px">${m}</mark>` : m); });
      hl();
      new MutationObserver(hl).observe(sheet.querySelector('[data-lv-wlist]'), { childList: true, subtree: true });
      const pair = (window.qdaLang?.guess(w) || 'de') + '|' + (localStorage.getItem('qda_vid_tl') || 'az');
      fetchTranslation(w, pair).then(t => { const el = sheet.querySelector('[data-lv-wtr]'); if (el) el.textContent = t || ''; });
      sheet.querySelector('[data-lv-wcard]').addEventListener('click', (e) => {
        if (e.target.closest('[data-lv-wexact]')) { onlyExact = !onlyExact; render(); }
        else if (e.target.closest('[data-lv-wspk]')) { try { speakText(w, pair); } catch (er) {} }
        else if (e.target.closest('[data-lv-wexp]')) window.qdaExplain?.(w, list[0]?.text || '');
      });
    };
    render();
  }
  window.qdaWordCard = openWordCard;
  // "Ən çox / ən az təkrarlanan" siyahısında sözə toxunanda söz kartı açılsın
  document.addEventListener('click', (e) => {
    const t = e.target.closest('#splitStudyList p[data-split-sents]');
    if (!t) return;
    e.stopPropagation(); e.preventDefault();
    openWordCard(t.textContent.trim());
  }, true);

  // ================= Analiz kartları =================
  function cardShell(host, id, title, sub, where) {
    let c = $(id);
    if (!c) {
      const html = `<div id="${id}" class="bg-white border border-slate-200 rounded-xl p-4 mt-4"><h3 class="text-sm font-bold text-slate-900">${title}</h3><p class="text-[11px] text-slate-500 mb-2">${sub}</p><div data-body></div></div>`;
      const ref = where && $(where);
      if (ref) ref.insertAdjacentHTML('afterend', html); else host.insertAdjacentHTML('beforeend', html);
      c = $(id);
    }
    return c.querySelector('[data-body]');
  }
  let modalSrc = 'docs', modalW = '*';
  function renderModalCard(host) {
    const body = cardShell(host, 'modalCard', '💪 Modal fellər (können, müssen, wollen...)', 'Alman cümlələrində modal fellər: mənası, formaları və işləndiyi cümlələr');
    const all = (window.qdaAllSentences ? window.qdaAllSentences(modalSrc) : []).map(x => ({ ...x, hits: findModals(x.text) })).filter(x => x.hits.length);
    const cnt = {}; all.forEach(x => x.hits.forEach(h => cnt[h.w] = (cnt[h.w] || 0) + 1));
    if (modalW !== '*' && !cnt[modalW]) modalW = '*';
    const list = all.filter(x => modalW === '*' || x.hits.some(h => h.w === modalW));
    const chip = (k, n) => `<button type="button" data-lv-mw="${k}" class="text-[11px] font-bold px-2 py-0.5 rounded-full border" style="${modalW === k ? 'background:#be185d;color:#fff;border-color:#be185d' : 'background:#fff;color:#9d174d;border-color:#f9a8d4'}">${k === '*' ? 'Hamısı' : k} <span style="opacity:.7">${n}</span></button>`;
    const tab = (k, t) => `<button type="button" data-lv-msrc="${k}" class="flex-1 text-xs font-semibold py-1.5 rounded-lg" style="${modalSrc === k ? 'background:#be185d;color:#fff' : 'background:#f1f5f9;color:#475569'}">${t}</button>`;
    body.innerHTML = `<div class="flex gap-1 mb-2">${tab('docs', '📄 Sənədlər')}${tab('video', '🎬 Video')}</div>
      <div class="flex flex-wrap gap-1 mb-2">${chip('*', all.length)}${Object.keys(MODAL).filter(k => cnt[k]).map(k => chip(k, cnt[k])).join('')}</div>
      ${modalW !== '*' ? `<div class="text-[11.5px] bg-pink-50 border border-pink-100 rounded-md p-2 mb-2">${modalInfoHtml(modalW)}</div>` : ''}
      <div class="max-h-[420px] overflow-y-auto scroll-thin">${window.qdaSentList ? window.qdaSentList(list.slice(0, 200), 'Modal fel tapılmadı.') : list.slice(0, 200).map(x => `<p class="text-xs py-1 border-b border-slate-100">${esc(x.text)}</p>`).join('')}</div>`;
    body.onclick = (e) => {
      const a = e.target.closest('[data-lv-msrc]'); if (a) { modalSrc = a.dataset.lvMsrc; renderModalCard(host); return; }
      const b = e.target.closest('[data-lv-mw]'); if (b) { modalW = b.dataset.lvMw; renderModalCard(host); }
    };
  }
  function renderVerbCard(host) {
    const body = cardShell(host, 'verbCard', '🔁 Fel cədvəli', 'Fel yazın (istənilən formada: ging, gegangen, kann, rufe...) → bütün formaları');
    if (body.dataset.ready) return;
    body.dataset.ready = '1';
    body.innerHTML = `<div class="flex gap-1.5 mb-2"><input data-lv-vin type="search" placeholder="məs. gehen, ging, angerufen" class="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-400">
      <button type="button" data-lv-vgo class="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">Göstər</button></div><div data-lv-vout></div>`;
    const go = () => {
      const v = body.querySelector('[data-lv-vin]').value.trim();
      if (!v) return;
      const l = lemma(v);
      body.querySelector('[data-lv-vout]').innerHTML = l ? conjHtml(l.inf, l.inf !== v.toLowerCase() ? `"${v}" → ${l.inf}` : '') : '<p class="text-xs text-slate-500">Fel tanınmadı.</p>';
    };
    body.querySelector('[data-lv-vgo]').onclick = go;
    body.querySelector('[data-lv-vin]').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }
  function renderFreqCard(host) {
    const body = cardShell(host, 'freqCard', '⭐ Ən vacib sözlər', 'Mətndə ən çox işlənən, hələ bilmədiyiniz sözlər — əvvəl bunları öyrənin', 'planCard');
    if (!body.querySelector('[data-lv-freq]') || !body.contains(document.activeElement)) body.innerHTML = freqHtml(localStorage.getItem(F_KEY) || 'all', 30, false);
  }
  function renderLearnCards() {
    const host = $('tab-analysis'); if (!host) return;
    renderDaily(host, 'dailyCardA', 'afterbegin');
    renderFreqCard(host);
    renderVerbCard(host);
    renderModalCard(host);
  }
  // Sənəd paneli düymələri
  function addDocButtons() {
    const a = $('docPlanBtn');
    if (!a || $('docFreqBtn')) return;
    a.insertAdjacentHTML('afterend', `<button type="button" id="docFreqBtn" class="px-2 py-1 rounded-lg border border-yellow-300 bg-yellow-50 text-yellow-800 text-[11px] font-bold">⭐ Vacib sözlər</button><button type="button" data-lv-gender class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-bold">🎨 der/die/das</button>`);
    $('docFreqBtn').onclick = () => { if (!state.docs.some(d => d.id === state.activeDocId)) { toast('Əvvəl sənəd açın'); return; } openFreq('doc:' + state.activeDocId); };
    syncGBtns();
  }
  addDocButtons(); setTimeout(addDocButtons, 1000);

  const origSwitch = window.switchTab;
  if (typeof origSwitch === 'function') {
    window.switchTab = switchTab = function (tab) {
      const r = origSwitch.apply(this, arguments);
      try { if (tab === 'analysis') renderLearnCards(); if (tab === 'known') renderDaily($('tab-known'), 'dailyCardK', 'afterbegin'); if (tab === 'workspace') setTimeout(addDocButtons, 50); } catch (e) {}
      return r;
    };
  }
  const origAnalysis = window.renderAnalysis;
  if (typeof origAnalysis === 'function') {
    window.renderAnalysis = renderAnalysis = function () { const r = origAnalysis.apply(this, arguments); try { renderLearnCards(); } catch (e) {} return r; };
  }
  try { if ((typeof state !== "undefined" && state.activeTab) === 'analysis') renderLearnCards(); if ((typeof state !== "undefined" && state.activeTab) === 'known') renderDaily($('tab-known'), 'dailyCardK', 'afterbegin'); } catch (e) {}
  paintGAll();
})();
