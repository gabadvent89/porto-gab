"use client";
import { useEffect, useRef } from "react";
import type { Mesh, LineBasicMaterial, Object3D } from "three";

/* Latar 3D low-poly: bentuk melayang + lantai grid. Bereaksi pada kursor dan scroll. */
export default function Bg3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed || !ref.current) return;
      const cv = ref.current;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "low-power" });
      } catch {
        return; // WebGL tidak tersedia: situs tetap jalan tanpa latar 3D
      }
      const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
      const small = innerWidth < 760;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.set(0, 0, 8);
      scene.add(new THREE.AmbientLight(0xffffff, 1.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.8);
      sun.position.set(3, 5, 6);
      scene.add(sun);

      const readInk = () => getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#1d1b3a";
      const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(readInk()) });
      const palette = [0xff7eb6, 0xffe066, 0x9be7c4, 0xc9b8ff, 0x8fb4ff, 0xffb48a];
      const geos = [
        new THREE.IcosahedronGeometry(1, 0), new THREE.OctahedronGeometry(1.1, 0), new THREE.BoxGeometry(1.4, 1.4, 1.4),
        new THREE.TorusGeometry(0.9, 0.35, 6, 10), new THREE.TetrahedronGeometry(1.2, 0), new THREE.ConeGeometry(0.9, 1.6, 5),
        new THREE.DodecahedronGeometry(1, 0),
      ];
      const edgeGeos = geos.map((g) => new THREE.EdgesGeometry(g));
      const mats: InstanceType<typeof THREE.MeshLambertMaterial>[] = [];

      type Item = { mesh: Mesh; bx: number; by: number; bz: number; rx: number; ry: number; ph: number; s: number; ox: number; oy: number; vx: number; vy: number; spin: number };
      const group = new THREE.Group();
      scene.add(group);
      const items: Item[] = [];
      const N = small ? 9 : 16;
      for (let i = 0; i < N; i++) {
        const k = i % geos.length;
        const mat = new THREE.MeshLambertMaterial({ color: palette[i % palette.length], flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
        mats.push(mat);
        const mesh = new THREE.Mesh(geos[k], mat);
        mesh.add(new THREE.LineSegments(edgeGeos[k], edgeMat));
        const s = 0.5 + Math.random() * 0.9;
        mesh.scale.setScalar(s);
        const it: Item = {
          mesh, s, bx: (Math.random() - 0.5) * (small ? 14 : 28), by: (Math.random() - 0.5) * 16, bz: -2 - Math.random() * 14,
          rx: (Math.random() - 0.5) * 0.012, ry: (Math.random() - 0.5) * 0.016, ph: Math.random() * 6.28, ox: 0, oy: 0, vx: 0, vy: 0, spin: 0,
        };
        mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        group.add(mesh);
        items.push(it);
      }

      const grid = new THREE.GridHelper(60, 30, 0xff7eb6, 0xff7eb6);
      const gm = grid.material as LineBasicMaterial;
      gm.transparent = true; gm.opacity = 0.4;
      grid.position.set(0, -7, -10);
      scene.add(grid);

      const applyTheme = () => edgeMat.color.set(readInk());
      const mo = new MutationObserver(applyTheme);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      const mq = matchMedia("(prefers-color-scheme:dark)");
      mq.addEventListener("change", applyTheme);

      const P = { x: 0, y: 0, tx: 0, ty: 0, active: false, kick: 0 };
      const onMove = (e: PointerEvent) => { P.tx = (e.clientX / innerWidth) * 2 - 1; P.ty = -((e.clientY / innerHeight) * 2 - 1); P.active = true; };
      const onDown = (e: PointerEvent) => { onMove(e); P.kick = 1; };
      const onLeave = () => { P.active = false; };

      const resize = () => {
        renderer.setSize(innerWidth, innerHeight, false);
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        if (reduce) renderer.render(scene, camera);
      };
      resize();
      addEventListener("resize", resize);

      const dir = new THREE.Vector3();
      let raf = 0;
      const frame = (ms: number) => {
        const t = ms * 0.001, sy = scrollY;
        P.x += (P.tx - P.x) * 0.05; P.y += (P.ty - P.y) * 0.05;
        camera.position.set(P.x * 1.2, P.y * 0.8, 8);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        group.position.y = sy * 0.003;
        group.rotation.y = sy * 0.0004;
        grid.position.z = -10 + ((t * 0.8 + sy * 0.01) % 2);

        dir.set(P.tx, P.ty, 0.5).unproject(camera).sub(camera.position).normalize();
        const R = 3.4 * (1 + P.kick * 0.8), F = 0.06 * (1 + P.kick * 5);
        for (const it of items) {
          const wx = it.bx + it.ox, wy = it.by + it.oy + Math.sin(t * 0.6 + it.ph) * 0.5 + group.position.y, wz = it.bz;
          if (P.active && Math.abs(dir.z) > 1e-4) {
            const k = (wz - camera.position.z) / dir.z;
            const dx = wx - (camera.position.x + dir.x * k), dy = wy - (camera.position.y + dir.y * k);
            const d = Math.hypot(dx, dy);
            if (d < R && d > 0.001) {
              const f = 1 - d / R;
              it.vx += (dx / d) * f * F; it.vy += (dy / d) * f * F;
              it.spin = Math.max(it.spin, f);
            }
          }
          it.vx -= it.ox * 0.02; it.vy -= it.oy * 0.02;
          it.vx *= 0.9; it.vy *= 0.9;
          it.ox += it.vx; it.oy += it.vy;
          it.spin *= 0.95;
          const m = it.mesh as Object3D;
          m.position.set(it.bx + it.ox, it.by + it.oy + Math.sin(t * 0.6 + it.ph) * 0.5, it.bz);
          m.rotation.x += it.rx + it.spin * 0.05;
          m.rotation.y += it.ry + it.spin * 0.07;
        }
        P.kick *= 0.85;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      if (!reduce) {
        addEventListener("pointermove", onMove);
        addEventListener("pointerdown", onDown);
        document.documentElement.addEventListener("pointerleave", onLeave);
        raf = requestAnimationFrame(frame);
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        removeEventListener("resize", resize);
        removeEventListener("pointermove", onMove);
        removeEventListener("pointerdown", onDown);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        mo.disconnect(); mq.removeEventListener("change", applyTheme);
        geos.forEach((g) => g.dispose()); edgeGeos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose()); edgeMat.dispose(); gm.dispose(); grid.geometry.dispose();
        renderer.dispose();
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  return <canvas ref={ref} className="bg3d" aria-hidden="true" />;
}
