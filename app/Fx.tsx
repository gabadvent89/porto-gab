"use client";
import { useEffect, useRef, useState } from "react";

/* ===== Kursor kustom: titik + cincin halus, jejak partikel, ledakan saat klik ===== */
const COLORS = ["#ff7eb6", "#ffe066", "#9be7c4", "#8fb4ff", "#c9b8ff"];
const INTERACTIVE = "a,button,label,input,textarea,select,summary,[role=option]";

export function CursorFx() {
  const cv = useRef<HTMLCanvasElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
    const c = cv.current!, g = c.getContext("2d")!;
    const root = document.documentElement;
    if (fine) root.classList.add("fx-cursor");

    type P = { x: number; y: number; vx: number; vy: number; life: number; decay: number; s: number; a: number; w: number; c: string };
    type Rip = { x: number; y: number; r: number; life: number; c: string };
    let ps: P[] = [], rips: Rip[] = [], raf = 0;
    let mx = -100, my = -100, rx = -100, ry = -100, lx = -1000, ly = -1000;
    let hover = false, down = false, sc = 1, rot = 0, ci = 0;

    const resize = () => {
      const d = devicePixelRatio || 1;
      c.width = innerWidth * d; c.height = innerHeight * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    const color = () => COLORS[ci++ % COLORS.length];
    const spawn = (x: number, y: number, speed: number, n: number, burst = false) => {
      for (let i = 0; i < n; i++) {
        const a = burst ? (i / n) * Math.PI * 2 + Math.random() * 0.3 : Math.random() * Math.PI * 2;
        const v = burst ? 2 + Math.random() * 3.2 : Math.random() * 0.9 + speed * 0.02;
        ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (burst ? 0 : 0.2), life: 1, decay: burst ? 0.02 : 0.028 + Math.random() * 0.012,
          s: burst ? 6 + Math.random() * 6 : 5 + Math.random() * 7, a: Math.random() * 3, w: (Math.random() - 0.5) * 0.25, c: color() });
      }
      if (ps.length > 260) ps.splice(0, ps.length - 260);
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY;
      if (e.pointerType === "touch") return;
      const dist = Math.hypot(mx - lx, my - ly);
      if (dist < 6) return;
      const steps = Math.min(5, Math.ceil(dist / 14));
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        spawn(lx + (mx - lx) * k, ly + (my - ly) * k, Math.min(dist, 60), 1);
      }
      lx = mx; ly = my;
    };
    const onOver = (e: PointerEvent) => { hover = !!(e.target as Element | null)?.closest?.(INTERACTIVE); };
    const onDown = (e: PointerEvent) => {
      down = true; mx = e.clientX; my = e.clientY;
      spawn(mx, my, 0, 16, true);
      rips.push({ x: mx, y: my, r: 8, life: 1, c: color() });
    };
    const onUp = () => { down = false; };

    const tick = () => {
      if (fine) {
        rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
        const target = down ? 0.7 : hover ? 1.7 : 1;
        sc += (target - sc) * 0.2;
        rot += ((hover ? 45 : 0) - rot) * 0.2;
        dot.current!.style.transform = `translate3d(${mx}px,${my}px,0) scale(${hover ? 0.6 : 1})`;
        ring.current!.style.transform = `translate3d(${rx}px,${ry}px,0) rotate(${rot}deg) scale(${sc})`;
        ring.current!.style.background = hover ? "rgba(255,126,182,.28)" : "transparent";
      }
      g.clearRect(0, 0, innerWidth, innerHeight);
      ps = ps.filter((p) => p.life > 0);
      rips = rips.filter((r) => r.life > 0);
      for (const r of rips) {
        r.r += 5; r.life -= 0.04;
        g.globalAlpha = Math.max(r.life, 0);
        g.strokeStyle = r.c; g.lineWidth = 3;
        g.strokeRect(Math.round(r.x - r.r), Math.round(r.y - r.r), r.r * 2, r.r * 2);
      }
      for (const p of ps) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.03; p.life -= p.decay; p.a += p.w;
        const s = Math.max(p.s * p.life, 1);
        g.globalAlpha = Math.max(p.life, 0);
        g.save(); g.translate(Math.round(p.x), Math.round(p.y)); g.rotate(p.a);
        g.fillStyle = p.c; g.fillRect(-s / 2, -s / 2, s, s);
        g.strokeStyle = "#1d1b3a"; g.lineWidth = 1.5; g.strokeRect(-s / 2, -s / 2, s, s);
        g.restore();
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    resize();
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove);
    addEventListener("pointerover", onOver);
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("fx-cursor");
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerover", onOver);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <>
      <canvas ref={cv} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 60 }} />
      <div ref={ring} className="fx-ring" aria-hidden="true" />
      <div ref={dot} className="fx-dot" aria-hidden="true" />
    </>
  );
}

