"use client";
import { useEffect, useRef, useState } from "react";

/* ===== Efek partikel pixel mengikuti kursor ===== */
export function CursorFx() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const cv = ref.current!, g = cv.getContext("2d")!;
    const colors = ["#ff7eb6", "#ffe066", "#9be7c4", "#8fb4ff"];
    type P = { x: number; y: number; vx: number; vy: number; life: number; s: number; c: string };
    let ps: P[] = [], raf = 0, lx = 0, ly = 0;
    const resize = () => {
      const d = devicePixelRatio || 1;
      cv.width = innerWidth * d; cv.height = innerHeight * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    const tick = () => {
      g.clearRect(0, 0, innerWidth, innerHeight);
      ps = ps.filter((p) => p.life > 0);
      for (const p of ps) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.life -= 0.03;
        g.globalAlpha = Math.max(p.life, 0);
        const x = Math.round(p.x / 2) * 2, y = Math.round(p.y / 2) * 2;
        g.fillStyle = p.c; g.fillRect(x, y, p.s, p.s);
        g.strokeStyle = "#1d1b3a"; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, p.s, p.s);
      }
      raf = ps.length ? requestAnimationFrame(tick) : 0;
      if (!ps.length) g.clearRect(0, 0, innerWidth, innerHeight);
    };
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - lx, e.clientY - ly) < 8) return;
      lx = e.clientX; ly = e.clientY;
      for (let n = 0; n < 2; n++)
        ps.push({ x: lx, y: ly, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6 + 0.3,
          life: 1, s: 4 + Math.floor(Math.random() * 3) * 2, c: colors[Math.floor(Math.random() * colors.length)] });
      if (ps.length > 160) ps.splice(0, ps.length - 160);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    resize();
    addEventListener("resize", resize);
    addEventListener("pointermove", move);
    return () => { removeEventListener("resize", resize); removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 60 }} />;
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
