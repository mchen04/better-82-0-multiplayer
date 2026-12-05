"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogIn, Play, Plus, Shuffle, Trophy } from "lucide-react";
import { HARD_CAP_AMOUNT, SOFT_CAP_AMOUNT } from "@/lib/rules";
import type { CapType, LobbyMode } from "@/lib/types";

const NAME_STORAGE_KEY = "better82:playerName";

function tokenKey(code: string) {
  return `better82:${code.toUpperCase()}:token`;
}

export function HomeApp() {
  const router = useRouter();
  const [name, setName] = useState("Player 1");
  const [joinName, setJoinName] = useState("Friend");
  const [joinCode, setJoinCode] = useState("");
  const [mode, setMode] = useState<LobbyMode>("parallel");
  const [capType, setCapType] = useState<CapType>("hard");
  const [rerollsEnabled, setRerollsEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedName = localStorage.getItem(NAME_STORAGE_KEY)?.trim();
    if (savedName) {
      setName(savedName);
      setJoinName(savedName);
    }
  }, []);

  async function create(event?: FormEvent) {
    event?.preventDefault();
    const cleanName = name.trim() || "Player 1";
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lobbies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: cleanName, mode, capType, rerollsEnabled }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not create lobby.");
      localStorage.setItem(NAME_STORAGE_KEY, cleanName);
      localStorage.setItem(tokenKey(data.code), data.token);
      router.push(`/lobby/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create lobby.");
    } finally {
      setBusy(false);
    }
  }

  async function join(event?: FormEvent) {
    event?.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    const cleanName = joinName.trim() || "Friend";
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/lobbies/${code}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: cleanName }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not join lobby.");
      localStorage.setItem(NAME_STORAGE_KEY, cleanName);
      localStorage.setItem(tokenKey(data.code), data.token);
      router.push(`/lobby/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join lobby.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <Header subtitle="Multiplayer Cap Mode" />
      <section className="page-grid">
        {error ? <div className="error" role="alert">{error}</div> : null}

        <div className="mode-grid">
          <button className={`mode-card ${mode === "parallel" ? "active" : ""}`} type="button" onClick={() => setMode("parallel")}>
            <Trophy size={22} />
            <p className="mode-title">Parallel Cap Race</p>
            <p className="mode-copy">Draft your own 5-man squad at your own pace. Best 82-game record wins.</p>
          </button>
          <button className={`mode-card ${mode === "snake" ? "active" : ""}`} type="button" onClick={() => setMode("snake")}>
            <Shuffle size={22} />
            <p className="mode-title">Shared Snake Draft</p>
            <p className="mode-copy">One shared pool, snake turn order. No duplicate players.</p>
          </button>
        </div>

        <form className="panel panel-pad stack home-create" onSubmit={create}>
          <p className="section-title">Host a lobby</p>
          <div className="setup-row">
            <label className="field">
              <span>Your name</span>
              <input className="input" value={name} maxLength={32} autoComplete="nickname" onChange={(event) => setName(event.target.value)} />
            </label>
            <button className="btn primary" type="submit" disabled={busy}>
              <Plus size={17} />
              Create Lobby
            </button>
          </div>

          <div className="segmented">
            <button className={`btn ${capType === "hard" ? "green" : ""}`} type="button" aria-pressed={capType === "hard"} onClick={() => setCapType("hard")}>
              Hard ${HARD_CAP_AMOUNT}
            </button>
            <button className={`btn ${capType === "soft" ? "blue" : ""}`} type="button" aria-pressed={capType === "soft"} onClick={() => setCapType("soft")}>
              Soft ${SOFT_CAP_AMOUNT}
            </button>
          </div>

          <button className="btn" type="button" aria-pressed={rerollsEnabled} onClick={() => setRerollsEnabled((current) => !current)}>
            <Shuffle size={16} />
            Rerolls {rerollsEnabled ? "on" : "off"}
          </button>
        </form>

        <form className="panel panel-pad stack home-join" onSubmit={join}>
          <p className="section-title">Join with code</p>
          <div className="join-fields">
            <label className="field">
              <span>Lobby code</span>
              <input
                className="input code-input"
                value={joinCode}
                maxLength={8}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                placeholder="ABCDE"
              />
            </label>
            <label className="field">
              <span>Your name</span>
              <input className="input" value={joinName} maxLength={32} autoComplete="nickname" onChange={(event) => setJoinName(event.target.value)} />
            </label>
          </div>
          <button className="btn primary" type="submit" disabled={busy || !joinCode.trim()}>
            <LogIn size={17} />
            Join Lobby
          </button>
        </form>

        <a className="btn" href="/cap">
          <Play size={16} />
          Play Solo Cap Mode
        </a>
      </section>
    </main>
  );
}

export function Header({ subtitle, right }: { subtitle: string; right?: React.ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="/">
          <img src="/brand/better-82-logo.webp" className="brand-logo" width={42} height={42} alt="" aria-hidden="true" />
          <div>
            <p className="brand-title">Better 82-0</p>
            <p className="brand-subtitle">{subtitle}</p>
          </div>
        </a>
        {right ? <div className="top-actions">{right}</div> : null}
      </div>
    </header>
  );
}
