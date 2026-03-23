import { config } from "../config.js";
import type { Lang } from "../types.js";

type DeepLResponse = {
  translations?: Array<{ text: string }>;
};

export async function translateText(
  text: string,
  sourceLang: Lang,
  targetLang: Lang
): Promise<string> {
  if (!config.deeplApiKey) {
    // DeepL key yoksa mock dönüyor; geliştirme sırasında kullanışlı
    return `[${sourceLang.toUpperCase()}→${targetLang.toUpperCase()}] ${text}`;
  }

  const body = new URLSearchParams();
  body.append("text", text);
  body.append("source_lang", sourceLang.toUpperCase());
  body.append("target_lang", targetLang.toUpperCase());

  const res = await fetch("https://api-free.deepl.com/v2/translate", {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${config.deeplApiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`DeepL hatası: ${res.status} — ${errText}`);
  }

  const data = (await res.json()) as DeepLResponse;
  const translated = data.translations?.[0]?.text;

  if (!translated) throw new Error("DeepL boş cevap döndürdü.");

  return translated;
}
