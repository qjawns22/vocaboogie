"use client";

import { useState, type FormEvent } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error || "로그인에 실패했습니다.");
      }
      window.location.replace("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "로그인에 실패했습니다.");
      setBusy(false);
    }
  }

  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f5f7f6", color: "#203732", fontFamily: "system-ui, sans-serif" }}>
    <form onSubmit={submit} style={{ width: "min(100%, 380px)", padding: 32, borderRadius: 20, background: "white", boxShadow: "0 10px 35px #153d2915" }}>
      <p style={{ fontSize: 14, color: "#55766c", margin: 0 }}>VOCABOOGIE</p>
      <h1 style={{ fontSize: 27, margin: "8px 0 8px" }}>보카북이</h1>
      <p style={{ margin: "0 0 24px", color: "#64746e", fontSize: 14 }}>단어장을 열려면 비밀번호를 입력해 주세요.</p>
      <label htmlFor="password" style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>비밀번호</label>
      <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: "12px 14px", fontSize: 16, border: "1px solid #bccdc4", borderRadius: 9 }} />
      {error && <p role="alert" style={{ color: "#b42318", fontSize: 13 }}>{error}</p>}
      <button disabled={busy} type="submit" style={{ width: "100%", marginTop: 18, padding: 13, background: "#245d47", color: "white", border: 0, borderRadius: 9, fontSize: 15, cursor: "pointer" }}>{busy ? "확인 중…" : "로그인"}</button>
    </form>
  </main>;
}
