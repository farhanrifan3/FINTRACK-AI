import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { geminiJson, receiptSchema } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const text = String(body.text ?? "").trim();
    if (text.length < 5) {
      return NextResponse.json(
        { error: "Teks OCR terlalu pendek. Coba foto ulang dengan pencahayaan lebih baik." },
        { status: 400 },
      );
    }

    const { data: categories } = await supabase
      .from("categories")
      .select("name")
      .order("name");
    const categoryNames = (categories ?? []).map((c) => c.name);
    const today = new Date().toISOString().slice(0, 10);

    const prompt = `Kamu adalah mesin ekstraksi data struk belanja Indonesia. Baca teks OCR berikut dan kembalikan data terstruktur.

TANGGAL HARI INI: ${today}

TEKS OCR:
"""
${text.slice(0, 6000)}
"""

ATURAN:
1. merchant = nama toko/restoran, tanpa alamat.
2. date = tanggal transaksi format YYYY-MM-DD; jika tidak ada gunakan ${today}.
3. total = total akhir yang dibayar (angka, tanpa titik/koma pemisah ribuan).
4. items = daftar barang yang benar-benar ada di struk; qty dan price (harga total baris). Jika tidak jelas, gunakan qty 1.
5. category wajib salah satu dari: ${categoryNames.join(", ") || "Lainnya"}. Pilih yang paling relevan (makanan/minuman → Makanan, bensin/parkir → Transportasi, belanja → Belanja, tagihan → Tagihan, obat → Kesehatan, hiburan → Hiburan).
6. confidence = 0 sampai 1, seberapa yakin kamu terhadap total.
7. Jangan mengarang item yang tidak ada di teks.`;

    const parsed = await geminiJson<{
      merchant: string;
      date: string;
      total: number;
      category: string;
      items: { name: string; qty: number; price: number }[];
      confidence: number;
    }>(prompt, receiptSchema as never, 0.2);

    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : today;
    const total = Math.round(Number(parsed.total) || 0);

    return NextResponse.json({
      merchant: String(parsed.merchant || "Nota belanja").slice(0, 120),
      date: isoDate,
      total,
      category: categoryNames.includes(parsed.category) ? parsed.category : "Lainnya",
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      items: (parsed.items ?? []).slice(0, 40).map((item) => ({
        name: String(item.name || "Item").slice(0, 120),
        qty: Number(item.qty) || 1,
        price: Math.round(Number(item.price) || 0),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan.";
    console.error("[/api/ocr/parse]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
