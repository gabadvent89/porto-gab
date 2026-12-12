"use client";
import { useEffect, useRef, useState } from "react";
import type { Data, Profile } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { CursorFx, Keychain, MusicButton } from "./Fx";
import Bg3D from "./Bg3D";

/* Profil kini diedit lewat /admin (tabel profile di Supabase) */
const COLORS = [["#ff7eb6", "#ffe066"], ["#9be7c4", "#8fb4ff"], ["#ffb48a", "#ff7eb6"], ["#c9b8ff", "#9be7c4"]];
const POSTERS = [["Poster 1", "#ffd1e8"], ["Poster 2", "#ffe066"], ["Poster 3", "#9be7c4"], ["Poster 4", "#c9b8ff"]];

const Win = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="win"><div className="bar"><i /><i /><span>{title}</span></div><div className="pad">{children}</div></div>
);

function AdminLink() {
  const [on, setOn] = useState(false);
  useEffect(() => { supabase?.auth.getSession().then(({ data }) => setOn(!!data.session)); }, []);
  return on ? <a className="btn pink" href="/admin">Admin</a> : null;
}

function Hero({ profile }: { profile: Profile }) {
  const art = useRef<HTMLPreElement>(null);
  const [mode, setMode] = useState<"photo" | "on" | "off">(profile.photo_url ? "photo" : "on");
  const on = mode === "on";
  const showPhoto = mode === "photo" && !!profile.photo_url;
  const nextMode = () => setMode(mode === "photo" ? "on" : mode === "on" ? "off" : profile.photo_url ? "photo" : "on");
  useEffect(() => {
    const W = 34, H = 14, chars = " .:;#@";
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let t = 0, raf = 0;
    const frame = () => {
      let s = "";
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const nx = ((x - W / 2) / (W / 2)) * 1.15, ny = (-((y - H / 2) / (H / 2)) * 1.1 + 0.25);
          const inside = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny < 0;
          const base = inside ? 0.55 + 0.4 * Math.sin(t + x * 0.35 + y * 0.5) : (0.12 * (Math.sin(t * 0.7 + x * 0.4) + Math.cos(y * 0.6 - t * 0.5) + 2)) / 2;
          const bayer = (((x % 2) * 2 + (y % 2) * 3) / 8) * 0.25;
          s += chars[Math.max(0, Math.min(chars.length - 1, Math.floor((base + bayer) * chars.length)))];
        }
        s += "\n";
      }
      if (art.current) art.current.textContent = s;
    };
    if (!on) {
      if (art.current) art.current.textContent = Array.from({ length: H }, (_, y) => (y % 2 ? "·".repeat(W) : " ")).join("\n");
      return;
    }
    const loop = () => { t += 0.08; frame(); raf = requestAnimationFrame(loop); };
    still ? frame() : loop();
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return (
    <section id="home" className="hero" style={{ paddingTop: 36 }}>
      <div>
        <span className="tag">Welcome to my portfolio</span>
        <h1>{profile.name}</h1>
        <p>{profile.tagline}</p>
        <div className="row">
          <a className="btn pink" href="#project">Lihat proyek</a>
          <a className="btn" href="#about">Tentang saya</a>
          <a className="btn" href={profile.github} rel="noopener">GitHub</a>
          {profile.spotify_url && <a className="btn" href={profile.spotify_url} target="_blank" rel="noopener noreferrer">♫ Spotify</a>}
        </div>
      </div>
      <div className="win" style={{ marginTop: 0 }}>
        <div className="bar"><i /><i /><span>{showPhoto ? "photo.jpg" : `Dither: ${on ? "ON" : "OFF"}`}</span></div>
        <div className="pad">
          {showPhoto
            ? <Keychain src={profile.photo_url} name={profile.name} />
            : <pre id="art" ref={art} aria-hidden="true" />}
          <div className="row" style={{ justifyContent: "center" }}>
            <button className="btn" type="button" onClick={nextMode}>{mode === "photo" ? "Dither: ON" : mode === "on" ? "Dither: OFF" : profile.photo_url ? "Lihat foto" : "Dither: ON"}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Portfolio({ projects, activities, certs, profile, posters }: Data) {
  const cats = Array.from(new Set(projects.map((p) => p.category)));
  const [cat, setCat] = useState("ALL");
  const shown = projects.map((p, i) => ({ p, i })).filter((o) => cat === "ALL" || o.p.category === cat);
  const [sel, setSel] = useState(0);
  const cur = projects[sel] && shown.some((o) => o.i === sel) ? projects[sel] : shown[0]?.p;
  const curIdx = cur ? projects.indexOf(cur) : -1;
  const toggleTheme = () => {
    const r = document.documentElement;
    const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
    r.dataset.theme = dark ? "light" : "dark";
  };
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      <Bg3D />
      <CursorFx />
      <nav><div>
        <b>{profile.name.toUpperCase().split(" ").join("//")}</b>
        <a href="#home">Home</a><a href="#about">About me</a><a href="#project">Project</a><a href="#contact">Contact</a>
        <MusicButton src={profile.music_url || undefined} />
        <button className="btn" type="button" onClick={toggleTheme}>Tema</button>
        <AdminLink />
      </div></nav>
      <main>
        <Hero profile={profile} />
        <section id="about">
          <h2>About me</h2><p className="sub">Siapa di balik layar.</p>
          <div className="grid2">
            <Win title="profile.exe">
              <p>{profile.bio}</p>
              <dl>{profile.fields.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
            </Win>
            <Win title="software.dll">
              <p className="sub">Software & tools yang saya pakai</p>
              <div className="chips">{profile.tools.map((t) => <span className="chip" key={t}>{t}</span>)}</div>
            </Win>
          </div>
          <Win title="all_activity.log">
            <ul className="tl">{activities.map((a, i) => (
              <li key={i}><div className="date">{a.period}</div>
                <div><h3>{a.title}</h3><ul>{a.points.map((x, j) => <li key={j}>{x}</li>)}</ul></div></li>
            ))}</ul>
          </Win>
          <Win title="certifications.txt">
            <ul className="tl">{certs.map((c, i) => (
              <li key={i}><div className="date">{c.issuer_date}</div><div>{c.name}</div></li>
            ))}</ul>
          </Win>
        </section>

        <section id="project">
          <h2>Some of my work</h2><p className="sub">Pilih disc untuk melihat detail proyek.</p>
          <div className="filters" role="group" aria-label="Filter proyek">
            {["ALL", ...cats].map((c) => (
              <button key={c} type="button" className="btn" aria-pressed={c === cat} onClick={() => setCat(c)}>
                {c} [{pad(c === "ALL" ? projects.length : projects.filter((p) => p.category === c).length)}]
              </button>
            ))}
          </div>
          <div className="discs" role="listbox" aria-label="Daftar proyek">
            {shown.map(({ p, i }) => (
              <button key={i} type="button" role="option" className="disc" aria-selected={i === curIdx} onClick={() => setSel(i)}>
                <div className="cd" style={{ ["--c1" as string]: COLORS[i % 4][0], ["--c2" as string]: COLORS[i % 4][1] }} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          {cur && (
            <div className="win" aria-live="polite">
              <div className="bar"><span>disc_{pad(curIdx + 1)}.case</span></div>
              <div className="pad">
                <h3>{cur.name}</h3><p>{cur.description}</p>
                <div className="meta">
                  {([["Role", cur.role], ["Year", cur.year], ["Stack", cur.stack]] as const).map(([k, v]) => (
                    <div key={k}><small>{k}</small>{v}</div>
                  ))}
                </div>
                {cur.highlight && <div className="quote">“{cur.highlight}”</div>}
                <div className="row">
                  {cur.live_url && <a className="btn pink" href={cur.live_url} rel="noopener">Live</a>}
                  {cur.repo_url && <a className="btn" href={cur.repo_url} rel="noopener">Repo</a>}
                </div>
              </div>
            </div>
          )}
          <h2 style={{ marginTop: 44 }}>Graphic design archive</h2><p className="sub">Arahkan kursor untuk mengipas kartu.</p>
          <div className="posters">
            {(posters.length
              ? posters.map((p, i) => ({ k: i, name: p.title, img: p.image_url, c: POSTERS[i % POSTERS.length][1] }))
              : POSTERS.map(([n, c], i) => ({ k: i, name: n, img: "", c }))
            ).map((p) => (
              <div className={p.img ? "poster has-img" : "poster"} key={p.k} style={{ ["--c" as string]: p.c }}>
                {p.img ? <><img src={p.img} alt={p.name || "Poster"} loading="lazy" />{p.name && <b className="pt">{p.name}</b>}</> : p.name}
              </div>
            ))}
          </div>
        </section>

        <section id="contact">
          <Win title="contact.exe">
            <h2>Let’s connect.</h2>
            <p>Terbuka untuk magang, kolaborasi, dan lomba.</p>
            <div className="row">
              <a className="btn pink" href={`mailto:${profile.email}`}>{profile.email}</a>
              <a className="btn" href={profile.linkedin} rel="noopener">LinkedIn</a>
              <a className="btn" href={profile.instagram} rel="noopener">Instagram</a>
              <a className="btn" href={profile.github} rel="noopener">GitHub</a>
          {profile.spotify_url && <a className="btn" href={profile.spotify_url} target="_blank" rel="noopener noreferrer">♫ Spotify</a>}
            </div>
          </Win>
        </section>
        <footer>© 2026 {profile.name}. Dibuat dengan kopi dan pixel.</footer>
      </main>
    </>
  );
}
