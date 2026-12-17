// ---------- Header scroll state ----------
const header = document.getElementById("siteHeader");
window.addEventListener(
  "scroll",
  () => {
    header.classList.toggle("scrolled", window.scrollY > 40);
  },
  { passive: true },
);

// ---------- Mobile menu ----------
const toggle = document.querySelector(".nav-toggle");
function setMenu(open) {
  header.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}
toggle.addEventListener("click", () => setMenu(!header.classList.contains("open")));
document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ---------- Active section in nav ----------
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    const link = document.querySelector(`.nav-links a[href="#${e.target.id}"]`);
    if (link) link.setAttribute("aria-current", String(e.isIntersecting));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("section[id]").forEach((el) => spy.observe(el));

// ---------- Project filter ----------
const filterButtons = document.querySelectorAll(".filters button");
filterButtons.forEach((btn) => btn.addEventListener("click", () => {
  const f = btn.dataset.filter;
  filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  document.querySelectorAll(".project-card").forEach((card) => {
    const tag = card.querySelector(".project-tag").textContent;
    card.hidden = f !== "all" && !tag.includes(f);
    });
  measure();
}));

// ---------- Copy email ----------
const copyBtn = document.querySelector(".copy-btn");
copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = "Email address copied";
  } catch {
    copyBtn.textContent = copyBtn.dataset.email;
  }
});

// ---------- Scroll-driven 3D ----------
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const panels = [...document.querySelectorAll(".d3")];
const sections = [...document.querySelectorAll("main section")];
const bar = document.getElementById("progress");
let tops = [], mids = [];
const pageTop = (el) => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
const clamp = (v) => Math.min(1, Math.max(0, v));

function measure() {
  tops = panels.map(pageTop);
  mids = sections.map((s) => pageTop(s) + Math.min(s.offsetHeight, innerHeight) / 2);
  update();
}

// each block swings in from depth, tied to the scroll position (reverses on the way up)
function update() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  if (still) return;
  panels.forEach((el, i) => {
    const p = scrollY >= max - 2 ? 1 : clamp((scrollY + innerHeight - tops[i]) / (innerHeight * 0.4));
    const q = (1 - p) ** 2;
    const side = i % 2 ? 1 : -1;
    el.style.opacity = 0.1 + 0.9 * p;
    el.style.transform = q < 0.001 ? "" :
      `perspective(1100px) translate3d(0, ${q * 70}px, ${-q * 220}px) rotateX(${q * 28}deg) rotateY(${q * side * 18}deg)`;
  });
}
addEventListener("scroll", update, { passive: true });
addEventListener("resize", measure);
addEventListener("load", measure);
document.fonts?.ready.then(measure);
measure();

// ---------- Particle scene: one shape per section ----------
(function () {
  if (!window.THREE) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene"), alpha: true, antialias: true });
  } catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 11;

  const N = innerWidth < 820 ? 1800 : 3600;
  const TAU = Math.PI * 2;
  const shape = (fn) => {
    const a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) a.set(fn(i, i / N), i * 3);
    return a;
  };
  const rnd = (s) => (Math.random() - 0.5) * s;
  const shapes = [
    // home: three layers (frontend, backend, database)
    shape((i) => {
      const n = Math.floor(i / 3), s = Math.ceil(Math.sqrt(N / 3));
      const x = ((n % s) / s - 0.5) * 4.6, z = (Math.floor(n / s) / s - 0.5) * 4.6;
      return [x, (i % 3 - 1) * 1.7, z];
    }),
    // about: globe
    shape((i, t) => {
      const y = 1 - 2 * t, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      return [Math.cos(a) * r * 2.8, y * 2.8, Math.sin(a) * r * 2.8];
    }),
    // experience: double helix
    shape((i, t) => {
      const a = t * TAU * 4 + (i % 2) * Math.PI;
      return [Math.cos(a) * 1.7 + rnd(0.2), (t - 0.5) * 8, Math.sin(a) * 1.7 + rnd(0.2)];
    }),
    // skills: cube lattice
    shape((i) => {
      const s = Math.ceil(Math.cbrt(N));
      return [i % s, Math.floor(i / s) % s, Math.floor(i / s / s)].map((v) => (v / (s - 1) - 0.5) * 4.2);
    }),
    // projects: torus
    shape(() => {
      const u = Math.random() * TAU, v = Math.random() * TAU, r = 2.6 + Math.cos(v) * 0.8;
      return [Math.cos(u) * r, Math.sin(u) * r, Math.sin(v) * 0.8];
    }),
    // contact: wave
    shape((i) => {
      const s = Math.ceil(Math.sqrt(N));
      const x = ((i % s) / s - 0.5) * 9, z = (Math.floor(i / s) / s - 0.5) * 7;
      return [x, Math.sin(x * 1.4) * 0.6 + Math.cos(z * 1.7) * 0.5 - 1, z];
    }),
  ];

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(shapes[0]);
  const col = new Float32Array(N * 3);
  const palette = [0x10b981, 0x14b8a6, 0xe2e8f0].map((h) => new THREE.Color(h));
  for (let i = 0; i < N; i++) palette[i % 11 === 0 ? 2 : i % 2].toArray(col, i * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.85 }));
  scene.add(points);

  let mx = 0, my = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (still) draw(0);
  }

  function draw(time) {
    const y = scrollY + innerHeight / 2;
    let k = 0;
    while (k < mids.length - 2 && y > mids[k + 1]) k++;
    let t = clamp((y - mids[k]) / (mids[k + 1] - mids[k]));
    t = t * t * (3 - 2 * t);
    const A = shapes[k], B = shapes[k + 1];
    const burst = still ? 0 : Math.sin(t * Math.PI) * 0.35;
    for (let i = 0; i < N * 3; i++) pos[i] = (A[i] + (B[i] - A[i]) * t) * (1 + burst);
    geo.attributes.position.needsUpdate = true;

    // shape moves side to side so it stays clear of the reading column
    const wide = innerWidth >= 820;
    const xs = [2.8, -3.6, 4, -4, 4.2, 0];
    points.position.x = wide ? xs[k] + (xs[k + 1] - xs[k]) * t : 0;
    points.rotation.y = (still ? 0.6 : time * 0.00012 + scrollY * 0.0016) + mx * 0.5;
    points.rotation.x = 0.35 + my * 0.3;
    renderer.render(scene, camera);
  }

  addEventListener("resize", resize);
  resize();
  if (!still) (function loop(time) { draw(time || 0); requestAnimationFrame(loop); })();
})();
