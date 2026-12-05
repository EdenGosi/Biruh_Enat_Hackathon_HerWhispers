import { Bot, BotError, InlineKeyboard, type Context } from "grammy"

import {
  getActiveCampaign as fetchActiveCampaign,
} from "@/lib/campaigns"

import {
  getOrCreateStudent as fetchOrCreateStudent,
  updateStudentLanguage,
} from "@/lib/students"

import {
  getAssessmentAttempt,
  createAssessmentAttempt,
  resetAssessmentAttempt,
  saveAnswerOnce,
  toggleMultipleChoiceAnswer,
  advanceQuestion,
} from "@/lib/assessment"

import {
  completeRegistration,
} from "@/lib/registration"

import {
  getActiveHealthCategories,
  setBotState,
  getBotState,
  clearBotState,
  createHealthQuestion,
  createAnonymousStory,
  findDoctorByTelegramId,
  saveDoctorAnswer,
} from "@/lib/health"

import {
  mainMenuKeyboard,
  languageKeyboard,
} from "@/telegram/keyboards/mainMenu"

import { prisma } from "@/lib/prisma"
import { notify, qrPhoto } from "@/telegram/notify"
import { localizeReason, t } from "./i18n"
import {
  PRIVACY_POLICY_HTML,
  PRIVACY_ACCEPT_CALLBACK,
  privacyConsentKeyboard,
} from "./privacy"

export const bot = new Bot(
  process.env.TELEGRAM_BOT_TOKEN!
)

/*
 * Any handler error: log it and tell the user, in their language when
 * known. bot.catch only covers polling, so the same handler also wraps
 * every handler below as an error boundary: errors never reach the
 * webhook, Telegram gets a 200 and does not redeliver the update in a loop.
 */
async function onError({ ctx, error }: BotError<Context>) {
  console.error(`BOT ERROR (update ${ctx.update.update_id}):`, error)

  const lang = studentCache.get(String(ctx.from?.id))?.value.language

  await ctx.reply(t(lang).genericError).catch(() => {})
}

bot.catch(onError)
bot.use((ctx, next) => next().catch((error) => onError(new BotError(error, ctx))))

/*
|--------------------------------------------------------------------------
| Short-lived caches
|--------------------------------------------------------------------------
|
| Every button tap used to re-run the campaign status sync, the
| deep campaign query and the student lookup against a remote
| database. Those results barely change, so they are cached for a
| few seconds. Dashboard edits show up in the bot after the TTL.
|
*/

const CAMPAIGN_TTL_MS = 15_000
const STUDENT_TTL_MS = 60_000

let campaignCache: {
  value: Awaited<ReturnType<typeof fetchActiveCampaign>>
  expires: number
} | null = null

async function getActiveCampaign() {
  if (campaignCache && campaignCache.expires > Date.now()) {
    return campaignCache.value
  }

  const value = await fetchActiveCampaign()

  campaignCache = {
    value,
    expires: Date.now() + CAMPAIGN_TTL_MS,
  }

  return value
}

const studentCache = new Map<
  string,
  {
    value: Awaited<ReturnType<typeof fetchOrCreateStudent>>
    expires: number
  }
>()

/**
 * A student deleted from the dashboard must be created again on their
 * next visit, so entry points drop the cached record first.
 */
function forgetStudent(telegramId: number) {
  studentCache.delete(String(telegramId))
}

async function getOrCreateStudent(data: {
  telegramId: bigint
}) {
  const key = data.telegramId.toString()
  const cached = studentCache.get(key)

  if (cached && cached.expires > Date.now()) {
    return cached.value
  }

  const value = await fetchOrCreateStudent(data)

  studentCache.set(key, {
    value,
    expires: Date.now() + STUDENT_TTL_MS,
  })

  return value
}

/*
|--------------------------------------------------------------------------
| Assessment questions
|--------------------------------------------------------------------------
|
| Single choice questions use radio markers, multiple choice questions
| use checkboxes. The student's current question is kept in bot_states
| ("assessment"), and only that question accepts answers.
|
*/

