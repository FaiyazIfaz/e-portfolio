(function () {
  const canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { canvas.style.display = 'none'; return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pt = document.getElementById('pt'), pd = document.getElementById('pd');
  const SKILLS = [
    ['REACT', '#FF6B57', 'React and Vite', 'Fast, responsive front ends in modern JavaScript.', -1.4, -1.3, -0.65],
    ['FIREBASE', '#2DD4C4', 'Firebase', 'Auth, Cloud Functions, Storage, Hosting and Firestore models built for fast queries.', 0.9, -1.3, 0.65],
    ['PYTHON ML', '#FFB545', 'Python and machine learning', 'Search-ranking pipelines at FlyRank: logistic regression, decision trees and random forests, judged by Precision@K.', -0.6, 0, 0.65],
    ['LLM APIS', '#8C7CFF', 'LLM integration', 'OpenAI, Anthropic and Gemini routed through OpenRouter in production workflows.', 1.5, 0, -0.65],
    ['SECURITY', '#FF7AB6', 'Security by default', 'Encryption, role-based access, audit logs and HIPAA-minded data handling.', -1.6, 1.3, -0.65],
    ['FLUTTER', '#5AB0FF', 'Flutter and Spring MVC', 'Cross-platform mobile apps in Flutter and Java web apps on Spring MVC.', 0.4, 1.3, 0.65]
  ];

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(4, 6, 6); scene.add(sun);
  const warm = new THREE.PointLight(0xff6b57, 1.2, 30); warm.position.set(-6, 2, 5); scene.add(warm);
  const cool = new THREE.PointLight(0x2dd4c4, 1.1, 30); cool.position.set(7, -1, -3); scene.add(cool);

  const sp = [];
  for (let i = 0; i < 500; i++) {
    const r = 12 + Math.random() * 14, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
    sp.push(r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a) - 8);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.07, color: 0xd9d4ff, transparent: true, opacity: 0.75, fog: false }));
  scene.add(stars);
  const grid = new THREE.GridHelper(60, 60, 0x8c7cff, 0x3a3f8f);
  grid.position.y = -2.5; grid.material.transparent = true; grid.material.opacity = 0.45;
  scene.add(grid);

  function tex(color, text, door) {
    const c = document.createElement('canvas');
    c.width = door ? 128 : 512; c.height = door ? 128 : 192;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(0,0,0,.2)';
    if (door) {
      for (let x = 12; x < 128; x += 14) g.fillRect(x, 8, 3, 112);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(60, 16, 6, 96);
    } else {
      for (let x = 0; x < 512; x += 20) g.fillRect(x, 12, 5, 168);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(24, 50, 464, 92);
      g.fillStyle = '#0B1030'; g.font = '900 84px "Big Shoulders Display", Impact, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 98);
    }
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fillRect(0, 0, c.width, 10); g.fillRect(0, c.height - 10, c.width, 10);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  const stack = new THREE.Group(), items = [];
  function build() {
    SKILLS.forEach((s, i) => {
      const mk = map => new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.35 });
      const side = mk(tex(s[1], s[0], false)), end = mk(tex(s[1], '', true));
      const cap = new THREE.MeshStandardMaterial({ color: s[1], roughness: 0.5, metalness: 0.3 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.2), [end, end, cap, cap, side, side]);
      m.userData = { i, bx: s[4], by: s[5], dx: 0, glow: new THREE.Color(s[1]).multiplyScalar(0.28) };
      m.position.set(s[4], reduce ? s[5] : s[5] + 10, s[6]);
      stack.add(m); items.push(m);
    });
  }
  scene.add(stack);
  const ready = (document.fonts && document.fonts.load) ? document.fonts.load('900 40px "Big Shoulders Display"') : Promise.resolve();
  Promise.race([ready, new Promise(r => setTimeout(r, 1500))]).then(build);

  let rotY = -0.6, rotX = 0.26, vel = reduce ? 0 : 0.004, dragging = false, moved = 0, lastX = 0, lastY = 0;
  let hover = null, selected = -1, visible = true, mx = 0, my = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(stack.children, false)[0];
    return hit ? hit.object : null;
  }
  function select(m) {
    if (!m || selected === m.userData.i) { selected = -1; pt.textContent = 'Drag to spin the stack'; pd.textContent = 'Each container holds one of my skills. Click one to open it.'; return; }
    selected = m.userData.i; pt.textContent = SKILLS[selected][2]; pd.textContent = SKILLS[selected][3];
  }
  canvas.addEventListener('pointerdown', e => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy); rotY += dx * 0.008; vel = dx * 0.008;
      rotX = Math.max(-0.2, Math.min(0.8, rotX + dy * 0.004)); lastX = e.clientX; lastY = e.clientY;
    } else { hover = pick(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => { dragging = false; if (moved < 6) select(pick(e)); if (!reduce && Math.abs(vel) < 0.002) vel = 0.004; });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') vel = -0.03;
    if (e.key === 'ArrowRight') vel = 0.03;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(items[(selected + 1) % items.length]); }
  });
  new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(canvas);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, a = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = a; camera.position.set(0, 0.6, a < 1 ? 19 : 13.5); camera.updateProjectionMatrix();
    stack.position.x = a > 1.3 ? 3.4 : 0;
  }
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (!dragging) { rotY += vel; vel += ((reduce ? 0 : (selected < 0 ? 0.0035 : 0.0008)) - vel) * 0.04; }
    stack.rotation.y = rotY + scrollY * 0.002;
    stack.rotation.x += ((dragging ? rotX : 0.26 + my * 0.2) - stack.rotation.x) * 0.08;
    items.forEach(m => {
      const u = m.userData, p = Math.min(Math.max((t - 0.4 - u.i * 0.16) / 1.2, 0), 1), e = 1 - Math.pow(1 - p, 3);
      m.position.y = reduce ? u.by : u.by + (1 - e) * 10;
      u.dx += ((selected === u.i ? 1.5 : 0) - u.dx) * 0.1;
      m.position.x = u.bx + u.dx;
      const s = hover === m || selected === u.i ? 1.06 : 1;
      m.scale.x += (s - m.scale.x) * 0.15; m.scale.y = m.scale.z = m.scale.x;
      m.material.forEach(mt => mt.emissive.copy(hover === m || selected === u.i ? u.glow : new THREE.Color(0)));
    });
    stars.rotation.y = t * 0.01;
    renderer.render(scene, camera);
  })();

  if (matchMedia('(hover:hover)').matches && !reduce) {
    document.querySelectorAll('.c').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(700px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) translateZ(14px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
})();
