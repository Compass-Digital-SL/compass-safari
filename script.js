// SPOORLINE, a Compass Digital concept. Static page, no build step.
// three.js (a points-only subset of the official npm build) is loaded through the import map.

// Contact details for a real launch. Every value stays empty until the owner supplies it.
const CONFIG = {
  whatsapp: '', // international digits only, e.g. country code then number
  email: '',
  phone: '',
  address: '',
  instagram: '',
};

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ------------------------------------------------ contacts */
$$('[data-config]').forEach((dd) => {
  const value = CONFIG[dd.dataset.config];
  if (value) dd.textContent = value;
  else dd.classList.add('is-empty');
});

/* ------------------------------------------------ header */
const header = $('#top');
const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ------------------------------------------------ plan form: builds a summary the visitor sends */
const form = $('#plan-form');
const dateInput = $('#f-date');
const isoToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
dateInput.min = isoToday();

const fieldError = (input, id, bad) => {
  input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  const msg = document.getElementById(id);
  msg.hidden = !bad;
  if (bad) input.setAttribute('aria-describedby', id);
  else input.removeAttribute('aria-describedby');
  return bad;
};

form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const park = $('#f-park');
  const people = $('#f-people');
  const n = Number(people.value);
  const errors = [
    fieldError(park, 'e-park', !park.value) && park,
    fieldError(dateInput, 'e-date', !dateInput.value || dateInput.value < isoToday()) && dateInput,
    fieldError(people, 'e-people', !Number.isInteger(n) || n < 1 || n > 6) && people,
  ].filter(Boolean);
  const status = $('#form-status');
  if (errors.length) {
    errors[0].focus();
    status.textContent = 'A few details need a look before the summary is ready.';
    return;
  }

  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(dateInput.value + 'T12:00:00'));
  const lines = [
    'SPOORLINE game drive request',
    `Park: ${park.value}`,
    `Drive: ${form.drive.value}`,
    `Day: ${day}`,
    `People: ${new Intl.NumberFormat('en-GB').format(n)}`,
  ];
  const name = form.name.value.trim();
  const notes = form.notes.value.trim();
  if (name) lines.push(`Name: ${name}`);
  if (notes) lines.push(`Notes: ${notes}`);
  const text = lines.join('\n');

  $('#summary-text').textContent = text;
  const digits = CONFIG.whatsapp.replace(/\D/g, '');
  $('#send-wa').href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  $('#send-mail').href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Game drive request')}&body=${encodeURIComponent(text)}`;
  $('#summary').hidden = false;
  status.textContent = CONFIG.whatsapp || CONFIG.email
    ? 'Summary ready to send.'
    : 'Summary ready. WhatsApp and email open without a recipient, because this concept has no contact details yet.';
  $('#summary h3').setAttribute('tabindex', '-1');
  $('#summary h3').focus();
});

/* ------------------------------------------------ check mode: ?diag reports the 3D state in the tab title */
const diag = (msg) => {
  if (root.dataset.diag !== undefined) document.title = `[${root.dataset.diag}] ${msg}`;
};
addEventListener('error', (e) => diag('error: ' + e.message));

/* ------------------------------------------------ motion and 3D */
const has3d = root.classList.contains('has-3d');
root.dataset.ready = '1';

function dropMotion() {
  root.classList.remove('has-3d', 'is-journey');
  if (window.ScrollTrigger) ScrollTrigger.getAll().forEach((t) => t.kill());
  $$('.journey__track, .layer, .layer__in').forEach((el) => el.removeAttribute('style'));
}

if (has3d && window.gsap && window.ScrollTrigger) {
  startMotion().catch((err) => {
    console.warn('3D scene unavailable, showing stills instead.', err);
    diag('3d failed: ' + (err && err.message));
    dropMotion();
  });
} else if (has3d) {
  dropMotion();
  diag('gsap missing');
} else {
  diag('stills mode');
}

