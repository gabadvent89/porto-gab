"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { defaultProfile } from "@/lib/data";

type Row = Record<string, any>;
type Field = { key: string; label: string; kind?: "text" | "area" | "lines" | "url" | "image"; req?: boolean; hint?: string };

/* Minta halaman publik diperbarui sekarang juga (tanpa menunggu 60 detik) */
async function refreshSite() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } }).catch(() => {});
}

async function resizeToJpeg(file: File, max = 1000): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Gambar tidak bisa diproses"))), "image/jpeg", 0.86));
}

function Msg({ m }: { m: { text: string; err?: boolean } | null }) {
  return m ? <div className={m.err ? "msg err" : "msg"} role="status">{m.text}</div> : null;
}

/* ====== Editor daftar (proyek, kegiatan, sertifikat) ====== */
function Collection({ table, fields, titleKey, noun }: { table: string; fields: Field[]; titleKey: string; noun: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [loading, setLoading] = useState(true);

  const toForm = (r: Row): Row => {
    const o: Row = { id: r.id, sort_order: r.sort_order };
    for (const f of fields) o[f.key] = f.kind === "lines" ? (r[f.key] ?? []).join("\n") : r[f.key] ?? "";
    return o;
  };
  const toDb = (o: Row): Row => {
    const r: Row = { sort_order: o.sort_order };
    for (const f of fields) {
      const v = String(o[f.key] ?? "");
      r[f.key] = f.kind === "lines" ? v.split("\n").map((s) => s.trim()).filter(Boolean)
        : f.kind === "url" || f.kind === "image" ? v.trim() || null : v.trim();
    }
    return r;
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.from(table).select("*").order("sort_order").order("id").then(({ data, error }) => {
      if (error) setMsg({ text: "Gagal memuat: " + error.message, err: true });
      else setRows((data ?? []).map(toForm));
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  const set = (i: number, key: string, v: string) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, [key]: v } : r)));

  const uploadImage = async (i: number, key: string, file: File) => {
    if (!supabase) return;
    if (!file.type.startsWith("image/")) return setMsg({ text: "File harus berupa gambar.", err: true });
    setMsg({ text: "Mengunggah gambar…" });
    try {
      const blob = await resizeToJpeg(file, 1200);
      const path = `${table}/${Date.now()}.jpg`;
      const up = await supabase.storage.from("portfolio").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (up.error) throw up.error;
      set(i, key, supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl);
      setMsg({ text: "Gambar terunggah. Klik Simpan untuk menerapkan ✓" });
    } catch (e: any) {
      setMsg({ text: "Gagal mengunggah (sudah menjalankan photo.sql?): " + (e?.message ?? e), err: true });
    }
  };

  const add = () => {
    const blank: Row = { id: null, sort_order: rows.length + 1 };
    for (const f of fields) blank[f.key] = "";
    setRows([...rows, blank]);
    setOpen(rows.length);
  };

  const save = async (i: number) => {
    if (!supabase) return;
    const o = rows[i];
    for (const f of fields) if (f.req && !String(o[f.key]).trim()) return setMsg({ text: `${f.label} wajib diisi.`, err: true });
    const payload = toDb(o);
    if (o.id) {
      const { error } = await supabase.from(table).update(payload).eq("id", o.id);
      if (error) return setMsg({ text: "Gagal menyimpan: " + error.message, err: true });
    } else {
      const { data, error } = await supabase.from(table).insert(payload).select().single();
      if (error) return setMsg({ text: "Gagal menyimpan: " + error.message, err: true });
      setRows((rs) => rs.map((r, k) => (k === i ? { ...r, id: data.id } : r)));
    }
    setMsg({ text: "Tersimpan ✓" });
    refreshSite();
  };

  const remove = async (i: number) => {
    if (!supabase) return;
    const o = rows[i];
    if (!confirm(`Hapus ${noun} "${o[titleKey] || "baru"}"?`)) return;
    if (o.id) {
      const { error } = await supabase.from(table).delete().eq("id", o.id);
      if (error) return setMsg({ text: "Gagal menghapus: " + error.message, err: true });
    }
    setRows((rs) => rs.filter((_, k) => k !== i));
    setOpen(null);
    setMsg({ text: "Dihapus ✓" });
    refreshSite();
  };

  const move = async (i: number, d: number) => {
    if (!supabase) return;
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    const re: Row[] = next.map((r, k) => ({ ...r, sort_order: k + 1 }));
    const changed = re.filter((r, k) => r.id && r.sort_order !== next[k].sort_order);
    setRows(re);
    setOpen(open === i ? j : open === j ? i : open);
    const res = await Promise.all(changed.map((r) => supabase!.from(table).update({ sort_order: r.sort_order }).eq("id", r.id)));
    const bad = res.find((x) => x.error);
    if (bad?.error) return setMsg({ text: "Gagal mengurutkan: " + bad.error.message, err: true });
    setMsg({ text: "Urutan disimpan ✓" });
    refreshSite();
  };

  if (loading) return <p>Memuat…</p>;
  return (
    <div>
      <Msg m={msg} />
      {rows.length === 0 && <p className="sub">Belum ada {noun}.</p>}
      {rows.map((r, i) => (
        <div className="item" key={r.id ?? "new" + i}>
          <div className="item-h">
            <button type="button" className="item-t" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              {open === i ? "▼" : "▶"} {r[titleKey] || `(${noun} baru)`}{!r.id && " •belum disimpan"}
            </button>
            <button type="button" className="btn" aria-label="Naik" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
            <button type="button" className="btn" aria-label="Turun" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>↓</button>
          </div>
          {open === i && (
            <div className="pad">
              {fields.map((f) => f.kind === "image" ? (
                <div className="f" key={f.key}>{f.label}{f.req && " *"}
                  {r[f.key] && <img className="photo-prev" src={r[f.key]} alt="" />}
                  <div className="row" style={{ marginTop: 8 }}>
                    <label className="btn pink">{r[f.key] ? "Ganti gambar…" : "Pilih gambar…"}
                      <input type="file" accept="image/*" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadImage(i, f.key, file); e.target.value = ""; }} />
                    </label>
                  </div>
                  {f.hint && <small>{f.hint}</small>}
                </div>
              ) : (
                <label className="f" key={f.key}>
                  {f.label}{f.req && " *"}
                  {f.kind === "area" || f.kind === "lines" ? (
                    <textarea className="in" value={r[f.key]} onChange={(e) => set(i, f.key, e.target.value)} />
                  ) : (
                    <input className="in" type={f.kind === "url" ? "url" : "text"} value={r[f.key]} onChange={(e) => set(i, f.key, e.target.value)} />
                  )}
                  {f.hint && <small>{f.hint}</small>}
                </label>
              ))}
              <div className="row">
                <button type="button" className="btn pink" onClick={() => save(i)}>Simpan</button>
                <button type="button" className="btn red" onClick={() => remove(i)}>Hapus</button>
              </div>
            </div>
          )}
        </div>
      ))}
      <div className="row"><button type="button" className="btn pink" onClick={add}>+ Tambah {noun}</button></div>
    </div>
  );
}

