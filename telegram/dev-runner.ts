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
  await syncBotProfile(bot.api);
  await bot.start({
    onStart: ({ username }) => {
      console.log(`HerWhispers Telegram bot @${username} is polling.`);
    },
  });
}

run().catch((error) => {
  console.error("Failed to start bot:", error);
});