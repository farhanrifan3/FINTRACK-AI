type GeminiSchema = Record<string, unknown>;

/** Model yang cepat & stabil dipakai lebih dulu, lalu fallback otomatis jika gagal. */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
const REQUEST_TIMEOUT_MS = 7_000;

const modelCandidates = () => {
  const configured = process.env.GEMINI_MODEL?.trim();
  return [...new Set([configured || DEFAULT_MODEL, ...FALLBACK_MODELS])];
};

const friendlyError = (status: number, detail: string) => {
  if (status === 429) {
    return "Kuota Gemini API sedang penuh. Coba lagi beberapa saat lagi.";
  }
  if (status === 400) {
    return "Permintaan ke Gemini tidak valid. Periksa konfigurasi model dan API key.";
  }
  if (status === 401 || status === 403) {
    return "Kunci API Gemini tidak valid atau tidak memiliki akses.";
  }
  if (status === 404) {
    return "Model Gemini yang dipilih tidak tersedia untuk API key ini.";
  }
  if (status >= 500) {
    return "Layanan Gemini sedang sibuk. Coba lagi sebentar lagi.";
  }
  return `Gemini API error ${status}: ${detail}`;
};

function parseJson<T>(text: string): T {
  const cleaned = text
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Gemini mengembalikan format jawaban yang tidak valid.");
  }
}

async function requestModel<T>(
  key: string,
  model: string,
  prompt: string,
  schema: GeminiSchema,
  temperature: number,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            responseSchema: schema,
          },
        }),
        cache: "no-store",
        signal: controller.signal,
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Permintaan ke Gemini melebihi batas waktu.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(friendlyError(res.status, detail));
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((part: { text?: string }) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error(
      "Gemini tidak mengembalikan jawaban. Coba kirim ulang pesanmu.",
    );
  }

  return parseJson<T>(text);
}

export async function geminiJson<T>(
  prompt: string,
  schema: GeminiSchema,
  temperature = 0.3,
): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY belum diatur di environment.");

  const candidates = modelCandidates();
  let lastError: Error | null = null;

  for (const model of candidates) {
    try {
      return await requestModel<T>(key, model, prompt, schema, temperature);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`[/lib/gemini] model ${model} gagal: ${lastError.message}`);
    }
  }

  throw lastError ?? new Error("Asisten AI sedang tidak tersedia.");
}

export const transactionSchema = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },
    transactions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          category: { type: "STRING" },
          type: { type: "STRING", enum: ["income", "expense"] },
          amount: { type: "NUMBER" },
          date: { type: "STRING" },
          wallet: { type: "STRING" },
          method: { type: "STRING" },
        },
        required: ["title", "category", "type", "amount", "date", "wallet", "method"],
      },
    },
  },
  required: ["reply", "transactions"],
};

export const receiptSchema = {
  type: "OBJECT",
  properties: {
    merchant: { type: "STRING" },
    date: { type: "STRING" },
    total: { type: "NUMBER" },
    category: { type: "STRING" },
    confidence: { type: "NUMBER" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          qty: { type: "NUMBER" },
          price: { type: "NUMBER" },
        },
        required: ["name", "qty", "price"],
      },
    },
  },
  required: ["merchant", "date", "total", "category", "items", "confidence"],
};
