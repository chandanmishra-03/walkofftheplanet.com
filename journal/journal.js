/* Turns the <article class="jp"> pages into a notebook whose leaves flip as you scroll.
   Wide screens: two-page spreads (odd pages on the right, even on the left).
   Phones: one page at a time. */
(function () {
  var sec = document.querySelector('.journal'); if (!sec) return;
  var src = Array.prototype.slice.call(sec.querySelectorAll('.jpages > .jp'));
  var scroll = sec.querySelector('.jscroll'), stage = sec.querySelector('.jstage'), book = sec.querySelector('.book');
  var leaves = [], single = false, raf = 0, lastBack = false, built = false;
  // touch screens get per-word jitter only: far fewer elements for Safari to lay out
  var lite = matchMedia('(hover:none)').matches || innerWidth < 760;
  src.forEach(function (p, i) { var n = p.querySelector('.pn'); if (!n && !p.classList.contains('cover')) { n = document.createElement('span'); n.className = 'pn'; p.appendChild(n); } if (n) n.textContent = i; });
  // Handwriting: every letter sits a little differently, every word has its own pressure
  var seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function hand(el, big) {
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walk.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var fr = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (word) {
        if (!word) return; if (/^\s+$/.test(word)) { fr.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        w.style.setProperty('--o', (.78 + rnd() * .22).toFixed(2));
        w.style.display = 'inline-block'; w.style.transform = 'translateY(' + ((rnd() - .5) * 2.4).toFixed(1) + 'px) rotate(' + ((rnd() - .5) * 2.2).toFixed(1) + 'deg)';
        if (lite && !big) { w.textContent = word; fr.appendChild(w); return; }
        for (var i = 0; i < word.length; i++) {
          var c = document.createElement('span'); c.className = 'c'; c.textContent = word[i];
          c.style.transform = 'translateY(' + ((rnd() - .5) * (big ? 3 : 1.6)).toFixed(1) + 'px) rotate(' + ((rnd() - .5) * (big ? 8 : 5)).toFixed(1) + 'deg)';
          c.style.fontSize = ((big ? 90 : 94) + rnd() * (big ? 20 : 12)).toFixed(0) + '%';
          if (!big) c.style.fontWeight = (rnd() < .3 ? 500 : 400);
          w.appendChild(c);
        }
        fr.appendChild(w);
      });
      t.parentNode.replaceChild(fr, t);
    });
  }
  function face(cls, page) {
    var f = document.createElement('div'); f.className = 'face ' + cls;
    if (page) { var c = page.cloneNode(true); seed = 7 + src.indexOf(page) * 131;
      c.querySelectorAll('p,.date,.note').forEach(function (e) { hand(e, false); e.style.transform = 'rotate(' + ((rnd() - .5) * 1.2).toFixed(2) + 'deg)'; e.style.marginLeft = (rnd() * 6).toFixed(1) + 'px'; });
      c.querySelectorAll('h3').forEach(function (e) { hand(e, true); });
      f.appendChild(c); }
    else f.classList.add('blank');
    return f;
  }
  function build() {
    single = innerWidth < 760;
    book.innerHTML = ''; leaves = [];
    var vw = innerWidth, vh = Math.max(innerHeight, screen.height * .8), ph = Math.min(vh * .78, single ? (vw * .86) * 1.38 : (vw * .9 / 2) * 1.38, 640), pw = ph / 1.38;
    book.style.setProperty('--bw', (pw * 2) + 'px'); book.style.setProperty('--pw', pw + 'px'); book.style.setProperty('--bh', ph + 'px');
    stage.classList.toggle('single', single);
    var step = single ? 1 : 2;
    for (var i = 0; i < src.length; i += step) {
      var l = document.createElement('div'); l.className = 'leaf';
      l.appendChild(face('front', src[i]));
      var back = single ? null : src[i + 1];
      var b = face('back', back); if (i === 0 && !back) b.classList.add('coverback');
      l.appendChild(b);
      book.appendChild(l); leaves.push(l);
    }
    // the last leaf stays on the right so the story ends on an open spread
    lastBack = !single && src.length % 2 === 0;
    scroll.style.height = (Math.max(1, leaves.length - (lastBack ? 0 : 1)) * 90 + 100) + 'vh';
    built = true; sec.classList.add('ready'); update();
  }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function update() {
    raf = 0;
    var r = scroll.getBoundingClientRect(), span = r.height - innerHeight;
    var turns = leaves.length - (lastBack ? 0 : 1), p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) * turns : 0;
    for (var i = 0; i < leaves.length; i++) {
      var f = Math.max(0, Math.min(1, p - i)), e = ease(f);
      leaves[i].style.transform = 'rotateY(' + (-180 * e).toFixed(2) + 'deg)';
      leaves[i].style.zIndex = f < .5 ? 100 + leaves.length - i : 200 + i;
      // only the leaves around the open spread are drawn
      var off = i < Math.floor(p) - 1 || i > Math.floor(p) + 1;
      if (off !== leaves[i].classList.contains('off')) leaves[i].classList.toggle('off', off);
      var sh = Math.sin(e * Math.PI) * .9;
      leaves[i].firstChild.style.setProperty('--shade', sh.toFixed(3));
      leaves[i].lastChild.style.setProperty('--shade', sh.toFixed(3));
    }
    // a closed book sits centred; once open it centres the spread; phones always show the right page
    var pw = book.offsetWidth / 2, shift;
    if (single) shift = -pw / 2;
    else if (p < 1) shift = -pw / 2 * (1 - p);
    else if (lastBack && p > leaves.length - 1) shift = pw / 2 * (p - (leaves.length - 1));
    else shift = 0;
    book.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
  }
  addEventListener('scroll', function () { if (built && !raf) raf = requestAnimationFrame(update); }, { passive: true });
  var t, lastW = innerWidth; addEventListener('resize', function () { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(t); t = setTimeout(function () { if (built) build(); }, 150); });
  // build the book only when the reader gets near it
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); build(); } }, { rootMargin: '150% 0px' });
    io.observe(sec);
  } else build();
})();
