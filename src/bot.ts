import { Bot } from "grammy";
import { config } from "./config.js";
import { registerCommands } from "./handlers/commands.js";
import { registerMessageHandlers } from "./handlers/messages.js";

export function createBot() {
  const bot = new Bot(config.botToken);

  registerCommands(bot);
  registerMessageHandlers(bot);

  bot.catch((err) => {
    console.error("Bot hatası:", err.error);
  });

  return bot;
}
