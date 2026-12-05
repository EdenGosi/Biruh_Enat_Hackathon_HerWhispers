// Auto-load .env file if available
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // Ignore if .env is missing or already loaded
  }
}

async function run() {
  const { bot } = await import("./bot");
  const { syncBotProfile } = await import("./privacy");
  // The description is cosmetic: a network blip here must not stop the bot.
  await syncBotProfile(bot.api).catch((error) => {
    console.warn("Could not update the bot description (continuing):", error.message);
  });
  await bot.start({
    onStart: ({ username }) => {
      console.log(`HerWhispers Telegram bot @${username} is polling.`);
    },
  });
}

run().catch((error) => {
  console.error("Failed to start bot:", error);
});