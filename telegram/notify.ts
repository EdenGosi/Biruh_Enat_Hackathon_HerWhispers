import { Api, InputFile } from "grammy"
import QRCode from "qrcode"

/** A participant's QR code as the PNG the bot sends. */
export async function qrPhoto(qrToken: string, participantCode: string) {
  const png = await QRCode.toBuffer(qrToken, {
    width: 400,
    margin: 2,
    errorCorrectionLevel: "H",
  })

  return new InputFile(png, `herwhispers-${participantCode}.png`)
}

/**
 * Best-effort Telegram message from the dashboard. Never throws: returns
 * false when TELEGRAM_BOT_TOKEN is not configured or Telegram refuses it,
 * so the admin action that triggered it still succeeds.
 */
export async function notify(
  chatId: bigint,
  send: (api: Api, chatId: string) => Promise<unknown>
) {
  const token = process.env.TELEGRAM_BOT_TOKEN

  if (!token) {
    return false
  }

  try {
    await send(new Api(token), chatId.toString())
    return true
  } catch (error) {
    console.error("Telegram notification failed:", error)
    return false
  }
}
