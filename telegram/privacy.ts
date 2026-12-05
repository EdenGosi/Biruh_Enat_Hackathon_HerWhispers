import { InlineKeyboard, type Api } from "grammy"

/*
|--------------------------------------------------------------------------
| Privacy policy
|--------------------------------------------------------------------------
|
| BOT_DESCRIPTION is what Telegram shows in an empty chat, before the
| user taps Start ("What can this bot do?"). Telegram caps it at 512
| characters, so it carries the key points. After Start, the bot
| sends the full policy below with an "I Agree" button, and nothing
| else works until the user taps it.
|
*/

export const BOT_DESCRIPTION = [
  "🔒 HER WHISPERS – PRIVACY POLICY",
  "",
  "• We only keep your Telegram ID. We do not need your real name or username.",
  "• Your information and health questions stay confidential. They are never shared publicly or sold.",
  "• Doctors receive your questions without your name or username.",
  "• Keep your QR code private.",
  "• Our guidance is not a medical diagnosis or emergency care.",
  "",
  'Tap "Start" to read the full policy and accept it.',
].join("\n")

/** Shown on the bot's profile page and in shared links (max 120 characters). */
export const BOT_SHORT_DESCRIPTION =
  "Private health questions & pad support. We never need your name or Telegram username."

export const PRIVACY_POLICY_HTML = [
  "<b>🔒 HER WHISPERS – PRIVACY POLICY</b>",
  "",
  "Your privacy matters to us. Before using this bot, please read and acknowledge the following:",
  "",
  "<b>1. Information Collection</b>",
  "We collect your Telegram User ID to manage your interactions. We do not require your real name or Telegram username.",
  "",
  "<b>2. Confidentiality</b>",
  "Your information and health-related questions will be treated as confidential and will not be publicly shared or sold.",
  "",
  "<b>3. Medical Questions</b>",
  "Your questions are forwarded to designated healthcare professionals without requiring your name or username. Their responses are delivered directly to you through the bot.",
  "",
  "<b>4. QR Code</b>",
  "You will receive a unique QR code to help protect the privacy of your interactions. Keep it private and do not share it with others.",
  "",
  "<b>5. Data Protection</b>",
  "We take reasonable measures to protect your information from unauthorized access.",
  "",
  "<b>6. Medical Disclaimer</b>",
  "The guidance provided is not a substitute for professional medical diagnosis or emergency care.",
  "",
  "<b>User Consent</b>",
  'By tapping "I Agree" you confirm that you have read and understood this policy and consent to the collection and use of your information as described above.',
  "",
  "<i>Thank you for trusting Her Whispers. Your privacy and well-being matter to us.</i> 💜",
].join("\n")

export const PRIVACY_ACCEPT_CALLBACK = "privacy_accept"

export function privacyConsentKeyboard() {
  return new InlineKeyboard().text("✅ I Agree", PRIVACY_ACCEPT_CALLBACK)
}

/**
 * Pushes the description texts to Telegram. Telegram stores them, so
 * this only needs to run again when the texts change.
 */
export async function syncBotProfile(api: Api) {
  if (BOT_DESCRIPTION.length > 512) {
    throw new Error(
      `Bot description is ${BOT_DESCRIPTION.length} characters; Telegram allows 512.`
    )
  }

  if (BOT_SHORT_DESCRIPTION.length > 120) {
    throw new Error(
      `Bot short description is ${BOT_SHORT_DESCRIPTION.length} characters; Telegram allows 120.`
    )
  }

  await api.setMyDescription(BOT_DESCRIPTION)
  await api.setMyShortDescription(BOT_SHORT_DESCRIPTION)
}
