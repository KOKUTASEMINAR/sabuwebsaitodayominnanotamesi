/* KOKUTA SEMINAR — 碇スクロールバー / 宝箱 / ふわっと表示 */
{
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 碇（TOPページのみ：1〜3枚目のスクロールバー） ---------- */
  const anchor = document.querySelector('button.anchor');
  const rope = document.querySelector('.rope');
  const slides = [...document.querySelectorAll('[data-slide]')];

  if (anchor && rope && slides.length) {
    const tip = anchor.querySelector('.tip');
    const maxScroll = () => Math.max(1, root.scrollHeight - innerHeight);

    // 今いるスライド番号（0=TOP, 1=ABOUT, 2=ACTIVITY）
    const current = () => {
      const mid = scrollY + innerHeight / 2;
      let i = 0;
      slides.forEach((s, k) => { if (s.offsetTop <= mid) i = k; });
      return i;
    };

    const update = () => {
      const p = Math.min(1, Math.max(0, scrollY / maxScroll()));
      rope.style.setProperty('--p', p.toFixed(4));
      const last = current() === slides.length - 1;
      anchor.classList.toggle('ret', last);
      tip.textContent = last ? '▲ TOPへ戻る' : '▼ 次へ';
      anchor.setAttribute('aria-label', last ? 'TOPに戻る' : '次のセクションへ');
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();

    // ドラッグでスクロール（スクロールバーとして操作）
    let dragging = false, moved = false, startY = 0;
    const toScroll = (clientY) => {
      const r = rope.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (clientY - r.top - 26) / (r.height - 52)));
      scrollTo({ top: p * maxScroll(), behavior: 'instant' });
    };
    anchor.addEventListener('pointerdown', e => {
      dragging = true; moved = false; startY = e.clientY;
      anchor.setPointerCapture(e.pointerId);
    });
    anchor.addEventListener('pointermove', e => {
      if (!dragging) return;
      if (!moved && Math.abs(e.clientY - startY) > 6) { moved = true; anchor.classList.add('drag'); }
      if (moved) toScroll(e.clientY);
    });
    const end = () => { dragging = false; anchor.classList.remove('drag'); };
    anchor.addEventListener('pointerup', end);
    anchor.addEventListener('pointercancel', end);

    // クリック：3枚目なら1枚目に戻る／それ以外は次のスライドへ
    anchor.addEventListener('click', e => {
      if (moved) { moved = false; e.preventDefault(); return; }
      const i = current();
      const target = i === slides.length - 1 ? slides[0] : slides[i + 1];
      scrollTo({ top: target.offsetTop, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 背景：スクロールに合わせて 空→海中→深海 へなめらかに ---------- */
  const sea = document.querySelector('.sea');
  if (sea && slides.length) {
    const layers = [...sea.querySelectorAll('.bg')];
    const tint = sea.querySelector('.tint');
    const bubbles = sea.querySelector('.bubbles');
    const ease = x => x * x * (3 - 2 * x);               // なめらかな変化
    const clamp = x => Math.min(1, Math.max(0, x));
    const blend = () => {
      // t = 0（TOP）→ 1（ABOUT）→ 2（ACTIVITY）
      const pos = slides.map(s => s.offsetTop);
      const y = scrollY;
      let t = 0;
      for (let k = 0; k < pos.length - 1; k++) {
        if (y >= pos[k]) t = k + clamp((y - pos[k]) / Math.max(1, pos[k + 1] - pos[k]));
      }
      layers.forEach((l, k) => {
        // 入ってくる背景は下から、出ていく背景は上へ（潜っていくイメージ）
        const a = k === 0 ? 1 : ease(clamp((t - (k - 1) - 0.12) / 0.76));
        const out = clamp(t - k);                         // 次に切り替わる進み具合
        l.style.opacity = a.toFixed(3);
        l.style.transform = `translateY(${((1 - a) * 10 - ease(out) * 10).toFixed(2)}%) scale(${(1.06 - a * 0.06 + ease(out) * 0.04).toFixed(3)})`;
      });
      // 切り替えの真ん中で水の色が濃くなり、潜っていく感じに
      const f = t - Math.floor(t), mid = t >= 2 ? 0 : Math.sin(Math.PI * clamp((f - 0.1) / 0.8));
      tint.style.opacity = (mid * (t < 1 ? 0.85 : 0.92)).toFixed(3);
      bubbles.style.setProperty('--b', (mid * 0.9).toFixed(3));
    };
    addEventListener('scroll', blend, { passive: true });
    addEventListener('resize', blend);
    blend();
  }

  /* ---------- オープニング ---------- */
  const opening = document.getElementById('opening');
  if (opening && root.classList.contains('op-on')) {
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      opening.classList.add('hide');
      root.classList.remove('op-on');          // TOPの文字がここで浮かび上がる
      setTimeout(() => opening.remove(), 900);
    };
    setTimeout(finish, 3700);
    opening.addEventListener('click', finish);   // クリックでスキップ
  }

  /* ---------- ページ切り替え（波／泡） ---------- */
  const trans = document.querySelector('.trans');
  const go = (href, kind) => {
    if (reduce || !trans) { location.href = href; return; }
    try { sessionStorage.setItem('kt-trans', kind); } catch (e) {}
    if (kind === 'bubble') fillBubbles();
    root.classList.add('leave-' + kind);
    setTimeout(() => { location.href = href; }, kind === 'wave' ? 760 : 1250);
  };
  // 泡をたくさん作る（宝箱から移る時・移った先）
  const fillBubbles = () => {
    const box = trans && trans.querySelector('.bub');
    if (!box || box.childElementCount) return;
    let h = '';
    for (let i = 0; i < 46; i++) {
      const s = 8 + Math.random() * 46;
      h += `<i style="--l:${(Math.random() * 100).toFixed(1)}%;--s:${s.toFixed(0)}px;--d:${(1.1 + Math.random() * 1.2).toFixed(2)}s;--dl:${(Math.random() * 0.6).toFixed(2)}s;--sx:${(Math.random() * 60 - 30).toFixed(0)}px"></i>`;
    }
    box.innerHTML = h;
  };
  // 移った先のページ：波／泡が抜けていく
  if (/enter-/.test(root.className)) {
    if (root.classList.contains('enter-bubble')) fillBubbles();
    setTimeout(() => root.classList.remove('enter-wave', 'enter-bubble'), 1400);
  }
  // サイト内リンク（ヘッダー・ロゴ・戻るボタンなど）に波の切り替えを付ける
  const inSite = a => {
    const h = a.getAttribute('href') || '';
    return h && !h.startsWith('#') && !/^(https?:|mailto:|tel:)/.test(h) && !a.target && !a.classList.contains('chest');
  };
  document.querySelectorAll('a[href]').forEach(a => {
    if (!inSite(a)) return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      go(a.href, 'wave');
    });
  });

  /* ---------- 宝箱：クリックで大きく開き、光と金の粒 → 泡で次のページへ ---------- */
  document.querySelectorAll('.chest').forEach(c => {
    c.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      if (c.classList.contains('open')) return;
      if (reduce) { location.href = c.href; return; }
      c.classList.add('open');
      const box = c.querySelector('.tbox');
      let h = '';
      for (let i = 0; i < 38; i++) {
        const a = (-90 + (Math.random() - 0.5) * 150) * Math.PI / 180;  // 主に上向きに飛ぶ
        const r = 70 + Math.random() * 150;
        h += `<span class="spark${i % 5 === 0 ? ' star' : ''}" style="--tx:${(Math.cos(a) * r).toFixed(0)}px;--ty:${(Math.sin(a) * r).toFixed(0)}px;--s:${(5 + Math.random() * 9).toFixed(0)}px;--d:${(0.9 + Math.random() * 0.8).toFixed(2)}s;--dl:${(0.15 + Math.random() * 0.25).toFixed(2)}s"></span>`;
      }
      box.insertAdjacentHTML('beforeend', h);
      setTimeout(() => go(c.href, 'bubble'), 650);
    });
  });

  /* ---------- 丸窓：カーソルの位置に合わせて傾く ---------- */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.act-card').forEach(card => {
      const port = card.querySelector('.port');
      if (!port) return;
      card.addEventListener('pointermove', e => {
        const r = port.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        port.style.transform = `perspective(700px) rotateY(${(dx * 22).toFixed(1)}deg) rotateX(${(-dy * 22).toFixed(1)}deg) scale(1.05)`;
      });
      card.addEventListener('pointerleave', () => { port.style.transform = ''; });
    });
  }

  // 「戻る」でページが復元された時は元の状態に戻す
  addEventListener('pageshow', () => {
    root.classList.remove('leave-wave', 'leave-bubble', 'enter-wave', 'enter-bubble');
    document.querySelectorAll('.chest.open').forEach(c => c.classList.remove('open'));
    document.querySelectorAll('.spark').forEach(x => x.remove());
  });

  /* ---------- ふわっと表示 ---------- */
  const items = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('on'));
}
