import { useState } from "react";
import { Landmark } from "lucide-react";
import { supabase } from "./supabaseClient";

export default function Login({ theme }) {
  const dark = theme === "dark";
  const bg = dark ? "#14181F" : "#FBFBFA";
  const surface = dark ? "#1B2029" : "#FFFFFF";
  const border = dark ? "#2A303B" : "#E4E2DB";
  const text = dark ? "#EDEDEA" : "#1B2A3D";
  const muted = dark ? "#6B707A" : "#8A8880";
  const accent = dark ? "#C9975A" : "#1B2A3D";
  const accentText = dark ? "#14181F" : "#FFFFFF";
  const dangerBg = dark ? "#3A231E" : "#FCEDEA";
  const danger = dark ? "#E0725A" : "#B8543F";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message || "Sign in failed.");
    setLoading(false);
  }

  return (
    <div style={{ background: bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", color: text, padding: 20 }}>
      <form onSubmit={handleSubmit} style={{ background: surface, border: `1px solid ${border}`, borderRadius: 12, padding: 28, width: "100%", maxWidth: 340 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: text, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Landmark size={18} color={bg} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>Referral Network</div>
            <div style={{ fontSize: 12, color: muted }}>Sign in to continue</div>
          </div>
        </div>

        {error && (
          <div style={{ background: dangerBg, color: danger, borderRadius: 8, padding: "8px 10px", fontSize: 12.5, marginBottom: 14 }}>{error}</div>
        )}

        <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 5 }}>Email</label>
        <input
          type="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: "9px 11px", borderRadius: 7, border: `1px solid ${border}`, fontSize: 13.5, background: bg, color: text, marginBottom: 12 }}
        />

        <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 5 }}>Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: "9px 11px", borderRadius: 7, border: `1px solid ${border}`, fontSize: 13.5, background: bg, color: text, marginBottom: 18 }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: "10px 0", borderRadius: 8, border: "none", background: accent, color: accentText, fontSize: 14, fontWeight: 500, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
