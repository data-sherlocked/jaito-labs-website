// Interactive 3D exploded view of the handheld meter on the home page (three.js).
// Loads three.js only when the section comes near the screen.
{
  const stage = document.getElementById('d3-stage');
  if (stage) {
    const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
    const canvas = document.getElementById('d3-canvas');
    const statusEl = document.getElementById('d3-status');
    const labelsEl = document.getElementById('d3-labels');
    const range = document.getElementById('d3-explode');
    const spinBtn = document.getElementById('d3-spin');
    const resetBtn = document.getElementById('d3-reset');
    const list = document.getElementById('d3-parts');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const setFill = () => range.style.setProperty('--v', range.value + '%');
    setFill();

    const hasWebGL = () => {
      try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch (e) { return false; }
    };
    const loadThree = () => new Promise((resolve, reject) => {
      if (window.THREE) return resolve();
      const s = document.createElement('script');
      s.src = THREE_URL;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (!hasWebGL()) { statusEl.textContent = 'This browser cannot show the 3D model. The parts are listed alongside.'; return; }
      loadThree().then(init).catch(() => { statusEl.textContent = 'The 3D model could not load. The parts are listed alongside.'; });
    };
    if ('IntersectionObserver' in window) {
      const loadObserver = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) { start(); loadObserver.disconnect(); }
      }, { rootMargin: '500px' });
      loadObserver.observe(stage);
    } else start();

    function init() {
      const T = window.THREE;
      if (T.ColorManagement) T.ColorManagement.legacyMode = false;
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(32, 4 / 3, 0.1, 100);
      scene.add(new T.HemisphereLight(0xffffff, 0x3a3a3a, 0.95));
      const key = new T.DirectionalLight(0xffffff, 1.3);
      key.position.set(-5, 10, 6);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
      key.shadow.bias = -0.0005;
      scene.add(key);
      const rim = new T.DirectionalLight(0xff3355, 0.6);
      rim.position.set(6, 3, -6);
      scene.add(rim);

      const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.4 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.36;
      floor.receiveShadow = true;
      scene.add(floor);
      const grid = new T.GridHelper(18, 36, 0x444442, 0x2a2a29);
      grid.position.y = -0.355;
      grid.material.transparent = true;
      grid.material.opacity = 0.55;
      scene.add(grid);

      // Geometry helpers
      const rbox = (w, h, d, r) => {
        const s = new T.Shape(), x = -w / 2, z = -d / 2;
        s.moveTo(x + r, z); s.lineTo(x + w - r, z); s.quadraticCurveTo(x + w, z, x + w, z + r);
        s.lineTo(x + w, z + d - r); s.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
        s.lineTo(x + r, z + d); s.quadraticCurveTo(x, z + d, x, z + d - r);
        s.lineTo(x, z + r); s.quadraticCurveTo(x, z, x + r, z);
        const b = Math.min(0.05, h / 4);
        const g = new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
        g.rotateX(Math.PI / 2);
        g.center();
        return g;
      };
      const M = o => new T.MeshStandardMaterial(o);
      const mats = {
        shell: M({ color: 0xf3f3ef, roughness: 0.45 }),
        inner: M({ color: 0xcfcfca, roughness: 0.75 }),
        dark: M({ color: 0x1c1c1c, roughness: 0.4, metalness: 0.2 }),
        black: M({ color: 0x0d0d0d, roughness: 0.5 }),
        red: M({ color: 0xe4002b, roughness: 0.35 }),
        gold: M({ color: 0xc9a44c, roughness: 0.3, metalness: 0.9 }),
        metal: M({ color: 0xd0d0d0, roughness: 0.25, metalness: 0.9 }),
        tan: M({ color: 0xb8956a, roughness: 0.6 }),
        cell: M({ color: 0x2b2b2b, roughness: 0.5 })
      };
      const canvasTex = (w, h, draw) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        draw(c.getContext('2d'));
        const t = new T.CanvasTexture(c);
        t.encoding = T.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      };

      // Circuit board artwork, in the board's own layout (top of canvas = back of board)
      const pcbTex = canvasTex(1024, 614, g => {
        g.fillStyle = '#151515'; g.fillRect(0, 0, 1024, 614);
        g.strokeStyle = '#3a3a3a'; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round';
        const traces = [
          [[400, 217], [400, 140], [330, 90]], [[440, 217], [440, 120], [380, 70]], [[480, 217], [480, 110], [430, 64]],
          [[550, 350], [650, 350], [742, 440], [742, 520]], [[550, 250], [700, 250], [800, 153], [850, 153]],
          [[371, 330], [250, 330], [200, 380], [200, 430]], [[371, 260], [240, 260], [200, 220], [120, 220]],
          [[460, 397], [460, 470], [520, 530], [620, 530]], [[520, 397], [520, 450], [600, 450]], [[550, 300], [900, 300], [940, 340], [940, 470]]
        ];
        traces.forEach(p => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
        g.fillStyle = '#c9a44c';
        [[330, 90], [380, 70], [430, 64], [850, 153], [200, 430], [120, 220], [620, 530], [600, 450], [940, 470]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); });
        for (let i = 0; i < 10; i++) { g.fillRect(381 + i * 17, 200, 8, 12); g.fillRect(381 + i * 17, 402, 8, 12); g.fillRect(354, 227 + i * 17, 12, 8); g.fillRect(555, 227 + i * 17, 12, 8); }
        g.strokeStyle = '#c9a44c'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(60, 470); [[160, 470], [160, 495], [60, 495], [60, 520], [160, 520], [160, 545], [60, 545]].forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
        [[40, 40], [984, 40], [40, 574], [984, 574]].forEach(([x, y]) => { g.lineWidth = 9; g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.stroke(); });
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.strokeRect(340, 186, 240, 240);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 26px Archivo, Arial, sans-serif';
        g.fillText('JAITO LABS   JL-01   REV A', 250, 596);
      });

      // Live screen: redrawn while the model is on screen
      const scr = document.createElement('canvas');
      scr.width = 320; scr.height = 200;
      const sg = scr.getContext('2d');
      const scrTex = new T.CanvasTexture(scr);
      scrTex.encoding = T.sRGBEncoding;
      const drawScreen = t => {
        sg.fillStyle = '#0b0b0b'; sg.fillRect(0, 0, 320, 200);
        sg.strokeStyle = '#242424'; sg.lineWidth = 2;
        for (let x = 40; x < 320; x += 40) { sg.beginPath(); sg.moveTo(x, 60); sg.lineTo(x, 200); sg.stroke(); }
        for (let y = 80; y < 200; y += 30) { sg.beginPath(); sg.moveTo(0, y); sg.lineTo(320, y); sg.stroke(); }
        sg.strokeStyle = '#ff2a4f'; sg.lineWidth = 5; sg.lineJoin = 'round'; sg.beginPath();
        for (let x = 0; x <= 320; x += 4) {
          const y = 135 + Math.sin(x * 0.045 - t * 3) * 38;
          if (x) sg.lineTo(x, y); else sg.moveTo(x, y);
        }
        sg.stroke();
        sg.fillStyle = '#fff'; sg.font = 'bold 40px Archivo, Arial, sans-serif';
        sg.fillText((3.31 + Math.sin(t * 0.9) * 0.02).toFixed(2) + ' V', 16, 46);
        scrTex.needsUpdate = true;
      };
      drawScreen(0);
      const logoTex = canvasTex(128, 128, g => {
        g.fillStyle = '#0e0e0e'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = '#fff'; g.lineWidth = 14.4;
        g.beginPath(); g.moveTo(80, 36); g.lineTo(80, 74); g.arc(54, 74, 26, 0, Math.PI, false); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(68, 18, 24, 24);
        g.fillStyle = '#e4002b'; g.beginPath(); g.arc(28, 74, 13.6, 0, Math.PI * 2); g.fill();
      });

      // Parts
      const model = new T.Group();
      scene.add(model);
      const parts = {};
      const addPart = (id, y0, y1, anchor) => {
        const g = new T.Group();
        g.position.y = y0;
        model.add(g);
        parts[id] = { id, group: g, y0, y1, anchor: new T.Vector3(...anchor), meshes: [] };
        return parts[id];
      };
      const mesh = (part, geo, mat, x = 0, y = 0, z = 0) => {
        const m = new T.Mesh(geo, mat.clone());
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData.part = part.id;
        m.userData.emissive = m.material.emissive ? m.material.emissive.getHex() : 0;
        part.group.add(m);
        part.meshes.push(m);
        return m;
      };
      const cyl = (r, h) => new T.CylinderGeometry(r, r, h, 32);

      const base = addPart('base', 0, 0, [2.15, 0.2, 1.35]);
      mesh(base, rbox(4.4, 0.7, 2.8, 0.35), mats.shell);
      mesh(base, rbox(4.0, 0.02, 2.4, 0.22), mats.inner, 0, 0.352, 0);
      [[-1.95, -1.15], [1.95, -1.15], [-1.95, 1.15], [1.95, 1.15]].forEach(([x, z]) => mesh(base, cyl(0.13, 0.12), mats.shell, x, 0.41, z));
      mesh(base, rbox(0.55, 0.16, 0.06, 0.05), mats.black, 0.9, 0.05, 1.41);

      const battery = addPart('battery', 0.15, 1.3, [1.25, 0.1, 0.65]);
      mesh(battery, rbox(2.4, 0.32, 1.3, 0.12), mats.cell);
      mesh(battery, new T.BoxGeometry(0.5, 0.33, 1.32), mats.red, -0.75, 0, 0);
      mesh(battery, new T.BoxGeometry(0.12, 0.06, 0.4), mats.metal, 1.25, 0.05, 0);

      const pcb = addPart('pcb', 0.42, 2.35, [2.0, 0.05, 1.2]);
      const edge = mats.black;
      const top = new T.MeshStandardMaterial({ map: pcbTex, roughness: 0.45, metalness: 0.1 });
      const board = new T.Mesh(new T.BoxGeometry(4.0, 0.08, 2.4), [edge, edge, top, edge, edge, edge]);
      board.castShadow = true; board.receiveShadow = true; board.userData.part = 'pcb'; board.userData.emissive = 0;
      pcb.group.add(board); pcb.meshes.push(board);
      mesh(pcb, new T.BoxGeometry(0.66, 0.1, 0.66), mats.dark, -0.2, 0.09, 0);
      mesh(pcb, new T.BoxGeometry(1.3, 0.18, 0.22), mats.black, -0.95, 0.13, -0.95);
      for (let i = 0; i < 8; i++) mesh(pcb, new T.BoxGeometry(0.05, 0.16, 0.05), mats.gold, -1.5 + i * 0.16, 0.3, -0.95);
      mesh(pcb, new T.BoxGeometry(0.46, 0.16, 0.32), mats.metal, 0.9, 0.12, 1.06);
      mesh(pcb, new T.BoxGeometry(0.34, 0.2, 0.34), mats.cell, 0.75, 0.14, -0.35);
      mesh(pcb, rbox(0.32, 0.1, 0.16, 0.06), mats.metal, 0.35, 0.09, 0.62);
      [[1.15, -0.7], [1.15, -0.5], [-1.3, 0.55], [-1.1, 0.55], [0.4, -0.75]].forEach(([x, z]) => mesh(pcb, new T.BoxGeometry(0.14, 0.07, 0.08), mats.tan, x, 0.075, z));
      const led = mesh(pcb, new T.BoxGeometry(0.12, 0.06, 0.09), new T.MeshStandardMaterial({ color: 0xff2a4f, emissive: 0xff0033, emissiveIntensity: 1.6 }), 1.4, 0.07, -0.6);
      led.userData.emissive = 0xff0033;

      const display = addPart('display', 0.6, 3.35, [0.55, 0.06, 0.75]);
      mesh(display, rbox(2.2, 0.1, 1.5, 0.06), mats.dark, -0.6, 0, 0);
      const screenMat = new T.MeshBasicMaterial({ map: scrTex, toneMapped: false });
      const screenGeo = new T.PlaneGeometry(2.0, 1.25);
      screenGeo.rotateX(-Math.PI / 2);
      const s1 = new T.Mesh(screenGeo, screenMat);
      s1.position.set(-0.6, 0.052, 0);
      s1.userData.part = 'display';
      display.group.add(s1);
      mesh(display, new T.BoxGeometry(0.4, 0.02, 0.5), mats.gold, -0.6, -0.04, 0.85);

      const lid = addPart('lid', 0.575, 4.35, [2.15, 0.22, 1.3]);
      mesh(lid, rbox(4.4, 0.45, 2.8, 0.35), mats.shell);
      mesh(lid, rbox(2.35, 0.02, 1.6, 0.1), mats.black, -0.6, 0.222, 0);
      const s2 = new T.Mesh(screenGeo, screenMat);
      s2.position.set(-0.6, 0.235, 0);
      s2.userData.part = 'lid';
      lid.group.add(s2);
      mesh(lid, cyl(0.17, 0.12), mats.red, 1.3, 0.27, -0.55);
      mesh(lid, cyl(0.17, 0.12), mats.dark, 1.3, 0.27, 0.0);
      mesh(lid, cyl(0.17, 0.06), mats.red, 0.95, 0.24, 0.85);
      mesh(lid, cyl(0.08, 0.07), mats.black, 0.95, 0.25, 0.85);
      mesh(lid, cyl(0.17, 0.06), mats.dark, 1.65, 0.24, 0.85);
      mesh(lid, cyl(0.08, 0.07), mats.black, 1.65, 0.25, 0.85);
      [[-1.95, -1.15], [1.95, -1.15], [-1.95, 1.15], [1.95, 1.15]].forEach(([x, z]) => mesh(lid, cyl(0.07, 0.03), mats.metal, x, 0.235, z));
      const logoGeo = new T.PlaneGeometry(0.42, 0.42);
      logoGeo.rotateX(-Math.PI / 2);
      const logo = new T.Mesh(logoGeo, new T.MeshStandardMaterial({ map: logoTex, roughness: 0.5 }));
      logo.position.set(-1.75, 0.229, 1.0);
      logo.userData.part = 'lid';
      lid.group.add(logo);

      // Labels follow the parts
      const names = {};
      list.querySelectorAll('li').forEach(li => { names[li.dataset.part] = li.querySelector('b').textContent; });
      const labels = {};
      Object.keys(parts).forEach(id => {
        const el = document.createElement('div');
        el.className = 'lbl';
        el.innerHTML = '<span></span>';
        el.firstChild.textContent = names[id] || id;
        labelsEl.appendChild(el);
        labels[id] = el;
      });

      // State
      const START = { rotY: -0.65, tilt: 0.12 };
      let rotY = START.rotY, tilt = START.tilt;
      let e = range.value / 100, eTarget = e;
      let auto = !still, manual = still, dragging = false, px = 0, py = 0;
      let hovered = null, pinned = null, running = false, raf = 0, last = performance.now(), lastScreen = 0;
      const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      spinBtn.setAttribute('aria-pressed', String(auto));
      spinBtn.textContent = auto ? 'Auto-rotate on' : 'Auto-rotate off';

      const highlight = id => {
        if (hovered === id) return;
        hovered = id;
        Object.values(parts).forEach(p => p.meshes.forEach(m => {
          if (!m.material.emissive) return;
          m.material.emissive.setHex(p.id === id ? 0x5a0012 : m.userData.emissive);
        }));
        Object.entries(labels).forEach(([k, el]) => el.classList.toggle('on', k === id));
        list.querySelectorAll('li').forEach(li => li.classList.toggle('on', li.dataset.part === id));
      };

      const resize = () => {
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
      resize();

      const v = new T.Vector3();
      const frame = now => {
        if (!running) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!manual) {
          const r = stage.getBoundingClientRect(), vh = window.innerHeight;
          const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
          eTarget = clamp((p - 0.3) / 0.35, 0, 1);
          range.value = String(Math.round(eTarget * 100));
          setFill();
        }
        e += (eTarget - e) * (still ? 1 : Math.min(1, dt * 6));
        if (auto && !dragging) rotY += dt * 0.3;
        model.rotation.set(tilt, rotY, 0);
        const k = ease(e);
        Object.values(parts).forEach(p => { p.group.position.y = p.y0 + (p.y1 - p.y0) * k + (p.id === hovered ? 0.15 * k : 0); });
        const dist = 9.6 + 5.9 * k, ty = 0.25 + 1.9 * k, el = 0.44;
        camera.position.set(0, ty + dist * Math.sin(el), dist * Math.cos(el));
        camera.lookAt(0, ty, 0);
        if (!still) led.material.emissiveIntensity = hovered === 'pcb' ? 1.6 : 1.1 + Math.sin(now / 260) * 0.9;
        if (now - lastScreen > 50) { drawScreen(still ? 0 : now / 1000); lastScreen = now; }
        renderer.render(scene, camera);

        const w = stage.clientWidth, h = stage.clientHeight, show = clamp((e - 0.15) / 0.2, 0, 1);
        Object.values(parts).forEach(p => {
          v.copy(p.anchor).applyMatrix4(p.group.matrixWorld).project(camera);
          const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
          const el = labels[p.id];
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-6px, -50%)`;
          el.style.opacity = String(p.id === hovered ? 1 : show);
        });
        raf = requestAnimationFrame(frame);
      };
      const run = on => {
        if (on === running) return;
        running = on;
        if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
      };
      let inView = false;
      const viewObserver = new IntersectionObserver(es => { inView = es[0].isIntersecting; run(inView && !document.hidden); });
      viewObserver.observe(stage);
      document.addEventListener('visibilitychange', () => run(inView && !document.hidden));

      // Pointer: drag to rotate, hover to pick a part
      const ray = new T.Raycaster(), mouse = new T.Vector2();
      const pick = ev => {
        const r = stage.getBoundingClientRect();
        mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(mouse, camera);
        const hit = ray.intersectObjects(model.children, true)[0];
        return hit ? hit.object.userData.part : null;
      };
      stage.addEventListener('pointerdown', ev => {
        dragging = true; px = ev.clientX; py = ev.clientY;
        stage.setPointerCapture(ev.pointerId);
        stage.classList.add('dragging');
      });
      stage.addEventListener('pointermove', ev => {
        if (dragging) {
          rotY += (ev.clientX - px) * 0.01;
          tilt = clamp(tilt + (ev.clientY - py) * 0.005, -0.15, 0.6);
          px = ev.clientX; py = ev.clientY;
        } else if (ev.pointerType === 'mouse' && !pinned) {
          highlight(pick(ev));
        }
      });
      const endDrag = ev => {
        if (!dragging) return;
        dragging = false;
        stage.classList.remove('dragging');
        try { stage.releasePointerCapture(ev.pointerId); } catch (err) { /* already released */ }
      };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      stage.addEventListener('pointerleave', () => { if (!pinned) highlight(null); });

      // Controls
      range.addEventListener('input', () => { manual = true; eTarget = range.value / 100; setFill(); });
      spinBtn.addEventListener('click', () => {
        auto = !auto;
        spinBtn.setAttribute('aria-pressed', String(auto));
        spinBtn.textContent = auto ? 'Auto-rotate on' : 'Auto-rotate off';
      });
      resetBtn.addEventListener('click', () => {
        rotY = START.rotY; tilt = START.tilt; manual = still;
        if (still) { eTarget = 0.35; range.value = '35'; setFill(); }
      });
      list.querySelectorAll('li').forEach(li => {
        const id = li.dataset.part;
        const on = () => { pinned = id; highlight(id); if (eTarget < 0.45) { manual = true; eTarget = 0.7; range.value = '70'; setFill(); } };
        const off = () => { pinned = null; highlight(null); };
        li.addEventListener('mouseenter', on);
        li.addEventListener('mouseleave', off);
        li.addEventListener('focus', on);
        li.addEventListener('blur', off);
        li.addEventListener('click', on);
      });

      statusEl.hidden = true;
    }
  }
}
