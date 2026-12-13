// SPOORLINE, a Compass Digital concept. Static page, no build step.
// three.js (a points-only subset of the official npm build) is loaded through the import map.

// SPOORLINE is a concept, so enquiries go to Compass Digital, the studio that made it
// (Harsha, 2026-12-13). Source: compass-digital-site, mu-plugins/compass-contact.php.
const CONFIG = {
  whatsapp: '94763651998', // international digits only, country code then number
  email: 'info@compassdigital.space',
  phone: '+94 76 365 1998',
  address: 'Colombo, Sri Lanka',
};

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ------------------------------------------------ contacts */
const contactHref = {
  whatsapp: (v) => `https://wa.me/${v.replace(/\D/g, '')}`,
  email: (v) => `mailto:${v}`,
  phone: (v) => `tel:${v.replace(/[^\d+]/g, '')}`,
};
$$('[data-config]').forEach((dd) => {
  const key = dd.dataset.config;
  const value = CONFIG[key];
  if (!value) {
    dd.classList.add('is-empty');
    return;
  }
  if (contactHref[key]) {
    const a = document.createElement('a');
    a.href = contactHref[key](value);
    a.textContent = key === 'whatsapp' ? CONFIG.phone || value : value;
    if (key === 'whatsapp') {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    dd.replaceChildren(a);
  } else dd.textContent = value;
});

/* ------------------------------------------------ header */
const header = $('#top');
const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ------------------------------------------------ booking form: builds a request the visitor sends */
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
    status.textContent = 'A few details need a look before the request is ready.';
    return;
  }

  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(dateInput.value + 'T12:00:00'));
  const lines = [
    'SPOORLINE booking request',
    `Park: ${park.value}`,
    `Drive: ${form.drive.value}`,
    `Day: ${day}`,
    `People: ${new Intl.NumberFormat('en-GB').format(n)}`,
  ];
  const pickup = form.pickup.value.trim();
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const notes = form.notes.value.trim();
  if (pickup) lines.push(`Pickup: ${pickup}`);
  if (name) lines.push(`Name: ${name}`);
  if (phone) lines.push(`Phone: ${phone}`);
  if (notes) lines.push(`Notes: ${notes}`);
  const text = lines.join('\n');

  $('#summary-text').textContent = text;
  const digits = CONFIG.whatsapp.replace(/\D/g, '');
  $('#send-wa').href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  $('#send-mail').href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Game drive booking request')}&body=${encodeURIComponent(text)}`;
  $('#summary').hidden = false;
  status.textContent = CONFIG.whatsapp || CONFIG.email
    ? 'Booking request ready. It goes to Compass Digital, the studio behind this concept.'
    : 'Booking request ready. WhatsApp and email open without a recipient.';
  $('#summary h3').setAttribute('tabindex', '-1');
  $('#summary h3').focus();
});

