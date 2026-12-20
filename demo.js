// Démo de BureauCache : tout est local (aucune requête, aucun stockage). Les noms sont fictifs.
(function () {
  'use strict';

  var COLORS = { app: '#3a7bd5', file: '#7a5ac8', game: '#d2691e', folder: '#2e9e6b' };
  var CATS = [['app', 'Applications'], ['file', 'Fichiers'], ['folder', 'Dossiers'], ['game', 'Jeux']];
  // uses : nombre d'ouvertures ; ago : il y a combien de jours la dernière (null = jamais) ; fav : en favori
  var items = [
    { id: 1, name: 'Navigateur Web', cat: 'app', uses: 48, ago: 0, fav: true, where: 'C:\\Programmes\\Navigateur' },
    { id: 2, name: 'Éditeur de texte', cat: 'app', uses: 31, ago: 1, fav: true, where: 'C:\\Programmes\\Editeur' },
    { id: 3, name: 'Calculatrice', cat: 'app', uses: 12, ago: 6, fav: false, where: 'C:\\Windows\\System32' },
    { id: 4, name: 'Terminal', cat: 'app', uses: 22, ago: 2, fav: false, where: 'C:\\Programmes\\Terminal' },
    { id: 5, name: 'Lecteur de musique', cat: 'app', uses: 5, ago: 40, fav: false, where: 'C:\\Programmes\\Musique' },
    { id: 6, name: 'Notes rapides', cat: 'app', uses: 17, ago: 3, fav: true, where: 'C:\\Programmes\\Notes' },
    { id: 7, name: 'Visionneuse d\'images', cat: 'app', uses: 0, ago: null, fav: false, where: 'C:\\Programmes\\Images' },
    { id: 8, name: 'Facture novembre.pdf', cat: 'file', uses: 4, ago: 9, fav: false, where: 'C:\\Users\\toi\\Documents\\Factures' },
    { id: 9, name: 'Budget 2026.xlsx', cat: 'file', uses: 9, ago: 1, fav: false, where: 'C:\\Users\\toi\\Documents' },
    { id: 10, name: 'Idées de site.docx', cat: 'file', uses: 2, ago: 75, fav: false, where: 'C:\\Users\\toi\\Documents' },
    { id: 11, name: 'Photos de vacances', cat: 'folder', uses: 6, ago: 14, fav: false, where: 'C:\\Users\\toi\\Images' },
    { id: 12, name: 'Projets', cat: 'folder', uses: 25, ago: 0, fav: false, where: 'C:\\Users\\toi\\Documents' },
    { id: 13, name: 'Aventure étoilée', cat: 'game', uses: 14, ago: 4, fav: false, where: 'C:\\Jeux\\Aventure' },
    { id: 14, name: 'Course de nuit', cat: 'game', uses: 0, ago: null, fav: false, where: 'C:\\Jeux\\Course' }
  ];
  var favOrder = [1, 2, 6];            // ordre manuel des favoris

  var $ = function (id) { return document.getElementById(id); };
  var listEl = $('list'), searchEl = $('search'), cardEl = $('card'), toastEl = $('toast'), padEl = $('padhints');
  var selId = null, cardTimer = null, toastTimer = null;

  function norm(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  // Mêmes règles que le vrai programme (ItemOrder) : jamais ouvert en dernier, puis nombre d'ouvertures, puis récence
  function cmpUse(mode, a, b) {
    if (mode === 0) return 0;
    var ua = a.uses > 0, ub = b.uses > 0;
    if (ua !== ub) return ua ? -1 : 1;
    if (!ua) return 0;
    if (mode === 1 && a.uses !== b.uses) return b.uses - a.uses;
    return a.ago - b.ago;
  }
  function byName(a, b) { return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }); }

  function visibleGroups() {
    var q = norm(searchEl.value.trim()), sort = +$('sort').value, fs = +$('favsort').value;
    var pool = items.filter(function (i) { return !q || norm(i.name).indexOf(q) >= 0; });
    var favs = pool.filter(function (i) { return i.fav; });
    if (fs === 0) favs.sort(function (a, b) { return favOrder.indexOf(a.id) - favOrder.indexOf(b.id); });
    else favs.sort(function (a, b) { return (fs === 1 ? byName(a, b) : cmpUse(fs - 1, a, b)) || favOrder.indexOf(a.id) - favOrder.indexOf(b.id); });
    var groups = [];
    if (favs.length) groups.push({ title: 'Favoris', items: favs });
    CATS.forEach(function (c) {
      var g = pool.filter(function (i) { return !i.fav && i.cat === c[0]; });
      g.sort(function (a, b) { return cmpUse(sort, a, b) || byName(a, b); });
      if (g.length) groups.push({ title: c[1], items: g });
    });
    return groups;
  }

  function flat(groups) { var out = []; groups.forEach(function (g) { out = out.concat(g.items); }); return out; }

  function render() {
    var groups = visibleGroups(), all = flat(groups);
    if (!all.some(function (i) { return i.id === selId; })) selId = all.length ? all[0].id : null;
    listEl.textContent = '';
    if (!all.length) { var e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Aucun résultat.'; listEl.appendChild(e); showCard(null); return; }
    groups.forEach(function (g) {
      var h = document.createElement('div'); h.className = 'group'; h.textContent = g.title; listEl.appendChild(h);
      g.items.forEach(function (it) {
        var row = document.createElement('div');
        row.className = 'item'; row.setAttribute('role', 'option'); row.dataset.id = it.id;
        row.setAttribute('aria-selected', it.id === selId ? 'true' : 'false');
        var dot = document.createElement('div'); dot.className = 'dot'; dot.style.background = COLORS[it.cat]; dot.textContent = it.name.charAt(0);
        var name = document.createElement('div'); name.className = 'name'; name.textContent = it.name;
        var star = document.createElement('button'); star.type = 'button'; star.className = 'star';
        star.setAttribute('aria-pressed', it.fav ? 'true' : 'false'); star.setAttribute('aria-label', (it.fav ? 'Retirer des favoris : ' : 'Mettre en favori : ') + it.name);
        star.textContent = it.fav ? '★' : '☆';
        star.addEventListener('click', function (ev) { ev.stopPropagation(); toggleFav(it); });
        row.appendChild(dot); row.appendChild(name); row.appendChild(star);
        row.addEventListener('click', function () { select(it.id); });
        row.addEventListener('dblclick', function () { open(it); });
        listEl.appendChild(row);
      });
    });
    scheduleCard();
  }

  function select(id) {
    selId = id;
    Array.prototype.forEach.call(listEl.querySelectorAll('.item'), function (r) {
      var on = +r.dataset.id === id; r.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) r.scrollIntoView({ block: 'nearest' });
    });
    scheduleCard();
  }

  function move(delta) {
    var all = flat(visibleGroups()); if (!all.length) return;
    var i = all.findIndex(function (x) { return x.id === selId; });
    select(all[Math.max(0, Math.min(all.length - 1, (i < 0 ? 0 : i + delta)))].id);
  }

  function jumpGroup(dir) {
    var groups = visibleGroups().filter(function (g) { return g.items.length; });
    var gi = groups.findIndex(function (g) { return g.items.some(function (x) { return x.id === selId; }); });
    if (gi < 0) return;
    select(groups[(gi + dir + groups.length) % groups.length].items[0].id);
  }

  function current() { return items.filter(function (i) { return i.id === selId; })[0] || null; }

  function ago(days) { return days === 0 ? 'aujourd\'hui' : days === 1 ? 'hier' : days < 31 ? 'il y a ' + days + ' jours' : days < 365 ? 'il y a ' + Math.max(1, Math.round(days / 30)) + ' mois' : 'il y a ' + Math.max(1, Math.round(days / 365)) + ' an(s)'; }

  // La carte vient 450 ms après le dernier déplacement, comme dans le vrai panneau
  function scheduleCard() { clearTimeout(cardTimer); cardTimer = setTimeout(function () { showCard(current()); }, 450); }

  function showCard(it) {
    cardEl.textContent = '';
    if (!it) { var p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Choisis un élément : sa carte de détails apparaît ici, comme dans le vrai panneau.'; cardEl.appendChild(p); return; }
    var big = document.createElement('div'); big.className = 'big'; big.style.background = COLORS[it.cat]; big.textContent = it.name.charAt(0);
    var h = document.createElement('h2'); h.textContent = it.name;
    cardEl.appendChild(big); cardEl.appendChild(h);
    var lines = [CATS.filter(function (c) { return c[0] === it.cat; })[0][1].replace(/s$/, ''),
                 it.uses > 0 ? 'Ouvert ' + it.uses + ' fois · dernier lancement ' + ago(it.ago) : 'Jamais ouvert depuis Lustr',
                 it.where];
    lines.forEach(function (t) { var p = document.createElement('p'); p.textContent = t; cardEl.appendChild(p); });
  }

  function toast(text) {
    toastEl.textContent = text; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2500);
  }

  function open(it) { it.uses += 1; it.ago = 0; toast('Ouvert : ' + it.name + ' (simulation, rien ne s\'ouvre)'); render(); select(it.id); }

  function toggleFav(it) {
    it.fav = !it.fav;
    if (it.fav && favOrder.indexOf(it.id) < 0) favOrder.push(it.id);
    if (!it.fav) favOrder = favOrder.filter(function (x) { return x !== it.id; });
    render();
  }

  function focusSearch() { searchEl.value = ''; searchEl.focus(); searchEl.select(); render(); }

  searchEl.addEventListener('input', render);
  $('sort').addEventListener('change', render);
  $('favsort').addEventListener('change', render);

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); focusSearch(); return; }
    var inSelect = e.target && e.target.tagName === 'SELECT';
    if (inSelect) return;
    var typing = e.target === searchEl;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { var c = current(); if (c && e.target.tagName !== 'BUTTON') { e.preventDefault(); open(c); } }
    else if (e.key === 'Escape' && typing) { searchEl.value = ''; render(); }
    else if (!typing && (e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.altKey) { var f = current(); if (f) { e.preventDefault(); toggleFav(f); } }
    else if (!typing && e.key === 'Tab' && e.target === listEl) { e.preventDefault(); jumpGroup(e.shiftKey ? -1 : 1); }
  });

  // ---------- Manette (Gamepad API) : boucle active uniquement lorsqu'une manette est connectée ----------
  var prev = {}, repeatAt = {}, padRaf = 0;
  function hasConnectedPad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) return pads[i];
    return null;
  }
  function padStep(now) {
    var pad = hasConnectedPad();
    if (!pad) { padRaf = 0; return; }
    var b = function (n) { return pad.buttons[n] && pad.buttons[n].pressed; };
    var ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    var now2 = { up: b(12) || ay < -0.5, down: b(13) || ay > 0.5, a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5) };
    var press = function (k) { var fresh = now2[k] && !prev[k]; if (fresh) repeatAt[k] = now + 420; return fresh; };
    var rep = function (k) { if (press(k)) return true; if (now2[k] && now >= repeatAt[k]) { repeatAt[k] = now + 110; return true; } return false; };
    var used = false;
    if (rep('down')) { move(1); used = true; }
    if (rep('up')) { move(-1); used = true; }
    if (press('a')) { var c = current(); if (c) open(c); used = true; }
    if (press('b')) { searchEl.value = ''; render(); used = true; }
    if (press('y')) { var f = current(); if (f) toggleFav(f); used = true; }
    if (press('x')) { var m = current(); if (m) toast('Menu de « ' + m.name + ' » (non simulé)'); used = true; }
    if (press('lb')) { jumpGroup(-1); used = true; }
    if (press('rb')) { jumpGroup(1); used = true; }
    prev = now2;
    if (used) padEl.hidden = false;
    padRaf = requestAnimationFrame(padStep);
  }
  function startPadLoop() { if (!padRaf && hasConnectedPad()) padRaf = requestAnimationFrame(padStep); }
  window.addEventListener('gamepadconnected', startPadLoop);
  window.addEventListener('gamepaddisconnected', function () {
    if (!hasConnectedPad() && padRaf) { cancelAnimationFrame(padRaf); padRaf = 0; padEl.hidden = true; }
  });
  // Une vraie souris reprend la main : le bandeau disparaît, comme dans le programme
  document.addEventListener('mousemove', function () { padEl.hidden = true; });
  startPadLoop();

  render();
})();
