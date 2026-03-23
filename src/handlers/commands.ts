import type { Bot } from "grammy";
import { getOrCreateUser, resetUser, users } from "../storage/store.js";
import { mainKeyboard } from "../keyboards.js";

const LANG_LABEL: Record<string, string> = { tr: "Turkish", nl: "Dutch" };

export function registerCommands(bot: Bot) {
  bot.command("start", async (ctx) => {
    if (!ctx.from) return;
    getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);

    await ctx.reply(
      [
        "👋 Welcome! This bot is a Turkish ↔ Dutch translation bridge.",
        "",
        "How it works:",
        "1. 🌐 Language — choose which language you write in",
        "2. 🔑 Get code — generate a pairing code",
        "3. Send the code to the other person",
        "4. They tap 🤝 Enter code and type it in",
        "5. Done! Every message is automatically translated.",
        "",
        "⚠️ Both people need to start this bot first.",
      ].join("\n"),
      { reply_markup: mainKeyboard() }
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "📋 Commands:",
        "/start — start the bot",
        "/status — view your current status",
        "/reset — clear pairing and language preference",
        "/help — show this message again",
        "",
        "💬 Once paired, just write — the bot translates and forwards automatically.",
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
      "📊 Your status:",
      `👤 Name: ${user.firstName ?? user.username ?? "unknown"}`,
      `🌐 Your language: ${user.sourceLang ? LANG_LABEL[user.sourceLang] : "not set"}`,
      `🎯 Target language: ${user.targetLang ? LANG_LABEL[user.targetLang] : "not set"}`,
      `🤝 Paired with: ${partnerName}`,
      `🔑 Your code: ${user.myPairCode ?? "not generated"}`,
      `📞 Phone: ${user.phoneNumber ?? "not shared"}`,
    ];

    await ctx.reply(lines.join("\n"), { reply_markup: mainKeyboard() });
  });

  bot.command("reset", async (ctx) => {
    if (!ctx.from) return;
    const user = getOrCreateUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    resetUser(user);
    await ctx.reply("🔄 Reset done. You can start fresh.", {
      reply_markup: mainKeyboard(),
    });
  });
}
