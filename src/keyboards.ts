import { InlineKeyboard, Keyboard } from "grammy";

export function mainKeyboard() {
  return new Keyboard()
    .text("🌐 Language").text("🔑 Get code")
    .row()
    .text("🤝 Enter code").text("📞 Share number")
    .row()
    .text("📊 Status")
    .resized();
}

export function langKeyboard() {
  return new InlineKeyboard()
    .text("🇹🇷 I write Turkish → 🇳🇱 translate to Dutch", "lang:tr:nl")
    .row()
    .text("🇳🇱 I write Dutch → 🇹🇷 translate to Turkish", "lang:nl:tr");
}

export function contactKeyboard() {
  return new Keyboard()
    .requestContact("📞 Share my phone number")
    .resized()
    .oneTime();
}

export const MENU_TEXTS = new Set([
  "🌐 Language",
  "🔑 Get code",
  "🤝 Enter code",
  "📞 Share number",
  "📊 Status",
]);
