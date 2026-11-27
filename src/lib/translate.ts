type Translator = { translate(text: string): Promise<string> };
type TranslatorApi = { create(opts: { sourceLanguage: string; targetLanguage: string }): Promise<Translator> };

// Chrome/Edge 138+ built-in on-device Translator API. TypeScript has no types for it yet.
export const translatorApi = () => (globalThis as { Translator?: TranslatorApi }).Translator;

let svToEn: Promise<Translator> | null = null;

// Call it first inside a click: Chrome needs a user gesture to download the language pack.
export function getSvToEn(): Promise<Translator> {
  const api = translatorApi();
  if (!api) return Promise.reject(new Error("Translator API not supported"));
  if (!svToEn) {
    svToEn = api.create({ sourceLanguage: "sv", targetLanguage: "en" });
    svToEn.catch(() => (svToEn = null)); // let the next click try again
  }
  return svToEn;
}

const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"' })[e] ?? "'");
const encode = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Translates the text of sanitized HTML and leaves every tag as it is.
 * Safe only for sanitize-html output: it escapes < and > everywhere except in real tags.
 * Translated text is escaped again, so a translator result can never become HTML.
 */
export async function translateHtml(html: string, translate: (text: string) => Promise<string>): Promise<string> {
  const parts = html.split(/(<[^>]*>)/);
  const out = await Promise.all(
    parts.map(async (part) => {
      if (part.startsWith("<") || !part.trim()) return part;
      const [, lead, text, trail] = part.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      return lead + encode(await translate(decode(text!))) + trail;
    }),
  );
  return out.join("");
}

/** Translates only the texts not already in `done`. Returns the new entries. */
export async function translateMissing(
  texts: string[],
  done: Record<string, string>,
  translate: (text: string) => Promise<string>,
): Promise<Record<string, string>> {
  const missing = [...new Set(texts)].filter((t) => !(t in done));
  const out = await Promise.all(missing.map(translate));
  return Object.fromEntries(missing.map((t, i) => [t, out[i] ?? t]));
}
