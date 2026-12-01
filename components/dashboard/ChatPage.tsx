"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Camera,
  ChartNoAxesCombined,
  Check,
  MessageCircle,
  Mic,
  Paperclip,
  ReceiptText,
  Send,
  Sparkles,
} from "lucide-react";
import { useDashboard } from "./context";
import { money } from "./common";
import { formatDate, todayISO } from "@/lib/format";
import { initials } from "@/lib/dashboard";

export default function ChatPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  const {
    messages,
    busy,
    profile,
    sendMessage,
    confirmDrafts,
    startNewChat,
    notify,
  } = useDashboard();
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = "id-ID";
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
          setIsListening(false);
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsListening(false);
          if (event.error === "not-allowed") {
            notify("error", "Izin mikrofon ditolak. Aktifkan di browser Anda.");
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [notify]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      notify("error", "Fitur suara tidak didukung oleh browser Anda.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const chatBusy = busy?.key === "chat";

  const greeting = {
    id: "greeting",
    role: "assistant" as const,
    content: `Halo, ${profile.full_name.split(" ")[0] || "kamu"}! 👋 Saya Fintrack AI. Ceritakan transaksi dengan bahasa natural, atau tanyakan kondisi keuanganmu. Setiap draft transaksi baru disimpan setelah kamu konfirmasi.`,
    created_at: undefined,
    drafts: null,
    saved: false,
  };

  const visible = messages.length > 0 ? messages : [greeting];

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, chatBusy]);

  const send = async () => {
    const text = input.trim();
    if (!text || chatBusy) return;
    setInput("");
    await sendMessage(text);
  };

  const timeOf = (iso?: string) => {
    if (!iso) return "Sekarang";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Sekarang";
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="chat-layout">
      <div className="chat-main">
        <div className="page-heading chat-heading">
          <div>
            <div className="eyebrow">FINANCIAL ASSISTANT</div>
            <h1>AI Assistant</h1>
            <p>Catat dan pahami keuanganmu lewat percakapan.</p>
          </div>
          <button type="button" className="btn btn-outline" onClick={startNewChat}>
            + Chat baru
          </button>
        </div>

        <div className="chat-window" ref={scrollRef}>
          <div className="chat-date">
            {formatDate(todayISO()).toUpperCase()} · GEMINI
          </div>

          {visible.map((message) => (
            <div key={message.id} className={`message-row ${message.role}`}>
              <div className={`chat-avatar ${message.role}`}>
                {message.role === "assistant" ? (
                  <Bot size={18} />
                ) : (
                  initials(profile.full_name)
                )}
              </div>
              <div className="message-content">
                <div className="message-author">
                  {message.role === "assistant" ? "Fintrack AI" : "Kamu"}{" "}
                  <span>
                    {message.role === "assistant" ? "Asisten" : timeOf(message.created_at)}
                  </span>
                </div>
                <div className="message-bubble">{message.content}</div>

                {message.drafts && message.drafts.length > 0 && (
                  <div className="draft-card">
                    <div className="draft-title">
                      <Sparkles size={15} /> Draft transaksi terdeteksi
                      <span>{message.saved ? "TERSIMPAN" : "PERIKSA"}</span>
                    </div>
                    {message.drafts.map((draft, index) => (
                      <div className="draft-line" key={`${draft.title}-${index}`}>
                        <div>
                          <b>{draft.title}</b>
                          <small>
                            {draft.category} · {draft.date} · {draft.wallet}
                          </small>
                        </div>
                        <strong
                          className={
                            draft.type === "income" ? "amount-income" : "amount-expense"
                          }
                        >
                          {draft.type === "income" ? "+" : "−"}
                          {money(draft.amount)}
                        </strong>
                      </div>
                    ))}
                    <div className="draft-total">
                      <span>Total bersih</span>
                      <b>
                        {money(
                          message.drafts.reduce(
                            (sum, draft) =>
                              sum + (draft.type === "income" ? draft.amount : -draft.amount),
                            0,
                          ),
                        )}
                      </b>
                    </div>
                    {message.saved ? (
                      <div className="draft-saved">
                        <Check size={14} /> Sudah tersimpan di database
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary full"
                          onClick={() => confirmDrafts(message.id)}
                        >
                          <Check size={15} /> Konfirmasi dan simpan
                        </button>
                        <small className="draft-note">
                          Draft belum mengubah saldo sampai kamu konfirmasi.
                        </small>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {chatBusy && (
            <div className="message-row assistant">
              <div className="chat-avatar assistant">
                <Bot size={18} />
              </div>
              <div className="message-content">
                <div className="message-author">
                  Fintrack AI <span>sedang menulis</span>
                </div>
                <div className="message-bubble typing-bubble">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
          )}

          <div className="suggestions">
            <span>Coba tanyakan:</span>
            {[
              "Berapa saldo saya?",
              "Analisis pengeluaran bulan ini",
              "Catat makan 25 ribu",
            ].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setInput(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <div className="chat-composer">
          <div className="composer-tools">
            <button
              type="button"
              className="icon-btn"
              title="Unggah nota"
              onClick={() => onNavigate("Bukti Nota")}
            >
              <Paperclip size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Foto nota"
              onClick={() => onNavigate("Bukti Nota")}
            >
              <Camera size={18} />
            </button>
            <button
              type="button"
              className={`icon-btn mic-btn ${isListening ? "listening" : ""}`}
              title={isListening ? "Berhenti merekam" : "Input suara"}
              onClick={toggleListening}
              disabled={chatBusy}
            >
              <Mic size={18} />
              {isListening && <span className="mic-pulse" />}
            </button>
          </div>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            placeholder="Ceritakan transaksi atau tanyakan kondisi keuanganmu..."
            disabled={chatBusy}
          />
          <button
            type="button"
            className="send-btn"
            onClick={() => void send()}
            disabled={chatBusy || !input.trim()}
            aria-label="Kirim pesan"
          >
            <Send size={17} />
          </button>
        </div>
        <div className="composer-foot">
          Fintrack AI dapat membuat kesalahan. Periksa kembali setiap transaksi sebelum
          menyimpan.
        </div>
      </div>

      <aside className="chat-aside">
        <div className="assistant-profile">
          <div className="assistant-orb">
            <Bot size={26} />
            <i />
          </div>
          <h3>Fintrack AI</h3>
          <p>Asisten keuangan personal</p>
          <span className="online-label">
            <i /> Gemini terhubung
          </span>
        </div>
        <div className="aside-divider" />
        <h4>Kemampuan AI</h4>
        {[
          {
            icon: MessageCircle,
            title: "Input lewat chat",
            desc: "Catat transaksi dengan bahasa natural.",
          },
          {
            icon: ReceiptText,
            title: "Baca foto nota",
            desc: "Ekstrak merchant, tanggal, dan total belanja.",
          },
          {
            icon: ChartNoAxesCombined,
            title: "Analisis keuangan",
            desc: "Tanya tren dan kebiasaan belanja.",
          },
          {
            icon: Sparkles,
            title: "Kategorisasi otomatis",
            desc: "Kategori dipilih dari daftar milikmu.",
          },
        ].map((item) => (
          <div className="capability" key={item.title}>
            <item.icon size={17} />
            <div>
              <b>{item.title}</b>
              <small>{item.desc}</small>
            </div>
          </div>
        ))}
        <div className="aside-tip">
          <Sparkles size={16} />
          <div>
            <b>Tips</b>
            <p>
              Tulis beberapa transaksi sekaligus. Gemini akan memisahkannya menjadi
              draft terstruktur untuk kamu konfirmasi.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
