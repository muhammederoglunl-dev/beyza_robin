import "dotenv/config";

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Eksik ortam değişkeni: ${key}`);
  return value;
}

export const config = {
  botToken: requireEnv("BOT_TOKEN"),
  deeplApiKey: process.env.DEEPL_API_KEY ?? "",
} as const;
