import { InlineKeyboard, Keyboard } from "grammy";

export function mainKeyboard() {
  return new Keyboard()
    .text("🌐 Dil seç").text("🔑 Kod oluştur")
    .row()
    .text("🤝 Kodla eşleş").text("📞 Numara paylaş")
    .row()
    .text("📊 Durum")
    .resized();
}

export function langKeyboard() {
  return new InlineKeyboard()
    .text("🇹🇷 Türkçe yazıyorum → 🇳🇱 Hollandacaya çevir", "lang:tr:nl")
    .row()
    .text("🇳🇱 Hollandaca yazıyorum → 🇹🇷 Türkçeye çevir", "lang:nl:tr");
}

export function contactKeyboard() {
  return new Keyboard()
    .requestContact("📞 Telefon numaramı paylaş")
    .resized()
    .oneTime();
}

export const MENU_TEXTS = new Set([
  "🌐 Dil seç",
  "🔑 Kod oluştur",
  "🤝 Kodla eşleş",
  "📞 Numara paylaş",
  "📊 Durum",
]);
