(function () {
  const canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { canvas.style.display = 'none'; return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.3, 13);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(5, 7, 8);
  scene.add(sun);

  const COLORS = { red: '#B5432E', teal: '#1E6E74', gold: '#D8A23A', steel: '#4F5E66' };

  function ribTexture(color, door) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(0,0,0,.22)';
    if (door) {
      for (let x = 20; x < 256; x += 18) g.fillRect(x, 10, 3, 108);
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.fillRect(124, 20, 8, 88);
    } else {
      for (let x = 0; x < 256; x += 16) g.fillRect(x, 8, 4, 112);
    }
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(0, 0, 256, 8); g.fillRect(0, 120, 256, 8);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  function container(color) {
    const side = new THREE.MeshStandardMaterial({ map: ribTexture(color, false), roughness: 0.6, metalness: 0.25 });
    const end = new THREE.MeshStandardMaterial({ map: ribTexture(color, true), roughness: 0.6, metalness: 0.25 });
    const cap = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2 });
    return new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.2), [end, end, cap, cap, side, side]);
  }

  const layout = [
    ['red', -1.8, -1.3, -0.65], ['teal', 0.2, -1.3, 0.65],
    ['gold', -1.2, 0, 0.65], ['steel', 1.6, 0, -0.65],
    ['red', 0, 1.3, 0]
  ];
  const stack = new THREE.Group();
  const items = layout.map((l, i) => {
    const m = container(COLORS[l[0]]);
    m.userData = { ty: l[2], delay: i * 0.18 };
    m.position.set(l[1], reduce ? l[2] : l[2] + 9, l[3]);
    stack.add(m);
    return m;
  });
  stack.rotation.x = 0.28;
  scene.add(stack);

  let mx = 0, my = 0, visible = true;
  addEventListener('pointermove', e => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  });
  new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(canvas);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    items.forEach(m => {
      const p = Math.min(Math.max((t - m.userData.delay) / 1.2, 0), 1);
      const e = 1 - Math.pow(1 - p, 3);
      m.position.y = reduce ? m.userData.ty : m.userData.ty + (1 - e) * 9;
    });
    const spin = reduce ? 0 : t * 0.12;
    stack.rotation.y = -0.7 + spin + mx * 0.9 + scrollY * 0.0022;
    stack.rotation.x = 0.28 + my * 0.25;
    renderer.render(scene, camera);
  }
  frame();

  /* tilt the stack-wall cards toward the pointer */
  if (matchMedia('(hover:hover)').matches && !reduce) {
    document.querySelectorAll('.c').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(700px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) translateZ(14px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
})();
