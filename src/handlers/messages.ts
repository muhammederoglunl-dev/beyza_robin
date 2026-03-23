import type { Bot } from "grammy";
import {
  getOrCreateUser,
  generatePairCode,
  pairCodes,
  users,
  waitingForCode,
} from "../storage/store.js";
import {
  contactKeyboard,
  langKeyboard,
  mainKeyboard,
  MENU_TEXTS,
} from "../keyboards.js";
import { translateText } from "../services/translate.js";

const LANG_LABEL: Record<string, string> = { tr: "Turkish", nl: "Dutch" };
const FLAG: Record<string, string> = { tr: "🇹🇷", nl: "🇳🇱" };

export function registerMessageHandlers(bot: Bot) {
  // ── Dil seçim inline callback ────────────────────────────────────────────
  bot.callbackQuery(/^lang:(tr|nl):(tr|nl)$/, async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    const [, src, tgt] = ctx.match as RegExpMatchArray;

    user.sourceLang = src as "tr" | "nl";
    user.targetLang = tgt as "tr" | "nl";

    await ctx.answerCallbackQuery({ text: "Language saved ✅" });
    await ctx.editMessageText(
      `Saved: ${FLAG[src]} ${LANG_LABEL[src]} → ${FLAG[tgt]} ${LANG_LABEL[tgt]}\n\nNow generate a code or enter a partner's code.`
    );
  });

  // ── "Dil seç" menü butonu ────────────────────────────────────────────────
  bot.hears("🌐 Language", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    await ctx.reply("Which language do you write in?", {
      reply_markup: langKeyboard(),
    });
  });

  // ── "Kod oluştur" menü butonu ────────────────────────────────────────────
  bot.hears("🔑 Get code", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);

    if (user.myPairCode) pairCodes.delete(user.myPairCode);

    const code = generatePairCode();
    user.myPairCode = code;
    pairCodes.set(code, user.userId);

    await ctx.reply(
      [
        `🔑 Your pairing code: <code>${code}</code>`,
        "",
        "Send this code to the other person.",
        "They tap 🤝 Enter code and type it in.",
      ].join("\n"),
      { parse_mode: "HTML", reply_markup: mainKeyboard() }
    );
  });

  // ── "Kodla eşleş" menü butonu ───────────────────────────────────────────
  bot.hears("🤝 Enter code", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    waitingForCode.add(user.userId);
    await ctx.reply("Send the 4-digit pairing code:", {
      reply_markup: { remove_keyboard: true },
    });
  });

  // ── "Numara paylaş" menü butonu ─────────────────────────────────────────
  bot.hears("📞 Share number", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    await ctx.reply("Share your phone number if you'd like:", {
      reply_markup: contactKeyboard(),
    });
  });

  // ── "Durum" menü butonu ──────────────────────────────────────────────────
  bot.hears("📊 Status", async (ctx) => {
    await ctx.reply("/status", { reply_markup: mainKeyboard() });
  });

  // ── Telefon numarası paylaşımı ───────────────────────────────────────────
  bot.on("message:contact", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    user.phoneNumber = ctx.message.contact.phone_number;
    await ctx.reply("📞 Phone number saved.", { reply_markup: mainKeyboard() });
  });

  // ── Metin mesajları ──────────────────────────────────────────────────────
  bot.on("message:text", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    const text = ctx.message.text.trim();

    // Menü metinleri ve komutlar bu handler'da işlenmez
    if (MENU_TEXTS.has(text) || text.startsWith("/")) return;

    // ── Eşleşme kodu bekleniyor mu? ─────────────────────────────────────
    if (waitingForCode.has(user.userId)) {
      waitingForCode.delete(user.userId);

      const ownerId = pairCodes.get(text);

      if (!ownerId) {
        await ctx.reply("❌ Code not found. Make sure you entered it correctly.", {
          reply_markup: mainKeyboard(),
        });
        return;
      }

      if (ownerId === user.userId) {
        await ctx.reply("❌ You can't pair with your own code.", {
          reply_markup: mainKeyboard(),
        });
        return;
      }

      const owner = users.get(ownerId);
      if (!owner) {
        await ctx.reply(
          "❌ Code owner not found. The other person needs to start the bot first.",
          { reply_markup: mainKeyboard() }
        );
        return;
      }

      // Eski eşleşmeleri çöz
      if (user.partnerUserId) {
        const oldPartner = users.get(user.partnerUserId);
        if (oldPartner) oldPartner.partnerUserId = undefined;
      }
      if (owner.partnerUserId) {
        const oldOwnerPartner = users.get(owner.partnerUserId);
        if (oldOwnerPartner) oldOwnerPartner.partnerUserId = undefined;
      }

      user.partnerUserId = owner.userId;
      owner.partnerUserId = user.userId;

      // Kullanılan kodu sil
      pairCodes.delete(text);
      owner.myPairCode = undefined;

      await ctx.reply(
        "✅ Paired! You're now connected.\n\nJust write a message — the bot will translate and forward it automatically.",
        { reply_markup: mainKeyboard() }
      );

      await bot.api.sendMessage(
        owner.userId,
        "✅ Someone paired with you!\n\nJust write a message — the bot will translate and forward it automatically."
      );
      return;
    }

    // ── Normal mesaj: çevir ve ilet ─────────────────────────────────────
    if (!user.partnerUserId) {
      await ctx.reply(
        "⚠️ You're not paired yet.\n\n🔑 Get code → send it to the other person → they tap 🤝 Enter code.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    if (!user.sourceLang || !user.targetLang) {
      await ctx.reply(
        "⚠️ No language selected. Tap 🌐 Language and choose your language.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    const partner = users.get(user.partnerUserId);
    if (!partner) {
      await ctx.reply(
        "⚠️ Your partner was not found. Use /reset and pair again.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    try {
      const translated = await translateText(text, user.sourceLang, user.targetLang);

      await bot.api.sendMessage(
        partner.userId,
        [
          translated,
          "",
          `<i>${FLAG[user.sourceLang]} ${text}</i>`,
        ].join("\n"),
        { parse_mode: "HTML" }
      );

      await ctx.reply("✅ Sent.", { reply_markup: mainKeyboard() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await ctx.reply(`❌ Translation error: ${msg}`, { reply_markup: mainKeyboard() });
    }
  });
}
