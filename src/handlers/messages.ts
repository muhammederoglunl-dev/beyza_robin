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

const LANG_LABEL: Record<string, string> = { tr: "Türkçe", nl: "Hollandaca" };
const FLAG: Record<string, string> = { tr: "🇹🇷", nl: "🇳🇱" };

export function registerMessageHandlers(bot: Bot) {
  // ── Dil seçim inline callback ────────────────────────────────────────────
  bot.callbackQuery(/^lang:(tr|nl):(tr|nl)$/, async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    const [, src, tgt] = ctx.match as RegExpMatchArray;

    user.sourceLang = src as "tr" | "nl";
    user.targetLang = tgt as "tr" | "nl";

    await ctx.answerCallbackQuery({ text: "Dil tercihi kaydedildi ✅" });
    await ctx.editMessageText(
      `Kaydedildi: ${FLAG[src]} ${LANG_LABEL[src]} → ${FLAG[tgt]} ${LANG_LABEL[tgt]}\n\nŞimdi kod oluşturabilir veya kodla eşleşebilirsin.`
    );
  });

  // ── "Dil seç" menü butonu ────────────────────────────────────────────────
  bot.hears("🌐 Dil seç", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    await ctx.reply("Hangi dilden hangi dile yazacaksın?", {
      reply_markup: langKeyboard(),
    });
  });

  // ── "Kod oluştur" menü butonu ────────────────────────────────────────────
  bot.hears("🔑 Kod oluştur", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);

    // Önceki kodu temizle
    if (user.myPairCode) pairCodes.delete(user.myPairCode);

    const code = generatePairCode();
    user.myPairCode = code;
    pairCodes.set(code, user.userId);

    await ctx.reply(
      [
        `🔑 Eşleşme kodun: <code>${code}</code>`,
        "",
        "Bu kodu karşı tarafa gönder.",
        "Karşı taraf 🤝 Kodla eşleş butonuna basıp bu kodu girsin.",
      ].join("\n"),
      { parse_mode: "HTML", reply_markup: mainKeyboard() }
    );
  });

  // ── "Kodla eşleş" menü butonu ───────────────────────────────────────────
  bot.hears("🤝 Kodla eşleş", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    waitingForCode.add(user.userId);
    await ctx.reply("4 haneli eşleşme kodunu gönder:", {
      reply_markup: { remove_keyboard: true },
    });
  });

  // ── "Numara paylaş" menü butonu ─────────────────────────────────────────
  bot.hears("📞 Numara paylaş", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    await ctx.reply("Telefon numaranı paylaşmak istersen:", {
      reply_markup: contactKeyboard(),
    });
  });

  // ── "Durum" menü butonu ──────────────────────────────────────────────────
  bot.hears("📊 Durum", async (ctx) => {
    // /status komutunu yeniden kullanmak yerine context üzerinden doğrudan çağırıyoruz
    await ctx.reply("/status", { reply_markup: mainKeyboard() });
  });

  // ── Telefon numarası paylaşımı ───────────────────────────────────────────
  bot.on("message:contact", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    user.phoneNumber = ctx.message.contact.phone_number;
    await ctx.reply("📞 Telefon numarası kaydedildi.", { reply_markup: mainKeyboard() });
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
        await ctx.reply("❌ Bu kod bulunamadı. Kodu doğru girdiğinden emin ol.", {
          reply_markup: mainKeyboard(),
        });
        return;
      }

      if (ownerId === user.userId) {
        await ctx.reply("❌ Kendi kodunla eşleşemezsin.", {
          reply_markup: mainKeyboard(),
        });
        return;
      }

      const owner = users.get(ownerId);
      if (!owner) {
        await ctx.reply(
          "❌ Kod sahibi bulunamadı. Karşı tarafın önce botu başlatmış olması gerekiyor.",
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

      const userName = user.firstName ?? user.username ?? String(user.userId);
      const ownerName = owner.firstName ?? owner.username ?? String(owner.userId);

      await ctx.reply(
        `✅ Eşleşme tamamlandı! ${ownerName} ile bağlantı kuruldu.\n\nArtık mesaj yazabilirsin — bot otomatik çevirecek.`,
        { reply_markup: mainKeyboard() }
      );

      await bot.api.sendMessage(
        owner.userId,
        `✅ ${userName} seninle eşleşti!\n\nArtık mesaj yazabilirsin — bot otomatik çevirecek.`
      );
      return;
    }

    // ── Normal mesaj: çevir ve ilet ─────────────────────────────────────
    if (!user.partnerUserId) {
      await ctx.reply(
        "⚠️ Henüz kimseyle eşleşmedin.\n\n🔑 Kod oluştur → kodu karşı tarafa gönder → karşı taraf 🤝 Kodla eşleş desin.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    if (!user.sourceLang || !user.targetLang) {
      await ctx.reply(
        "⚠️ Dil seçmedin. 🌐 Dil seç butonuna bas ve dilini belirle.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    const partner = users.get(user.partnerUserId);
    if (!partner) {
      await ctx.reply(
        "⚠️ Eşleştiğin kişi bulunamadı. /reset ile sıfırlayıp tekrar eşleşebilirsin.",
        { reply_markup: mainKeyboard() }
      );
      return;
    }

    try {
      const translated = await translateText(text, user.sourceLang, user.targetLang);

      const senderName = user.firstName ?? user.username ?? String(user.userId);

      // Karşı tarafa çevirilen mesajı gönder
      await bot.api.sendMessage(
        partner.userId,
        [
          `💬 <b>${senderName}</b>`,
          "",
          translated,
          "",
          `<i>Orijinal (${FLAG[user.sourceLang]} ${LANG_LABEL[user.sourceLang]}): ${text}</i>`,
        ].join("\n"),
        { parse_mode: "HTML" }
      );

      // Gönderene onay
      await ctx.reply("✅ Gönderildi.", { reply_markup: mainKeyboard() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await ctx.reply(`❌ Çeviri hatası: ${msg}`, { reply_markup: mainKeyboard() });
    }
  });
}
