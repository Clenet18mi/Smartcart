export type GeminiRecipeExtraction = {
  name: string;
  category?: string | null;
  instructions?: string | null;
  ingredients: Array<{ name: string; quantity?: string; unit?: string }>;
};

type GeminiCandidate = {
  content?: { parts?: Array<{ text?: string }> };
};

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

async function callGemini(apiKey: string, prompt: string) {
  const response = await fetch(`${GEMINI_BASE}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  if (!response.ok) {
    throw new Error(`Gemini request failed: ${response.status}`);
  }
  const json = (await response.json()) as { candidates?: GeminiCandidate[] };
  const text = json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n") ?? "";
  return text.trim();
}

function extractJson(text: string) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("No JSON found in Gemini response");
  }
  return JSON.parse(match[0]);
}

export async function validateGeminiKey(apiKey: string) {
  try {
    await callGemini(apiKey, "Reply with a single word OK.");
    return true;
  } catch {
    return false;
  }
}

export async function categorizeItem(apiKey: string, itemName: string) {
  const result = await callGemini(apiKey, `Classify the grocery item into a short grocery category. Return only one JSON object like {"category":"Fruits"}. Item: ${itemName}`);
  const parsed = extractJson(result) as { category?: string };
  return parsed.category?.trim() || "Autre";
}

export async function fetchUrlText(url: string) {
  const proxy = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
  const response = await fetch(proxy);
  if (!response.ok) {
    throw new Error(`Unable to fetch URL: ${response.status}`);
  }
  return response.text();
}

export async function extractRecipeFromUrl(apiKey: string, url: string) {
  const html = await fetchUrlText(url);
  const prompt = [
    "Extract recipe data from the following HTML.",
    "Return strict JSON only in this shape:",
    '{"name":"","category":"","instructions":"","ingredients":[{"name":"","quantity":"","unit":""}] }',
    "HTML:",
    html.slice(0, 28000),
  ].join("\n");
  const text = await callGemini(apiKey, prompt);
  return extractJson(text) as GeminiRecipeExtraction;
}
