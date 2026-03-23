import { createBot } from "./bot.js";

const bot = createBot();

console.log("Bot başlatılıyor...");
bot.start({
  onStart: (info) => {
    console.log(`✅ Bot çalışıyor: @${info.username}`);
  },
});