type Campaign = NonNullable<Awaited<ReturnType<typeof fetchActiveCampaign>>>
type Question = Campaign["assessments"]["questions"][number]

const RADIO_OFF = "○"
const RADIO_ON = "◉"
const CHECK_OFF = "☐"
const CHECK_ON = "☑"

function questionKeyboard(
  question: Question,
  selected: Set<string>,
  lang: string
) {
  const multi = question.type === "MULTIPLE_CHOICE"
  const keyboard = new InlineKeyboard()

  for (const option of question.answer_options) {
    const on = selected.has(option.id)
    const marker = multi ? (on ? CHECK_ON : CHECK_OFF) : on ? RADIO_ON : RADIO_OFF
    const label =
      lang === "am" && option.label_am ? option.label_am : option.label

    keyboard
      .text(`${marker} ${label}`, `${multi ? "multi" : "answer"}:${option.id}`)
      .row()
  }

  return multi
    ? keyboard.text(t(lang).btnContinue, `multi_continue:${question.id}`)
    : keyboard
}

async function sendQuestion(
  ctx: Context,
  question: Question,
  index: number,
  lang: string,
  selected = new Set<string>()
) {
  const tr = t(lang)
  const prompt =
    lang === "am" && question.prompt_am ? question.prompt_am : question.prompt

  if (question.type === "NUMBER") {
    await ctx.reply(`${index + 1}. ${prompt}\n\n${tr.numberInstruction}`)
    return
  }

  await ctx.reply(
    `${index + 1}. ${prompt}` +
      (question.type === "MULTIPLE_CHOICE"
        ? `\n\n${tr.multiSelectInstruction}`
        : ""),
    { reply_markup: questionKeyboard(question, selected, lang) }
  )
}

/*
|--------------------------------------------------------------------------
| Privacy consent
|--------------------------------------------------------------------------
|
| Nobody can use the bot until they have tapped "I Agree" on the
| privacy policy. Until then every message or button shows the policy,
| and nothing about them is stored. Doctors are not asked: they
| answer questions, they do not ask them.
|
*/

const consentedUsers = new Set<string>()

async function hasConsented(telegramId: number) {
  const key = String(telegramId)

  if (consentedUsers.has(key)) {
    return true
  }

  const consent = await prisma.bot_privacy_consents.findUnique({
    where: { telegram_id: BigInt(telegramId) },
  })

  if (consent) {
    consentedUsers.add(key)
    return true
  }

  return false
}

async function sendPrivacyPolicy(ctx: Context) {
  await ctx.reply(PRIVACY_POLICY_HTML, {
    parse_mode: "HTML",
    reply_markup: privacyConsentKeyboard(),
  })
}

bot.use(async (ctx, next) => {
  if (!ctx.from || ctx.chat?.type !== "private") {
    return next()
  }

  if (
    ctx.callbackQuery?.data === PRIVACY_ACCEPT_CALLBACK ||
    ctx.message?.text?.startsWith("/privacy")
  ) {
    return next()
  }

  if (await hasConsented(ctx.from.id)) {
    return next()
  }

  if (await findDoctorByTelegramId(BigInt(ctx.from.id))) {
    return next()
  }

  if (ctx.callbackQuery) {
    try {
      await ctx.answerCallbackQuery()
    } catch {}
  }

  await sendPrivacyPolicy(ctx)
})

bot.callbackQuery(PRIVACY_ACCEPT_CALLBACK, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const telegramId = BigInt(ctx.from.id)

  await prisma.bot_privacy_consents.upsert({
    where: { telegram_id: telegramId },
    update: {},
    create: { telegram_id: telegramId },
  })

  consentedUsers.add(String(ctx.from.id))

  // Remove the button so the policy stays in the chat as a record.
  try {
    await ctx.editMessageReplyMarkup({ reply_markup: undefined })
  } catch {}

  await getOrCreateStudent({ telegramId })

  await ctx.reply(
    "✅ Thank you. / እናመሰግናለን።\n\n" +
      "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
    {
      reply_markup: languageKeyboard(),
    }
  )
})

