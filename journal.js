/* جورنال اليوم — بيقرا journal/index.json ويعرض أعداد الجرايد */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var DATA = null;
  var PH = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#8d7bb8" stroke-width="1.6"><path d="M4 5h11a1 1 0 0 1 1 1v12a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5z"/><path d="M16 8h3a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2"/><path d="M7 8h5M7 11h5M7 14h5"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function render() {
    var okList = DATA.papers.filter(function (p) { return p.status === 'ok'; });
    $('dt').textContent = DATA.date_label || DATA.date || '';
    $('st').textContent = okList.length
      ? okList.length + ' جرايد متاحة النهاردة من ' + DATA.papers.length
      : 'مفيش أي جريدة متاحة النهاردة — الأسباب تحت';
    $('gen').textContent = 'آخر تحديث: ' + (DATA.generated_at || '');

    var btn = $('jbtn');
    btn.disabled = !okList.length;
    btn.onclick = function () {
      if (okList.length) { openPaper(okList[0]); }
    };

    var list = $('list');
    list.innerHTML = '';
    var avail = DATA.papers.filter(function (p) { return p.status === 'ok'; });
    var missing = DATA.papers.filter(function (p) { return p.status !== 'ok'; });
    avail.forEach(function (p) {
      var card = document.createElement('div');
      card.className = 'card' + (p.status === 'ok' ? '' : ' miss');
      if (p.status === 'ok') {
        var weekly = p.cadence === 'weekly';
        var meta;
        if (p.mode === 'screenshots') {
          var _n = (p.note || '').trim();
          if (_n.indexOf('صور من المتصفح') === 0 || _n.indexOf('صور من المتصفح') > -1) _n = '';
          meta = 'صور من المتصفح — ' + p.pages + ' من ' + (p.pages_total || p.pages) + ' صفحة' +
            (_n ? ' · ' + esc(_n) : '');
        } else {
          meta = (weekly ? 'أسبوعية · عدد ' + esc(p.issue_label || p.issue_date || '') + ' · ' : '') +
            p.pages + ' صفحة · PDF ' + (p.pdf_mb || '') + ' ميجا' +
            (p.note ? ' · ' + esc(p.note) : '');
        }
        card.innerHTML =
          '<img class="cv" loading="lazy" alt="' + esc(p.name) + '" src="' + esc(p.thumb) + '">' +
          '<div class="body">' +
            '<div class="nm">' + esc(p.name) +
              '<span class="badge ' + (weekly ? 'wk' : 'ok') + '">' + (weekly ? 'أسبوعية' : 'متاحة') + '</span></div>' +
            '<div class="meta">' + meta + '</div>' +
            '<div class="acts">' +
              '<button class="btn p" data-open="' + esc(p.id) + '">اقرأ العدد</button>' +
              (p.pdf ? '<a class="btn o" href="' + esc(p.pdf) + '" target="_blank" rel="noopener" download>تحميل PDF</a>' : '') +
            '</div>' +
          '</div>';
      } else {
        card.innerHTML =
          '<div class="ph">'+PH+'</div>' +
          '<div class="body">' +
            '<div class="nm">' + esc(p.name) + '<span class="badge no">العدد مش متاح النهاردة</span></div>' +
            '<div class="why">' + esc(p.reason || 'مش قادرين نجيب عدد النهاردة') + '</div>' +
          '</div>';
      }
      list.appendChild(card);
    });

    if (missing.length) {
      var box = document.createElement('details');
      box.className = 'missbox';
      var sum = document.createElement('summary');
      sum.textContent = 'مش متاح النهاردة (' + missing.length + ')';
      box.appendChild(sum);
      missing.forEach(function (p) {
        var row = document.createElement('div');
        row.className = 'mrow';
        row.innerHTML = '<b>' + esc(p.name) + '</b> — ' + esc(p.reason || 'مش قادرين نجيب عدد النهاردة');
        box.appendChild(row);
      });
      list.appendChild(box);
    }

    Array.prototype.forEach.call(list.querySelectorAll('[data-open]'), function (b) {
      b.onclick = function () {
        var p = DATA.papers.filter(function (x) { return x.id === b.getAttribute('data-open'); })[0];
        if (p) openPaper(p);
      };
    });
  }

  function openPaper(p) {
    var box = $('pages');
    box.innerHTML = '';
    for (var i = 1; i <= p.pages; i++) {
      var img = document.createElement('img');
      img.loading = i <= 2 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.alt = p.name + ' — صفحة ' + i;
      img.src = p.dir + '/page-' + pad(i) + '.jpg';
      box.appendChild(img);
    }
    var pg = document.createElement('div');
    pg.className = 'pg';
    pg.textContent = p.pages + ' صفحة';
    box.appendChild(pg);

    $('vt').textContent = p.name + ' — ' +
      (p.cadence === 'weekly' ? 'عدد ' + (p.issue_label || p.issue_date || '') : (DATA.date_label || DATA.date || ''));
    $('vp').href = p.pdf;
    $('vw').className = 'vw on';
    box.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }

  function closeViewer() {
    $('vw').className = 'vw';
    $('pages').innerHTML = '';
    document.body.style.overflow = '';
  }

  $('x').onclick = closeViewer;
  $('z').onclick = function () { $('vw').classList.toggle('zoom'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeViewer(); });

  fetch('journal/index.json?t=' + Date.now())
    .then(function (r) { if (!r.ok) throw new Error('no index'); return r.json(); })
    .then(function (d) {
      DATA = d;
      render();
    })
    .catch(function () {
      $('dt').textContent = 'جورنال اليوم';
      $('st').textContent = 'لسه مفيش أعداد منشورة. الأداة بتشتغل كل يوم ٥ الصبح.';
      $('jbtn').disabled = true;
      $('list').innerHTML = '<div class="card miss"><div class="ph">'+PH+'</div><div class="body">' +
        '<div class="nm">مفيش بيانات لسه</div><div class="why">جرّب تحديث الصفحة بعد شوية.</div></div></div>';
    });
})();
