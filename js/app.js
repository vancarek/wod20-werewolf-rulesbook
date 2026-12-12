/* W20 · Skrócone zasady — interakcje (bez zależności) */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var main = $('#tresc');
  var chapters = $$('.chapter', main);

  /* ---------- Kotwice przy nagłówkach ---------- */
  function headingTarget(h) {
    var box = h.closest('[id]');
    return box ? box.id : null;
  }
  $$('.chapter > h2, .rule > h3, .move > h4', main).forEach(function (h) {
    var id = headingTarget(h);
    if (!id) return;
    var a = document.createElement('a');
    a.className = 'anchor';
    a.href = '#' + id;
    a.setAttribute('aria-label', 'Link do tej sekcji');
    a.textContent = '#';
    h.appendChild(a);
  });

  /* ---------- Tabele jako karty: etykiety kolumn ---------- */
  $$('table.weapons', main).forEach(function (table) {
    var labels = $$('thead th', table).map(function (th) { return th.textContent.trim(); });
    $$('tbody tr', table).forEach(function (tr) {
      if (tr.classList.contains('group')) return;
      $$('td', tr).forEach(function (td, i) { td.setAttribute('data-label', labels[i] || ''); });
    });
    table.parentElement.classList.add('cards');
  });

  /* ---------- Spis treści ---------- */
  var tocList = $('#toc-list');
  var tocLinks = [];

  function cleanHeading(h) {
    var c = h.cloneNode(true);
    $$('.anchor', c).forEach(function (a) { a.remove(); });
    return c.innerHTML.trim();
  }

  chapters.forEach(function (ch) {
    var li = document.createElement('li');
    li.className = 'toc-ch';
    var a = document.createElement('a');
    a.href = '#' + ch.id;
    a.innerHTML = cleanHeading($('h2', ch));
    li.appendChild(a);
    tocLinks.push({ link: a, target: ch });

    var rules = $$(':scope > .rule', ch);
    if (rules.length) {
      var ol = document.createElement('ol');
      rules.forEach(function (rule) {
        var sub = document.createElement('li');
        var sa = document.createElement('a');
        sa.href = '#' + rule.id;
        sa.innerHTML = cleanHeading($('h3', rule));
        sub.appendChild(sa);
        ol.appendChild(sub);
        tocLinks.push({ link: sa, target: rule });
      });
      li.appendChild(ol);
    }
    tocList.appendChild(li);
  });

  /* ---------- Arkusz spisu treści ---------- */
  var sheet = $('#toc');
  var scrim = $('#scrim');
  var openBtn = $('#toc-open');

  function openSheet() {
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('sheet-open');
    var cur = $('a.is-current', tocList);
    if (cur) {
      tocList.scrollTop = Math.max(0, cur.offsetTop - tocList.clientHeight / 3);
    }
  }
  function closeSheet() {
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    scrim.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sheet-open');
  }
  openBtn.addEventListener('click', openSheet);
  $('#toc-close').addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  tocList.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeSheet();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet();
  });

  // Przeciągnięcie arkusza w dół zamyka go
  (function () {
    var startY = null;
    var head = $('.sheet-head', sheet);
    head.addEventListener('touchstart', function (e) { startY = e.touches[0].clientY; }, { passive: true });
    head.addEventListener('touchend', function (e) {
      if (startY !== null && e.changedTouches[0].clientY - startY > 50) closeSheet();
      startY = null;
    });
  })();

  /* ---------- Do góry ---------- */
  $('#to-top').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- Gdzie jestem (scrollspy) ---------- */
  var where = $('#where');
  var topbar = $('.topbar');
  var ticking = false;

  function plainHeading(el) {
    var h = $(':scope > h2, :scope > h3', el);
    if (!h) return '';
    var c = h.cloneNode(true);
    $$('.anchor', c).forEach(function (a) { a.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  function updateWhere() {
    ticking = false;
    // sekcja jest "bieżąca", gdy jej początek minął ~30% wysokości ekranu
    var line = Math.max(topbar.getBoundingClientRect().bottom + 24, window.innerHeight * 0.3);
    var current = null;
    for (var i = 0; i < tocLinks.length; i++) {
      var t = tocLinks[i].target;
      if (t.offsetParent === null) continue; // ukryte (np. filtr form)
      if (t.getBoundingClientRect().top <= line) current = tocLinks[i];
    }
    tocLinks.forEach(function (x) { x.link.classList.toggle('is-current', x === current); });
    where.textContent = current ? plainHeading(current.target) : 'Początek';
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateWhere); }
  }, { passive: true });
  window.addEventListener('resize', updateWhere);

  /* ---------- Wyszukiwanie: dialog na cały ekran z listą trafień ---------- */
  var FOLD = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z', '’': "'" };
  // Zamiana 1:1 (ta sama długość), więc indeksy w tekście złożonym = indeksy w oryginale
  function fold(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var l = s[i].toLowerCase();
      if (l.length !== 1) l = s[i];
      out += FOLD[l] || l;
    }
    return out;
  }
  function plainText(el) {
    var c = el.cloneNode(true);
    $$('.anchor', c).forEach(function (a) { a.remove(); });
    // komórki tabeli rozdziel separatorem, żeby wiersz czytał się jak jedna linia
    $$('td, th', c).forEach(function (td) { td.append(' · '); });
    return c.textContent.replace(/\s+/g, ' ').replace(/( · )+$/, '').trim();
  }

  // Indeks: akapity, punkty list, wiersze tabel, nagłówki i statystyki manewrów
  var index = [];
  $$('.chapter h2, .rule > h3, .move h4, .chapter p, .chapter li, .chapter tbody tr, .stats > div', main).forEach(function (el) {
    if (el.closest('.form-filter, .no-moves')) return;
    if (el.matches('p') && el.closest('li, .stats')) return; // bez duplikatów
    var text = plainText(el);
    if (!text) return;
    var ch = el.closest('.chapter');
    var rule = el.closest('.rule');
    var move = el.closest('.move');
    var crumb = [plainHeading(ch)];
    if (rule) crumb.push(plainHeading(rule));
    if (move && !el.matches('h4')) crumb.push(plainText($('h4', move)));
    index.push({ el: el, text: text, folded: fold(text), crumb: crumb });
  });

  var dialog = $('#search-dialog');
  var searchInput = $('#search');
  var results = $('#search-results');
  var status = $('#search-status');
  var searchOpenBtn = $('#search-open');
  var hint = status.textContent;
  var pushed = false;
  var pendingJump = null;
  var debounce;
  var MAX_HITS = 150;
  var CHEVRON = '<svg class="sd-sep" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  history.scrollRestoration = 'manual';

  function plural(n) {
    if (n === 1) return 'wynik';
    var d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && (t < 12 || t > 14)) ? 'wyniki' : 'wyników';
  }

  function crumbNode(parts) {
    var span = document.createElement('span');
    span.className = 'sd-crumb';
    parts.forEach(function (part, i) {
      if (i) span.insertAdjacentHTML('beforeend', CHEVRON);
      var t = document.createElement('span');
      t.textContent = part;
      span.appendChild(t);
    });
    return span;
  }

  function snippet(item, q) {
    var idx = item.folded.indexOf(q);
    var start = Math.max(0, idx - 28);
    if (start > 0) {
      var sp = item.text.lastIndexOf(' ', start);
      start = sp > idx - 40 ? sp + 1 : start;
    }
    var frag = document.createDocumentFragment();
    if (start > 0) frag.append('…');
    var pos = start;
    while (idx !== -1) {
      frag.append(item.text.slice(pos, idx));
      var m = document.createElement('mark');
      m.textContent = item.text.slice(idx, idx + q.length);
      frag.append(m);
      pos = idx + q.length;
      idx = item.folded.indexOf(q, pos);
    }
    frag.append(item.text.slice(pos));
    return frag;
  }

  function runSearch() {
    var q = fold(searchInput.value.trim());
    results.textContent = '';
    if (q.length < 2) { status.textContent = hint; return; }

    var hits = index.filter(function (it) { return it.folded.indexOf(q) !== -1; });
    if (!hits.length) {
      status.textContent = 'Nic nie znaleziono. Spróbuj innego słowa, np. soak, frenzy albo DC.';
      return;
    }
    status.textContent = hits.length + ' ' + plural(hits.length) +
      (hits.length > MAX_HITS ? ', pokazuję pierwsze ' + MAX_HITS + '. Doprecyzuj hasło.' : '');

    var frag = document.createDocumentFragment();
    hits.slice(0, MAX_HITS).forEach(function (it) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sd-hit';
      var line = document.createElement('span');
      line.className = 'sd-line';
      line.appendChild(snippet(it, q));
      btn.append(crumbNode(it.crumb), line);
      btn.addEventListener('click', function () { jumpTo(it.el); });
      li.appendChild(btn);
      frag.appendChild(li);
    });
    results.appendChild(frag);
    results.scrollTop = 0;
  }

  function openSearch() {
    if (dialog.open) return;
    closeSheet();
    dialog.showModal();
    searchInput.focus(); // synchronicznie po stuknięciu: na iOS otwiera klawiaturę
    searchInput.select();
    document.body.classList.add('dialog-open');
    history.pushState({ w20search: true }, '');
    pushed = true;
  }

  function finishClose() {
    if (dialog.open) dialog.close();
    document.body.classList.remove('dialog-open');
    if (pendingJump) {
      var el = pendingJump;
      pendingJump = null;
      requestAnimationFrame(function () { reveal(el); });
    } else {
      searchOpenBtn.focus({ preventScroll: true });
    }
  }

  // Zamknięcie cofa wpis w historii, więc systemowy "wstecz" na Androidzie
  // zamyka wyszukiwanie zamiast wychodzić ze strony.
  function closeSearch() {
    if (pushed) { pushed = false; history.back(); }
    else finishClose();
  }
  window.addEventListener('popstate', function () {
    if (dialog.open) { pushed = false; finishClose(); }
  });

  function reveal(el) {
    var mv = el.closest('.move');
    if (mv && mv.classList.contains('is-filtered')) {
      var all = $('.chip[data-form="all"]');
      if (all) all.click();
    }
    el.scrollIntoView({ block: 'center' });
    el.classList.remove('flash');
    void el.offsetWidth; // restart animacji
    el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 1900);
    updateWhere();
  }

  function jumpTo(el) {
    pendingJump = el;
    searchInput.blur();
    closeSearch();
  }

  searchOpenBtn.addEventListener('click', openSearch);
  $('#search-close').addEventListener('click', closeSearch);
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); closeSearch(); });
  searchInput.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(runSearch, 120);
  });
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') searchInput.blur(); // chowa klawiaturę, wyniki zostają
  });
  // przewijanie listy chowa klawiaturę, żeby było widać więcej wyników
  results.addEventListener('touchstart', function () {
    if (document.activeElement === searchInput) searchInput.blur();
  }, { passive: true });

  /* ---------- Komunikat (toast) ---------- */
  var toast = $('#toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    toast.classList.remove('is-out');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.add('is-out');
      toastTimer = setTimeout(function () { toast.hidden = true; }, 250);
    }, 2200);
  }

  /* ---------- Filtr manewrów wg formy ---------- */
  var chips = $$('.form-filter .chip');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var form = chip.getAttribute('data-form');
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('.move', main).forEach(function (mv) {
        var forms = (mv.getAttribute('data-forms') || '').split(/\s+/);
        mv.classList.toggle('is-filtered', form !== 'all' && forms.indexOf(form) === -1);
      });
      $$('.rule.moves', main).forEach(function (rule) {
        var visible = $$('.move:not(.is-filtered)', rule).length;
        var msg = $('.no-moves', rule);
        if (!msg) {
          msg = document.createElement('p');
          msg.className = 'no-moves';
          msg.textContent = 'Żaden manewr z tej grupy nie jest dostępny w tej formie.';
          $('.move-grid', rule).after(msg);
        }
        msg.hidden = visible > 0;
      });
      var bar = chip.parentElement;
      var left = bar.scrollLeft + (chip.getBoundingClientRect().left - bar.getBoundingClientRect().left) - (bar.clientWidth - chip.offsetWidth) / 2;
      bar.scrollLeft = Math.max(0, left);
      try { localStorage.setItem('w20-form', form); } catch (e) {}
    });
  });
  try {
    var savedForm = localStorage.getItem('w20-form');
    var savedChip = savedForm && $('.chip[data-form="' + savedForm + '"]');
    if (savedChip) savedChip.click();
  } catch (e) {}

  /* ---------- Nie wygaszaj ekranu (Wake Lock) ---------- */
  var wakeBtn = $('#wake-btn');
  var wakeLock = null;
  var wantWake = false;

  if ('wakeLock' in navigator) {
    wakeBtn.hidden = false;
    var setUi = function () {
      var on = !!wakeLock;
      wakeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      wakeBtn.setAttribute('aria-label', on ? 'Ekran nie wygasa – wyłącz' : 'Nie wygaszaj ekranu');
    };
    var acquire = function () {
      return navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        lock.addEventListener('release', function () { wakeLock = null; setUi(); });
        setUi();
      }).catch(function () { wakeLock = null; setUi(); });
    };
    wakeBtn.addEventListener('click', function () {
      if (wakeLock) {
        wantWake = false;
        wakeLock.release();
        showToast('Ekran może znów wygasać');
      } else {
        wantWake = true;
        acquire().then(function () {
          showToast(wakeLock ? 'Ekran nie zgaśnie, dopóki strona jest otwarta' : 'Nie udało się włączyć blokady ekranu');
        });
      }
    });
    // Blokada zwalnia się po zminimalizowaniu – przywróć po powrocie
    document.addEventListener('visibilitychange', function () {
      if (wantWake && !wakeLock && document.visibilityState === 'visible') acquire();
    });
    setUi();
  }

  /* ---------- Klawiatura ekranowa ---------- */
  // Na iOS i w nowszym Chrome na Androidzie klawiatura zasłania dół ekranu –
  // lista wyników w dialogu kończy się nad klawiaturą.
  if (window.visualViewport) {
    var vv = window.visualViewport;
    var rootStyle = document.documentElement.style;
    var placeBar = function () {
      var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      rootStyle.setProperty('--kb', kb > 80 ? kb + 'px' : '0px');
    };
    vv.addEventListener('resize', placeBar);
    vv.addEventListener('scroll', placeBar);
    placeBar();
  }

  /* ---------- Tryb offline ---------- */
  if ('serviceWorker' in navigator && window.isSecureContext) {
    // Po aktywacji nowej wersji odśwież stronę raz, żeby od razu
    // pokazać nowy wygląd (tylko przy aktualizacji, nie przy pierwszej wizycie).
    var hadController = !!navigator.serviceWorker.controller;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then(function (reg) { reg.update(); })
        .catch(function () {});
    });
  }

  updateWhere();
})();
