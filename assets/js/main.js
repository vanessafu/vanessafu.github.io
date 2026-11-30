/* =================================================================
   Organic Computational Aesthetics — behaviour
   · generative botanical/neural specimen (hero)
   · small generative glyphs (research, projects, interests)
   · nav, scroll-spy, reveal, publication toggles
   ================================================================= */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svgEl = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // Deterministic PRNG so a seed always grows the same plant.
  const mulberry32 = (a) => () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const f = (n) => Math.round(n * 10) / 10;

  /* ---------------------------------------------------------------
     Hero specimen: a branching plant above ground (growth),
     neuron-like roots below (structure), faint synapses between tips.
     --------------------------------------------------------------- */
  const BLOOM_COLORS = [
    ['#9DB2C6', .38], // pale weathered blue (the blue flowers)
    ['#A58B9E', .24], // dusty mauve
    ['#C68F9C', .2],  // faded rose
    ['#E4D99C', .1],  // pale butter
    ['#B9C4B2', .08], // sage
  ];
  const pick = (R, weighted) => {
    let x = R();
    for (const [v, w] of weighted) { if ((x -= w) <= 0) return v; }
    return weighted[0][0];
  };

  // Returns the seed actually used: seeds that grow too sparse / too dense are skipped.
  function growSpecimen(svg, seed, attempt = 0) {
    const R = mulberry32(seed);
    svg.classList.remove('grown');
    svg.textContent = '';

    const W = 600, GROUND = 540, CX = 300;
    const defs = svgEl('defs', {}, svg);
    const soft = svgEl('filter', { id: 'sp-soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    svgEl('feGaussianBlur', { stdDeviation: '1.5' }, soft);
    const haze = svgEl('filter', { id: 'sp-haze', x: '-150%', y: '-150%', width: '400%', height: '400%' }, defs);
    svgEl('feGaussianBlur', { stdDeviation: '16' }, haze);

    const gHalo = svgEl('g', {}, svg);
    const gAxis = svgEl('g', {}, svg);
    const gSyn = svgEl('g', {}, svg);
    const gRoot = svgEl('g', {}, svg);
    const gStem = svgEl('g', {}, svg);
    const gNode = svgEl('g', {}, svg);
    const gBloom = svgEl('g', { filter: 'url(#sp-soft)' }, svg);

    const STEP = reduceMotion ? 0 : 0.2; // seconds per generation
    const tips = [];

    function segment(group, x, y, a, len, w, gen, cls) {
      const bend = (R() - 0.5) * 0.7;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      const mx = (x + x2) / 2 + Math.cos(a + Math.PI / 2) * len * bend * 0.5;
      const my = (y + y2) / 2 + Math.sin(a + Math.PI / 2) * len * bend * 0.5;
      const p = svgEl('path', {
        d: `M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`,
        class: `seg ${cls}`, 'stroke-width': f(w), pathLength: 1,
      }, group);
      p.style.transitionDelay = `${gen * STEP}s`;
      if (cls === 'root') p.style.opacity = (0.75 - gen * 0.08).toFixed(2);
      return [x2, y2];
    }

    function stem(x, y, a, len, depth, gen, w) {
      const [x2, y2] = segment(gStem, x, y, a, len, w, gen, 'stem');
      if (depth === 0 || (gen > 1 && depth < 4 && R() < 0.22)) { tips.push({ x: x2, y: y2, gen: gen + 1 }); return; }
      if (gen > 0 && gen < 4 && R() < 0.6) {
        const n = svgEl('circle', { cx: f(x2), cy: f(y2), r: 2.4, class: 'node' }, gNode);
        n.style.transitionDelay = `${(gen + 1) * STEP}s`;
      }
      // sometimes a single curving continuation instead of a fork — keeps it airy
      const kids = gen > 0 && R() < 0.22 ? 1 : 2;
      const spread = 0.3 + R() * 0.38;
      for (let i = 0; i < kids; i++) {
        let na = kids === 1 ? a + (R() - 0.5) * 0.5 : a + (i ? 1 : -1) * spread + (R() - 0.5) * 0.25;
        na += (-Math.PI / 2 - na) * 0.05; // gentle phototropism
        stem(x2, y2, na, len * (0.74 + R() * 0.14), depth - 1, gen + 1, Math.max(w * 0.74, 0.6));
      }
    }

    function root(x, y, a, len, depth, gen, w) {
      const [x2, y2] = segment(gRoot, x, y, a, len, w, gen, 'root');
      if (depth === 0) {
        if (R() < 0.4) {
          const d = svgEl('circle', { cx: f(x2), cy: f(y2), r: 1.6, class: 'node' }, gNode);
          d.style.transitionDelay = `${(gen + 1) * STEP}s`;
        }
        return;
      }
      const kids = R() < 0.35 ? 3 : 2;
      for (let i = 0; i < kids; i++) {
        let na = a + (i - (kids - 1) / 2) * (0.55 + R() * 0.45) + (R() - 0.5) * 0.3;
        na += (Math.PI / 2 - na) * 0.06;
        root(x2, y2, na, len * (0.72 + R() * 0.14), depth - 1, gen + 1, Math.max(w * 0.72, 0.5));
      }
    }

    // ground + measurement ticks — a quiet scientific diagram
    svgEl('line', { x1: 40, y1: GROUND, x2: W - 40, y2: GROUND, class: 'ground' }, gAxis);
    for (let x = 60; x <= W - 60; x += 40) {
      svgEl('line', { x1: x, y1: GROUND, x2: x, y2: GROUND + (x % 120 === 60 ? 7 : 4), class: 'tick' }, gAxis);
    }

    const base = CX + (R() - 0.5) * 40;
    stem(base, GROUND, -Math.PI / 2 + (R() - 0.5) * 0.18, 118 + R() * 18, 5, 0, 2.4);
    root(base, GROUND, Math.PI / 2, 46, 4, 0, 1.6);

    if ((tips.length < 11 || tips.length > 26) && attempt < 12) {
      return growSpecimen(svg, seed + 7919, attempt + 1);
    }

    // synapses: faint dashed links between nearby tips (a graph hidden in a plant)
    const near = [];
    for (let i = 0; i < tips.length; i++) {
      for (let j = i + 1; j < tips.length; j++) {
        const d = Math.hypot(tips[i].x - tips[j].x, tips[i].y - tips[j].y);
        if (d > 50 && d < 150) near.push([i, j]);
      }
    }
    for (let k = 0; k < Math.min(7, near.length); k++) {
      const [i, j] = near[Math.floor(R() * near.length)];
      const a = tips[i], b = tips[j];
      const s = svgEl('path', {
        d: `M${f(a.x)} ${f(a.y)}Q${f((a.x + b.x) / 2)} ${f(Math.min(a.y, b.y) - 30)} ${f(b.x)} ${f(b.y)}`,
        class: 'synapse',
      }, gSyn);
      s.style.transitionDelay = `${(Math.max(a.gen, b.gen) + 1.5) * STEP}s`;
    }

    // blossoms at the tips — soft-focus, like flowers behind frosted glass
    tips.forEach((t) => {
      const delay = `${(t.gen + 0.4) * STEP}s`;
      if (R() < 0.22) {
        const bud = svgEl('ellipse', {
          cx: f(t.x), cy: f(t.y), rx: 2.6, ry: 4.6, fill: '#92956C', 'fill-opacity': .8, class: 'bloom',
          transform: `rotate(${f((R() - 0.5) * 60)} ${f(t.x)} ${f(t.y)})`,
        }, gBloom);
        bud.style.transitionDelay = delay;
        return;
      }
      const color = pick(R, BLOOM_COLORS);
      const r = 12 + R() * 13;
      const halo = svgEl('circle', { cx: f(t.x), cy: f(t.y), r: f(r * 2.3), fill: color, filter: 'url(#sp-haze)', class: 'halo' }, gHalo);
      halo.style.transitionDelay = delay;

      const holder = svgEl('g', { transform: `translate(${f(t.x)} ${f(t.y)})` }, gBloom);
      const g = svgEl('g', { class: 'bloom' }, holder);
      g.style.transitionDelay = delay;
      const petals = 5 + Math.floor(R() * 3);
      const rot = R() * 360;
      for (let i = 0; i < petals; i++) {
        svgEl('ellipse', {
          cx: 0, cy: f(-r * 0.6), rx: f(r * (0.3 + R() * 0.1)), ry: f(r * (0.55 + R() * 0.15)),
          fill: color, 'fill-opacity': .88,
          transform: `rotate(${f(rot + (i * 360) / petals + (R() - 0.5) * 14)})`,
        }, g);
      }
      svgEl('circle', { r: f(r * 0.15), fill: '#67516E', 'fill-opacity': .85 }, g);
    });

    // trigger growth on the next frame so transitions run
    requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.add('grown')));
    return seed;
  }

  const specimen = document.getElementById('specimen');
  if (specimen) {
    const label = document.querySelector('[data-seed]');
    const plant = () => {
      const seed = growSpecimen(specimen, 1000 + Math.floor(Math.random() * 9000));
      if (label) label.textContent = `no. ${String(seed % 10000).padStart(4, '0')}`;
    };
    plant();
    const btn = document.querySelector('[data-regrow]');
    if (btn) btn.addEventListener('click', plant);
  }

  /* ---------------------------------------------------------------
     Generative glyphs — tiny computational drawings per card.
     --------------------------------------------------------------- */
  const GLYPHS = {
    // interwoven lines — languages crossing
    weave(g, W, H, R) {
      const lines = 7;
      for (let k = 0; k < lines; k++) {
        const fq = 0.018 + R() * 0.03, ph = R() * Math.PI * 2, amp = H * (0.14 + R() * 0.2);
        const off = H / 2 + (k - lines / 2) * H * 0.035;
        let d = '';
        for (let x = 0; x <= W; x += 3) {
          const env = Math.sin((Math.PI * x) / W);
          d += `${x ? 'L' : 'M'}${x} ${f(off + Math.sin(x * fq + ph) * amp * env)}`;
        }
        svgEl('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': .8, opacity: .45 + (k % 3) * .2 }, g);
      }
    },
    // parametric curve — mathematics
    curve(g, W, H, R) {
      const cx = W / 2, cy = H / 2, A = W * 0.34, B = H * 0.36;
      const a = 3, b = 2 + Math.floor(R() * 3), delta = Math.PI / (2 + Math.floor(R() * 3));
      let d = '';
      for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.01) {
        d += `${t ? 'L' : 'M'}${f(cx + A * Math.sin(a * t + delta))} ${f(cy + B * Math.sin(b * t))}`;
      }
      svgEl('line', { x1: 8, y1: cy, x2: W - 8, y2: cy, stroke: 'currentColor', 'stroke-width': .5, opacity: .35 }, g);
      svgEl('line', { x1: cx, y1: 8, x2: cx, y2: H - 8, stroke: 'currentColor', 'stroke-width': .5, opacity: .35 }, g);
      svgEl('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1 }, g);
    },
    // vector field — latent space
    field(g, W, H, R) {
      const s = R() * 10, step = W / 18;
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          const a = Math.sin(x * 0.022 + s) * Math.cos(y * 0.03 - s * 0.5) * Math.PI;
          const l = step * 0.38;
          svgEl('line', {
            x1: f(x - Math.cos(a) * l), y1: f(y - Math.sin(a) * l),
            x2: f(x + Math.cos(a) * l), y2: f(y + Math.sin(a) * l),
            stroke: 'currentColor', 'stroke-width': .9, 'stroke-linecap': 'round',
          }, g);
        }
      }
    },
    // waveform — audio
    wave(g, W, H, R) {
      const s = R() * 10, cy = H / 2;
      for (let x = 8; x < W - 8; x += 3.2) {
        const env = Math.sin((Math.PI * (x - 8)) / (W - 16));
        const h = (Math.abs(Math.sin(x * 0.05 + s) * Math.sin(x * 0.013 + s * 2)) * 0.8 + R() * 0.2) * H * 0.38 * env + 1;
        svgEl('line', { x1: f(x), y1: f(cy - h), x2: f(x), y2: f(cy + h), stroke: 'currentColor', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, g);
      }
    },
    // branching — growth / trees / networks
    branch(g, W, H, R) {
      const draw = (x, y, a, len, depth, w) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        svgEl('path', { d: `M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}`, stroke: 'currentColor', 'stroke-width': f(w), 'stroke-linecap': 'round', fill: 'none' }, g);
        if (!depth) { svgEl('circle', { cx: f(x2), cy: f(y2), r: 2.2, fill: 'currentColor', opacity: .6 }, g); return; }
        const sp = 0.35 + R() * 0.3;
        draw(x2, y2, a - sp + (R() - 0.5) * 0.2, len * 0.74, depth - 1, w * 0.75);
        draw(x2, y2, a + sp + (R() - 0.5) * 0.2, len * 0.74, depth - 1, w * 0.75);
      };
      draw(W / 2, H * 0.95, -Math.PI / 2, H * 0.26, 5, 1.6);
    },
    // topographic contours — organic rings
    contour(g, W, H, R) {
      const cx = W * (0.4 + R() * 0.2), cy = H * (0.45 + R() * 0.1), s = R() * 10;
      for (let k = 1; k <= 11; k++) {
        const r0 = k * Math.min(W, H) * 0.05;
        let d = '';
        for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.05) {
          const rr = r0 * (1 + 0.14 * Math.sin(3 * t + s) + 0.07 * Math.sin(5 * t - k * 0.4 + s));
          d += `${t ? 'L' : 'M'}${f(cx + Math.cos(t) * rr * 1.35)} ${f(cy + Math.sin(t) * rr)}`;
        }
        svgEl('path', { d: d + 'Z', fill: 'none', stroke: 'currentColor', 'stroke-width': .8, opacity: 1 - k * 0.05 }, g);
      }
    },
  };

  document.querySelectorAll('svg[data-glyph]').forEach((svg) => {
    const fn = GLYPHS[svg.dataset.glyph] || GLYPHS.branch;
    const vb = svg.viewBox.baseVal;
    const R = mulberry32(parseInt(svg.dataset.seed || '7', 10));
    fn(svgEl('g', {}, svg), vb.width, vb.height, R);
  });

  /* ---------------------------------------------------------------
     Navigation
     --------------------------------------------------------------- */
  const nav = document.querySelector('[data-nav]');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const toggle = nav.querySelector('.nav-toggle');
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Index';
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }

  // scroll-spy
  const links = new Map([...document.querySelectorAll('[data-spy]')].map((a) => [a.dataset.spy, a]));
  if ('IntersectionObserver' in window && links.size) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        const a = links.get(e.target.id);
        if (a) a.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('[data-section]').forEach((s) => spy.observe(s));
  }

  /* ---------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------------------------------------------------------------
     Publication toggles + BibTeX copy
     --------------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) {
      const drawer = document.getElementById(t.dataset.toggle);
      if (!drawer) return;
      const open = drawer.hidden;
      // only one drawer per publication at a time
      t.closest('.pub-main').querySelectorAll('[data-toggle]').forEach((b) => {
        const d = document.getElementById(b.dataset.toggle);
        if (d) d.hidden = true;
        b.setAttribute('aria-expanded', 'false');
      });
      drawer.hidden = !open;
      t.setAttribute('aria-expanded', String(open));
      return;
    }
    const c = e.target.closest('[data-copy]');
    if (c && navigator.clipboard) {
      const src = document.getElementById(c.dataset.copy);
      navigator.clipboard.writeText(src.textContent).then(() => {
        c.textContent = 'Copied';
        setTimeout(() => { c.textContent = 'Copy'; }, 1600);
      });
    }
  });
})();
