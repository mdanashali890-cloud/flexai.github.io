"use client";

import {
  Menu,
  X,
  Copy,
  Check,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { createFirebaseClient } from "@/lib/firebase/client";
import {
  createFirebaseConversation,
  deleteFirebaseConversation,
  getFirebaseSettings,
  listFirebaseConversations,
  loadFirebaseMessages,
  renameFirebaseConversation,
} from "@/lib/firebase/firestore";
import type { ChatMessage as ChatMessageType, Conversation } from "@/lib/types";
import { ChatMessageView as ChatMessage } from "@/components/chat-message"
import { Sidebar } from "@/components/sidebar"
import { DashboardWelcome } from "@/components/dashboard-welcome"
import { ModeSelector } from "@/components/mode-selector"
import { ChatInput } from "@/components/chat-input"
import { uploadAttachment } from "@/lib/files/attachments";
import type { AttachmentMetadata } from "@/lib/types";
import type { Provider } from "@/lib/ai/providers";
import {
  parseRecommendationFrame,
  visibleRecommendationStreamContent,
} from "@/lib/ai/recommendations";
import {
  getDefaultModeId,
  getMode,
  isModeId,
  type ModeId,
} from "@/lib/ai/modes";

type Props = { user: { uid: string; email: string; name: string } };

const STREAM_ERROR_MARKER = "\n\n[FLEX_STREAM_ERROR]";
const PERSISTENCE_WARNING_MARKER = "\n\n[FLEX_PERSISTENCE_WARNING]";

type SpeechResultEvent = Event & {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

function dedupeConversations(items: Conversation[]) {
  return items.filter(
    (item, index) =>
      items.findIndex((candidate) => candidate.id === item.id) === index,
  );
}

export function FirebaseDashboard({ user }: Props) {
  const router = useRouter();
  const firebase = useMemo(() => createFirebaseClient(), []);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showEmail, setShowEmail] = useState(true);
  const [queryText, setQueryText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [provider, setProvider] = useState<Provider>("nvidia");
  const [model, setModel] = useState("");
  const [modeId, setModeId] = useState<ModeId>(getDefaultModeId());
  const [preferredModeId, setPreferredModeId] = useState<ModeId>(getDefaultModeId());
  const [modeSelectorOpen, setModeSelectorOpen] = useState(false);
  const [modePreferencesLoaded, setModePreferencesLoaded] = useState(false);
  const [outputLanguage, setOutputLanguage] = useState("English");
  const [attachments, setAttachments] = useState<AttachmentMetadata[]>([]);
  const [usageStatus, setUsageStatus] = useState<{
    plan: "free" | "premium";
    dailyMessages: number;
    dailyLimit: number;
    remaining: number;
    resetAt: string;
  } | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [themeMode, setThemeMode] = useState<"dark" | "light" | "system">("dark");
  const [themePreset, setThemePreset] = useState<"midnight" | "warm" | "ocean" | "aurora" | "light" | "system">("midnight");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [availableProviderModels, setAvailableProviderModels] = useState<
    Record<string, { defaultModel: string; models: string[]; visionAvailable: boolean }>
  >({});

  const abortRef = useRef<AbortController | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let refreshTimer: ReturnType<typeof setInterval> | undefined;
    const unsubscribe = onAuthStateChanged(firebase.auth, (current) => {
      if (!current) {
        router.push("/login");
        return;
      }
      const refreshSession = async () => {
        const idToken = await current.getIdToken();
        await fetch("/api/firebase/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }).catch(() => undefined);
      };
      void refreshSession();
      refreshTimer = setInterval(() => void refreshSession(), 45 * 60 * 1000);
    });
    void listFirebaseConversations(firebase.db, user.uid).then((items) => {
      setConversations(dedupeConversations(items));
    }).catch((caught) => {
      setError(caught instanceof Error ? caught.message : "Unable to load conversations.");
    });
    return () => {
      unsubscribe();
      if (refreshTimer) clearInterval(refreshTimer);
    };
  }, [firebase, router, user.uid]);

  useEffect(() => {
    void fetch("/api/usage")
      .then((response) => response.json())
      .then((status) => setUsageStatus(status))
      .catch(() => setUsageStatus(null));
  }, []);

  useEffect(() => {
    void fetch("/api/models")
      .then((response) => response.ok ? response.json() : {})
      .then((models: Record<string, { defaultModel: string; models: string[]; visionAvailable: boolean }>) => {
        setAvailableProviderModels(models);
        setProvider((currentProvider) => {
          if (models[currentProvider]) return currentProvider;
          const firstProvider = Object.keys(models)[0];
          if (!firstProvider) return currentProvider;
          setModel(models[firstProvider]?.defaultModel ?? "");
          return firstProvider as Provider;
        });
      })
      .catch(() => setAvailableProviderModels({}));
  }, []);

  useEffect(() => {
    let active = true;
    void getFirebaseSettings(firebase.db, user.uid)
      .then((settings) => {
        if (!active) return;
        setProvider(settings.defaultProvider);
        setModel(settings.defaultModel);
        const savedMode = isModeId(settings.defaultModeId)
          ? settings.defaultModeId
          : getDefaultModeId();
        setPreferredModeId(savedMode);
        setModeId(savedMode);
        setOutputLanguage(settings.language);
        setVoiceEnabled(settings.voiceEnabled);
        setThemeMode(settings.themeMode);
        setThemePreset(settings.themePreset);
        setShowEmail(
          typeof settings.preferences.showEmail === "boolean"
            ? settings.preferences.showEmail
            : true,
        );
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Unable to load your settings.");
        }
      })
      .finally(() => {
        if (active) setModePreferencesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [firebase, user.uid]);

  useEffect(() => () => {
    speechRecognitionRef.current?.stop();
  }, []);

  useEffect(() => {
    const resolved = themeMode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : themeMode;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreset = themePreset;
  }, [themeMode, themePreset]);

  useEffect(() => {
    if (modeId === "elder") {
      document.documentElement.dataset.aiMode = modeId;
    } else {
      delete document.documentElement.dataset.aiMode;
    }
    return () => {
      delete document.documentElement.dataset.aiMode;
    };
  }, [modeId]);

  useEffect(() => {
    if (conversationId) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, busy, conversationId]);

  async function openConversation(id: string) {
    setConversationId(id);
    const conversation = conversations.find((item) => item.id === id);
    setModeId(conversation?.modeId ?? getDefaultModeId());
    setSidebar(false);
    setError("");
    setAttachments([]);
    try {
      setMessages(await loadFirebaseMessages(firebase.db, id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load messages.");
    }
  }

  function newChat() {
    setConversationId(null);
    setModeId(preferredModeId);
    setMessages([]);
    setError("");
    setAttachments([]);
    setSidebar(false);
  }

  async function selectMode(nextModeId: ModeId) {
    setModeSelectorOpen(false);
    if (nextModeId === modeId && nextModeId === preferredModeId) return;

    setPreferredModeId(nextModeId);
    setModeId(nextModeId);
    if (nextModeId !== modeId) {
      setConversationId(null);
      setMessages([]);
      setAttachments([]);
      setError("");
      setSidebar(false);
    }

    try {
      const idToken = await firebase.auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Session expired. Please sign in again.");
      const response = await fetch("/api/firebase/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ defaultModeId: nextModeId }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to save the preferred AI mode.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save the preferred AI mode.");
    }
  }

  async function send(contentFromInput?: string) {
    const content = (typeof contentFromInput === "string" ? contentFromInput : input).trim();
    if (!content || busy) return;

    setInput("");
    setError("");
    setBusy(true);

    try {
      const idToken = await firebase.auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Session expired. Please sign in again.");

      const history = messages;
      const userMessage: ChatMessageType = {
        role: "user",
        content,
        created_at: new Date().toISOString(),
        attachments,
      };
      let activeConversationId = conversationId;

      if (!activeConversationId) {
        const title = content.slice(0, 50);
        const convId = await createFirebaseConversation(firebase.db, user.uid, title);
        activeConversationId = convId;
        setConversationId(convId);
        setMessages([userMessage]);
        setConversations((current) =>
          dedupeConversations([
            { id: convId, title, modeId, updated_at: new Date().toISOString() },
            ...current,
          ]),
        );
      } else {
        setMessages((current) => [...current, userMessage]);
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: activeConversationId,
          modeId,
          messages: [...history, userMessage],
          provider,
          model: model || availableModels[0]?.id || "",
          language: outputLanguage,
          attachments,
          includeRecommendations: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "AI service error");
      }

      void fetch("/api/usage").then(r => r.json()).then(setUsageStatus).catch(() => {});

      const assistant: ChatMessageType = { role: "assistant", content: "", created_at: new Date().toISOString(), provider };
      setMessages((current) => [...current, assistant]);

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No stream");

      const decoder = new TextDecoder();
      let streamed = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        streamed += decoder.decode(value, { stream: true });
        const streamVisible = visibleRecommendationStreamContent(streamed);
        const streamErrorIndex = streamVisible.indexOf(STREAM_ERROR_MARKER);
        const persistenceWarningIndex = streamVisible.indexOf(PERSISTENCE_WARNING_MARKER);
        const markerIndex = streamErrorIndex >= 0
          ? streamErrorIndex
          : persistenceWarningIndex >= 0
            ? persistenceWarningIndex
            : -1;
        const visible = markerIndex >= 0 ? streamVisible.slice(0, markerIndex) : streamVisible;
        setMessages((current) =>
          current.map((message, index) =>
            index === current.length - 1
              ? { ...message, content: visible }
              : message,
          ),
        );
        if (streamErrorIndex >= 0) setError("The AI stream was interrupted.");
        if (persistenceWarningIndex >= 0) setError("The response was generated but could not be saved.");
      }
      streamed += decoder.decode();
      const parsedFrame = parseRecommendationFrame(streamed);
      const streamErrorIndex = parsedFrame.content.indexOf(STREAM_ERROR_MARKER);
      const persistenceWarningIndex = parsedFrame.content.indexOf(PERSISTENCE_WARNING_MARKER);
      const markerIndex = streamErrorIndex >= 0
        ? streamErrorIndex
        : persistenceWarningIndex >= 0
          ? persistenceWarningIndex
          : -1;
      const visible = markerIndex >= 0
        ? parsedFrame.content.slice(0, markerIndex)
        : parsedFrame.content;
      setMessages((current) =>
        current.map((message, index) =>
          index === current.length - 1
            ? {
                ...message,
                content: visible,
                recommendations: parsedFrame.recommendations.length
                  ? parsedFrame.recommendations
                  : undefined,
              }
            : message,
        ),
      );
      if (streamErrorIndex >= 0) setError("The AI stream was interrupted.");
      if (persistenceWarningIndex >= 0) setError("The response was generated but could not be saved.");
      setAttachments([]);
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === "AbortError")) {
        setError(caught instanceof Error ? caught.message : "Unable to send message.");
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  async function regenerate() {
    const idx = messages.findLastIndex(m => m.role === "user");
    if (idx < 0) return;
    setInput(messages[idx].content);
    setMessages(messages.slice(0, idx));
  }

  async function handleLogout() {
    await signOut(firebase.auth);
    await fetch("/api/firebase/session", { method: "DELETE" });
    router.push("/");
  }

  async function copyText(content: string, id: string) {
    await navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 1200);
  }

  function stopGeneration() {
    abortRef.current?.abort();
  }

  function startVoiceInput() {
    const speechWindow = window as SpeechRecognitionWindow;
    const SpeechRecognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((current) => current ? `${current} ${transcript}` : transcript);
      }
    };
    recognition.onerror = () => {
      setError("Voice input was interrupted. Check microphone permissions and try again.");
      setIsListening(false);
      speechRecognitionRef.current = null;
    };
    recognition.onend = () => {
      setIsListening(false);
      speechRecognitionRef.current = null;
    };
    speechRecognitionRef.current = recognition;
    setError("");
    setIsListening(true);
    try {
      recognition.start();
    } catch (caught) {
      speechRecognitionRef.current = null;
      setIsListening(false);
      setError(caught instanceof Error ? caught.message : "Unable to start voice input.");
    }
  }

  function stopVoiceInput() {
    speechRecognitionRef.current?.stop();
    speechRecognitionRef.current = null;
    setIsListening(false);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      let activeConversationId = conversationId;
      if (!activeConversationId) {
        activeConversationId = await createFirebaseConversation(
          firebase.db,
          user.uid,
          `Attachment: ${file.name.slice(0, 40)}`,
        );
        setConversationId(activeConversationId);
        setConversations((current) =>
          dedupeConversations([
            {
              id: activeConversationId!,
              title: `Attachment: ${file.name.slice(0, 40)}`,
              modeId,
              updated_at: new Date().toISOString(),
            },
            ...current,
          ]),
        );
      }
      const metadata = await uploadAttachment(
        firebase.storage,
        user.uid,
        activeConversationId,
        file,
      );
      setAttachments((current) => [...current, metadata].slice(0, 5));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to attach file.");
    }
  }

  async function renameConversation(id: string, currentTitle: string) {
    const title = window.prompt("Rename conversation", currentTitle)?.trim();
    if (!title || title === currentTitle) return;
    try {
      await renameFirebaseConversation(firebase.db, id, title.slice(0, 52));
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === id
            ? { ...conversation, title: title.slice(0, 52), updated_at: new Date().toISOString() }
            : conversation,
        ),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to rename conversation.");
    }
  }

  async function deleteConversation(id: string) {
    if (!window.confirm("Delete this conversation and its messages?")) return;
    try {
      await deleteFirebaseConversation(id);
      setConversations((current) => current.filter((conversation) => conversation.id !== id));
      if (conversationId === id) newChat();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to delete conversation.");
    }
  }

  const visibleConvs = conversations.filter(c => c.title.toLowerCase().includes(queryText.toLowerCase()));

  const configuredModels = availableProviderModels[provider];
  const availableModels = configuredModels
    ? configuredModels.models.map((id) => ({
        id,
        name: id,
        provider,
      }))
    : [];

  return (
    <div className="dashboard-shell flex h-dvh min-h-0 w-full min-w-0 overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <Sidebar
        conversations={visibleConvs}
        currentConversationId={conversationId}
        onNewChat={newChat}
        onSelectConversation={openConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={deleteConversation}
        onOpenSettings={() => router.push("/settings")}
        onLogout={handleLogout}
        sidebarOpen={sidebar}
        setSidebarOpen={setSidebar}
        user={{ name: user.name || user.email, email: user.email, showEmail }}
        onSearch={setQueryText}
        searchQuery={queryText}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      <div className="dashboard-workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar - Minimal */}
        <header className="flex h-[68px] shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[var(--background)]/85 px-3 backdrop-blur-xl sm:justify-between sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button onClick={() => setSidebar(true)} className="button-icon h-9 w-9 rounded-xl border-transparent bg-transparent md:hidden" aria-label="Open navigation">
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">FLEX AI workspace</p>
              <h1 className="max-w-full truncate text-sm font-semibold text-[var(--foreground)] sm:text-base">
                {conversationId
                  ? conversations.find((conversation) => conversation.id === conversationId)?.title || "Conversation"
                  : "New conversation"}
              </h1>
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setModeSelectorOpen(true)}
              disabled={busy || !modePreferencesLoaded}
              aria-label={`Choose AI mode. Current mode: ${getMode(modeId).name}`}
              className="flex h-9 max-w-[38vw] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2 text-xs text-[var(--foreground)] transition-colors hover:border-violet-300/35 disabled:opacity-50 sm:max-w-none sm:gap-2 sm:px-3"
            >
              <Sparkles size={15} className="shrink-0 text-violet-300" />
              <span className="truncate">{getMode(modeId).name}</span>
            </button>
            {Object.keys(availableProviderModels).length > 1 && (
              <select
                aria-label="AI provider"
                value={provider}
                onChange={(event) => {
                  const nextProvider = event.target.value as Provider;
                  setProvider(nextProvider);
                  setModel(availableProviderModels[nextProvider]?.defaultModel ?? "");
                }}
                className="max-w-24 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2 py-2 text-xs capitalize text-[var(--foreground)] outline-none focus:border-violet-300/50 sm:max-w-36 sm:px-3"
              >
                {Object.keys(availableProviderModels).map((providerId) => (
                  <option key={providerId} value={providerId}>
                    {providerId}
                  </option>
                ))}
              </select>
            )}
            {usageStatus && (
              <button
                type="button"
                onClick={() => router.push("/pricing")}
                title={`${usageStatus.remaining} messages remaining today`}
                className="hidden rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground-secondary)] transition-colors hover:border-violet-300/30 hover:text-[var(--foreground)] sm:block"
              >
                {usageStatus.plan === "premium" ? "Premium" : "Free"} · {usageStatus.remaining}/{usageStatus.dailyLimit}
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <div className="dashboard-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {error && (
            <div className="mx-auto my-4 max-w-3xl px-4">
              <div role="alert" className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
                <span>{error}</span>
                <button type="button" onClick={() => setError("")} aria-label="Dismiss error" className="text-red-300 hover:text-white">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {!conversationId || messages.length === 0 ? (
            <DashboardWelcome
              userName={user.name || undefined}
              userId={user.uid}
              modeId={modeId}
              onPromptSelect={setInput}
            />
          ) : (
            <div className="conversation-list mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
              {messages.map((msg, i) => (
                <div key={i} className={`message-row mb-8 ${msg.role === "user" ? "justify-end" : "items-start gap-3 sm:gap-4"}`}>
                  {msg.role === "assistant" && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/15 bg-gradient-to-br from-violet-500/20 to-purple-500/10 text-violet-200">
                      <Sparkles size={17} />
                    </div>
                  )}
                  <div className={`min-w-0 ${msg.role === "user" ? "max-w-[88%] rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3.5 sm:px-5" : "flex-1"}`}>
                    <div className={`mb-2 text-[10px] font-semibold uppercase tracking-[0.15em] ${msg.role === "user" ? "text-violet-200" : "text-[var(--foreground-secondary)]"}`}>
                      {msg.role === "assistant" ? "FLEX AI" : "You"}
                    </div>
                    <ChatMessage
                      content={msg.content}
                      role={msg.role}
                      voiceEnabled={voiceEnabled}
                      attachments={msg.attachments}
                      recommendations={msg.recommendations}
                      onRecommendationSelect={
                        busy ? undefined : (prompt) => void send(prompt)
                      }
                    />
                    {msg.role === "assistant" && (
                      <div className="mt-4 flex flex-wrap gap-1">
                          <button
                            onClick={() => copyText(msg.content, `m${i}`)}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--foreground)]"
                          >
                            {copied === `m${i}` ? <Check size={12} /> : <Copy size={12} />}
                            {copied === `m${i}` ? "Copied" : "Copy"}
                          </button>
                          <button
                            onClick={regenerate}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--foreground)]"
                          >
                            <RefreshCcw size={12} />
                            Regenerate
                          </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="ml-12">
                  <div className="typing-indicator flex gap-1.5 py-2">
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <ChatInput
          onSend={send}
          onAttachment={() => fileInputRef.current?.click()}
          onStop={stopGeneration}
          onVoiceInput={startVoiceInput}
          onStopVoiceInput={stopVoiceInput}
          isListening={isListening}
          busy={busy}
          isLoading={busy}
          placeholder="Message FLEX AI…"
          value={input}
          onChange={setInput}
          currentModel={model}
          provider={provider}
          availableModels={availableModels}
          onModelSelect={(m) => setModel(m)}
          attachments={attachments}
          onRemoveAttachment={(attachmentId) =>
            setAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId))
          }
        />
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.txt,image/*"
          onChange={handleFileChange}
        />
      </div>
      <ModeSelector
        open={modeSelectorOpen}
        selectedModeId={modeId}
        onClose={() => setModeSelectorOpen(false)}
        onSelect={(nextModeId) => void selectMode(nextModeId)}
      />
    </div>
  );
}
