"use client";

import {
  Bot,
  Check,
  Copy,
  Download,
  Edit3,
  ImagePlus,
  Menu,
  MessageSquare,
  Mic,
  Paperclip,
  Plus,
  RefreshCcw,
  Search,
  Square,
  Trash2,
  X,
  Wrench,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import {
  ChangeEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createFirebaseClient } from "@/lib/firebase/client";
import {
  createFirebaseConversation,
  deleteFirebaseConversation,
  getFirebaseSettings,
  listFirebaseConversations,
  loadFirebaseMessages,
  renameFirebaseConversation,
} from "@/lib/firebase/firestore";
import { ChatMessage, Conversation } from "@/lib/types";
import { Logo } from "@/components/logo";
import { ChatMessageView } from "@/components/chat-message";
import { uploadAttachment } from "@/lib/files/attachments";
import type { AttachmentMetadata } from "@/lib/types";
import {
  AI_TOOL_DEFINITIONS,
  type ToolId,
} from "@/lib/ai/tools";

type Props = { user: { uid: string; email: string; name: string } };
type FailedRequest = {
  content: string;
  history: ChatMessage[];
  tool: ToolId | null;
  outputLanguage: string;
  attachments: AttachmentMetadata[];
};
type UsageStatus = {
  dailyMessages: number;
  dailyLimit: number;
  periodDate: string;
};
type GeneratedImage = {
  url: string;
  mediaType: string;
  prompt: string;
};
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: {
    results: ArrayLike<{ 0: { transcript: string } }>;
  }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const PERSISTENCE_WARNING_MARKER = "\n\n[FLEX_PERSISTENCE_WARNING]";
const STREAM_ERROR_MARKER = "\n\n[FLEX_STREAM_ERROR]";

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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [failedRequest, setFailedRequest] = useState<FailedRequest | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [provider, setProvider] = useState("groq");
  const [model, setModel] = useState("");
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [toolMenuOpen, setToolMenuOpen] = useState(false);
  const [outputLanguage, setOutputLanguage] = useState("English");
  const [attachments, setAttachments] = useState<AttachmentMetadata[]>([]);
  const [generatedImage, setGeneratedImage] = useState<GeneratedImage | null>(null);
  const [imageAspectRatio, setImageAspectRatio] = useState("1:1");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [usageStatus, setUsageStatus] = useState<UsageStatus | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [themeMode, setThemeMode] = useState<"dark" | "light" | "system">("dark");
  const [themePreset, setThemePreset] = useState<
    "midnight" | "warm" | "ocean" | "aurora" | "light" | "system"
  >("midnight");
  const [profileWarning] = useState(() =>
    typeof window === "undefined"
      ? ""
      : sessionStorage.getItem("flex-firebase-profile-warning") ?? "",
  );
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebase.auth, (current) => {
      if (!current) router.push("/login");
    });
    void listFirebaseConversations(firebase.db, user.uid).then((items) => {
      setConversations(dedupeConversations(items));
    }).catch((caught) => {
      setError(caught instanceof Error ? caught.message : "Unable to load conversations.");
    });
    return unsubscribe;
  }, [firebase, router, user.uid]);

  useEffect(() => {
    void fetch("/api/usage")
      .then((response) => response.json())
      .then((status: UsageStatus) => setUsageStatus(status))
      .catch(() => setUsageStatus(null));
  }, []);

  useEffect(() => {
    void getFirebaseSettings(firebase.db, user.uid).then((settings) => {
      setProvider(settings.defaultProvider);
      setModel(settings.defaultModel);
      setVoiceEnabled(settings.voiceEnabled);
      setThemeMode(settings.themeMode);
      setThemePreset(settings.themePreset);
    }).catch(() => undefined);
  }, [firebase, user.uid]);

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function openConversation(id: string) {
    setConversationId(id);
    setSidebar(false);
    setError("");
    setWarning("");
    setAttachments([]);
    try {
      setMessages(await loadFirebaseMessages(firebase.db, id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load messages.");
    }
  }

  function newChat() {
    setConversationId(null);
    setMessages([]);
    setError("");
    setWarning("");
    setAttachments([]);
    setGeneratedImage(null);
    setSidebar(false);
  }

  async function ensureConversation(content: string) {
    if (conversationId) {
      try {
        const existing = await getDocFromServer(
          doc(firebase.db, "conversations", conversationId),
        );
        if (
          existing.exists() &&
          existing.data()?.userId === user.uid
        ) {
          return conversationId;
        }
      } catch {
        // Fall through and create a new conversation.
      }
      setConversationId(null);
    }
    const id = await createFirebaseConversation(
      firebase.db,
      user.uid,
      content.trim().slice(0, 52) || "New conversation",
    );
    setConversationId(id);
    setConversations((current) => dedupeConversations([
      {
        id,
        title: content.trim().slice(0, 52) || "New conversation",
        updated_at: new Date().toISOString(),
      },
      ...current,
    ]));
    return id;
  }

  async function send(event?: FormEvent, override?: FailedRequest) {
    event?.preventDefault();
    if (activeTool === "image") {
      await generateImage();
      return;
    }
    const content = override?.content ?? input.trim();
    const history = override?.history ?? messages;
    const selectedAttachments = override?.attachments ?? attachments;
    const tool = override?.tool ?? activeTool;
    const language = tool === "translation"
      ? override?.outputLanguage ?? outputLanguage
      : "English";
    if ((!content && selectedAttachments.length === 0) || busy) return;

    setInput("");
    setError("");
    setWarning("");
    setFailedRequest(null);
    setBusy(true);
    const documentContext = selectedAttachments
      .filter((attachment) => attachment.extractedText)
      .map((attachment) =>
        `Attached file "${attachment.name}":\n${attachment.extractedText?.slice(0, 12000)}`,
      )
      .join("\n\n");
    const messageContent = [
      content || "Analyze the attached file.",
      documentContext,
    ].filter(Boolean).join("\n\n");
    const userMessage: ChatMessage = {
      role: "user",
      content: messageContent,
      created_at: new Date().toISOString(),
      provider,
      attachments: selectedAttachments,
    };
    setMessages([...history, userMessage]);

    try {
      const id = await ensureConversation(content);
      const idToken = await firebase.auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Firebase session expired.");
      const controller = new AbortController();
      abortRef.current = controller;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          messages: [...history, userMessage].map(({ role, content: text }) => ({ role, content: text })),
          language,
          tool,
          outputLanguage: language,
          conversationId: id,
          provider,
          model,
          attachments: selectedAttachments,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "The AI service could not respond.");
      }

      if (!response.body) throw new Error("The AI provider did not return a stream.");
      setAttachments([]);
      void fetch("/api/usage")
        .then((response) => response.json())
        .then((status: UsageStatus) => setUsageStatus(status))
        .catch(() => undefined);

      const assistant: ChatMessage = {
        role: "assistant",
        content: "",
        created_at: new Date().toISOString(),
        provider,
      };
      setMessages((current) => [...current, assistant]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";
      let streamFailed = false;

      const appendChunk = (chunk: string) => {
        if (!chunk) return;
        setMessages((current) => current.map((message, index) =>
          index === current.length - 1
            ? { ...message, content: message.content + chunk }
            : message,
        ));
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });

        const streamErrorIndex = pending.indexOf(STREAM_ERROR_MARKER);
        const persistenceIndex = pending.indexOf(PERSISTENCE_WARNING_MARKER);
        const markerIndex = streamErrorIndex >= 0
          ? streamErrorIndex
          : persistenceIndex;

        if (markerIndex >= 0) {
          appendChunk(pending.slice(0, markerIndex));
          if (streamErrorIndex >= 0) {
            streamFailed = true;
            setError("The AI stream was interrupted. Please retry.");
          } else {
            setWarning("The AI response was generated, but Firestore persistence failed.");
          }
          pending = "";
          break;
        }

        const markerLength = Math.max(
          STREAM_ERROR_MARKER.length,
          PERSISTENCE_WARNING_MARKER.length,
        );
        const safeLength = Math.max(0, pending.length - markerLength + 1);
        if (safeLength > 0) {
          appendChunk(pending.slice(0, safeLength));
          pending = pending.slice(safeLength);
        }
      }

      pending += decoder.decode();
      if (pending && !streamFailed) appendChunk(pending);
    } catch (caught) {
      if (caught instanceof Error && caught.name !== "AbortError") {
        setError(caught.message);
        setFailedRequest({
          content,
          history,
          tool: activeTool,
          outputLanguage,
          attachments: selectedAttachments,
        });
        setMessages([...history, userMessage]);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  async function generateImage() {
    const prompt = input.trim();
    if (!prompt || busy) return;

    setInput("");
    setError("");
    setWarning("");
    setGeneratedImage(null);
    setBusy(true);
    try {
      const idToken = await firebase.auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Firebase session expired.");
      const response = await fetch("/api/image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          prompt,
          aspectRatio: imageAspectRatio,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "The image service could not respond.");
      }
      if (typeof data?.url !== "string") {
        throw new Error("The image service returned an invalid response.");
      }
      setGeneratedImage({
        url: data.url,
        mediaType:
          typeof data.mediaType === "string" ? data.mediaType : "image/png",
        prompt,
      });
      void fetch("/api/usage")
        .then((usageResponse) => usageResponse.json())
        .then((status: UsageStatus) => setUsageStatus(status))
        .catch(() => undefined);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to generate the image.");
    } finally {
      setBusy(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
    setBusy(false);
  }

  function startVoiceInput() {
    if (!voiceEnabled) {
      setError("Voice input is disabled in settings.");
      return;
    }
    const browserWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition =
      browserWindow.SpeechRecognition ??
      browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Speech recognition is not supported by this browser.");
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      setInput(transcript);
    };
    recognition.onerror = (event) => {
      setError(`Voice input error: ${event.error}`);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    speechRecognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }

  function stopVoiceInput() {
    speechRecognitionRef.current?.stop();
    speechRecognitionRef.current = null;
    setIsListening(false);
  }

  async function regenerate() {
    const lastUserIndex = messages.findLastIndex((item) => item.role === "user");
    if (lastUserIndex < 0) return;
    const lastUser = messages[lastUserIndex];
    await send(undefined, {
      content: lastUser.content,
      history: messages.slice(0, lastUserIndex),
      tool: activeTool,
      outputLanguage,
      attachments: [],
    });
  }

  async function editMessage(index: number) {
    const message = messages[index];
    if (message.role !== "user") return;
    const edited = prompt("Edit and resend your message", message.content);
    if (!edited?.trim() || edited === message.content) return;
    await send(undefined, {
      content: edited.trim(),
      history: messages.slice(0, index),
      tool: activeTool,
      outputLanguage,
      attachments: message.attachments ?? [],
    });
  }

  async function rename(id: string) {
    const current = conversations.find((item) => item.id === id);
    const title = prompt("Rename conversation", current?.title ?? "");
    if (!title?.trim()) return;
    await renameFirebaseConversation(firebase.db, id, title.trim());
    setConversations((items) => items.map((item) => item.id === id ? { ...item, title: title.trim() } : item));
  }

  async function remove(id: string) {
    if (!confirm("Delete this conversation permanently?")) return;
    await deleteFirebaseConversation(id);
    setConversations((items) => items.filter((item) => item.id !== id));
    if (conversationId === id) newChat();
  }

  async function copy(content: string, id: string) {
    await navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 1200);
  }

  async function handleAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setUploadProgress(0);
    try {
      const id = await ensureConversation(file.name);
      const attachment = await uploadAttachment(
        firebase.storage,
        user.uid,
        id,
        file,
        setUploadProgress,
      );
      setAttachments((current) => [...current, attachment]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload attachment.");
    } finally {
      setUploadProgress(null);
    }
  }

  function exportChat() {
    const text = messages.map((item) => `${item.role === "user" ? "You" : "FLEX AI"}:\n${item.content}`).join("\n\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "flex-ai-firebase-chat.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function logout() {
    await signOut(firebase.auth);
    await fetch("/api/firebase/session", { method: "DELETE" });
    router.push("/");
    router.refresh();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  const visible = conversations.filter((item) => item.title.toLowerCase().includes(queryText.toLowerCase()));
  const selectedTool = AI_TOOL_DEFINITIONS.find((tool) => tool.id === activeTool);

  return (
    <main
      data-theme={themeMode}
      data-theme-preset={themePreset}
      className="flex h-screen items-center justify-center overflow-hidden bg-[#dfe5e9] p-2 text-slate-100 sm:p-6"
    >
      <div className="flex h-[calc(100vh-16px)] w-full max-w-[1180px] overflow-hidden rounded-2xl border border-white/20 bg-[#080b12] shadow-[0_30px_90px_rgba(15,23,42,.28)] sm:h-[calc(100vh-48px)] sm:rounded-[26px]">
      {sidebar && <button className="fixed inset-0 z-40 bg-black/70 md:hidden" onClick={() => setSidebar(false)} aria-label="Close sidebar" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[285px] flex-col border-r border-white/5 bg-[#090c13] p-4 transition-transform md:relative md:translate-x-0 ${sidebar ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-5 flex items-center justify-between px-2"><Logo /><button className="md:hidden" onClick={() => setSidebar(false)}><X size={20} /></button></div>
        <button onClick={newChat} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm"><Plus size={17} /> New chat</button>
        <p className="mt-5 px-2 text-xs font-medium uppercase tracking-[.16em] text-slate-600">History</p>
        <div className="mt-5 flex items-center gap-2 rounded-lg bg-black/30 px-3 py-2.5 text-slate-500"><Search size={15} /><input value={queryText} onChange={(e) => setQueryText(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="Search conversations" /></div>
        <button
          onClick={() => setToolMenuOpen(!toolMenuOpen)}
          className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[.06]"
        >
          <Wrench size={16} /> FLEX AI Tools
        </button>
        {toolMenuOpen && (
          <div className="mt-2 rounded-xl border border-white/8 bg-black/30 p-2">
            {AI_TOOL_DEFINITIONS.map((tool) => (
              <button
                key={tool.id}
                onClick={() => {
                  setActiveTool(tool.id);
                  setToolMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-cyan-400/10"
              >
                <span className="block text-sm text-slate-200">{tool.label}</span>
                <span className="mt-1 block text-[10px] leading-4 text-slate-500">{tool.description}</span>
              </button>
            ))}
          </div>
        )}
        <div className="mt-5 flex-1 overflow-y-auto">
          {visible.map((item) => (
            <div key={item.id} className="group mb-1 flex items-center rounded-lg px-2 py-2.5 text-sm text-slate-400 hover:bg-white/[.04]">
              <button onClick={() => openConversation(item.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left"><MessageSquare size={15} /><span className="truncate">{item.title}</span></button>
              <button onClick={() => rename(item.id)} className="p-1 opacity-0 group-hover:opacity-100" aria-label="Rename"><Edit3 size={13} /></button>
              <button onClick={() => remove(item.id)} className="p-1 opacity-0 group-hover:opacity-100" aria-label="Delete"><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
        <Link href="/firebase-profile" className="rounded-xl px-3 py-2 text-sm text-slate-500 hover:bg-white/[.04]">Profile & settings</Link>
        <button onClick={logout} className="rounded-xl px-3 py-2 text-left text-sm text-slate-500 hover:bg-white/[.04]">Sign out</button>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="relative flex h-16 items-center justify-between border-b border-white/5 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebar(true)} className="md:hidden" aria-label="Open sidebar"><Menu /></button>
            <div className="hidden items-center gap-2 text-sm text-slate-300 sm:flex"><Bot size={17} className="text-cyan-300" /> FLEX AI</div>
          </div>
          <p className="absolute left-1/2 -translate-x-1/2 text-sm font-medium text-slate-300">New Chat</p>
          <div className="flex items-center gap-2">
            {activeTool === "translation" && (
              <label className="hidden items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 sm:flex">
                Output
                <select value={outputLanguage} onChange={(e) => setOutputLanguage(e.target.value)} className="bg-transparent outline-none">
                  {["English", "Hindi", "Gujarati", "Bengali", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Urdu"].map((language) => (
                    <option key={language}>{language}</option>
                  ))}
                </select>
              </label>
            )}
            {messages.length > 0 && <button onClick={exportChat} className="p-2 text-slate-500" aria-label="Export chat"><Download size={18} /></button>}
            {usageStatus && (
              <span className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 lg:inline">
                {usageStatus.dailyMessages}/{usageStatus.dailyLimit} today
              </span>
            )}
            <button onClick={newChat} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-white/[.05] hover:text-slate-300" aria-label="Close chat">
              <X size={18} />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {activeTool === "image" ? (
            <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-start px-5 py-10">
              <div className="mb-8 flex items-start gap-4">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Bot size={18} />
                </div>
                <div className="rounded-2xl rounded-tl-md border border-white/8 bg-white/[.025] px-5 py-4">
                  <p className="text-sm font-medium text-slate-200">Image Generator</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Describe the subject, style, colors, camera angle, and mood.
                  </p>
                  <div className="mt-3 flex gap-2">
                    {["1:1", "16:9", "9:16"].map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setImageAspectRatio(ratio)}
                        className={`rounded-lg border px-3 py-2 text-xs ${imageAspectRatio === ratio ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-slate-500 hover:text-slate-300"}`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {generatedImage && (
                <>
                  <div className="mb-5 flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-blue-500/15 px-5 py-3 text-sm text-slate-200">
                      {generatedImage.prompt}
                    </p>
                  </div>
                  <div className="mb-8 flex items-start gap-4">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300">
                      <Bot size={18} />
                    </div>
                    <div className="w-full overflow-hidden rounded-2xl rounded-tl-md border border-white/10 bg-black/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={generatedImage.url} alt={generatedImage.prompt} className="max-h-[55vh] w-full object-contain" />
                      <div className="flex justify-end border-t border-white/8 px-4 py-3">
                        <a
                          href={generatedImage.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/[.05]"
                        >
                          <Download size={14} /> Open full size
                        </a>
                      </div>
                    </div>
                  </div>
                </>
              )}
              {busy && (
                <div className="mb-8 flex items-start gap-4" role="status">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300">
                    <Bot size={18} />
                  </div>
                  <p className="rounded-2xl rounded-tl-md border border-white/8 bg-white/[.025] px-5 py-4 text-sm text-slate-500">
                    Creating your image…
                  </p>
                </div>
              )}
              {!generatedImage && !busy && (
                <div className="flex flex-wrap gap-2">
                  {[
                    "A futuristic city floating above the clouds",
                    "A cinematic portrait of a robot in a rainy city",
                    "A cozy fantasy library with glowing books",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setInput(suggestion)}
                      className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-400 hover:border-cyan-400/30 hover:text-cyan-200"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-5 text-center">
              <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-300"><Bot size={30} /></div>
              <h1 className="text-3xl font-semibold text-white">What can FLEX help you with?</h1>
              <p className="mt-3 text-slate-500">Firebase-backed conversations, securely connected to your account.</p>
              <div className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                {AI_TOOL_DEFINITIONS.map((tool) => (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    className="rounded-xl border border-white/8 bg-white/[.025] p-4 text-left transition hover:border-cyan-400/20 hover:bg-cyan-400/[.04]"
                  >
                    <span className="block text-sm font-medium text-slate-200">{tool.label}</span>
                    <span className="mt-1 block text-xs text-slate-500">{tool.description}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl px-5 py-10">
              {messages.map((message, index) => (
                <article key={`${message.role}-${index}`} className={`group mb-8 flex gap-4 ${message.role === "assistant" ? "" : "justify-end"}`}>
                  {message.role === "assistant" && <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-400/10 text-cyan-300"><Bot size={17} /></div>}
                  <div className={message.role === "user" ? "max-w-[85%] rounded-2xl rounded-tr-md bg-blue-500/15 px-5 py-3" : "flex-1"}>
                    <ChatMessageView
                      content={message.content}
                      role={message.role}
                      createdAt={message.created_at}
                      attachments={message.attachments}
                      voiceEnabled={voiceEnabled}
                    />
                    <div className="mt-3 flex gap-3 opacity-0 transition group-hover:opacity-100">
                      {message.role === "assistant" && (
                        <button onClick={regenerate} className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-300">
                          <RefreshCcw size={12} /> Regenerate
                        </button>
                      )}
                      {message.role === "user" && (
                        <button onClick={() => editMessage(index)} className="text-xs text-slate-600 hover:text-slate-300">
                          Edit & resend
                        </button>
                      )}
                      <button onClick={() => copy(message.content, `${message.role}-${index}`)} className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-300">
                        {copied === `${message.role}-${index}` ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              {busy && <p className="text-sm text-slate-500">FLEX is thinking…</p>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
        <div className="chat-composer px-4 pb-4 sm:px-6">
          {profileWarning && <p role="alert" className="mx-auto mb-3 max-w-3xl rounded-lg border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">{profileWarning}</p>}
          {warning && <p role="status" className="mx-auto mb-3 max-w-3xl rounded-lg border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">{warning}</p>}
          {error && <p role="alert" className="mx-auto mb-3 max-w-3xl rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
          {failedRequest && (
            <button
              type="button"
              onClick={() => send(undefined, failedRequest)}
              className="mx-auto mb-3 flex items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-2 text-sm text-red-200"
            >
              <RefreshCcw size={14} /> Retry failed message
            </button>
          )}
          {selectedTool && (
            <div className="mx-auto mb-3 flex max-w-3xl items-center justify-between rounded-xl border border-cyan-400/15 bg-cyan-400/[.05] px-4 py-2 text-xs text-cyan-100">
              <span>{selectedTool.label} is active</span>
              <button type="button" onClick={() => setActiveTool(null)} className="text-slate-400 hover:text-white">Clear</button>
            </div>
          )}
          {attachments.length > 0 && (
            <div className="mx-auto mb-3 flex max-w-3xl flex-wrap gap-2">
              {attachments.map((attachment) => (
                <div key={attachment.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-slate-300">
                  <span className="max-w-44 truncate">{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                    aria-label={`Remove ${attachment.name}`}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {uploadProgress !== null && (
            <p role="status" className="mx-auto mb-2 max-w-3xl text-xs text-cyan-300">
              Uploading attachment… {uploadProgress}%
            </p>
          )}
          <form onSubmit={send} className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-[#0d111a] p-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.docx,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={handleAttachment}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadProgress !== null}
              className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 hover:bg-white/[.05] hover:text-slate-300 disabled:opacity-40"
              aria-label="Attach PDF, TXT, DOCX, or image"
            >
              <Paperclip size={18} />
            </button>
            <button
              type="button"
              onClick={isListening ? stopVoiceInput : startVoiceInput}
              disabled={!voiceEnabled}
              className={`grid h-11 w-11 place-items-center rounded-xl ${isListening ? "bg-red-400/20 text-red-300" : "text-slate-500 hover:bg-white/[.05] hover:text-slate-300"} disabled:opacity-40`}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
            >
              <Mic size={18} />
            </button>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} rows={1} placeholder={selectedTool?.placeholder ?? "Message FLEX AI…"} className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm outline-none" />
            {busy ? <button type="button" onClick={stop} className="grid h-11 w-11 place-items-center rounded-xl bg-slate-700" aria-label="Stop generation"><Square size={16} fill="currentColor" /></button> : <button disabled={!input.trim() && attachments.length === 0} className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400 text-slate-950 disabled:bg-slate-800" aria-label={activeTool === "image" ? "Generate image" : "Send message"}>{activeTool === "image" ? <ImagePlus size={20} /> : <Plus size={20} />}</button>}
          </form>
        </div>
      </section>
      </div>
    </main>
  );
}
