"use client";

import {
  Settings as SettingsIcon,
  Palette,
  Lock,
  MessageSquare,
  Save,
  Check,
  Eye,
  EyeOff,
  UserRound,
  SlidersHorizontal,
  Shield,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { updateProfile } from "firebase/auth";
import { createFirebaseClient } from "@/lib/firebase/client";
import {
  deleteFirebaseConversation,
  getFirebaseSettings,
  listFirebaseConversations,
  loadFirebaseMessages,
  saveFirebaseProfile,
  saveFirebaseSettings,
} from "@/lib/firebase/firestore";
import { sendFirebaseResetEmail } from "@/lib/firebase/auth";
import { AI_MODES, getDefaultModeId, type ModeId } from "@/lib/ai/modes";

type SettingsTab = "general" | "appearance" | "account" | "chat" | "privacy" | "preferences";

const tabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "account", label: "Account", icon: UserRound },
  { id: "chat", label: "Chat History", icon: MessageSquare },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
];

type Props = {
  uid: string;
  email: string;
  name: string;
};

export function SettingsPage({ uid, email, name }: Props) {
  const router = useRouter();
  const firebase = useMemo(() => createFirebaseClient(), []);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [displayName, setDisplayName] = useState(name);
  const [personalization, setPersonalization] = useState({
    nickname: "",
    role: "",
    tone: "balanced",
    instructions: "",
  });

  // Theme settings
  const [themeMode, setThemeMode] = useState<"dark" | "light" | "system">("dark");
  const [themePreset, setThemePreset] = useState<"midnight" | "warm" | "ocean" | "aurora" | "light" | "system">("midnight");

  // AI settings
  const [outputLanguage, setOutputLanguage] = useState("English");
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Privacy settings
  const [showEmail, setShowEmail] = useState(false);
  const [defaultModeId, setDefaultModeId] = useState<ModeId>(getDefaultModeId());
  const [defaultProvider, setDefaultProvider] = useState<"groq" | "nvidia">("nvidia");
  const [defaultModel, setDefaultModel] = useState("");
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [memoryEntries, setMemoryEntries] = useState<string[]>([]);
  const [memoryEntry, setMemoryEntry] = useState("");
  const [preferences, setPreferences] = useState<Record<string, boolean | string>>({});
  const [availableModels, setAvailableModels] = useState<
    Record<string, { defaultModel: string; models: string[]; visionAvailable: boolean }>
  >({});

  useEffect(() => {
    void getFirebaseSettings(firebase.db, uid).then((settings) => {
      setThemeMode(settings.themeMode);
      setThemePreset(settings.themePreset);
      setOutputLanguage(settings.language);
      setVoiceEnabled(settings.voiceEnabled);
      setDefaultModeId(settings.defaultModeId);
      setDefaultProvider(settings.defaultProvider);
      setDefaultModel(settings.defaultModel);
      setMemoryEnabled(settings.memoryEnabled);
      setMemoryEntries(settings.memoryEntries);
      setPersonalization(settings.personalization);
      setPreferences(settings.preferences);
      setShowEmail(typeof settings.preferences.showEmail === "boolean" ? settings.preferences.showEmail : true);
      setSettingsLoaded(true);
    }).catch((caught) => {
      setMessage(caught instanceof Error ? caught.message : "Unable to load settings.");
    });
  }, [firebase, uid]);

  useEffect(() => {
    void fetch("/api/models")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load available AI models.");
        return response.json();
      })
      .then((models: Record<string, { defaultModel: string; models: string[]; visionAvailable: boolean }>) => {
        setAvailableModels(models);
      })
      .catch((caught) => {
        setMessage(caught instanceof Error ? caught.message : "Unable to load available AI models.");
      });
  }, []);

  useEffect(() => {
    const resolved = themeMode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      : themeMode;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreset = themePreset;
  }, [themeMode, themePreset]);

  async function handleSave() {
    setBusy(true);
    setMessage("");
    try {
      await saveFirebaseProfile(firebase.db, uid, {
        name: displayName.trim(),
        photoURL: firebase.auth.currentUser?.photoURL ?? "",
      });
      await saveFirebaseSettings(firebase.db, uid, {
        theme: themeMode === "light" ? "light" : "dark",
        themeMode,
        themePreset,
        language: outputLanguage,
        defaultModeId,
        defaultProvider,
        defaultModel,
        voiceEnabled,
        memoryEnabled,
        memoryEntries,
        personalization,
        preferences: { ...preferences, showEmail },
      });
      if (firebase.auth.currentUser) {
        await updateProfile(firebase.auth.currentUser, { displayName: displayName.trim() });
      }
      setSaved(true);
      setMessage("Preferences saved.");
      setTimeout(() => setSaved(false), 2000);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function exportConversations() {
    setBusy(true);
    setMessage("");
    try {
      const conversations = await listFirebaseConversations(firebase.db, uid);
      const exportData = [];
      for (const conversation of conversations) {
        exportData.push({
          id: conversation.id,
          title: conversation.title,
          messages: await loadFirebaseMessages(firebase.db, conversation.id),
        });
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "flex-ai-conversations.json";
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage("Conversations exported.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to export conversations.");
    } finally {
      setBusy(false);
    }
  }

  async function clearConversations() {
    if (!window.confirm("Clear all conversations? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    try {
      const conversations = await listFirebaseConversations(firebase.db, uid);
      await Promise.all(conversations.map((conversation) => deleteFirebaseConversation(conversation.id)));
      setMessage("All conversations cleared.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to clear conversations.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    setBusy(true);
    setMessage("");
    try {
      await sendFirebaseResetEmail(email);
      setMessage("Password reset email sent.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to send reset email.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all conversations? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    try {
      const idToken = await firebase.auth.currentUser?.getIdToken();
      const response = await fetch("/api/firebase/account", {
        method: "DELETE",
        headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Unable to delete account.");
      router.push("/");
      router.refresh();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Unable to delete account.");
      setBusy(false);
    }
  }

  function addMemory() {
    const value = memoryEntry.trim();
    if (!value || memoryEntries.includes(value)) return;
    setMemoryEntries((current) => [...current, value].slice(0, 100));
    setMemoryEntry("");
  }

  return (
    <div className="settings-layout flex min-h-dvh flex-col bg-[var(--background)] text-[var(--foreground)] md:flex-row">
      <aside className="w-full shrink-0 border-b border-[var(--border)] bg-[var(--background-secondary)] p-4 md:min-h-dvh md:w-64 md:border-b-0 md:border-r md:p-6">
        <div className="mb-5 flex items-center justify-between md:mb-8 md:block">
          <div className="flex items-center gap-3">
            <SettingsIcon className="text-violet-300" size={21} />
            <h1 className="text-lg font-semibold">Settings</h1>
          </div>
          <Link href="/firebase-dashboard" className="text-xs text-[var(--foreground-secondary)] hover:text-[var(--foreground)] md:hidden">
            Back to chat
          </Link>
        </div>

        <nav className="settings-nav flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-1" aria-label="Settings sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition-all md:w-full md:gap-3 md:px-4 md:py-3 md:text-sm ${
                activeTab === tab.id
                  ? "border border-violet-300/10 bg-violet-400/10 font-medium text-violet-200"
                  : "border border-transparent text-[var(--foreground-secondary)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
              }`}
            >
              <tab.icon size={17} />
              {tab.label}
            </button>
          ))}
        </nav>
        <Link href="/firebase-dashboard" className="mt-8 hidden items-center gap-2 text-sm text-[var(--foreground-secondary)] transition hover:text-[var(--foreground)] md:flex">
          <span aria-hidden="true">←</span> Back to chat
        </Link>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          {/* Header */}
          <div className="mb-8">
            <p className="section-label">FLEX AI · preferences</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="mt-2 text-sm text-[var(--foreground-secondary)]">
              Manage your preferences and account settings
            </p>
          </div>

          {/* Tab Content */}
          <div className="space-y-6">
            {activeTab === "general" && (
              <div className="space-y-4">
                <SettingsCard title="Account Information" description="Update your profile details">
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]" htmlFor="default-ai-mode">
                        Default AI mode
                      </label>
                      <select
                        id="default-ai-mode"
                        value={defaultModeId}
                        onChange={(event) => setDefaultModeId(event.target.value as ModeId)}
                        className="input-primary"
                      >
                        {AI_MODES.map((mode) => (
                          <option key={mode.id} value={mode.id}>{mode.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        className="input-primary"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                        Email Address
                      </label>
                      <input
                        type="email"
                        defaultValue={email}
                        className="input-primary"
                        placeholder="your@email.com"
                        disabled
                      />
                      <p className="mt-1 text-xs text-[var(--foreground-secondary)]">
                        Contact support to change your email
                      </p>
                    </div>
                  </div>
                </SettingsCard>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-4">
                <SettingsCard title="Theme Mode" description="Choose how the app appears">
                  <div className="grid grid-cols-3 gap-3">
                    {["dark", "light", "system"].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setThemeMode(mode as "dark" | "light" | "system")}
                        className={`rounded-lg border p-4 text-center transition-all ${
                          themeMode === mode
                            ? "border-violet-300/40 bg-violet-400/10"
                            : "border-[var(--border)] hover:border-violet-300/35"
                        }`}
                      >
                        <div className="mb-2 flex justify-center">
                          {mode === "dark" ? (
                            <div className="h-12 w-20 rounded-md bg-[var(--background)] border border-[var(--border)]" />
                          ) : mode === "light" ? (
                            <div className="h-12 w-20 rounded-md bg-white border border-[var(--border)]" />
                          ) : (
                            <div className="flex h-12 w-20 rounded-md border border-[var(--border)]">
                              <div className="h-full w-1/2 bg-[var(--background)]" />
                              <div className="h-full w-1/2 bg-white" />
                            </div>
                          )}
                        </div>
                        <p className="text-sm font-medium capitalize text-[var(--foreground)]">
                          {mode}
                        </p>
                      </button>
                    ))}
                  </div>
                </SettingsCard>

                <SettingsCard title="Color Theme" description="Pick your preferred color palette">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: "midnight", name: "Midnight", colors: "linear-gradient(135deg, #090a14, #7138ff)" },
                      { id: "warm", name: "Warm Sunset", colors: "linear-gradient(135deg, #17110e, #d97706)" },
                      { id: "ocean", name: "Ocean Blue", colors: "linear-gradient(135deg, #09121b, #0e7490)" },
                      { id: "aurora", name: "Aurora", colors: "linear-gradient(135deg, #100b1f, #a855f7)" },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => setThemePreset(preset.id as "midnight" | "warm" | "ocean" | "aurora" | "light")}
                        className={`rounded-lg border p-4 text-left transition-all ${
                          themePreset === preset.id
                            ? "border-violet-300/40 bg-violet-400/10"
                            : "border-[var(--border)] hover:border-violet-300/35"
                        }`}
                      >
                        <div
                          className="mb-2 h-16 rounded-md"
                          style={{ background: preset.colors }}
                        />
                        <p className="font-medium text-[var(--foreground)]">{preset.name}</p>
                      </button>
                    ))}
                  </div>
                </SettingsCard>
              </div>
            )}

            {activeTab === "preferences" && (
              <div className="space-y-4">
                <SettingsCard title="AI preferences" description="Choose the defaults FLEX AI uses for your conversations">
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                        Output Language
                      </label>
                      <select
                        value={outputLanguage}
                        onChange={(e) => setOutputLanguage(e.target.value)}
                        className="input-primary"
                      >
                        <option>English</option>
                        <option>Hindi</option>
                        <option>Gujarati</option>
                        <option>Bengali</option>
                        <option>Tamil</option>
                        <option>Telugu</option>
                        <option>Marathi</option>
                        <option>Spanish</option>
                        <option>French</option>
                        <option>Kannada</option>
                        <option>Malayalam</option>
                        <option>Punjabi</option>
                        <option>Urdu</option>
                        <option>Hinglish</option>
                        <option>Gujlish</option>
                      </select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                          Default provider
                        </label>
                        <select
                          value={defaultProvider}
                          onChange={(event) => {
                            const nextProvider = event.target.value as "groq" | "nvidia";
                            setDefaultProvider(nextProvider);
                            setDefaultModel(availableModels[nextProvider]?.defaultModel ?? "");
                          }}
                          className="input-primary"
                        >
                          <option value="groq">Groq</option>
                          <option value="nvidia">NVIDIA</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                          Default model
                        </label>
                        <select
                          value={defaultModel}
                          onChange={(event) => setDefaultModel(event.target.value)}
                          className="input-primary"
                        >
                          <option value="">
                            Provider default{availableModels[defaultProvider]?.defaultModel
                              ? ` (${availableModels[defaultProvider].defaultModel})`
                              : ""}
                          </option>
                          {defaultModel && !availableModels[defaultProvider]?.models.includes(defaultModel) && (
                            <option value={defaultModel}>{defaultModel} (saved)</option>
                          )}
                          {(availableModels[defaultProvider]?.models ?? []).map((modelId) => (
                            <option key={modelId} value={modelId}>{modelId}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-[var(--foreground)]">Voice Responses</p>
                        <p className="text-sm text-[var(--foreground-secondary)]">
                          Read AI responses aloud
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={voiceEnabled}
                        aria-label="Voice responses"
                        onClick={() => setVoiceEnabled(!voiceEnabled)}
                        className={`relative h-6 w-11 rounded-full transition-colors ${
                          voiceEnabled ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                        }`}
                      >
                        <div
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                            voiceEnabled ? "translate-x-5" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </SettingsCard>
              </div>
            )}

            {activeTab === "account" && (
              <div className="space-y-4">
                <SettingsCard title="Sign-in security" description="Manage access to your FLEX AI account">
                  <button onClick={changePassword} disabled={busy} className="button-secondary min-h-11 w-full justify-start px-4">
                    <Lock size={17} />
                    Send password reset email
                  </button>
                </SettingsCard>
                <SettingsCard title="Danger zone" description="Deleting your account permanently removes your account and conversations">
                  <button onClick={deleteAccount} disabled={busy} className="button-secondary min-h-11 w-full justify-start border-red-400/20 px-4 text-red-300 hover:border-red-400/35 hover:bg-red-500/10">
                    <Trash2 size={17} />
                    Delete account
                  </button>
                </SettingsCard>
              </div>
            )}

            {activeTab === "chat" && (
              <div className="space-y-4">
                <SettingsCard title="Conversation Management" description="Manage your chat history">
                  <div className="space-y-3">
                    <button onClick={exportConversations} disabled={busy} className="button-secondary w-full justify-start">
                      <MessageSquare size={18} />
                      Export all conversations
                    </button>
                    <button onClick={clearConversations} disabled={busy} className="button-secondary w-full justify-start text-red-400 hover:bg-red-500/10">
                      <Lock size={18} />
                      Clear all conversations
                    </button>
                  </div>
                </SettingsCard>
              </div>
            )}

            {activeTab === "privacy" && (
              <div className="space-y-4">
                <SettingsCard title="Privacy Settings" description="Control your privacy preferences">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-[var(--foreground)]">Show email in profile</p>
                        <p className="text-sm text-[var(--foreground-secondary)]">
                          Display your email address in the sidebar account card
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showEmail}
                        aria-label="Show email in profile"
                        onClick={() => setShowEmail(!showEmail)}
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                          showEmail
                            ? "bg-[var(--primary-light)] text-[var(--primary)]"
                            : "bg-[var(--card)] text-[var(--foreground-secondary)]"
                        }`}
                      >
                        {showEmail ? <Eye size={16} /> : <EyeOff size={16} />}
                        {showEmail ? "Visible" : "Hidden"}
                      </button>
                    </div>
                  </div>
                </SettingsCard>

                <SettingsCard title="Saved memory" description="Choose what FLEX can remember and manage saved details">
                  <label className="flex items-center justify-between gap-4">
                    <span>
                      <span className="block font-medium text-[var(--foreground)]">Enable memory</span>
                      <span className="text-sm text-[var(--foreground-secondary)]">Use saved details to personalize future chats</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={memoryEnabled}
                      onChange={(event) => setMemoryEnabled(event.target.checked)}
                      className="h-4 w-4 accent-violet-500"
                    />
                  </label>
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <input
                      value={memoryEntry}
                      onChange={(event) => setMemoryEntry(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addMemory();
                        }
                      }}
                      className="input-primary min-w-0 flex-1"
                      placeholder="Add a detail FLEX should remember"
                      maxLength={500}
                    />
                    <button type="button" onClick={addMemory} disabled={!memoryEntry.trim()} className="button-secondary min-h-11 px-4 disabled:opacity-40">
                      Add memory
                    </button>
                  </div>
                  {memoryEntries.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {memoryEntries.map((entry, index) => (
                        <li key={`${entry}-${index}`} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2.5 text-sm">
                          <span className="min-w-0 break-words text-[var(--foreground-secondary)]">{entry}</span>
                          <button
                            type="button"
                            onClick={() => setMemoryEntries((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                            className="shrink-0 text-xs text-[var(--foreground-secondary)] hover:text-red-300"
                            aria-label={`Remove memory: ${entry}`}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-[var(--foreground-secondary)]">No saved memories yet.</p>
                  )}
                </SettingsCard>
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="sticky bottom-0 mt-8 border-t border-[var(--border)] bg-[var(--background)] py-4">
            {message && <p className="mb-3 text-center text-sm text-[var(--foreground-secondary)]">{message}</p>}
            <button
              onClick={handleSave}
              disabled={busy || !settingsLoaded}
              className="button-primary w-full justify-center"
            >
              {saved ? (
                <>
                  <Check size={18} />
                  Settings Saved!
                </>
              ) : (
                <>
                  <Save size={18} />
                  {settingsLoaded ? "Save Changes" : "Loading settings…"}
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-[var(--foreground)]">{title}</h3>
        <p className="text-sm text-[var(--foreground-secondary)]">{description}</p>
      </div>
      {children}
    </div>
  );
}
