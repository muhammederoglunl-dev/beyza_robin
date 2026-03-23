import type { Bot } from "grammy";
import { getOrCreateUser, resetUser, users } from "../storage/store.js";
import { mainKeyboard } from "../keyboards.js";

const LANG_LABEL: Record<string, string> = { tr: "Türkçe", nl: "Hollandaca" };

export function registerCommands(bot: Bot) {
  bot.command("start", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);

    await ctx.reply(
      [
        "👋 Merhaba! Bu bot Türkçe ↔ Hollandaca çeviri köprüsüdür.",
        "",
        "Nasıl çalışır?",
        "1. 🌐 Dil seç — hangi dilde yazacağını söyle",
        "2. 🔑 Kod oluştur — bir eşleşme kodu al",
        "3. Kodu karşı tarafa gönder",
        "4. Karşı taraf 🤝 Kodla eşleş deyip kodu girsin",
        "5. Artık birbirinize mesaj atabilirsiniz — bot otomatik çevirir!",
        "",
        "⚠️ İki tarafın da önce bu botu başlatmış olması gerekiyor.",
      ].join("\n"),
      { reply_markup: mainKeyboard() }
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "📋 Komutlar:",
        "/start — botu başlat",
        "/status — mevcut durumunu gör",
        "/reset — eşleşmeyi ve dil tercihini sıfırla",
        "/help — bu mesajı tekrar gör",
        "",
        "💬 Eşleştikten sonra ne yazarsan yaz, bot çevirip karşı tarafa gönderir.",
      ].join("\n")
    );
  });

  bot.command("status", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);

    const partner = user.partnerUserId ? users.get(user.partnerUserId) : undefined;
    const partnerName = partner
      ? (partner.firstName ?? partner.username ?? String(partner.userId))
      : "—";

    const lines = [
      "📊 Durumun:",
      `👤 Adın: ${user.firstName ?? user.username ?? "bilinmiyor"}`,
      `🌐 Yazma dilin: ${user.sourceLang ? LANG_LABEL[user.sourceLang] : "seçilmedi"}`,
      `🎯 Hedef dil: ${user.targetLang ? LANG_LABEL[user.targetLang] : "seçilmedi"}`,
      `🤝 Eşleşilen kişi: ${partnerName}`,
      `🔑 Kodun: ${user.myPairCode ?? "oluşturulmadı"}`,
      `📞 Numara: ${user.phoneNumber ?? "paylaşılmadı"}`,
    ];

    await ctx.reply(lines.join("\n"), { reply_markup: mainKeyboard() });
  });

  bot.command("reset", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    resetUser(user);
    await ctx.reply("🔄 Sıfırlandı. Yeniden başlayabilirsin.", {
      reply_markup: mainKeyboard(),
    });
  });
}
