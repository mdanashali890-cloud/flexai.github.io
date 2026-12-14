"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Brain,
  Palette,
  SlidersHorizontal,
  Trash2,
  User,
} from "lucide-react";
import { createFirebaseClient } from "@/lib/firebase/client";
import {
  getFirebaseSettings,
} from "@/lib/firebase/firestore";
import { updateProfile } from "firebase/auth";
import { Logo } from "@/components/logo";
import { getDefaultModeId, type ModeId } from "@/lib/ai/modes";

type Props = {
  email: string;
  name: string;
  uid: string;
  photoURL?: string;
};

type SettingsTab = "general" | "personalization" | "memory" | "account";
type ThemePreset = "midnight" | "warm" | "ocean" | "aurora" | "light" | "system";

export function Profile({ email, name, uid, photoURL = "" }: Props) {
  const router = useRouter();
  const firebase = useMemo(() => createFirebaseClient(), []);
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [themeMode, setThemeMode] = useState<"dark" | "light" | "system">("dark");
  const [themePreset, setThemePreset] = useState<ThemePreset>("midnight");
  const [displayName, setDisplayName] = useState(name || "FLEX user");
  const [profilePhotoURL, setProfilePhotoURL] = useState(photoURL);
  const [defaultModeId, setDefaultModeId] = useState<ModeId>(getDefaultModeId());
  const [defaultProvider, setDefaultProvider] = useState<"groq" | "nvidia">("nvidia");
  const [defaultModel, setDefaultModel] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [memoryEntries, setMemoryEntries] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<Record<string, boolean | string>>({});
  const [memoryEntry, setMemoryEntry] = useState("");
  const [nickname, setNickname] = useState("");
  const [role, setRole] = useState("");
  const [tone, setTone] = useState("balanced");
  const [instructions, setInstructions] = useState("");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("general");
  const [message, setMessage] = useState("");
  const [usage, setUsage] = useState<{
    plan: "free" | "premium";
    dailyMessages: number;
    dailyLimit: number;
    remaining: number;
    resetAt: string;
  } | null>(null);

  useEffect(() => {
    void fetch("/api/usage")
      .then((response) => response.ok ? response.json() : null)
      .then((status) => setUsage(status))
      .catch(() => setUsage(null));
  }, []);

  useEffect(() => {
    void getFirebaseSettings(firebase.db, uid).then((settings) => {
      setPreferredLanguage(settings.language);
      setThemeMode(settings.themeMode);
      setThemePreset(settings.themePreset);
      setDefaultModeId(settings.defaultModeId);
      setDefaultProvider(settings.defaultProvider);
      setDefaultModel(settings.defaultModel);
      setVoiceEnabled(settings.voiceEnabled);
      setMemoryEnabled(settings.memoryEnabled);
      setMemoryEntries(settings.memoryEntries);
      setPreferences(settings.preferences);
      setNickname(settings.personalization.nickname);
      setRole(settings.personalization.role);
      setTone(settings.personalization.tone);
      setInstructions(settings.personalization.instructions);
    }).catch((caught) => {
      setMessage(caught instanceof Error ? caught.message : "Unable to load preferences.");
    });
  }, [firebase, uid]);

  useEffect(() => {
    const resolved =
      themeMode === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : themeMode;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreset = themePreset;
  }, [themeMode, themePreset]);

  async function save() {
    try {
      const idToken = await firebase.auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Firebase session expired.");
      const response = await fetch("/api/firebase/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          settings: {
            theme: themeMode === "light" ? "light" : "dark",
            themeMode,
            themePreset,
            language: preferredLanguage,
            defaultProvider,
            defaultModel,
            voiceEnabled,
            memoryEnabled,
            memoryEntries,
            personalization: {
              nickname,
              role,
              tone,
              instructions,
            },
            preferences: { ...preferences, defaultModeId },
          },
          profile: {
            name: displayName.trim(),
            photoURL: profilePhotoURL.trim(),
          },
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to save settings.");
      }
      if (firebase.auth.currentUser) {
        await updateProfile(firebase.auth.currentUser, {
          displayName: displayName.trim(),
          photoURL: profilePhotoURL.trim() || null,
        });
      }

      setMessage("Preferences saved.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to save preferences.");
    }

  }

  function addMemory() {
    const value = memoryEntry.trim();
    if (!value || memoryEntries.includes(value)) return;
    setMemoryEntries((current) => [...current, value].slice(0, 100));
    setMemoryEntry("");
  }

  async function deleteAccount() {
    if (!confirm("Delete your account and all conversations? This cannot be undone.")) return;
    const response = await fetch("/api/firebase/account", { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Account deletion failed.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main
      data-theme={themeMode}
      data-theme-preset={themePreset}
      className="min-h-screen bg-[#05070d] px-5 py-8 text-slate-100"
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 flex items-center justify-between"><Logo /><Link href="/firebase-dashboard" className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} /> Dashboard</Link></div>
        <h1 className="text-4xl font-semibold text-white">Profile & settings</h1>
        <p className="mt-3 text-slate-500">Manage your FLEX AI account and preferences.</p>
        <nav className="mt-10 flex flex-wrap gap-2" aria-label="Settings sections">
          {([
            ["general", "General", SlidersHorizontal],
            ["personalization", "Personalization", User],
            ["memory", "Memory", Brain],
            ["account", "Account", User],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setSettingsTab(id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${settingsTab === id ? "bg-cyan-400/15 text-cyan-200" : "border border-white/8 text-slate-400 hover:bg-white/[.04]"}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        {settingsTab === "account" && (
        <section className="settings-card mt-5">
          <h2 className="text-lg font-medium text-white">Account</h2>
          {usage && (
            <div className="mt-5 rounded-xl border border-cyan-400/15 bg-cyan-400/[.03] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">
                    {usage.plan === "premium" ? "Premium plan" : "Free plan"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {usage.dailyMessages}/{usage.dailyLimit} messages used today
                  </p>
                </div>
                <Link href="/pricing" className="button-secondary px-3 py-2 text-xs">
                  View plans
                </Link>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-cyan-400"
                  style={{ width: `${Math.min(100, (usage.dailyMessages / usage.dailyLimit) * 100)}%` }}
                />
              </div>
            </div>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-400">Name<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="auth-input mt-2" /></label>
            <label className="text-sm text-slate-400">Email<input disabled value={email} className="auth-input mt-2 disabled:opacity-60" /></label>
            <label className="text-sm text-slate-400 sm:col-span-2">Profile picture URL<input value={profilePhotoURL} onChange={(e) => setProfilePhotoURL(e.target.value)} className="auth-input mt-2" placeholder="https://…" /></label>
          </div>
        </section>
        )}
        {settingsTab === "general" && (
        <section className="settings-card mt-5">
          <h2 className="text-lg font-medium text-white">Preferences</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-400">Preferred language
              <select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} className="auth-input mt-2">
                {["English", "Hindi", "Gujarati", "Bengali", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Urdu", "Hinglish", "Gujlish"].map((lang) => <option key={lang}>{lang}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2">
              <p className="mb-3 flex items-center gap-2 text-sm text-slate-400"><Palette size={15} /> Appearance</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {([
                  ["midnight", "Midnight", "from-slate-950 to-blue-950"],
                  ["warm", "Warm Sand", "from-stone-900 to-amber-950"],
                  ["ocean", "Ocean", "from-slate-950 to-cyan-950"],
                  ["aurora", "Aurora", "from-slate-950 to-violet-950"],
                  ["light", "Light", "from-slate-100 to-white"],
                  ["system", "System", "from-slate-700 to-slate-200"],
                ] as const).map(([id, label, gradient]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setThemePreset(id);
                      setThemeMode(id === "system" ? "system" : id === "light" ? "light" : "dark");
                    }}
                    className={`rounded-xl border p-3 text-left ${themePreset === id ? "border-cyan-400/40 bg-cyan-400/[.05]" : "border-white/8"}`}
                  >
                    <span className={`mb-3 block h-12 rounded-lg bg-gradient-to-br ${gradient}`} />
                    <span className="text-xs text-slate-300">{label}</span>
                  </button>
                ))}
              </div>
            </div>
            <label className="text-sm text-slate-400">Default provider
              <select value={defaultProvider} onChange={(e) => setDefaultProvider(e.target.value as "groq" | "nvidia")} className="auth-input mt-2"><option value="groq">Groq</option><option value="nvidia">NVIDIA</option></select>
            </label>
            <label className="text-sm text-slate-400">Default model (optional)
              <input value={defaultModel} onChange={(e) => setDefaultModel(e.target.value)} className="auth-input mt-2" placeholder="Server-configured model" />
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-400">
              <input type="checkbox" checked={voiceEnabled} onChange={(e) => setVoiceEnabled(e.target.checked)} />
              Enable browser voice input and text-to-speech
            </label>
          </div>
        </section>
        )}
        {settingsTab === "personalization" && (
        <section className="settings-card mt-5">
          <h2 className="text-lg font-medium text-white">Personalization</h2>
          <p className="mt-2 text-sm text-slate-500">Tell FLEX how to address you and how it should respond.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-400">What should FLEX call you?
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} className="auth-input mt-2" placeholder="Nickname" />
            </label>
            <label className="text-sm text-slate-400">About you
              <input value={role} onChange={(e) => setRole(e.target.value)} className="auth-input mt-2" placeholder="Student, developer, founder…" />
            </label>
            <label className="text-sm text-slate-400">Response tone
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="auth-input mt-2">
                {["balanced", "concise", "friendly", "professional", "creative"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-400 sm:col-span-2">Custom instructions
              <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={5} className="auth-input mt-2 resize-none" placeholder="Example: Always explain technical concepts with a simple example." />
            </label>
          </div>
        </section>
        )}
        {settingsTab === "memory" && (
        <section className="settings-card mt-5">
          <h2 className="text-lg font-medium text-white">Memory</h2>
          <p className="mt-2 text-sm text-slate-500">Save useful facts so FLEX can remember them in future chats.</p>
          <label className="mt-5 flex items-center gap-3 text-sm text-slate-300">
            <input type="checkbox" checked={memoryEnabled} onChange={(e) => setMemoryEnabled(e.target.checked)} />
            Enable memory
          </label>
          <div className="mt-5 flex gap-2">
            <input value={memoryEntry} onChange={(e) => setMemoryEntry(e.target.value)} className="auth-input" placeholder="Example: I prefer concise answers." />
            <button type="button" onClick={addMemory} className="button-primary px-4">Add</button>
          </div>
          <div className="mt-5 space-y-2">
            {memoryEntries.map((entry, index) => (
              <div key={`${entry}-${index}`} className="flex items-center justify-between rounded-xl border border-white/8 px-4 py-3 text-sm text-slate-300">
                <span>{entry}</span>
                <button type="button" onClick={() => setMemoryEntries((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-slate-500 hover:text-red-300">Remove</button>
              </div>
            ))}
            {memoryEntries.length === 0 && <p className="text-sm text-slate-600">No saved memories yet.</p>}
          </div>
          {memoryEntries.length > 0 && (
            <button type="button" onClick={() => setMemoryEntries([])} className="mt-5 text-sm text-red-300 hover:text-red-200">Clear all memories</button>
          )}
        </section>
        )}
        <button onClick={save} className="button-primary mt-6 px-5 py-3">Save settings</button>
        {message && <p className="mt-4 text-sm text-cyan-200">{message}</p>}
        {settingsTab === "account" && (
        <section className="settings-card border-red-400/10">
          <h2 className="text-lg font-medium text-white">Danger zone</h2>
          <p className="mt-2 text-sm text-slate-500">Permanently delete your account and all private data.</p>
          <button onClick={deleteAccount} className="mt-5 flex items-center gap-2 rounded-xl border border-red-400/20 px-4 py-3 text-sm text-red-300 hover:bg-red-400/10"><Trash2 size={16} /> Delete account</button>
        </section>
        )}
      </div>
    </main>
  );
}