async function startMotion() {
  const THREE = await import('three');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- point clouds, one per chapter ---------- */
  const mobile = () => innerWidth < 761;
  const N = mobile() ? 8000 : 14000;
  const rand = mulberry32(20261213);

  const masks = await Promise.all(['elephant', 'pugmarks', 'leopard'].map(loadMask));

  const roadX = (z) => 1.2 * Math.sin(z * 0.45);
  const height = (x, z) =>
    0.35 * Math.sin(x * 0.6 + 1.3) * Math.cos(z * 0.5) +
    0.18 * Math.sin(x * 1.7 + z * 1.1) -
    0.25 * Math.exp(-((x - roadX(z)) ** 2) / 0.18) - 1.4;

  function terrain(arr, from, to, amp = 1) {
    for (let i = from; i < to; i++) {
      const x = (rand() - 0.5) * 16;
      const z = (rand() - 0.5) * 10 - 1;
      arr[i * 3] = x;
      arr[i * 3 + 1] = -1.4 + (height(x, z) + 1.4) * amp;
      arr[i * 3 + 2] = z;
    }
  }
  function dust(arr) {
    for (let i = 0; i < N; i++) {
      arr[i * 3] = (rand() - 0.5) * 18;
      arr[i * 3 + 1] = -1.25 + rand() ** 2 * 3.0;
      arr[i * 3 + 2] = (rand() - 0.5) * 10 - 1;
    }
  }
  function shape(arr, mask, layout) {
    const count = Math.floor(N * 0.85);
    const { w, cx, cy } = layout;
    const h = (w * mask.h) / mask.w;
    for (let i = 0; i < count; i++) {
      const k = mask.cells[Math.floor(rand() * mask.cells.length)];
      const mx = (k % mask.w) + rand();
      const my = Math.floor(k / mask.w) + rand();
      arr[i * 3] = cx + (mx / mask.w - 0.5) * w;
      arr[i * 3 + 1] = cy - (my / mask.h - 0.5) * h;
      arr[i * 3 + 2] = (rand() - 0.5) * 0.55;
    }
    terrain(arr, count, N, 0.4);
  }
  function route(arr) {
    const split = Math.floor(N * 0.75);
    terrain(arr, 0, split, 0.8);
    for (let i = split; i < N; i++) {
      const z = 2.5 - rand() * 8.5;
      const x = roadX(z) + (rand() - 0.5) * 0.08;
      arr[i * 3] = x;
      arr[i * 3 + 1] = -1.4 + (height(x, z) + 1.4) * 0.8 + 0.06;
      arr[i * 3 + 2] = z;
    }
  }

  const layouts = () =>
    mobile()
      ? [{ w: 3.4, cx: 0, cy: 0.95 }, { w: 3.2, cx: 0, cy: 0.85 }, { w: 3.6, cx: 0, cy: 0.9 }]
      : [{ w: 5.6, cx: 2.1, cy: 0.25 }, { w: 5.2, cx: 2.1, cy: 0.0 }, { w: 6.0, cx: 2.0, cy: 0.1 }];

  const geo = new THREE.BufferGeometry();
  const states = Array.from({ length: 6 }, () => new Float32Array(N * 3));
  function buildStates() {
    const L = layouts();
    dust(states[0]);
    terrain(states[1], 0, N);
    shape(states[2], masks[0], L[0]);
    shape(states[3], masks[1], L[1]);
    shape(states[4], masks[2], L[2]);
    route(states[5]);
    states.forEach((arr, i) => {
      const attr = geo.getAttribute('p' + i);
      if (attr) {
        attr.array.set(arr);
        attr.needsUpdate = true;
      } else geo.setAttribute('p' + i, new THREE.BufferAttribute(arr, 3));
    });
  }
  buildStates();
  const aRand = new Float32Array(N);
  const aRoute = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    aRand[i] = rand();
    aRoute[i] = i >= N * 0.75 ? 1 : 0;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(states[1].slice(), 3)); // bounds only
  geo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 1));
  geo.setAttribute('aRoute', new THREE.BufferAttribute(aRoute, 1));

  const uniforms = {
    uState: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: mobile() ? 30 : 38 },
    uPR: { value: 1 },
    uRoute: { value: 0 },
    uFade: { value: 0 },
    uA: { value: new THREE.Color('#d9993a') },
    uB: { value: new THREE.Color('#f2e8d7') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uState, uTime, uSize, uPR, uRoute;
      attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5;
      attribute float aRand; attribute float aRoute;
      varying float vMix; varying float vAlpha; varying float vRoute;
      vec3 pick(float i) {
        if (i < 0.5) return p0; if (i < 1.5) return p1; if (i < 2.5) return p2;
        if (i < 3.5) return p3; if (i < 4.5) return p4; return p5;
      }
      void main() {
        float s = clamp(uState, 0.0, 5.0);
        float i = min(floor(s), 4.0);
        float f = s - i;
        float d = clamp((f - aRand * 0.35) / 0.65, 0.0, 1.0);
        float e = d * d * (3.0 - 2.0 * d);
        vec3 pos = mix(pick(i), pick(i + 1.0), e);
        float swirl = sin(e * 3.14159);
        pos += vec3(sin(aRand * 41.0 + uTime * 0.7), cos(aRand * 23.0 + uTime * 0.55) * 0.6 + 0.4, sin(aRand * 17.0 + uTime * 0.5)) * swirl * 0.55;
        float drift = mix(0.16, 0.035, clamp(s, 0.0, 1.0));
        pos += vec3(sin(uTime * 0.35 + aRand * 60.0), sin(uTime * 0.5 + aRand * 90.0) * 0.6, cos(uTime * 0.3 + aRand * 30.0)) * drift;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float r = aRoute * uRoute;
        gl_PointSize = uSize * uPR * (0.55 + aRand * 0.9) * (1.0 + r * 0.7) / -mv.z;
        vMix = aRand;
        vRoute = r;
        vAlpha = clamp(1.5 - (-mv.z) / 14.0, 0.32, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB;
      uniform float uFade;
      varying float vMix; varying float vAlpha; varying float vRoute;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.12, d) * vAlpha * uFade;
        vec3 col = mix(uA, uB, vMix * 0.55);
        col = mix(col, uB, vRoute);
        gl_FragColor = vec4(col, a);
      }`,
  });

  const canvas = $('#scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile(), alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor('#15100b', 1);
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  group.add(points);
  scene.add(group);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 1.6, 8.5);
  const look = new THREE.Vector3(0, -0.6, 0);

  let wasMobile = mobile();
  function resize() {
    const pr = Math.min(devicePixelRatio || 1, mobile() ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    uniforms.uPR.value = pr * (innerHeight / 900);
    if (mobile() !== wasMobile) {
      wasMobile = mobile();
      uniforms.uSize.value = wasMobile ? 30 : 38;
      buildStates();
    }
    dirty = true;
  }

  /* ---------- render loop: only while the scene is on screen ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let running = true;
  let paused = false;
  let dirty = true;
  let swing = 0; // per-station sway, set from scroll
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  function tick(time, delta) {
    if (!running || document.hidden) return;
    if (!paused) uniforms.uTime.value += Math.min(delta, 64) / 1000;
    else if (!dirty) return;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const s = uniforms.uState.value;
    look.y = -0.6 + 0.3 * smooth(1.2, 1.9, s) * (1 - smooth(4.1, 4.8, s));
    group.rotation.y = pointer.x * 0.1 + swing * 0.28 + (paused ? 0 : Math.sin(uniforms.uTime.value * 0.12) * 0.03);
    group.rotation.x = pointer.y * 0.03;
    camera.lookAt(look);
    renderer.render(scene, camera);
    dirty = false;
  }

  resize();
  addEventListener('resize', resize);
  gsap.ticker.add(tick);
  diag('3d running, ' + N + ' points');
  gsap.to(uniforms.uFade, { value: 1, duration: 1.4, ease: 'power2.out', onUpdate: () => (dirty = true) });

  /* ---------- pause control (the dust drifts on a loop) ---------- */
  const toggle = $('#motion-toggle');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.setAttribute('aria-pressed', String(paused));
    $('.motion-toggle__label', toggle).textContent = paused ? 'Play the dust' : 'Pause the dust';
    dirty = true;
  });

  function setScene(on) {
    canvas.classList.toggle('is-off', !on);
    toggle.classList.toggle('is-off', !on);
    if (on) {
      running = true;
      dirty = true;
    } else {
      setTimeout(() => { if (canvas.classList.contains('is-off')) running = false; }, 700);
    }
  }

  /* ---------- hero: type layers at depth, dust settling into ground ---------- */
  const layers = $$('.hero .layer');
  gsap.from('.hero .layer__in', { yPercent: 70, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out' });
  gsap.from('.hero__stamp, .hero__lead, .hero__actions', { y: 16, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.25, ease: 'power3.out' });

  const pointerLayers = () => {
    layers.forEach((el) => {
      const d = Number(el.dataset.depth);
      gsap.to(el, { x: pointer.x * d * 10, y: pointer.y * d * 6, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
    });
  };
  addEventListener('pointermove', (e) => e.pointerType === 'mouse' && pointerLayers(), { passive: true });

  const heroTl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
  });
  heroTl.to(uniforms.uState, { value: 1, ease: 'none', onUpdate: () => (dirty = true) }, 0);
  $$('.hero .layer__in').forEach((el, i) => {
    const d = Number(layers[i].dataset.depth);
    heroTl.fromTo(el, { z: 0, y: 0, opacity: 1 }, { z: 120 * d, y: -40 * d, opacity: 0, ease: 'none', immediateRender: false }, 0);
  });
  heroTl.fromTo('.hero__stamp, .hero__lead, .hero__actions', { opacity: 1, y: 0 }, { opacity: 0, y: -30, ease: 'none', immediateRender: false }, 0);

  /* ---------- journey: vertical scroll drives the jeep sideways through the day ---------- */
  const track = $('.journey__track');
  const panels = track.children.length;
  const hours = $$('.hours li:not(.hours__bar)');
  const fill = $('.hours__fill');
  const distance = () => track.scrollWidth - innerWidth;

  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: '#journey',
      pin: '.journey__pin',
      start: 'top top',
      end: () => '+=' + distance(),
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate(self) {
        const pos = self.progress * (panels - 1); // 0 at the intro panel, 5 at the last station
        const k = Math.min(4, Math.max(0, pos - 1));
        const whole = Math.floor(k);
        const frac = k - whole;
        uniforms.uState.value = 1 + Math.min(4, whole + smooth(0.2, 0.8, frac));
        uniforms.uRoute.value = Math.min(1, Math.max(0, uniforms.uState.value - 4));
        swing = pos >= 1 ? frac - 0.5 : 0;
        const active = pos < 0.5 ? -1 : Math.round(k);
        hours.forEach((li, i) => li.classList.toggle('is-on', i === active));
        fill.style.transform = `scaleX(${Math.min(1, Math.max(0, (pos - 1) / 4))})`;
        dirty = true;
      },
    },
  });

  ScrollTrigger.create({
    trigger: '#drives',
    start: 'top 85%',
    onEnter: () => setScene(false),
    onLeaveBack: () => setScene(true),
  });

  addEventListener('pagehide', () => {
    gsap.ticker.remove(tick);
    geo.dispose();
    material.dispose();
    renderer.dispose();
  });
}

/* ------------------------------------------------ helpers */
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadMask(name) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      const cells = [];
      for (let i = 0; i < c.width * c.height; i++) if (data[i * 4] > 128) cells.push(i);
      resolve({ w: c.width, h: c.height, cells });
    };
    img.onerror = () => reject(new Error('mask ' + name));
    img.src = `assets/masks/${name}.png`;
  });
}
