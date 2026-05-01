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
  const result = await callGemini(
    apiKey,
    `Classify the grocery item into a short grocery category. Return only one JSON object like {"category":"Fruits"}. Item: ${itemName}`,
  );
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

/**
 * Feature 5 — Assistant culinaire
 * Propose des recettes à partir d'une liste d'ingrédients saisie librement.
 */
export async function askCulinaryAssistant(apiKey: string, ingredients: string): Promise<string> {
  const prompt = [
    "Tu es un assistant culinaire francophone expert.",
    "L'utilisateur a ces ingrédients disponibles :",
    ingredients,
    "",
    "Propose 3 idées de recettes simples qu'il peut préparer avec tout ou partie de ces ingrédients.",
    "Pour chaque recette : nom, liste d'ingrédients nécessaires (indiquer entre parenthèses ceux qui manquent), et étapes résumées en 2-3 phrases.",
    "Réponds directement en français, de façon structurée et concise. N'ajoute aucun commentaire introductif.",
  ].join("\n");
  return callGemini(apiKey, prompt);
}

/**
 * Feature 8 — Suggestions saisonnières
 * Retourne les fruits, légumes et produits de saison pour un mois donné.
 */
export async function askSeasonalSuggestions(apiKey: string, month: string): Promise<string> {
  const prompt = [
    `Tu es un expert en alimentation saisonnière en France.`,
    `Nous sommes en ${month}.`,
    `Liste les fruits, légumes, poissons et autres produits de saison disponibles en France ce mois-ci.`,
    `Pour chaque catégorie, donne 4-6 exemples concrets avec une courte idée d'utilisation culinaire.`,
    `Réponds en français, de façon structurée (par catégorie). Sois concis et pratique.`,
  ].join("\n");
  return callGemini(apiKey, prompt);
}