/*
|--------------------------------------------------------------------------
| /start
|--------------------------------------------------------------------------
*/

bot.command("start", async (ctx) => {
  if (ctx.from) {
    forgetStudent(ctx.from.id)
    await clearBotState(BigInt(ctx.from.id))

    const student = await getOrCreateStudent({
      telegramId: BigInt(ctx.from.id),
    })

    await ctx.reply(t(student.language).chooseLanguage, {
      reply_markup: languageKeyboard(),
    })
  }
})

/*
|--------------------------------------------------------------------------
| /privacy
|--------------------------------------------------------------------------
*/

bot.command("privacy", async (ctx) => {
  if (ctx.from && !(await hasConsented(ctx.from.id))) {
    await sendPrivacyPolicy(ctx)
    return
  }

  await ctx.reply(PRIVACY_POLICY_HTML, { parse_mode: "HTML" })
})

/*
|--------------------------------------------------------------------------
| /language or /lang command
|--------------------------------------------------------------------------
*/

bot.command(["language", "lang"], async (ctx) => {
  const student = ctx.from
    ? await getOrCreateStudent({ telegramId: BigInt(ctx.from.id) })
    : null

  await ctx.reply(t(student?.language).chooseLanguage, {
    reply_markup: languageKeyboard(),
  })
})

/*
|--------------------------------------------------------------------------
| Language Change button callback
|--------------------------------------------------------------------------
*/

bot.callbackQuery("change_language", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })

  await ctx.reply(t(student.language).chooseLanguage, {
    reply_markup: languageKeyboard(),
  })
})

/*
|--------------------------------------------------------------------------
| Set Language Callback (set_lang:en / set_lang:am)
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^set_lang:(en|am)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const lang = ctx.match[1]
  const telegramId = BigInt(ctx.from.id)

  await updateStudentLanguage(telegramId, lang)
  forgetStudent(ctx.from.id)

  const tr = t(lang)
  await ctx.reply(tr.languageSet, {
    reply_markup: mainMenuKeyboard(lang),
  })
})

/*
|--------------------------------------------------------------------------
| Doctor / Health Question
|--------------------------------------------------------------------------
*/

const MAX_TEXT_LENGTH = 3000

async function sendCategoryPicker(
  ctx: Context,
  prefix: "hq_cat" | "story_cat",
  prompt: string,
  lang: string = "en"
) {
  const tr = t(lang)
  const categories = await getActiveHealthCategories()

  if (categories.length === 0) {
    await ctx.reply(tr.featureNotAvailable)
    return
  }

  const keyboard = new InlineKeyboard()

  for (const category of categories) {
    const label =
      lang === "am" && category.name_am ? category.name_am : category.name
    keyboard.text(label, `${prefix}:${category.id}`).row()
  }

  await ctx.reply(prompt, { reply_markup: keyboard })
}

bot.callbackQuery("doctor_question", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await sendCategoryPicker(ctx, "hq_cat", t(lang).doctorChooseCategory, lang)
})

bot.callbackQuery(/^hq_cat:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await setBotState(BigInt(ctx.from.id), "health_question", {
    category_id: ctx.match[1],
  })

  await ctx.reply(t(lang).doctorQuestionPrompt)
})

/*
|--------------------------------------------------------------------------
| Anonymous Story
|--------------------------------------------------------------------------
*/

bot.callbackQuery("anonymous_story", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await sendCategoryPicker(ctx, "story_cat", t(lang).storyChooseCategory, lang)
})

bot.callbackQuery(/^story_cat:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await setBotState(BigInt(ctx.from.id), "anonymous_story", {
    category_id: ctx.match[1],
  })

  await ctx.reply(t(lang).storyPrompt)
})

