/* Turns the <article class="jp"> pages into a notebook whose leaves flip as you scroll.
   Wide screens: two-page spreads (odd pages on the right, even on the left).
   Phones: one page at a time. */
(function () {
  var sec = document.querySelector('.journal'); if (!sec) return;
  var src = Array.prototype.slice.call(sec.querySelectorAll('.jpages > .jp'));
  var scroll = sec.querySelector('.jscroll'), stage = sec.querySelector('.jstage'), book = sec.querySelector('.book');
  var leaves = [], single = false, raf = 0;
  src.forEach(function (p, i) { var n = p.querySelector('.pn'); if (!n && !p.classList.contains('cover')) { n = document.createElement('span'); n.className = 'pn'; p.appendChild(n); } if (n) n.textContent = i; });
  function face(cls, page) { var f = document.createElement('div'); f.className = 'face ' + cls; if (page) f.appendChild(page.cloneNode(true)); else f.classList.add('blank'); return f; }
  function build() {
    single = innerWidth < 760;
    book.innerHTML = ''; leaves = [];
    var vw = innerWidth, vh = Math.max(innerHeight, screen.height * .8), ph = Math.min(vh * .78, single ? (vw * .86) * 1.38 : (vw * .9 / 2) * 1.38, 640), pw = ph / 1.38;
    book.style.setProperty('--bw', (pw * 2) + 'px'); book.style.setProperty('--bh', ph + 'px');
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
    scroll.style.height = (Math.max(1, leaves.length - 1) * 90 + 100) + 'vh';
    sec.classList.add('ready'); update();
  }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function update() {
    raf = 0;
    var r = scroll.getBoundingClientRect(), span = r.height - innerHeight;
    var turns = leaves.length - 1, p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) * turns : 0;
    for (var i = 0; i < leaves.length; i++) {
      var f = Math.max(0, Math.min(1, p - i)), e = ease(f);
      leaves[i].style.transform = 'rotateY(' + (-180 * e).toFixed(2) + 'deg)';
      leaves[i].style.zIndex = f < .5 ? 100 + leaves.length - i : 200 + i;
      var sh = Math.sin(e * Math.PI) * .9;
      leaves[i].firstChild.style.setProperty('--shade', sh.toFixed(3));
      leaves[i].lastChild.style.setProperty('--shade', sh.toFixed(3));
    }
    // a closed book sits centred; once open it centres the spread; phones always show the right page
    var pw = book.offsetWidth / 2, shift;
    if (single) shift = -pw / 2;
    else shift = p < 1 ? -pw / 2 * (1 - Math.min(1, p)) : 0;
    book.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  var t, lastW = innerWidth; addEventListener('resize', function () { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(t); t = setTimeout(build, 150); });
  build();
})();
