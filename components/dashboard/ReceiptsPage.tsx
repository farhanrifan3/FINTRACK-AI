"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  FileImage,
  Filter,
  Loader2,
  ReceiptText,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useDashboard } from "./context";
import { EmptyState, money } from "./common";
import { formatDate } from "@/lib/format";
import type { OcrReview } from "./context";

const statusLabel = (status: string) => {
  if (status === "recorded") return "Tercatat";
  if (status === "processed") return "Siap dicatat";
  if (status === "failed") return "Gagal";
  return status;
};

export default function ReceiptsPage() {
  const {
    receipts,
    categories,
    wallets,
    busy,
    notify,
    processReceipt,
    addTransaction,
  } = useDashboard();

  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ status: string; value: number } | null>(null);
  const [review, setReview] = useState<OcrReview | null>(null);
  const [saveWallet, setSaveWallet] = useState(wallets[0]?.name ?? "Tunai");
  const [saving, setSaving] = useState(false);
  const processing = busy?.key === "receipt";

  useEffect(() => {
    if (review) {
      setSaveWallet(wallets[0]?.name ?? "Tunai");
    }
  }, [review, wallets]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const choose = (selected?: File) => {
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      notify("error", "Format nota harus berupa gambar PNG, JPG, atau WEBP.");
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      notify("error", "Ukuran gambar maksimal 10 MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setProgress(null);
  };

  const clearFile = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const run = async () => {
    if (!file || processing) return;
    setProgress({ status: "Menyiapkan OCR...", value: 0 });
    const result = await processReceipt(file, (status, value) => {
      setProgress({ status, value: Math.round(Math.min(1, Math.max(0, value)) * 100) });
    });
    if (result) {
      if (result.previewUrl) URL.revokeObjectURL(result.previewUrl);
      setReview(result);
      setProgress({ status: "Selesai", value: 100 });
    }
  };

  const closeReview = () => {
    setReview(null);
    setProgress(null);
  };

  const save = async () => {
    if (!review) return;
    if (review.total <= 0) {
      notify("error", "Total nota belum valid. Periksa dan isi nominal terlebih dahulu.");
      return;
    }
    setSaving(true);
    const saved = await addTransaction(
      {
        title: review.merchant || "Nota belanja",
        category: review.category,
        type: "expense",
        amount: review.total,
        date: review.date,
        wallet: saveWallet,
        method: "Tunai",
      },
      "Nota",
      review.receiptId,
    );
    setSaving(false);
    if (saved) {
      closeReview();
      clearFile();
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOKUMEN TRANSAKSI</div>
          <h1>Bukti Nota</h1>
          <p>Foto nota dibaca OCR di browser, lalu dirapikan Gemini di server.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
        >
          <Upload size={16} /> Unggah nota
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => choose(event.target.files?.[0])}
        />
      </div>

      <div className="receipt-grid">
        <div className="panel upload-panel">
          <div
            className={`upload-drop ${dragging ? "dragging" : ""}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              choose(event.dataTransfer.files?.[0]);
            }}
          >
            <div className="upload-icon">
              <FileImage size={27} />
            </div>
            <h3>{file ? "Ganti foto nota" : "Unggah foto nota"}</h3>
            <p>Seret file ke sini atau klik untuk memilih gambar.</p>
            <span>PNG, JPG, WEBP · Maks. 10 MB</span>
            <button type="button" className="btn btn-outline">
              <Upload size={15} /> Pilih gambar
            </button>
          </div>

          {file && (
            <div className="receipt-preview">
              {preview ? <img src={preview} alt="Preview nota" /> : null}
              <div>
                <b>{file.name}</b>
                <small>{(file.size / 1024).toFixed(0)} KB · siap diproses</small>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={(event) => {
                  event.stopPropagation();
                  clearFile();
                }}
                disabled={processing}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}

          {file && (
            <div className="receipt-actions">
              <button
                type="button"
                className="btn btn-primary full"
                onClick={() => void run()}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Memproses...
                  </>
                ) : (
                  <>
                    <ScanLine size={15} /> Proses OCR + Gemini
                  </>
                )}
              </button>
              {progress && (
                <div className="receipt-progress">
                  <div className="receipt-progress-head">
                    <span>{progress.status}</span>
                    <b>{progress.value}%</b>
                  </div>
                  <div className="progress-bar">
                    <div style={{ width: `${progress.value}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="panel receipt-how">
          <h2>Bagaimana cara kerjanya?</h2>
          {[
            "Unggah foto nota belanja atau bukti pembayaran.",
            "Tesseract.js membaca teks langsung di browser.",
            "Gemini menyusun merchant, tanggal, total, dan kategori.",
            "Periksa hasil, lalu konfirmasi agar masuk ke laporan.",
          ].map((step, index) => (
            <div className="how-step" key={step}>
              <span>{index + 1}</span>
              <p>{step}</p>
            </div>
          ))}
          <div className="notice">
            <Sparkles size={16} />
            <p>
              Foto disimpan di bucket privat <b>receipts</b>. API key Gemini tidak
              pernah dikirim ke browser.
            </p>
          </div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Riwayat nota</h2>
            <p>{receipts.length} dokumen bukti transaksi</p>
          </div>
          <span className="status-pill success">
            <Filter size={11} /> {receipts.filter((item) => item.status === "recorded").length}{" "}
            tercatat
          </span>
        </div>

        {receipts.length === 0 ? (
          <EmptyState
            title="Belum ada nota"
            description="Unggah foto nota pertama. Hasil OCR akan tersimpan di riwayat ini."
          />
        ) : (
          receipts.map((receipt) => (
            <div className="receipt-history" key={receipt.id}>
              <div className="receipt-file-icon">
                <ReceiptText size={20} />
              </div>
              <div>
                <b>{receipt.merchant || receipt.file_name}</b>
                <small>
                  {formatDate(receipt.occurred_at || receipt.created_at)} ·{" "}
                  {receipt.file_name}
                </small>
              </div>
              <span
                className={`status-pill ${
                  receipt.status === "recorded" ? "success" : "warning"
                }`}
              >
                {statusLabel(receipt.status)}
              </span>
              <b>{receipt.total === null ? "—" : money(receipt.total)}</b>
            </div>
          ))
        )}
      </section>

      {review && (
        <div className="modal-backdrop">
          <div className="modal receipt-modal">
            <div className="modal-head">
              <div>
                <h2>Periksa hasil OCR</h2>
                <p>Koreksi bila ada data yang kurang tepat sebelum disimpan.</p>
              </div>
              <button type="button" className="icon-btn" onClick={closeReview}>
                <X size={19} />
              </button>
            </div>

            <div className="ocr-summary">
              {preview ? <img src={preview} alt="Nota" /> : null}
              <div>
                <span className={`status-pill ${review.confidence >= 0.7 ? "success" : "warning"}`}>
                  Keyakinan {Math.round(review.confidence * 100)}%
                </span>
                <b>{review.items.length} item terdeteksi</b>
                <small>{review.fileName}</small>
              </div>
            </div>

            <label>
              Merchant
              <input
                value={review.merchant}
                onChange={(event) =>
                  setReview((current) =>
                    current ? { ...current, merchant: event.target.value } : current,
                  )
                }
              />
            </label>
            <div className="form-grid">
              <label>
                Total (Rp)
                <input
                  type="number"
                  min="0"
                  value={review.total}
                  onChange={(event) =>
                    setReview((current) =>
                      current
                        ? { ...current, total: Number(event.target.value) || 0 }
                        : current,
                    )
                  }
                />
              </label>
              <label>
                Tanggal
                <input
                  type="date"
                  value={review.date}
                  onChange={(event) =>
                    setReview((current) =>
                      current ? { ...current, date: event.target.value } : current,
                    )
                  }
                />
              </label>
            </div>
            <div className="form-grid">
              <label>
                Kategori
                <select
                  value={review.category}
                  onChange={(event) =>
                    setReview((current) =>
                      current ? { ...current, category: event.target.value } : current,
                    )
                  }
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Dompet
                <select
                  value={saveWallet}
                  onChange={(event) => setSaveWallet(event.target.value)}
                >
                  {wallets.map((wallet) => (
                    <option key={wallet.id} value={wallet.name}>
                      {wallet.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {review.items.length > 0 && (
              <div className="ocr-items">
                <p>Item terdeteksi</p>
                {review.items.map((item, index) => (
                  <div key={`${item.name}-${index}`}>
                    <span>
                      {item.qty}× {item.name}
                    </span>
                    <b>{money(item.price)}</b>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={closeReview}>
                Nanti saja
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void save()}
                disabled={saving}
              >
                <Check size={15} /> Simpan sebagai transaksi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
