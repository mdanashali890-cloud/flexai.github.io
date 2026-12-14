"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mic, Send, Square, Volume2 } from "lucide-react";
import { createFirebaseClient } from "@/lib/firebase/client";
import { createFirebaseConversation } from "@/lib/firebase/firestore";

type SpeechRecognitionEventLike = {
  results: ArrayLike<{ 0: { transcript: string } }>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
};

export default function VoicePage() {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [language, setLanguage] = useState("en-IN");
  const [text, setText] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);

  function startListening() {
    const browserWindow = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setText(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      setError(event.error ? `Voice recognition error: ${event.error}` : "Voice recognition failed.");
    };
    recognitionRef.current = recognition;
    setError("");
    setListening(true);
    recognition.start();
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function speak() {
    if (!text.trim() || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function askFlex() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    setResponse("");
    try {
      const firebase = createFirebaseClient();
      const user = firebase.auth.currentUser;
      if (!user) throw new Error("Sign in again to use the voice assistant.");
      const idToken = await user.getIdToken();
      const conversationId = await createFirebaseConversation(
        firebase.db,
        user.uid,
        `Voice: ${text.slice(0, 42)}`,
      );
      const apiResponse = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          conversationId,
          messages: [{ role: "user", content: text.trim() }],
          language: language.startsWith("hi")
            ? "Hindi"
            : language.startsWith("gu")
              ? "Gujarati"
              : "English",
        }),
      });
      if (!apiResponse.ok) {
        const data = await apiResponse.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to reach FLEX AI.");
      }
      if (!apiResponse.body) throw new Error("The AI did not return a response.");
      const reader = apiResponse.body.getReader();
      const decoder = new TextDecoder();
      let result = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        result += decoder.decode(value, { stream: true });
        setResponse(result);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to complete the voice request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <Link href="/tools" className="button-icon" aria-label="Back to tools">
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-xl font-semibold">Voice Assistant</h1>
        </div>
        <div className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
          <label className="text-sm text-[var(--foreground-secondary)]">
            Speech language
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="input-primary mt-2"
            >
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi</option>
              <option value="gu-IN">Gujarati</option>
              <option value="bn-IN">Bengali</option>
              <option value="mr-IN">Marathi</option>
              <option value="ta-IN">Tamil</option>
              <option value="te-IN">Telugu</option>
              <option value="kn-IN">Kannada</option>
              <option value="ml-IN">Malayalam</option>
              <option value="pa-IN">Punjabi</option>
              <option value="ur-IN">Urdu</option>
            </select>
          </label>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={8}
            className="input-primary mt-5 resize-y"
            placeholder="Your dictated or typed text appears here..."
          />
          {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              className={listening ? "button-secondary border-red-400/30 text-red-300" : "button-primary"}
            >
              {listening ? <Square size={17} /> : <Mic size={17} />}
              {listening ? "Stop listening" : "Start listening"}
            </button>
            <button type="button" onClick={speak} disabled={!text.trim()} className="button-secondary">
              <Volume2 size={17} />
              {speaking ? "Speaking..." : "Read aloud"}
            </button>
            <button
              type="button"
              onClick={() => void askFlex()}
              disabled={!text.trim() || busy}
              className="button-secondary"
            >
              <Send size={17} />
              {busy ? "Thinking..." : "Ask FLEX"}
            </button>
          </div>
          {response && (
            <article className="mt-6 whitespace-pre-wrap rounded-xl border border-cyan-400/15 bg-cyan-400/[.03] p-5 text-sm leading-7">
              {response}
            </article>
          )}
        </div>
      </div>
    </main>
  );
}