/* ------------------------------------------------ sightings: real photos, dealt out, tilted, opened */
const sightings = $('#sightings');
if (sightings) {
  const grid = $('.sightings__grid', sightings);
  const items = $$('.sight', sightings);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // The prints start as one pile in the middle of the grid and are dealt into place when the section arrives.
  if (!still && 'IntersectionObserver' in window) {
    const box = grid.getBoundingClientRect();
    items.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      li.style.setProperty('--fx', `${Math.round((box.left + box.width / 2 - (r.left + r.width / 2)) * 0.8)}px`);
      li.style.setProperty('--fy', `${Math.round((box.top + box.height / 3 - (r.top + r.height / 2)) * 0.8)}px`);
      li.style.setProperty('--fr', `${(i % 2 ? 1 : -1) * (3 + i * 2)}deg`);
    });
    grid.classList.add('js-fan');
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      grid.classList.add('is-dealt');
      io.disconnect();
    }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(grid);
  }

  // Scrolling carries the eye into each photo: it grows slowly as it crosses the screen.
  if (!still) {
    const frames = $$('.sight__frame', sightings);
    let queued = false;
    const zoom = () => {
      queued = false;
      const vh = innerHeight;
      for (const f of frames) {
        const r = f.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        f.style.setProperty('--p', p.toFixed(3));
      }
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(zoom); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    zoom();
  }

  // A mouse tilts the print in 3D.
  if (!still && finePointer) {
    $$('.sight__open', sightings).forEach((btn) => {
      const frame = $('.sight__frame', btn);
      btn.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        btn.classList.add('is-tilting');
        frame.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
        frame.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.classList.remove('is-tilting');
        frame.style.setProperty('--rx', '0deg');
        frame.style.setProperty('--ry', '0deg');
      });
    });
  }

  // The viewer: full-size photo with its caption and credit, arrows to move, Esc to close.
  const dlg = $('#lightbox');
  const big = $('#lightbox-img');
  const cap = $('#lightbox-cap');
  const count = $('#lightbox-count');
  let at = 0;
  const show = (i) => {
    at = (i + items.length) % items.length;
    const img = $('img', items[at]);
    big.src = img.getAttribute('src');
    big.alt = img.alt;
    cap.replaceChildren(...[...$('.sight__cap', items[at]).childNodes].map((n) => n.cloneNode(true)));
    count.textContent = `Photo ${at + 1} of ${items.length}`;
  };
  $$('.sight__open', sightings).forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.index);
      if (!dlg || typeof dlg.showModal !== 'function') {
        location.href = $('img', items[i]).getAttribute('src');
        return;
      }
      show(i);
      dlg.showModal();
    });
  });
  if (dlg) {
    $$('[data-step]', dlg).forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.step))));
    $('[data-close]', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
  }
}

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

  // Sculpted dot forms (tools/forms.py): elephant, pugmarks, leopard, each with a baked shade per dot.
  const forms = await Promise.all(['elephant', 'pugmarks', 'leopard'].map(loadForm));

  const roadX = (z) => 1.2 * Math.sin(z * 0.45);
  const height = (x, z) =>
    0.35 * Math.sin(x * 0.6 + 1.3) * Math.cos(z * 0.5) +
    0.18 * Math.sin(x * 1.7 + z * 1.1) -
    0.25 * Math.exp(-((x - roadX(z)) ** 2) / 0.18) - 1.4;

  // Every state fills positions (arr) and a 0..1 shade per dot (sh, the light it catches).
  function terrain(arr, sh, from, to, amp = 1) {
    for (let i = from; i < to; i++) {
      const x = (rand() - 0.5) * 16;
      const z = (rand() - 0.5) * 10 - 1;
      const y = height(x, z);
      arr[i * 3] = x;
      arr[i * 3 + 1] = -1.4 + (y + 1.4) * amp;
      arr[i * 3 + 2] = z;
      sh[i] = 0.42 + 0.3 * rand() + 0.35 * (y - height(x - 0.2, z + 0.2));
    }
  }
  function dust(arr, sh) {
    for (let i = 0; i < N; i++) {
      arr[i * 3] = (rand() - 0.5) * 18;
      arr[i * 3 + 1] = -1.25 + rand() ** 2 * 3.0;
      arr[i * 3 + 2] = (rand() - 0.5) * 10 - 1;
      sh[i] = 0.5 + 0.4 * rand();
    }
  }
  // A form sits around its own centre (the uniform uC2..uC4) so the shader can turn it in place.
  function shape(arr, sh, form, layout) {
    const count = Math.min(Math.floor(N * 0.85), form.count);
    const { k, tilt = 0 } = layout;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const put = (i, x, y, z) => {
      arr[i * 3] = x;
      arr[i * 3 + 1] = y * ct - z * st;
      arr[i * 3 + 2] = y * st + z * ct;
    };
    for (let i = 0; i < count; i++) {
      put(i, form.pos[i * 3] * k, form.pos[i * 3 + 1] * k, form.pos[i * 3 + 2] * k);
      sh[i] = form.shade[i];
    }
    // the rest settles as a disc of ground under the form, which turns with it
    const R = 2.6 * k;
    for (let i = count; i < N; i++) {
      const r = R * Math.sqrt(rand());
      const a = rand() * Math.PI * 2;
      put(i, Math.cos(a) * r, (rand() - 0.5) * 0.04 * k, Math.sin(a) * r * 0.75);
      sh[i] = (0.25 + 0.3 * rand()) * (1 - 0.6 * (r / R) ** 2);
    }
  }
  function route(arr, sh) {
    const split = Math.floor(N * 0.75);
    terrain(arr, sh, 0, split, 0.8);
    for (let i = split; i < N; i++) {
      const z = 2.5 - rand() * 8.5;
      const x = roadX(z) + (rand() - 0.5) * 0.08;
      arr[i * 3] = x;
      arr[i * 3 + 1] = -1.4 + (height(x, z) + 1.4) * 0.8 + 0.06;
      arr[i * 3 + 2] = z;
      sh[i] = 0.85 + 0.15 * rand();
    }
  }

  // c: where the form stands, k: its scale, tilt: lean towards the camera (the pugmark patch lies flat)
  const layouts = () =>
    mobile()
      ? [{ c: [0, -0.55, -1.6], k: 0.78 }, { c: [0, -0.15, 0.2], k: 0.8, tilt: 0.55 }, { c: [0.3, -0.25, -0.6], k: 0.8 }]
      : [{ c: [2.3, -1.45, -0.6], k: 1.3 }, { c: [2.1, -1.15, 1.4], k: 1.0, tilt: 0.45 }, { c: [2.2, -1.45, 0.7], k: 1.55 }];

  const geo = new THREE.BufferGeometry();
  const states = Array.from({ length: 6 }, () => new Float32Array(N * 3));
  const shades = Array.from({ length: 6 }, () => new Float32Array(N));
  const shA = new Float32Array(N * 3);
  const shB = new Float32Array(N * 3);
  const centres = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function buildStates() {
    const L = layouts();
    dust(states[0], shades[0]);
    terrain(states[1], shades[1], 0, N);
    shape(states[2], shades[2], forms[0], L[0]);
    shape(states[3], shades[3], forms[1], L[1]);
    shape(states[4], shades[4], forms[2], L[2]);
    route(states[5], shades[5]);
    L.forEach((l, i) => centres[i].set(...l.c));
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < 3; j++) {
        shA[i * 3 + j] = shades[j][i];
        shB[i * 3 + j] = shades[j + 3][i];
      }
    }
    const put = (name, arr, size) => {
      const attr = geo.getAttribute(name);
      if (attr) {
        attr.array.set(arr);
        attr.needsUpdate = true;
      } else geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
    };
    states.forEach((arr, i) => put('p' + i, arr, 3));
    put('sA', shA, 3);
    put('sB', shB, 3);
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
    uSpin: { value: 0 },
    uC2: { value: centres[0] },
    uC3: { value: centres[1] },
    uC4: { value: centres[2] },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uPush: { value: 0 },
    uAspect: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uState, uTime, uSize, uPR, uRoute, uSpin, uPush, uAspect;
      uniform vec3 uC2, uC3, uC4;
      uniform vec2 uMouse;
      attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5;
      attribute vec3 sA; attribute vec3 sB;
      attribute float aRand; attribute float aRoute;
      varying float vMix; varying float vAlpha; varying float vRoute; varying float vShade;
      vec3 turn(vec3 p, float a) {
        float c = cos(a), s = sin(a);
        return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
      }
      vec3 pick(float i) {
        if (i < 0.5) return p0; if (i < 1.5) return p1;
        if (i < 2.5) return uC2 + turn(p2, uSpin);
        if (i < 3.5) return uC3 + turn(p3, uSpin * 0.35);
        if (i < 4.5) return uC4 + turn(p4, uSpin);
        return p5;
      }
      float shadeOf(float i) {
        if (i < 0.5) return sA.x; if (i < 1.5) return sA.y; if (i < 2.5) return sA.z;
        if (i < 3.5) return sB.x; if (i < 4.5) return sB.y; return sB.z;
      }
      float formOf(float i) { return (i > 1.5 && i < 4.5) ? 1.0 : 0.0; }
      void main() {
        float s = clamp(uState, 0.0, 5.0);
        float i = min(floor(s), 4.0);
        float f = s - i;
        float d = clamp((f - aRand * 0.35) / 0.65, 0.0, 1.0);
        float e = d * d * (3.0 - 2.0 * d);
        vec3 pos = mix(pick(i), pick(i + 1.0), e);
        vShade = mix(shadeOf(i), shadeOf(i + 1.0), e);
        float form = mix(formOf(i), formOf(i + 1.0), e);
        float swirl = sin(e * 3.14159);
        pos += vec3(sin(aRand * 41.0 + uTime * 0.7), cos(aRand * 23.0 + uTime * 0.55) * 0.6 + 0.4, sin(aRand * 17.0 + uTime * 0.5)) * swirl * 0.55;
        float drift = mix(0.16, 0.035, clamp(s, 0.0, 1.0)) * (1.0 - 0.75 * form);
        pos += vec3(sin(uTime * 0.35 + aRand * 60.0), sin(uTime * 0.5 + aRand * 90.0) * 0.6, cos(uTime * 0.3 + aRand * 30.0)) * drift;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        // the pointer pushes dots aside, like a hand through dust
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vec2 dv = (ndc - uMouse) * vec2(uAspect, 1.0);
        float dd = length(dv);
        float push = uPush * exp(-dd * dd / 0.02) * 0.09;
        gl_Position.xy += (dv / max(dd, 0.001)) / vec2(uAspect, 1.0) * push * gl_Position.w;
        vShade = min(1.0, vShade + push * 4.0);
        float r = aRoute * uRoute;
        gl_PointSize = uSize * uPR * (0.55 + aRand * 0.9) * (1.0 + r * 0.7) * (1.0 - 0.3 * form) / -mv.z;
        vMix = aRand;
        vRoute = r;
        vAlpha = clamp(1.5 - (-mv.z) / 14.0, 0.32, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB;
      uniform float uFade;
      varying float vMix; varying float vAlpha; varying float vRoute; varying float vShade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float sh = clamp(vShade, 0.0, 1.0);
        float a = smoothstep(0.5, 0.12, d) * vAlpha * uFade * (0.22 + 0.78 * sh);
        vec3 col = mix(uA * (0.35 + 0.75 * sh), uB, sh * sh * (0.35 + vMix * 0.35));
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
    uniforms.uAspect.value = camera.aspect;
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
  let lastMove = -1e9;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    uniforms.uMouse.value.set(pointer.tx, -pointer.ty);
    lastMove = performance.now();
    dirty = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => (lastMove = -1e9));

  function tick(time, delta) {
    if (!running || document.hidden) return;
    if (!paused) uniforms.uTime.value += Math.min(delta, 64) / 1000;
    else if (!dirty) return;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    // forms turn with the pointer; on touch screens they turn slowly by themselves
    const t = uniforms.uTime.value;
    const idle = lastMove < 0 ? Math.sin(t * 0.25) * 0.45 : 0;
    const spinTo = pointer.x * 0.85 + idle + swing * 0.35;
    uniforms.uSpin.value += (spinTo - uniforms.uSpin.value) * 0.06;
    const pushTo = performance.now() - lastMove < 1500 ? 1 : 0;
    uniforms.uPush.value += (pushTo - uniforms.uPush.value) * 0.08;
    if (Math.abs(spinTo - uniforms.uSpin.value) > 0.001 || Math.abs(pushTo - uniforms.uPush.value) > 0.01) dirty = true;
    const s = uniforms.uState.value;
    look.y = -0.6 + 0.3 * smooth(1.2, 1.9, s) * (1 - smooth(4.1, 4.8, s));
    group.rotation.y = pointer.x * 0.06 + swing * 0.12 + (paused ? 0 : Math.sin(uniforms.uTime.value * 0.12) * 0.03);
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

// assets/forms/<name>.bin: uint32 count, then int16 x, y, z per dot (units / 4096), then uint8 shade per dot
async function loadForm(name) {
  const res = await fetch(`assets/forms/${name}.bin`);
  if (!res.ok) throw new Error('form ' + name);
  const buf = await res.arrayBuffer();
  const count = new DataView(buf).getUint32(0, true);
  const raw = new Int16Array(buf.slice(4, 4 + count * 6));
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = raw[i] / 4096;
  const bytes = new Uint8Array(buf, 4 + count * 6, count);
  const shade = new Float32Array(count);
  for (let i = 0; i < count; i++) shade[i] = bytes[i] / 255;
  return { count, pos, shade };
}
