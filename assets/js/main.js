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
  const root = document.documentElement;

  /* ---------------------------------------------------------------
     Theme: light / dark ("frosted night").
     The initial value is resolved in <head> before first paint.
     --------------------------------------------------------------- */
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const savedTheme = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (t) => {
    root.setAttribute('data-theme', t);
    if (themeMeta) themeMeta.setAttribute('content', t === 'dark' ? '#121015' : '#F0EDE2');
    if (themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  };
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode: still switch */ }
      applyTheme(next);
    });
  }
  darkQuery.addEventListener('change', (e) => {
    const s = savedTheme();
    if (s !== 'dark' && s !== 'light') applyTheme(e.matches ? 'dark' : 'light');
  });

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
     Flow: a domain-warped colour field (WebGL) — water, diffused
     light and drifting thought. The cursor gently stirs it.
     --------------------------------------------------------------- */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // Colour pools: base, then six pools anchored around the frame
  //  [top-left, right, bottom, accent near centre-right, accent lower-left, centre glow]
  // spread: pool radius multiplier — bigger pools overlap more and melt into each other
  const PALETTES = {
    light: { spread: 1.0,  c: ['#E9EAE2', '#9FB298', '#B79DB2', '#8EA2B5', '#D9A3B0', '#E7DB9C', '#DCD0E2'] },
    dark:  { spread: 1.0,  c: ['#2C2331', '#7A3A39', '#4D6478', '#6E5873', '#B57F90', '#A9786A', '#5A4462'] },
    // hero in dark mode: one continuous dusk — olive mist falling into ink-blue and
    // velvet violet, with a breath of warm peach low down (all close in value, so they melt)
    night: { spread: 1.5,  c: ['#16131A', '#434C33', '#40304B', '#4A363B', '#46395E', '#272E50', '#2C3147'] },
  };

  const VERT = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
  const FRAG = `
precision highp float;
varying vec2 v;
uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_mstr; uniform float u_light;
uniform float u_spread;
uniform vec3 u_c[7];
uniform vec4 u_rip[8];   // ripples: x, y, birth time, strength (all zero = no ripples)
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x), u.y); }
float fbm(vec2 p){ float s=0., a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<5;i++){ s+=a*noise(p); p=m*p+3.1; a*=.5; } return s; }
// a soft colour pool centred at c (radius r) — distance measured in screen-ish units
float pool(vec2 w, vec2 c, float r, float asp){ vec2 d=(w-c)*vec2(asp*.62,1.); return smoothstep(r*u_spread,0.,length(d)); }
void main(){
  float asp=u_res.x/u_res.y;
  float t=u_time*.05;

  // water ripples spreading from where the cursor has been
  vec2 disp=vec2(0.); float ring=0.;
  for(int i=0;i<8;i++){
    vec4 R=u_rip[i];
    float age=u_time-R.z;
    if(age<0.||age>4.) continue;
    vec2 dd=(v-R.xy)*vec2(asp,1.);
    float dist=length(dd);
    // the ring is not a perfect circle: its radius wobbles with direction and with
    // the water around it, like a drop falling on a moving surface
    vec2 dir=dd/(dist+.001);
    float wob=(noise(dir*1.7+R.xy*23.+R.z)-.5)*.11+(noise(v*9.+R.z*.37)-.5)*.05;
    float dw=dist*(1.+wob);
    float front=age*.15;
    float x=dw-front;
    float env=exp(-pow(x*8.5,2.))*exp(-age*1.)*R.w*smoothstep(0.,.12,age);
    // two wavelengths beating against each other -> uneven, broken crests
    float wave=(sin(x*56.)*.7+sin(x*89.+wob*25.)*.3)*env*(.6+.8*noise(dir*3.+R.z));
    disp+=dd/(dist+.001)*wave;
    ring+=wave;
  }

  vec2 k=vec2(asp,1.)*1.1;
  vec2 p=v*k+disp*.2, mp=u_mouse*k;
  // the cursor stirs the water: a soft swirl around it
  vec2 d=(v-u_mouse)*vec2(asp,1.);
  float md=exp(-dot(d,d)*4.)*u_mstr;
  float an=md*2.8; mat2 rot=mat2(cos(an),-sin(an),sin(an),cos(an));
  p=mp+rot*(p-mp);
  // domain-warped flow field
  vec2 q=vec2(fbm(p+vec2(0.,t)), fbm(p+vec2(5.2,1.3)-t*.8));
  vec2 r=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+t*.5), fbm(p+2.6*q+vec2(8.3,2.8)-t*.4));
  float f=fbm(p+3.*r);
  // the flow (and the ripples) displace where we sample the colour pools -> liquid mesh gradient
  vec2 w=v+(q-.5)*.42+(r-.5)*.3+disp*.05;
  vec3 col=u_c[0];
  col=mix(col,u_c[1],pool(w,vec2(.08,.92)+.05*vec2(sin(t*1.3),cos(t*1.1)),.95,asp));
  col=mix(col,u_c[2],pool(w,vec2(.95,.62)+.06*vec2(cos(t*.9),sin(t*1.2)),.85,asp)*.9);
  col=mix(col,u_c[3],pool(w,vec2(.5,-.08)+.07*vec2(sin(t*.7),0.),.7,asp)*.75);
  col=mix(col,u_c[6],pool(w,vec2(.48,.62)+.05*vec2(cos(t),sin(t*.8)),.55,asp)*.6);
  col=mix(col,u_c[4],pool(w,vec2(.74,.34)+.06*vec2(sin(t*1.4),cos(t)),.38,asp)*.62);
  col=mix(col,u_c[5],pool(w,vec2(.2,.2)+.05*vec2(cos(t*1.2),sin(t*.9)),.36,asp)*.62);
  // tonal mist from the flow itself
  col*=.94+.12*f;
  // faint wet light: thin contour threads drifting with the water
  float th=smoothstep(.022,0.,abs(fract(f*4.-t*.9)-.5))*smoothstep(.4,.7,f);
  vec3 lite=mix(u_c[4],vec3(1.,.995,.98),u_light);
  vec3 sheen=mix(vec3(.80,.74,.86),vec3(1.,.995,.98),u_light);   // light caught on the water
  col=mix(col,lite,th*mix(.10,.14,u_light));
  // ripple crests catch light, troughs darken slightly
  col=mix(col,sheen,clamp(ring,0.,1.)*mix(.17,.23,u_light));
  col*=1.-clamp(-ring,0.,1.)*.05;
  col=mix(col,sheen,md*mix(.10,.16,u_light));
  // photographic vignette on dark palettes
  float vig=smoothstep(1.35,.3,length((v-vec2(.55,.5))*vec2(asp*.75,1.)));
  col*=mix(.68+.32*vig,1.,u_light);
  // analog grain, flickering at ~12fps like film
  col+=(hash(floor(gl_FragCoord.xy)+fract(floor(u_time*12.)*.618)*91.7)-.5)*mix(.06,.055,u_light);
  gl_FragColor=vec4(col,1.);
}`;

  function initFlow(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n) => gl.getUniformLocation(prog, n);
    const uRes = U('u_res'), uTime = U('u_time'), uMouse = U('u_mouse'), uMstr = U('u_mstr');
    const uLight = U('u_light'), uC = U('u_c'), uSpread = U('u_spread'), uRip = U('u_rip');
    const setPalette = () => {
      const mode = canvas.dataset.flow === 'dark' ? 'dark'
        : root.getAttribute('data-theme') === 'dark' ? 'night' : 'light';
      const pal = PALETTES[mode];
      gl.uniform1f(uLight, mode === 'light' ? 1 : 0);
      gl.uniform1f(uSpread, pal.spread);
      gl.uniform3fv(uC, new Float32Array(pal.c.flatMap(hex)));
    };
    setPalette();

    // render at reduced resolution: softer, cheaper, and the grain reads as film
    const SCALE = 0.5;
    const resize = () => {
      const w = Math.max(2, Math.round(canvas.clientWidth * SCALE));
      const h = Math.max(2, Math.round(canvas.clientHeight * SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
      }
    };

    const t0 = Math.random() * 200;
    const clock = () => t0 + performance.now() / 1000;

    // ripples: a small ring buffer of (x, y, birth, strength)
    const RIPS = 8;
    const rip = new Float32Array(RIPS * 4);
    for (let i = 0; i < RIPS; i++) rip[i * 4 + 2] = -1e4;
    let ri = 0;
    const last = { x: -1e4, y: -1e4, t: 0 };
    const addRipple = (x, y, strength) => {
      rip.set([x, y, clock(), strength], ri * 4);
      ri = (ri + 1) % RIPS;
    };

    const host = canvas.closest('section');
    const mouse = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5, s: 0, ts: 0 };
    const toUV = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    const ripples = canvas.hasAttribute('data-ripples');
    host.addEventListener('pointermove', (e) => {
      [mouse.tx, mouse.ty] = toUV(e);
      mouse.ts = 1;
      // drop a ripple every ~80px of travel, like a fingertip trailed through water
      const now = performance.now();
      if (ripples && Math.hypot(e.clientX - last.x, e.clientY - last.y) > 80 && now - last.t > 120) {
        addRipple(mouse.tx, mouse.ty, 0.42 + Math.random() * 0.16);
        last.x = e.clientX; last.y = e.clientY; last.t = now;
      }
    }, { passive: true });
    if (ripples) host.addEventListener('pointerdown', (e) => { const [x, y] = toUV(e); addRipple(x, y, 0.9); });
    host.addEventListener('pointerleave', () => { mouse.ts = 0; });

    const draw = (now) => {
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      mouse.s += (mouse.ts - mouse.s) * 0.04;
      gl.uniform1f(uTime, t0 + now / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uMstr, mouse.s);
      gl.uniform4fv(uRip, rip);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    draw(0);
    canvas.classList.add('is-live');
    document.addEventListener('themechange', () => { setPalette(); draw(performance.now()); });
    if (reduceMotion) return;

    let visible = false, raf = 0;
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    const update = () => {
      const run = visible && !document.hidden;
      if (run && !raf) raf = requestAnimationFrame(loop);
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(host);
    document.addEventListener('visibilitychange', update);
  }

  document.querySelectorAll('canvas[data-flow]').forEach(initFlow);

  /* ---------------------------------------------------------------
     Soft-focus botanical silhouettes (hero background)
     --------------------------------------------------------------- */
  function silhouettes(svg) {
    const R = mulberry32(20261130);
    const defs = svgEl('defs', {}, svg);
    [6, 10, 16].forEach((b) => {
      const fl = svgEl('filter', { id: `sil-${b}`, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      svgEl('feGaussianBlur', { stdDeviation: b }, fl);
    });

    const leaf = (g, x, y, ang, len, wid, color) => {
      svgEl('path', {
        d: `M0 0Q${f(len * 0.45)} ${f(-wid)} ${f(len)} 0Q${f(len * 0.5)} ${f(wid * 0.8)} 0 0Z`,
        fill: color, transform: `translate(${f(x)} ${f(y)}) rotate(${f(ang)})`,
      }, g);
    };
    const flower = (g, x, y, r, color) => {
      const n = 5 + Math.floor(R() * 2), rot = R() * 360;
      for (let i = 0; i < n; i++) {
        svgEl('ellipse', {
          cx: 0, cy: f(-r * 0.6), rx: f(r * 0.32), ry: f(r * 0.62), fill: color,
          transform: `translate(${f(x)} ${f(y)}) rotate(${f(rot + (i * 360) / n)})`,
        }, g);
      }
    };

    // x, height, lean, blur, opacity, stem colour, flower colour, sway seconds
    const plants = [
      [90,   560, 0.16,  10, 0.30, '#67516E', '#8E7A9E', 17],
      [-40,  440, 0.28,  16, 0.32, '#5F6B4E', '#A58B9E', 21],
      [1330, 720, -0.14, 16, 0.36, '#67516E', '#7F93AA', 19],
      [1150, 380, 0.1,   6,  0.22, '#5F6B4E', '#C68F9C', 14],
      [700,  260, -0.2,  10, 0.16, '#4E5F72', '#9DB2C6', 23],
    ];
    const BASE = 900;
    plants.forEach(([x, h, lean, blur, op, stemC, flowerC, sway]) => {
      const g = svgEl('g', { class: 'plant', filter: `url(#sil-${blur})`, opacity: op }, svg);
      g.style.setProperty('--sway', `${sway}s`);
      g.style.animationDelay = `${-R() * sway}s`;
      const topX = x + lean * h, topY = BASE - h;
      const c1x = x + (R() - 0.5) * 60, c1y = BASE - h * 0.4;
      const pt = (t) => {   // point on the stem's quadratic curve
        const u = 1 - t;
        return [u * u * x + 2 * u * t * c1x + t * t * topX, u * u * BASE + 2 * u * t * c1y + t * t * topY];
      };
      svgEl('path', {
        d: `M${x} ${BASE}Q${f(c1x)} ${f(c1y)} ${f(topX)} ${f(topY)}`,
        fill: 'none', stroke: stemC, 'stroke-width': f(4 + R() * 4), 'stroke-linecap': 'round',
      }, g);
      // long, iris-like leaves near the base
      for (let i = 0; i < 4; i++) {
        const [lx, ly] = pt(0.05 + R() * 0.35);
        const side = i % 2 ? 1 : -1;
        leaf(g, lx, ly, -90 + side * (18 + R() * 30), h * (0.28 + R() * 0.22), 14 + R() * 12, stemC);
      }
      // flowering side-stems in the upper half
      const branches = 3 + Math.floor(R() * 4);
      for (let i = 0; i < branches; i++) {
        const [bx, by] = pt(0.45 + R() * 0.5);
        const a = (-90 + (R() - 0.5) * 140) * Math.PI / 180;
        const L = 50 + R() * 110;
        const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L;
        svgEl('path', {
          d: `M${f(bx)} ${f(by)}Q${f((bx + ex) / 2 + (R() - 0.5) * 30)} ${f((by + ey) / 2 - 20)} ${f(ex)} ${f(ey)}`,
          fill: 'none', stroke: stemC, 'stroke-width': 2.5, 'stroke-linecap': 'round',
        }, g);
        flower(g, ex, ey, 18 + R() * 22, flowerC);
      }
      flower(g, topX, topY, 26 + R() * 18, flowerC);
    });
  }
  document.querySelectorAll('[data-silhouettes]').forEach(silhouettes);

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