/*
|--------------------------------------------------------------------------
| Doctor reply
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^hq_reply:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const telegramId = BigInt(ctx.from.id)
  const [doctor, student] = await Promise.all([
    findDoctorByTelegramId(telegramId),
    getOrCreateStudent({ telegramId }),
  ])
  const tr = t(student.language)

  if (!doctor) {
    await ctx.reply(tr.notADoctor)
    return
  }

  await setBotState(telegramId, "doctor_reply", {
    question_id: ctx.match[1],
    doctor_id: doctor.id,
  })

  await ctx.reply(tr.doctorReplyPrompt)
})

/*
|--------------------------------------------------------------------------
| Free text: health question, story and doctor reply
|--------------------------------------------------------------------------
*/

bot.on("message:text", async (ctx) => {
  const telegramId = BigInt(ctx.from.id)
  const student = await getOrCreateStudent({ telegramId })
  const lang = student?.language || "en"
  const tr = t(lang)

  const state = await getBotState(telegramId)

  if (!state) {
    await ctx.reply(tr.chooseFromMenu, {
      reply_markup: mainMenuKeyboard(lang),
    })
    return
  }

  const text = ctx.message.text.trim()
  const data = state.data as Record<string, string>

  if (state.state === "assessment") {
    await answerNumber(ctx, data.question_id, text)
    return
  }

  if (text.length > MAX_TEXT_LENGTH) {
    await ctx.reply(tr.textTooLong)
    return
  }

  try {
    if (state.state === "health_question") {
      await createHealthQuestion({
        studentId: student.id,
        categoryId: data.category_id,
        text,
      })

      await clearBotState(telegramId)

      await ctx.reply(tr.questionSubmitted, {
        reply_markup: mainMenuKeyboard(lang),
      })
      return
    }

    if (state.state === "anonymous_story") {
      await createAnonymousStory({
        categoryId: data.category_id,
        text,
      })

      await clearBotState(telegramId)

      await ctx.reply(tr.storySubmitted, {
        reply_markup: mainMenuKeyboard(lang),
      })
      return
    }

    if (state.state === "doctor_reply") {
      const saved = await saveDoctorAnswer({
        questionId: data.question_id,
        doctorId: data.doctor_id,
        text,
      })

      await clearBotState(telegramId)

      if (!saved) {
        await ctx.reply(tr.doctorReplyRefused)
        return
      }

      // The answer is saved; telling the student is best-effort (she may
      // never have opened this bot), so a failure must not look like one.
      const delivered = await notify(saved.studentTelegramId, (api, chat) =>
        api.sendMessage(chat, t(saved.studentLanguage).doctorAnswered(saved.questionText, text))
      )

      await ctx.reply(delivered ? tr.doctorAnswerSent : tr.doctorAnswerSaved)
    }
  } catch (error) {
    console.error("TEXT HANDLER ERROR:", error)
    await ctx.reply(tr.genericError)
  }
})

/*
|--------------------------------------------------------------------------
| Get Pad Support: start, resume or restart the assessment
|--------------------------------------------------------------------------
|
| One attempt per campaign. A submitted attempt is final: the student
| sees their QR code or result again, never a fresh assessment. An
| unsubmitted attempt can be resumed or reset.
|
*/

