(function () {
  var d = document, de = d.documentElement;
  de.classList.add('js');
  var q = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var t = d.querySelector('.nav-toggle');
  function setNav(open) {
    d.body.classList.toggle('nav-open', open);
    if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (t) {
    t.addEventListener('click', function () { setNav(!d.body.classList.contains('nav-open')); });
    d.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && d.body.classList.contains('nav-open')) { setNav(false); t.focus(); }
    });
    q('.sidebar a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  }
  var sb = d.querySelector('.sidebar'), cur = sb && sb.querySelector('a.current');
  if (cur && sb.clientHeight) sb.scrollTop = Math.max(0, cur.offsetTop - sb.clientHeight / 3);
  q('.example').forEach(function (ex) {
    var tabs = q('[role=tab]', ex), panels = q('figure', ex);
    if (!tabs.length) return;
    function show(i, focus) {
      tabs.forEach(function (b, j) {
        b.setAttribute('aria-selected', j === i ? 'true' : 'false');
        b.tabIndex = j === i ? 0 : -1;
        panels[j].hidden = j !== i;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); });
      b.addEventListener('keydown', function (ev) {
        var k = ev.key, n = tabs.length;
        if (k === 'ArrowRight') { ev.preventDefault(); show((i + 1) % n, true); }
        else if (k === 'ArrowLeft') { ev.preventDefault(); show((i + n - 1) % n, true); }
      });
    });
    show(0);
  });
  if (!('IntersectionObserver' in window)) return;
  var links = q('.toc a'), map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  var targets = q('main section[id]').filter(function (s) { return map[s.id]; });
  var seen = {};
  function mark() {
    var on = [], top = null, grp = null, sub = null;
    targets.forEach(function (s) {
      if (!seen[s.id]) return;
      if (s.classList.contains('prop')) { if (!sub) sub = s.id; }
      else if (s.classList.contains('prop-group-section')) { if (!grp) grp = s.id; }
      else if (!top) top = s.id;
    });
    [top, grp, sub].forEach(function (id) { if (id) on.push(map[id]); });
    if (window.innerHeight + window.scrollY >= d.body.scrollHeight - 2) {
      var tops = q('.toc > ul > li > a');
      on = tops.length ? [tops[tops.length - 1]] : on;
    }
    links.forEach(function (a) { a.classList.toggle('active', on.indexOf(a) >= 0); });
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
    mark();
  }, { rootMargin: '0px 0px -60% 0px' });
  targets.forEach(function (s) { io.observe(s); });
  window.addEventListener('scroll', mark, { passive: true });

})();

(function () {
  var d = document, data = window.QTMF_SEARCH || [];
  var forms = Array.prototype.slice.call(d.querySelectorAll('form.navbar-search'));
  if (!forms.length) return;
  var order = { Processor: 0, Guide: 1, Property: 2, Relationship: 3 };
  function search(query) {
    var q = query.toLowerCase().trim();
    if (q.length < 2) return null;
    var tokens = q.split(/\s+/), found = [];
    data.forEach(function (x, i) {
      var hay = (x.t + ' ' + x.s + ' ' + x.d + ' ' + (x.o || '') + ' ' + x.k).toLowerCase();
      for (var j = 0; j < tokens.length; j++) if (hay.indexOf(tokens[j]) < 0) return;
      var t = x.t.toLowerCase(), score = t.indexOf(q) === 0 ? 0 : t.indexOf(q) > 0 ? 1 : x.s.toLowerCase().indexOf(q) >= 0 ? 2 : 3;
      found.push({ x: x, score: score, i: i });
    });
    found.sort(function (a, b) { return a.score - b.score || order[a.x.k] - order[b.x.k] || a.i - b.i; });
    return found.slice(0, 8).map(function (f) { return f.x; });
  }
  function el(tag, cls, text) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  forms.forEach(function (form) {
    var input = form.querySelector('input'), list = form.querySelector('ul'), active = -1;
    function items() { return Array.prototype.slice.call(list.querySelectorAll('li[role=option]')); }
    function setActive(i) {
      var its = items();
      its.forEach(function (li, j) { li.classList.toggle('active', j === i); li.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      active = i;
      if (i >= 0) { input.setAttribute('aria-activedescendant', its[i].id); its[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function close() {
      list.hidden = true; list.textContent = ''; active = -1;
      input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
    }
    function render() {
      var res = search(input.value);
      list.textContent = '';
      if (res === null) { close(); return; }
      if (!res.length) {
        list.appendChild(el('li', 'search-empty', 'No match for \u201c' + input.value.trim() + '\u201d'));
      }
      res.forEach(function (x, i) {
        var li = el('li'), a = el('a');
        li.setAttribute('role', 'option'); li.id = list.id + '-opt-' + i;
        a.href = x.u; a.tabIndex = -1;
        var head = el('span', 'sr-title');
        head.appendChild(el('span', 'sr-name', x.t));
        head.appendChild(el('span', 'badge badge-neutral', x.k));
        a.appendChild(head);
        a.appendChild(el('span', 'sr-sub', x.s + ' \u00b7 ' + x.d));
        li.appendChild(a);
        li.addEventListener('mousemove', function () { setActive(i); });
        list.appendChild(li);
      });
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
      setActive(res.length ? 0 : -1);
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim().length > 1) render(); });
    input.addEventListener('keydown', function (ev) {
      var its = items();
      if (ev.key === 'ArrowDown' && its.length) { ev.preventDefault(); setActive((active + 1) % its.length); }
      else if (ev.key === 'ArrowUp' && its.length) { ev.preventDefault(); setActive((active + its.length - 1) % its.length); }
      else if (ev.key === 'Enter') {
        ev.preventDefault();
        var li = its[active >= 0 ? active : 0];
        if (li) window.location.href = li.querySelector('a').getAttribute('href');
      } else if (ev.key === 'Escape') { input.value = ''; close(); }
    });
    d.addEventListener('click', function (ev) { if (!form.contains(ev.target)) close(); });
  });
  d.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = ev.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    for (var i = 0; i < forms.length; i++) {
      var inp = forms[i].querySelector('input');
      if (inp.offsetParent !== null) { ev.preventDefault(); inp.focus(); return; }
    }
  });
})();
