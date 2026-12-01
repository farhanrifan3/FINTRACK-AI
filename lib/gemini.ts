type GeminiSchema = Record<string, unknown>;

export async function geminiJson<T>(
  prompt: string,
  schema: GeminiSchema,
  temperature = 0.3,
): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY belum diatur di environment.");

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const res = await fetch(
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
    },
  );

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 400);
    throw new Error(`Gemini API error ${res.status}: ${detail}`);
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((part: { text?: string }) => part.text ?? "")
    .join("")
    .trim();

  return JSON.parse(
    text.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim(),
  ) as T;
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