async function openAssessment(
  ctx: Context,
  mode: "open" | "resume" | "restart"
) {
  ctx.answerCallbackQuery().catch(() => {})

  const from = ctx.from!
  forgetStudent(from.id)

  const telegramId = BigInt(from.id)
  const student = await getOrCreateStudent({ telegramId })
  const lang = student.language || "en"
  const tr = t(lang)

  const campaign = await getActiveCampaign()

  if (!campaign) {
    await ctx.reply(tr.noActiveCampaign)
    return
  }

  const questions = campaign.assessments.questions

  if (
    !campaign.assessments.is_active ||
    questions.length === 0 ||
    questions.some((q) => q.type !== "NUMBER" && q.answer_options.length === 0)
  ) {
    console.error(`Assessment of campaign ${campaign.id} is inactive, empty or has a question without options.`)
    await ctx.reply(tr.assessmentUnavailable)
    return
  }

  let attempt = await getAssessmentAttempt(student.id, campaign.id)

  if (attempt?.submitted_at) {
    await finishRegistration(ctx, attempt.id, lang)
    return
  }

  if (attempt && attempt.assessment_answers.length > 0 && mode === "open") {
    await ctx.reply(tr.unfinishedRegistration, {
      reply_markup: new InlineKeyboard()
        .text(tr.btnContinue, "resume_assessment")
        .text(tr.btnStartAgain, "restart_assessment"),
    })
    return
  }

  if (attempt && mode === "restart") {
    attempt = await resetAssessmentAttempt(attempt.id)

    if (!attempt) {
      // Submitted in the meantime: show the final result instead.
      return openAssessment(ctx, "open")
    }
  }

  attempt ??= await createAssessmentAttempt(
    student.id,
    campaign.id,
    campaign.assessments.id
  )

  // Resume at the first unanswered question.
  const answers = attempt.assessment_answers
  const index = questions.findIndex(
    (question) => !answers.some((answer) => answer.question_id === question.id)
  )

  if (index === -1) {
    await finishRegistration(ctx, attempt.id, lang)
    return
  }

  await setBotState(telegramId, "assessment", {
    question_id: questions[index].id,
  })

  await sendQuestion(
    ctx,
    questions[index],
    index,
    lang,
    new Set(answers.map((answer) => answer.answer_option_id!))
  )
}

bot.callbackQuery("get_pad_support", (ctx) => openAssessment(ctx, "open"))
bot.callbackQuery("resume_assessment", (ctx) => openAssessment(ctx, "resume"))
bot.callbackQuery("restart_assessment", (ctx) => openAssessment(ctx, "restart"))

/*
|--------------------------------------------------------------------------
| Answers
|--------------------------------------------------------------------------
*/

/**
 * Finds the question an answer belongs to and checks it is the student's
 * current question in an unsubmitted attempt. Replies and returns null
 * otherwise (old buttons, skipped or out-of-order questions).
 */
async function currentQuestion(
  ctx: Context,
  matches: (question: Question) => boolean
) {
  const telegramId = BigInt(ctx.from!.id)
  const student = await getOrCreateStudent({ telegramId })
  const lang = student.language || "en"
  const tr = t(lang)

  const campaign = await getActiveCampaign()
  const index = campaign?.assessments.questions.findIndex(matches) ?? -1

  if (!campaign || index === -1) {
    await ctx.reply(tr.answerNotAvailable)
    return null
  }

  const question = campaign.assessments.questions[index]

  const [state, attempt] = await Promise.all([
    getBotState(telegramId),
    getAssessmentAttempt(student.id, campaign.id),
  ])

  if (!attempt || attempt.submitted_at) {
    await ctx.reply(tr.registrationNotFound)
    return null
  }

  const current = state?.state === "assessment"
    ? (state.data as Record<string, string>).question_id
    : null

  if (current !== question.id) {
    await ctx.reply(tr.notCurrentQuestion)
    return null
  }

  return { telegramId, campaign, question, index, attempt, lang, tr }
}

/** Moves to the next question, or submits after the last one. A double tap moves once. */
async function advance(
  ctx: Context,
  current: NonNullable<Awaited<ReturnType<typeof currentQuestion>>>
) {
  const { telegramId, campaign, question, index, attempt, lang } = current
  const next = campaign.assessments.questions[index + 1]

  if (!(await advanceQuestion(telegramId, question.id, next?.id ?? "submit"))) {
    return
  }

  if (next) {
    await sendQuestion(ctx, next, index + 1, lang)
    return
  }

  await clearBotState(telegramId)
  await finishRegistration(ctx, attempt.id, lang)
}

bot.callbackQuery(/^answer:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  const optionId = ctx.match[1]
  const current = await currentQuestion(ctx, (question) =>
    question.answer_options.some((option) => option.id === optionId)
  )

  if (!current || current.question.type !== "SINGLE_CHOICE") {
    return
  }

  const saved = await saveAnswerOnce(current.attempt.id, current.question.id, {
    optionId,
  })

  if (!saved || saved.alreadyAnswered) {
    return
  }

  ctx
    .editMessageReplyMarkup({
      reply_markup: questionKeyboard(current.question, new Set([optionId]), current.lang),
    })
    .catch(() => {})

  await advance(ctx, current)
})

