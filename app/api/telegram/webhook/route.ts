import { webhookCallback } from "grammy"

type UpdateHandler = (
  request: Request
) => Promise<Response>

let handleUpdate: UpdateHandler | null =
  null

/*
 * The bot is imported lazily. Creating a Bot requires
 * TELEGRAM_BOT_TOKEN, so a static import would make every
 * build fail when the token is not present in the build
 * environment.
 */
async function getHandler(): Promise<UpdateHandler> {
  if (handleUpdate) {
    return handleUpdate
  }

  const { bot } = await import(
    "@/telegram/bot"
  )

  // Telegram sends this secret with every update (setWebhook secret_token);
  // without the check anyone could post forged updates as any student,
  // so refuse to run without it.
  if (!process.env.TELEGRAM_WEBHOOK_SECRET) {
    throw new Error("TELEGRAM_WEBHOOK_SECRET is not set")
  }

  handleUpdate = webhookCallback(bot, "std/http", {
    secretToken: process.env.TELEGRAM_WEBHOOK_SECRET,
    // Answer 200 on a slow update instead of 500, which Telegram would
    // redeliver again and again; the handler still finishes.
    onTimeout: "return",
  })

  return handleUpdate
}

export async function POST(request: Request) {
  let handler: UpdateHandler

  try {
    handler = await getHandler()
  } catch (error) {
    console.error(
      "Telegram webhook is not configured:",
      error
    )

    return Response.json(
      {
        error:
          "Telegram webhook is not configured.",
      },
      {
        status: 503,
      }
    )
  }

  return handler(request)
}
