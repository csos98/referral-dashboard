import { useState, useEffect, useMemo, useRef } from "react";
import {
  Plus, Search, X, Phone, Mail, Building2, Scale, Calculator, LineChart,
  Hammer, User, Trash2, Pencil, ArrowUpDown, Landmark, Sun, Moon, Upload, LogOut,
} from "lucide-react";
import { supabase } from "./supabaseClient";
import Login from "./Login";

const CATEGORIES = {
  real_estate: { label: "Real Estate Agent", ink: "#3D8A64", icon: Building2 },
  attorney: { label: "Attorney", ink: "#8A63A8", icon: Scale },
  cpa: { label: "CPA / Accountant", ink: "#4093C7", icon: Calculator },
  financial_planner: { label: "Financial Planner", ink: "#C79A4B", icon: LineChart },
  builder: { label: "Builder", ink: "#B06A45", icon: Hammer },
  other: { label: "Other", ink: "#8890A0", icon: User },
};

function hexToRgba(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const THEMES = {
  light: {
    bg: "#FBFBFA", surface: "#FFFFFF", border: "#E4E2DB", borderSubtle: "#F0EEE8",
    text: "#1B2A3D", textSecondary: "#5C5A52", textMuted: "#8A8880",
    accent: "#1B2A3D", accentText: "#FFFFFF", brass: "#B8863F", danger: "#B8543F", dangerBg: "#FCEDEA",
    tintAlpha: 0.1, activeAlpha: 0.14,
  },
  dark: {
    bg: "#14181F", surface: "#1B2029", border: "#2A303B", borderSubtle: "#232935",
    text: "#EDEDEA", textSecondary: "#A8ACB5", textMuted: "#6B707A",
    accent: "#C9975A", accentText: "#14181F", brass: "#D6AB6E", danger: "#E0725A", dangerBg: "#3A231E",
    tintAlpha: 0.18, activeAlpha: 0.22,
  },
};

function emptyForm() {
  return {
    id: null, name: "", company: "", category: "real_estate", phone: "", email: "",
    notes: "", referrals_sent: 0, referrals_closed: 0, last_contact: new Date().toISOString().slice(0, 10),
  };
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("rn-theme") || "light");
  const T = THEMES[theme];

  const [partners, setPartners] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("last_contact");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [logoUrl, setLogoUrl] = useState(null);
  const fileInputRef = useRef(null);

  const [session, setSession] = useState(undefined); // undefined = checking, null = signed out

  useEffect(() => {
    localStorage.setItem("rn-theme", theme);
  }, [theme]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      loadPartners();
      loadLogo();
    }
  }, [session]);

  async function loadPartners() {
    setLoaded(false);
    const { data, error } = await supabase
      .from("referral_partners")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      setLoadError(error.message || "Could not load partners from Supabase.");
    } else {
      setPartners(data || []);
      setLoadError("");
    }
    setLoaded(true);
  }

  async function loadLogo() {
    const { data } = await supabase
      .from("dashboard_settings")
      .select("value")
      .eq("key", "logo")
      .maybeSingle();
    if (data?.value) setLogoUrl(data.value);
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      alert("Please use a logo under 600KB (SVG or a small PNG works best).");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      setLogoUrl(dataUrl);
      await supabase.from("dashboard_settings").upsert({ key: "logo", value: dataUrl });
    };
    reader.readAsDataURL(file);
  }

  const counts = useMemo(() => {
    const c = { all: partners.length };
    Object.keys(CATEGORIES).forEach((k) => (c[k] = 0));
    partners.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1));
    return c;
  }, [partners]);

  const totals = useMemo(() => {
    const sent = partners.reduce((s, p) => s + Number(p.referrals_sent || 0), 0);
    const closed = partners.reduce((s, p) => s + Number(p.referrals_closed || 0), 0);
    return { sent, closed, rate: sent ? Math.round((closed / sent) * 100) : 0 };
  }, [partners]);

  const filtered = useMemo(() => {
    let list = partners.filter((p) => activeCategory === "all" || p.category === activeCategory);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.company?.toLowerCase().includes(q) ||
          (p.notes || "").toLowerCase().includes(q)
      );
    }
    list = [...list].sort((a, b) => {
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "referrals") return Number(b.referrals_sent) - Number(a.referrals_sent);
      if (sortBy === "last_contact") return new Date(b.last_contact || 0) - new Date(a.last_contact || 0);
      return 0;
    });
    return list;
  }, [partners, activeCategory, query, sortBy]);

  function openAdd() {
    setForm(emptyForm());
    setModalOpen(true);
  }
  function openEdit(p) {
    setForm({ ...p });
    setModalOpen(true);
  }

  async function saveForm(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const payload = {
      name: form.name, company: form.company, category: form.category, phone: form.phone,
      email: form.email, notes: form.notes,
      referrals_sent: Number(form.referrals_sent) || 0,
      referrals_closed: Number(form.referrals_closed) || 0,
      last_contact: form.last_contact || null,
    };
    if (form.id) {
      const { error } = await supabase.from("referral_partners").update(payload).eq("id", form.id);
      if (error) alert("Save failed: " + error.message);
    } else {
      const { error } = await supabase.from("referral_partners").insert(payload);
      if (error) alert("Save failed: " + error.message);
    }
    setSaving(false);
    setModalOpen(false);
    loadPartners();
  }

  async function doDelete(id) {
    const { error } = await supabase.from("referral_partners").delete().eq("id", id);
    if (error) alert("Delete failed: " + error.message);
    setConfirmDeleteId(null);
    loadPartners();
  }

  const daysSince = (dateStr) => {
    if (!dateStr) return null;
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  };

  if (session === undefined) {
    return (
      <div style={{ background: T.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: T.textMuted, fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        Loading…
      </div>
    );
  }

  if (!session) {
    return <Login theme={theme} />;
  }

  return (
    <div style={{ background: T.bg, minHeight: "100vh", color: T.text, transition: "background 0.15s, color 0.15s" }}>
      <style>{`
        .serif { font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif; }
        .mono { font-family: 'JetBrains Mono', 'SF Mono', Menlo, monospace; }
        button { cursor: pointer; font-family: inherit; }
        input, textarea, select { font-family: inherit; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; }
        .focus-ring:focus-visible { outline: 2px solid ${T.brass}; outline-offset: 2px; }
        @media (max-width: 760px) {
          .layout { grid-template-columns: 1fr !important; }
          .sidebar { flex-direction: row !important; overflow-x: auto; width: 100% !important; border-right: none !important; border-bottom: 1px solid ${T.border}; }
        }
      `}</style>

      <header style={{ borderBottom: `1px solid ${T.border}`, padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, background: T.surface }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" style={{ height: 36, maxWidth: 160, objectFit: "contain" }} />
          ) : (
            <div style={{ width: 40, height: 40, borderRadius: 8, background: T.text, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Landmark size={20} color={T.bg} />
            </div>
          )}
          <div>
            <h1 className="serif" style={{ margin: 0, fontSize: 21, fontWeight: 600 }}>Referral Network</h1>
            <p style={{ margin: 0, fontSize: 12.5, color: T.textMuted }}>
              {partners.length} partner{partners.length !== 1 ? "s" : ""} on file{saving ? " · saving…" : ""}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="focus-ring"
            title="Upload logo"
            style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${T.border}`, background: T.bg, color: T.textSecondary, borderRadius: 8, padding: "9px 12px", fontSize: 13 }}
          >
            <Upload size={14} /> Logo
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: "none" }} />
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="focus-ring"
            title="Toggle theme"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${T.border}`, background: T.bg, color: T.textSecondary, borderRadius: 8, width: 36, height: 36 }}
          >
            {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
          </button>
          <button
            onClick={() => supabase.auth.signOut()}
            className="focus-ring"
            title="Sign out"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${T.border}`, background: T.bg, color: T.textSecondary, borderRadius: 8, width: 36, height: 36 }}
          >
            <LogOut size={15} />
          </button>
          <button
            onClick={openAdd}
            className="focus-ring"
            style={{ display: "flex", alignItems: "center", gap: 8, background: T.accent, color: T.accentText, border: "none", borderRadius: 8, padding: "10px 16px", fontSize: 14, fontWeight: 500 }}
          >
            <Plus size={16} /> Add partner
          </button>
        </div>
      </header>

      <div style={{ display: "flex", gap: 1, background: T.border, borderBottom: `1px solid ${T.border}` }}>
        {[
          { label: "Total partners", value: partners.length },
          { label: "Referrals sent", value: totals.sent },
          { label: "Referrals closed", value: totals.closed },
          { label: "Close rate", value: `${totals.rate}%` },
        ].map((s) => (
          <div key={s.label} style={{ flex: 1, background: T.surface, padding: "16px 24px" }}>
            <div className="mono" style={{ fontSize: 26, fontWeight: 600 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {loadError && (
        <div style={{ background: T.dangerBg, color: T.danger, padding: "10px 32px", fontSize: 13 }}>
          {loadError} — check that your Supabase URL/anon key are set in <code>.env.local</code> and that the tables from <code>supabase.sql</code> have been created.
        </div>
      )}

      <div className="layout" style={{ display: "grid", gridTemplateColumns: "220px 1fr", minHeight: "calc(100vh - 165px)" }}>
        <nav className="sidebar" style={{ borderRight: `1px solid ${T.border}`, background: T.surface, padding: "20px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
          <SidebarItem label="All partners" active={activeCategory === "all"} onClick={() => setActiveCategory("all")} count={counts.all} color={T.text} T={T} />
          {Object.entries(CATEGORIES).map(([key, cat]) => (
            <SidebarItem key={key} label={cat.label} active={activeCategory === key} onClick={() => setActiveCategory(key)} count={counts[key] || 0} color={cat.ink} Icon={cat.icon} T={T} />
          ))}
        </nav>

        <main style={{ padding: "24px 32px" }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: "1 1 260px", minWidth: 220 }}>
              <Search size={15} style={{ position: "absolute", left: 12, top: 11, color: T.textMuted }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, company, or notes…"
                className="focus-ring"
                style={{ width: "100%", padding: "9px 12px 9px 34px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 14, background: T.surface, color: T.text }}
              />
            </div>
            <button
              onClick={() => setSortBy(sortBy === "last_contact" ? "name" : sortBy === "name" ? "referrals" : "last_contact")}
              className="focus-ring"
              style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${T.border}`, background: T.surface, borderRadius: 8, padding: "9px 14px", fontSize: 13, color: T.textSecondary }}
            >
              <ArrowUpDown size={13} />
              Sort: {sortBy === "last_contact" ? "Last contact" : sortBy === "name" ? "Name" : "Referrals sent"}
            </button>
          </div>

          {!loaded ? (
            <div style={{ color: T.textMuted, fontSize: 14, padding: 40, textAlign: "center" }}>Loading partners…</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", color: T.textMuted }}>
              <p className="serif" style={{ fontSize: 18, marginBottom: 6, color: T.text }}>No partners here yet</p>
              <p style={{ fontSize: 13.5, marginBottom: 16 }}>Add your first contact in this category to start tracking referrals.</p>
              <button onClick={openAdd} className="focus-ring" style={{ background: T.accent, color: T.accentText, border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13.5 }}>
                <Plus size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Add partner
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
              {filtered.map((p) => {
                const cat = CATEGORIES[p.category] || CATEGORIES.other;
                const Icon = cat.icon;
                const ds = daysSince(p.last_contact);
                const stale = ds !== null && ds > 60;
                return (
                  <div key={p.id} style={{ background: T.surface, border: `1px solid ${T.border}`, borderLeft: `4px solid ${cat.ink}`, borderRadius: 10, padding: "16px 16px 14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                        <div style={{ width: 30, height: 30, borderRadius: 7, background: hexToRgba(cat.ink, T.tintAlpha), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <Icon size={15} color={cat.ink} />
                        </div>
                        <div>
                          <div className="serif" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25 }}>{p.name}</div>
                          <div style={{ fontSize: 12.5, color: T.textMuted }}>{p.company || "—"}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => openEdit(p)} className="focus-ring" style={{ background: "none", border: "none", padding: 5, borderRadius: 6, color: T.textMuted }} title="Edit"><Pencil size={14} /></button>
                        <button onClick={() => setConfirmDeleteId(p.id)} className="focus-ring" style={{ background: "none", border: "none", padding: 5, borderRadius: 6, color: T.textMuted }} title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 14, margin: "12px 0 10px", fontSize: 12.5, color: T.textSecondary, flexWrap: "wrap" }}>
                      {p.phone && <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Phone size={12} />{p.phone}</span>}
                      {p.email && <span style={{ display: "flex", alignItems: "center", gap: 5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><Mail size={12} />{p.email}</span>}
                    </div>

                    {p.notes && <p style={{ fontSize: 12.5, color: T.textMuted, margin: "0 0 12px", lineHeight: 1.5 }}>{p.notes}</p>}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${T.borderSubtle}`, paddingTop: 10 }}>
                      <div className="mono" style={{ fontSize: 12, color: T.textSecondary }}>
                        <b style={{ color: T.text }}>{p.referrals_sent || 0}</b> sent · <b style={{ color: T.text }}>{p.referrals_closed || 0}</b> closed
                      </div>
                      <div style={{ fontSize: 11, color: stale ? T.danger : T.textMuted }}>
                        {ds === null ? "No contact logged" : stale ? `${ds}d since contact` : `${ds}d ago`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {modalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 50 }} onClick={() => setModalOpen(false)}>
          <form onSubmit={saveForm} onClick={(e) => e.stopPropagation()} style={{ background: T.surface, borderRadius: 12, padding: 24, width: "100%", maxWidth: 480, maxHeight: "88vh", overflowY: "auto", border: `1px solid ${T.border}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 className="serif" style={{ margin: 0, fontSize: 19 }}>{form.id ? "Edit partner" : "Add partner"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="focus-ring" style={{ background: "none", border: "none", color: T.textMuted }}><X size={18} /></button>
            </div>

            <FieldLabel T={T}>Name</FieldLabel>
            <input required className="focus-ring" style={inputStyle(T)} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dana Whitfield" />

            <FieldLabel T={T}>Company</FieldLabel>
            <input className="focus-ring" style={inputStyle(T)} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Harborline Realty" />

            <FieldLabel T={T}>Category</FieldLabel>
            <select className="focus-ring" style={inputStyle(T)} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([key, cat]) => (<option key={key} value={key}>{cat.label}</option>))}
            </select>

            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <FieldLabel T={T}>Phone</FieldLabel>
                <input className="focus-ring" style={inputStyle(T)} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="410-555-0100" />
              </div>
              <div style={{ flex: 1 }}>
                <FieldLabel T={T}>Email</FieldLabel>
                <input className="focus-ring" style={inputStyle(T)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="dana@example.com" />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <FieldLabel T={T}>Referrals sent</FieldLabel>
                <input type="number" min="0" className="focus-ring" style={inputStyle(T)} value={form.referrals_sent} onChange={(e) => setForm({ ...form, referrals_sent: e.target.value })} />
              </div>
              <div style={{ flex: 1 }}>
                <FieldLabel T={T}>Referrals closed</FieldLabel>
                <input type="number" min="0" className="focus-ring" style={inputStyle(T)} value={form.referrals_closed} onChange={(e) => setForm({ ...form, referrals_closed: e.target.value })} />
              </div>
              <div style={{ flex: 1 }}>
                <FieldLabel T={T}>Last contact</FieldLabel>
                <input type="date" className="focus-ring" style={inputStyle(T)} value={form.last_contact || ""} onChange={(e) => setForm({ ...form, last_contact: e.target.value })} />
              </div>
            </div>

            <FieldLabel T={T}>Notes</FieldLabel>
            <textarea className="focus-ring" style={{ ...inputStyle(T), minHeight: 70, resize: "vertical" }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Communication style, deal preferences, follow-up cadence…" />

            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button type="button" onClick={() => setModalOpen(false)} className="focus-ring" style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg, color: T.textSecondary, fontSize: 14 }}>Cancel</button>
              <button type="submit" className="focus-ring" style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "none", background: T.accent, color: T.accentText, fontSize: 14, fontWeight: 500 }}>{form.id ? "Save changes" : "Add partner"}</button>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 50 }} onClick={() => setConfirmDeleteId(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: T.surface, borderRadius: 12, padding: 22, width: "100%", maxWidth: 340, border: `1px solid ${T.border}` }}>
            <p className="serif" style={{ fontSize: 16, margin: "0 0 6px" }}>Remove this partner?</p>
            <p style={{ fontSize: 13, color: T.textMuted, margin: "0 0 18px" }}>This can't be undone.</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDeleteId(null)} className="focus-ring" style={{ flex: 1, padding: "9px 0", borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg, color: T.text, fontSize: 13.5 }}>Cancel</button>
              <button onClick={() => doDelete(confirmDeleteId)} className="focus-ring" style={{ flex: 1, padding: "9px 0", borderRadius: 8, border: "none", background: T.danger, color: "#fff", fontSize: 13.5 }}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarItem({ label, count, active, onClick, color, Icon, T }) {
  return (
    <button
      onClick={onClick}
      className="focus-ring"
      style={{
        display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between",
        padding: "9px 12px", borderRadius: 8, border: "none",
        background: active ? hexToRgba(color, T.activeAlpha) : "transparent",
        color: active ? color : T.textSecondary,
        fontSize: 13.5, fontWeight: active ? 600 : 500, textAlign: "left", whiteSpace: "nowrap",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {Icon && <Icon size={14} />}
        {label}
      </span>
      <span className="mono" style={{ fontSize: 11, color: active ? color : T.textMuted }}>{count}</span>
    </button>
  );
}

function FieldLabel({ children, T }) {
  return <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.04em", margin: "12px 0 5px" }}>{children}</label>;
}

function inputStyle(T) {
  return {
    width: "100%", padding: "9px 11px", borderRadius: 7, border: `1px solid ${T.border}`,
    fontSize: 13.5, background: T.bg, color: T.text,
  };
}