bot.callbackQuery(/^multi:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  const optionId = ctx.match[1]
  const current = await currentQuestion(ctx, (question) =>
    question.answer_options.some((option) => option.id === optionId)
  )

  if (!current || current.question.type !== "MULTIPLE_CHOICE") {
    return
  }

  // The checkmarks are drawn from the saved answers, not the message.
  const selected = await toggleMultipleChoiceAnswer(
    current.attempt.id,
    current.question.id,
    optionId
  )

  if (selected) {
    await ctx
      .editMessageReplyMarkup({
        reply_markup: questionKeyboard(current.question, selected, current.lang),
      })
      .catch(() => {})
  }
})

bot.callbackQuery(/^multi_continue:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  const questionId = ctx.match[1]
  const current = await currentQuestion(ctx, (question) => question.id === questionId)

  if (!current || current.question.type !== "MULTIPLE_CHOICE") {
    return
  }

  const hasSelection = current.attempt.assessment_answers.some(
    (answer) => answer.question_id === questionId
  )

  if (current.question.is_required && !hasSelection) {
    await ctx.reply(current.tr.selectAtLeastOne)
    return
  }

  // Lock the answered message so it cannot be continued twice.
  ctx
    .editMessageReplyMarkup({ reply_markup: new InlineKeyboard() })
    .catch(() => {})

  await advance(ctx, current)
})

/** A typed answer to the current NUMBER question. */
async function answerNumber(ctx: Context, questionId: string, text: string) {
  const current = await currentQuestion(ctx, (question) => question.id === questionId)

  if (!current) {
    return
  }

  if (current.question.type !== "NUMBER") {
    await ctx.reply(current.tr.answerWithButtons)
    return
  }

  const value = Number(text.replace(",", "."))

  if (text === "" || !Number.isFinite(value)) {
    await ctx.reply(current.tr.numberInstruction)
    return
  }

  const saved = await saveAnswerOnce(current.attempt.id, questionId, {
    number: value,
  })

  if (saved && !saved.alreadyAnswered) {
    await advance(ctx, current)
  }
}

/*
|--------------------------------------------------------------------------
| Finish Registration
|--------------------------------------------------------------------------
|
| Submits the attempt (or reads its final result) and replies with the
| QR code or the localized result.
|
*/

async function finishRegistration(
  ctx: Context,
  attemptId: string,
  lang: string = "en"
) {
  const tr = t(lang)
  const registration = await completeRegistration(attemptId)

  if (registration.result === "ELIGIBLE" || registration.result === "ALREADY_REGISTERED") {
    const code = registration.participant.participant_code

    await ctx.replyWithPhoto(await qrPhoto(registration.qrCode.qr_token, code), {
      caption:
        registration.result === "ELIGIBLE"
          ? tr.registrationComplete(code)
          : tr.alreadyCompleted(code),
    })
    return
  }

  const localizedReason = localizeReason(
    registration.reason,
    registration.reasonAm,
    lang
  )

  await ctx.reply(
    tr.registrationStatus(tr.resultLabel[registration.result ?? "NEEDS_REVIEW"], localizedReason)
  )
}

/*
|--------------------------------------------------------------------------
| Non-text messages fallback
|--------------------------------------------------------------------------
*/

bot.on("message", async (ctx) => {
  if (!ctx.from) return
  const student = await getOrCreateStudent({ telegramId: BigInt(ctx.from.id) })
  const lang = student?.language || "en"
  const tr = t(lang)
  const state = await getBotState(BigInt(ctx.from.id))

  if (!state) {
    await ctx.reply(tr.pleaseSendText, {
      reply_markup: mainMenuKeyboard(lang),
    })
    return
  }

  if (state.state === "assessment") {
    await ctx.reply(tr.answerWithButtons)
    return
  }

  await ctx.reply(tr.pleaseSendText)
})