/* ====== Editor profil ====== */
function ProfileEditor() {
  const [p, setP] = useState<Row>({ ...defaultProfile, tools: defaultProfile.tools.join(", "), fields: defaultProfile.fields.map(([k, v]) => ({ k, v })) });
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.from("profile").select("*").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (error) return setMsg({ text: "Gagal memuat profil (sudah menjalankan admin.sql?): " + error.message, err: true });
      if (!data) return;
      const fields: [string, string][] = Array.isArray(data.fields) ? data.fields : defaultProfile.fields;
      setP({
        name: data.name ?? "", tagline: data.tagline ?? "", bio: data.bio ?? "",
        photo_url: data.photo_url ?? "", music_url: data.music_url ?? "", spotify_url: data.spotify_url ?? "", email: data.email ?? "", github: data.github ?? "", linkedin: data.linkedin ?? "", instagram: data.instagram ?? "",
        tools: (data.tools ?? []).join(", "), fields: fields.map(([k, v]) => ({ k, v })),
      });
    });
  }, []);

  const set = (key: string, v: any) => setP((x) => ({ ...x, [key]: v }));
  const setField = (i: number, part: "k" | "v", v: string) =>
    set("fields", p.fields.map((f: Row, n: number) => (n === i ? { ...f, [part]: v } : f)));

  const save = async () => {
    if (!supabase) return;
    if (p.spotify_url && !/^https?:\/\//i.test(String(p.spotify_url).trim())) return setMsg({ text: "Link Spotify harus diawali https://", err: true });
    const { error } = await supabase.from("profile").upsert({
      id: 1, photo_url: p.photo_url || null, music_url: p.music_url || null, spotify_url: String(p.spotify_url ?? "").trim() || null, name: p.name.trim(), tagline: p.tagline.trim(), bio: p.bio.trim(),
      email: p.email.trim(), github: p.github.trim(), linkedin: p.linkedin.trim(), instagram: p.instagram.trim(),
      tools: String(p.tools).split(",").map((s) => s.trim()).filter(Boolean),
      fields: p.fields.filter((f: Row) => f.k.trim() || f.v.trim()).map((f: Row) => [f.k.trim(), f.v.trim()]),
    });
    if (error) return setMsg({ text: "Gagal menyimpan: " + error.message, err: true });
    setMsg({ text: "Profil tersimpan ✓" });
    refreshSite();
  };

  const upload = async (file: File) => {
    if (!supabase) return;
    if (!file.type.startsWith("image/")) return setMsg({ text: "File harus berupa gambar.", err: true });
    setMsg({ text: "Mengunggah…" });
    try {
      const blob = await resizeToJpeg(file);
      const path = `profile/${Date.now()}.jpg`;
      const up = await supabase.storage.from("portfolio").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (up.error) throw up.error;
      const url = supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from("profile").upsert({ id: 1, photo_url: url });
      if (error) throw error;
      set("photo_url", url);
      setMsg({ text: "Foto tersimpan ✓" });
      refreshSite();
    } catch (e: any) {
      setMsg({ text: "Gagal mengunggah (sudah menjalankan photo.sql?): " + (e?.message ?? e), err: true });
    }
  };
  const removePhoto = async () => {
    if (!supabase) return;
    const { error } = await supabase.from("profile").upsert({ id: 1, photo_url: null });
    if (error) return setMsg({ text: "Gagal menghapus: " + error.message, err: true });
    set("photo_url", "");
    setMsg({ text: "Foto dihapus ✓" });
    refreshSite();
  };

  const uploadMusic = async (file: File) => {
    if (!supabase) return;
    if (!file.type.startsWith("audio/")) return setMsg({ text: "File harus berupa audio (mp3, m4a, ogg).", err: true });
    if (file.size > 15 * 1024 * 1024) return setMsg({ text: "Ukuran lagu maksimal 15 MB.", err: true });
    setMsg({ text: "Mengunggah lagu…" });
    try {
      const ext = (file.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
      const path = `music/${Date.now()}.${ext}`;
      const up = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (up.error) throw up.error;
      const url = supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from("profile").upsert({ id: 1, music_url: url });
      if (error) throw error;
      set("music_url", url);
      setMsg({ text: "Lagu tersimpan ✓" });
      refreshSite();
    } catch (e: any) {
      setMsg({ text: "Gagal mengunggah lagu (sudah menjalankan music.sql?): " + (e?.message ?? e), err: true });
    }
  };
  const removeMusic = async () => {
    if (!supabase) return;
    const { error } = await supabase.from("profile").upsert({ id: 1, music_url: null });
    if (error) return setMsg({ text: "Gagal menghapus: " + error.message, err: true });
    set("music_url", "");
    setMsg({ text: "Lagu dihapus; situs memakai melodi bawaan ✓" });
    refreshSite();
  };

  const simple: [string, string, boolean?][] = [["name", "Nama"], ["tagline", "Tagline (di bagian atas)", true], ["bio", "Bio (About me)", true],
    ["email", "Email"], ["github", "Link GitHub"], ["linkedin", "Link LinkedIn"], ["instagram", "Link Instagram"], ["spotify_url", "Link Spotify (profil / playlist / lagu)"]];
  return (
    <div>
      <Msg m={msg} />
      <div className="f">Foto profil (tampil di bagian atas situs)
        {p.photo_url && <img className="photo-prev" src={p.photo_url} alt="Foto profil saat ini" />}
        <div className="row" style={{ marginTop: 8 }}>
          <label className="btn pink">Pilih foto…
            <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          </label>
          {p.photo_url && <button type="button" className="btn red" onClick={removePhoto}>Hapus foto</button>}
        </div>
        <small>Foto otomatis dikecilkan. Foto potret (3:4) paling pas. Di situs, foto tampil sebagai gantungan kunci yang berayun; tombol "Lihat dither" berpindah ke animasi pixel.</small>
      </div>
      <div className="f">Lagu latar (diputar lewat tombol "Musik" di navbar)
        {p.music_url && <audio controls src={p.music_url} style={{ display: "block", width: "100%", marginTop: 8 }} />}
        <div className="row" style={{ marginTop: 8 }}>
          <label className="btn pink">Pilih lagu…
            <input type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadMusic(f); e.target.value = ""; }} />
          </label>
          {p.music_url && <button type="button" className="btn red" onClick={removeMusic}>Hapus lagu</button>}
        </div>
        <small>Maksimal 15 MB (mp3/m4a/ogg). Pakai lagu yang kamu punya haknya. Tanpa lagu, situs memutar melodi 8-bit bawaan. Musik hanya mulai setelah pengunjung menekan tombol.</small>
      </div>
      {simple.map(([k, label, area]) => (
        <label className="f" key={k}>{label}
          {area ? <textarea className="in" value={p[k]} onChange={(e) => set(k, e.target.value)} />
            : <input className="in" value={p[k]} onChange={(e) => set(k, e.target.value)} />}
        </label>
      ))}
      <label className="f">Software & tools
        <input className="in" value={p.tools} onChange={(e) => set("tools", e.target.value)} />
        <small>Pisahkan dengan koma, contoh: Figma, PostgreSQL, GitHub</small>
      </label>
      <p className="f" style={{ marginBottom: 0 }}>Data diri (tabel di profile.exe)</p>
      {p.fields.map((f: Row, i: number) => (
        <div className="row two" key={i}>
          <input className="in" placeholder="Judul" value={f.k} onChange={(e) => setField(i, "k", e.target.value)} />
          <input className="in" placeholder="Isi" value={f.v} onChange={(e) => setField(i, "v", e.target.value)} />
          <button type="button" className="btn red" aria-label="Hapus baris" onClick={() => set("fields", p.fields.filter((_: Row, n: number) => n !== i))}>✕</button>
        </div>
      ))}
      <div className="row">
        <button type="button" className="btn" onClick={() => set("fields", [...p.fields, { k: "", v: "" }])}>+ Tambah baris</button>
        <button type="button" className="btn pink" onClick={save}>Simpan profil</button>
      </div>
    </div>
  );
}