/* ===== Melodi 8-bit orisinal (dipakai jika belum ada lagu yang diunggah) ===== */
const MELODY: (number | null)[] = [
  12, 16, 19, 16, 14, 16, 12, null, 9, 12, 16, 12, 14, 12, 9, null,
  7, 11, 14, 11, 12, 14, 16, null, 9, 12, 14, 12, 7, 9, 12, null,
];
const BASS = [-12, -15, -17, -15];

function chiptune() {
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  const ctx: AudioContext = new AC();
  const master = ctx.createGain();
  master.gain.value = 0.09;
  master.connect(ctx.destination);
  const freq = (n: number) => 261.63 * Math.pow(2, n / 12);
  const note = (n: number, t: number, d: number, type: OscillatorType, v: number) => {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.type = type; o.frequency.value = freq(n);
    e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(e); e.connect(master); o.start(t); o.stop(t + d + 0.02);
  };
  const step = 0.2;
  let next = ctx.currentTime + 0.05, i = 0;
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.3) {
      const m = MELODY[i % MELODY.length];
      if (m !== null) note(m, next, step * 0.9, "square", 0.5);
      if (i % 8 === 0) note(BASS[(i / 8) % BASS.length], next, step * 7, "triangle", 0.9);
      next += step; i++;
    }
  }, 50);
  return () => { clearInterval(timer); ctx.close(); };
}

/* ===== Tombol musik di navbar ===== */
export function MusicButton({ src }: { src?: string }) {
  const [on, setOn] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const toggle = () => {
    if (on) { stop.current?.(); stop.current = null; setOn(false); return; }
    if (src) {
      const a = new Audio(src);
      a.loop = true; a.volume = 0.5;
      a.play().catch(() => { stop.current = null; setOn(false); });
      stop.current = () => a.pause();
    } else stop.current = chiptune();
    setOn(true);
  };
  return <button className="btn" type="button" aria-pressed={on} onClick={toggle}>♪ Musik: {on ? "ON" : "OFF"}</button>;
}

/* ===== Foto profil gaya gantungan kunci: berayun, ikut kursor, goyang saat diklik ===== */
export function Keychain({ src, name }: { src: string; name: string }) {
  const [tilt, setTilt] = useState(0);
  const [kick, setKick] = useState(false);
  const first = name.trim().split(" ")[0] || name;
  return (
    <div
      className="kc"
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTilt(((e.clientX - r.left) / r.width - 0.5) * 16); }}
      onPointerLeave={() => setTilt(0)}
      onClick={() => { setKick(true); setTimeout(() => setKick(false), 1400); }}
    >
      <div className="kc-ring" />
      <div className={kick ? "kc-sway kick" : "kc-sway"}>
        <div className="kc-tilt" style={{ transform: `rotate(${tilt}deg)` }}>
          <div className="kc-chain"><i /><i /><i /></div>
          <div className="kc-card">
            <div className="kc-hole" />
            <img className="photo" src={src} alt={`Foto ${name}`} />
            <span className="kc-tag">{first}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
