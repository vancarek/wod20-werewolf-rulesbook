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
    if (e.target.closest('a')) {
      if (searchInput.value) clearSearch();
      closeSheet();
    }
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
    var line = topbar.getBoundingClientRect().bottom + 24;
    var current = null;
    for (var i = 0; i < tocLinks.length; i++) {
      var t = tocLinks[i].target;
      if (t.offsetParent === null) continue; // ukryte przez wyszukiwanie
      if (t.getBoundingClientRect().top <= line) current = tocLinks[i];
    }
    tocLinks.forEach(function (x) { x.link.classList.toggle('is-current', x === current); });
    where.textContent = current ? plainHeading(current.target) : 'Początek';
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateWhere); }
  }, { passive: true });
  window.addEventListener('resize', updateWhere);

  /* ---------- Wyszukiwanie (bez polskich znaków też działa) ---------- */
  var FOLD = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z', '’': "'" };
  function fold(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var l = s[i].toLowerCase();
      if (l.length !== 1) l = s[i];
      out += FOLD[l] || l;
    }
    return out;
  }

  var searchInput = $('#search');
  var noResults = $('#no-results');
  var debounce;

  function clearMarks() {
    $$('mark', main).forEach(function (m) {
      var parent = m.parentNode;
      parent.replaceChild(document.createTextNode(m.textContent), m);
      parent.normalize();
    });
  }

  function highlight(root, q) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (p.closest('.anchor, .is-hidden, .is-filtered')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      var f = fold(text);
      var idx = f.indexOf(q);
      if (idx === -1) return;
      var frag = document.createDocumentFragment();
      var last = 0;
      while (idx !== -1) {
        frag.appendChild(document.createTextNode(text.slice(last, idx)));
        var m = document.createElement('mark');
        m.textContent = text.slice(idx, idx + q.length);
        frag.appendChild(m);
        last = idx + q.length;
        idx = f.indexOf(q, last);
      }
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  function textOf(el, skipSelector) {
    if (!skipSelector) return fold(el.textContent);
    var c = el.cloneNode(true);
    $$(skipSelector, c).forEach(function (x) { x.remove(); });
    return fold(c.textContent);
  }

  function showAll() {
    $$('.is-hidden', main).forEach(function (el) { el.classList.remove('is-hidden'); });
  }

  function runSearch() {
    var raw = searchInput.value.trim();
    var q = fold(raw);
    clearMarks();
    showAll();

    if (q.length < 2) {
      document.body.classList.remove('searching');
      noResults.hidden = true;
      updateWhere();
      return;
    }
    document.body.classList.add('searching');
    var anyChapter = false;

    chapters.forEach(function (ch) {
      var h2Match = textOf($('h2', ch)).indexOf(q) !== -1;
      var rules = $$(':scope > .rule', ch);
      var introMatch = textOf(ch, ':scope > .rule').indexOf(q) !== -1;
      var anyRule = false;

      rules.forEach(function (rule) {
        var moves = $$('.move', rule);
        var visible;
        if (h2Match) {
          visible = true;
        } else if (moves.length) {
          var headMatch = textOf(rule, '.move, .no-moves').indexOf(q) !== -1;
          var anyMove = false;
          moves.forEach(function (mv) {
            var hit = headMatch || textOf(mv).indexOf(q) !== -1;
            mv.classList.toggle('is-hidden', !hit);
            if (hit) anyMove = true;
          });
          visible = anyMove;
        } else {
          visible = textOf(rule).indexOf(q) !== -1;
        }
        rule.classList.toggle('is-hidden', !visible);
        if (visible) anyRule = true;
      });

      // Wstęp rozdziału (tekst poza .rule) pokazujemy tylko, gdy pasuje
      $$(':scope > :not(.rule):not(h2)', ch).forEach(function (el) {
        var keep = h2Match || textOf(el).indexOf(q) !== -1;
        el.classList.toggle('is-hidden', !keep);
      });

      var chVisible = h2Match || introMatch || anyRule;
      ch.classList.toggle('is-hidden', !chVisible);
      if (chVisible) anyChapter = true;
    });

    noResults.hidden = anyChapter;
    if (anyChapter) highlight(main, q);
    window.scrollTo(0, 0);
    updateWhere();
  }

  function clearSearch() {
    searchInput.value = '';
    runSearch();
  }

  searchInput.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(runSearch, 160);
  });
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { clearSearch(); searchInput.blur(); }
    if (e.key === 'Enter') searchInput.blur(); // chowa klawiaturę na telefonie
  });
  // Kliknięcie w link podczas szukania: pokaż całą stronę i przejdź do celu
  main.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || !searchInput.value) return;
    var id = a.getAttribute('href').slice(1);
    clearSearch();
    var t = document.getElementById(id);
    if (t) { e.preventDefault(); t.scrollIntoView(); history.replaceState(null, '', '#' + id); }
  });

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
    var label = $('.wake-label', wakeBtn);
    var setUi = function () {
      var on = !!wakeLock;
      wakeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.textContent = on ? 'Nie gaś ✓' : 'Nie gaś';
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
      } else {
        wantWake = true;
        acquire();
      }
    });
    // Blokada zwalnia się po zminimalizowaniu – przywróć po powrocie
    document.addEventListener('visibilitychange', function () {
      if (wantWake && !wakeLock && document.visibilityState === 'visible') acquire();
    });
    setUi();
  }

  /* ---------- Dolny pasek nad klawiaturą ekranową ---------- */
  // Na iOS i w nowszym Chrome na Androidzie klawiatura zasłania elementy
  // przyklejone do dołu – podnosimy pasek o jej wysokość.
  if (window.visualViewport) {
    var vv = window.visualViewport;
    var rootStyle = document.documentElement.style;
    var placeBar = function () {
      var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      var open = kb > 80;
      rootStyle.setProperty('--kb', open ? kb + 'px' : '0px');
      document.body.classList.toggle('kb-open', open);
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