const PROJECT_FIELDS: Field[] = [
  { key: "name", label: "Nama proyek", req: true },
  { key: "category", label: "Kategori", req: true, hint: "Dipakai untuk filter, contoh: Fullstack atau UI/UX" },
  { key: "role", label: "Peran" }, { key: "year", label: "Tahun" }, { key: "stack", label: "Stack" },
  { key: "description", label: "Deskripsi", kind: "area" },
  { key: "live_url", label: "Link Live", kind: "url" }, { key: "repo_url", label: "Link Repo", kind: "url" },
  { key: "highlight", label: "Highlight / hasil utama" },
];
const ACTIVITY_FIELDS: Field[] = [
  { key: "period", label: "Periode" }, { key: "title", label: "Nama kegiatan", req: true },
  { key: "points", label: "Poin-poin", kind: "lines", hint: "Satu poin per baris" },
];
const CERT_FIELDS: Field[] = [{ key: "name", label: "Nama sertifikat", req: true }, { key: "issuer_date", label: "Penerbit · tahun" }];

const POSTER_FIELDS: Field[] = [
  { key: "title", label: "Judul poster (opsional)" },
  { key: "image_url", label: "Gambar poster", kind: "image", req: true, hint: "Poster potret paling pas. Otomatis dikecilkan; setelah memilih gambar klik Simpan." },
];

