/*
 * Sets the bot's description (the privacy notice shown before the user
 * taps Start). Run once after deploying a change to telegram/privacy.ts:
 *
 *   npm run bot:profile
 */
import { Api } from "grammy"

import { syncBotProfile } from "./privacy"

const token = process.env.TELEGRAM_BOT_TOKEN

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is not set.")
  process.exit(1)
}

syncBotProfile(new Api(token))
  .then(() => console.log("Bot description updated."))
  .catch((error) => {
    console.error("Failed to update bot description:", error)
    process.exit(1)
  })