const TABS = ["Profil", "Proyek", "Kegiatan", "Sertifikat", "Poster"];

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState("Profil");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);

  useEffect(() => {
    if (!supabase) return setReady(true);
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return setIsAdmin(null);
    supabase.rpc("is_admin").then(({ data, error }) => setIsAdmin(!error && data === true));
  }, [session?.user.id]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    if (error) setMsg({ text: "Login gagal: " + error.message, err: true });
    else setMsg(null);
  };
  const logout = () => supabase?.auth.signOut();

  return (
    <main className="adm">
      <div className="win">
        <div className="bar"><i /><i /><span>admin.exe</span></div>
        <div className="pad">
          <h1>Mode Admin</h1>
          {!ready ? <p>Memuat…</p>
            : !supabase ? <p>Supabase belum dikonfigurasi. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di environment.</p>
            : !session ? (
              <form onSubmit={login}>
                <Msg m={msg} />
                <label className="f">Email<input className="in" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <label className="f">Password<input className="in" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></label>
                <div className="row"><button className="btn pink" type="submit">Masuk</button><a className="btn" href="/">← Ke situs</a></div>
              </form>
            ) : isAdmin === null ? <p>Memeriksa akses…</p>
            : !isAdmin ? (
              <>
                <p>Akun <b>{session.user.email}</b> bukan admin. Pastikan emailnya sudah dimasukkan ke tabel <code>admins</code> (lihat <code>supabase/admin.sql</code>).</p>
                <div className="row"><button className="btn" onClick={logout}>Keluar</button></div>
              </>
            ) : (
              <>
                <div className="row" style={{ marginTop: 0 }}>
                  <a className="btn" href="/">← Lihat situs</a>
                  <button className="btn" type="button" onClick={logout}>Keluar ({session.user.email})</button>
                </div>
                <div className="tabs" role="group" aria-label="Bagian">
                  {TABS.map((t) => <button key={t} type="button" className="btn" aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
                </div>
                {tab === "Profil" && <ProfileEditor />}
                {tab === "Proyek" && <Collection key="p" table="projects" fields={PROJECT_FIELDS} titleKey="name" noun="proyek" />}
                {tab === "Kegiatan" && <Collection key="a" table="activities" fields={ACTIVITY_FIELDS} titleKey="title" noun="kegiatan" />}
                {tab === "Sertifikat" && <Collection key="c" table="certificates" fields={CERT_FIELDS} titleKey="name" noun="sertifikat" />}
                {tab === "Poster" && <Collection key="o" table="posters" fields={POSTER_FIELDS} titleKey="title" noun="poster" />}
              </>
            )}
        </div>
      </div>
    </main>
  );
}
