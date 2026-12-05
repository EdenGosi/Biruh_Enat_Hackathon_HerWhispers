export type SupportedLanguage = "en" | "am"

export const translations = {
  en: {
    welcome: "Welcome to HerWhispers.",
    chooseLanguage: "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
    languageSet: "Language set to English. Welcome!",
    chooseFromMenu: "Please choose an option from the menu.",
    pleaseSendText: "Please send a text message, or choose an option from the menu.",
    btnDoctor: "🩺 Doctor / Health Question",
    btnStory: "📖 Share Anonymous Story",
    btnPadSupport: "🌸 Get Pad Support",
    btnChangeLanguage: "🌐 Language / ቋንቋ",
    noActiveCampaign: "There is currently no active campaign.",
    alreadyCompleted: (code: string) =>
      `Your registration for this campaign is already completed.\n\nParticipant Code: ${code}\n\nHere is your QR code for distribution.`,
    unfinishedRegistration:
      "You have an unfinished registration for this campaign.\n\nContinue where you left off, or start again (your previous answers will be cleared).",
    btnStartAgain: "Start Again",
    multiSelectInstruction: "Select all that apply, then press Continue.",
    numberInstruction: "Please enter a number.",
    btnContinue: "Continue ➡️",
    prefixSelected: "Selected: ",
    selectAtLeastOne: "Please select at least one option before continuing.",
    answerNotAvailable: "This answer is no longer available. Please start the registration again.",
    registrationNotFound: "Your registration could not be found. Please start again.",
    genericError: "Something went wrong. Please try again.",
    registrationComplete: (code: string) =>
      `🎉 Registration Complete!\n\nParticipant Code: ${code}\n\nHere is your QR code for distribution.`,
    registrationStatus: (status: string, reason?: string | null) =>
      `Thank you for completing the registration.\n\nStatus: ${status}${reason ? `\nReason: ${reason}` : ""}`,
    selectCategory: "Please choose a category:",
    featureNotAvailable: "This feature is not available right now. Please try again later.",
    doctorChooseCategory: "What is your question about? Choose a category:",
    doctorQuestionPrompt:
      "Please type your health question in one message.\n\n" +
      "Your name and Telegram details are never shared with the doctor. " +
      "The answer will be sent to you here in this chat.\n\n" +
      "Send /start to cancel.",
    storyChooseCategory: "Choose the category that best fits your story:",
    storyPrompt:
      "Please type your story in one message.\n\n" +
      "It is saved anonymously: we do not store your name, username or Telegram ID with it.\n\n" +
      "Send /start to cancel.",
    enterQuestionPrompt: "Please type your health question below (max 3000 characters):",
    enterStoryPrompt: "Please share your anonymous story below (max 3000 characters):",
    questionSubmitted: "✅ Thank you! Your health question has been received. A doctor will answer soon.",
    storySubmitted: "✅ Thank you for sharing your story! It will be reviewed by our team.",
    textTooLong: "Your message is too long. Please keep it under 3000 characters.",
    cancelled: "Action cancelled. Returning to main menu.",
    notCurrentQuestion:
      "Please answer the current question. Tap “Get Pad Support” to continue where you left off.",
    answerWithButtons: "Please answer using the buttons on the question.",
    assessmentUnavailable:
      "Registration is not available right now because the assessment is not ready. Please try again later.",
    notADoctor: "You are not registered as a doctor.",
    doctorReplyPrompt: "Type your answer in one message and it will be sent to the student.",
    doctorReplyRefused: "This question is not assigned to you or has already been answered.",
    doctorAnswerSent: "Your answer was sent to the student.",
    doctorAnswerSaved:
      "Your answer was saved, but the student could not be reached on Telegram.",
    doctorNewQuestion: (category: string, text: string) =>
      `New ${category} question:\n\n${text}`,
    btnReply: "Reply",
    doctorAnswered: (question: string, answer: string) =>
      `A doctor answered your question.\n\nYour question:\n${question}\n\nAnswer:\n${answer}`,
    resultLabel: {
      ELIGIBLE: "Eligible",
      NOT_ELIGIBLE: "Not eligible",
      NEEDS_REVIEW: "Under review",
    },
  },
  am: {
    welcome: "እንኳን ወደ ኸር ዊስፐርስ (HerWhispers) በደህና መጡ።",
    chooseLanguage: "እባክዎ ቋንቋዎን ይምረጡ / Please choose your preferred language:",
    languageSet: "ቋንቋዎ ወደ አማርኛ ተቀይሯል። እንኳን ደህና መጡ!",
    chooseFromMenu: "እባክዎ ከታች ካለው ማውጫ ውስጥ አንዱን ይምረጡ።",
    pleaseSendText: "እባክዎ የጽሑፍ መልእክት ይላኩ ወይም ከማውጫው ውስጥ አንዱን ይምረጡ።",
    btnDoctor: "🩺 የዶክተር / የጤና ጥያቄ",
    btnStory: "📖 ማንነት ሳይገለጽ ታሪክ ያጋሩ",
    btnPadSupport: "🌸 የሞዴስ ድጋፍ ያግኙ",
    btnChangeLanguage: "🌐 ቋንቋ / Language",
    noActiveCampaign: "በአሁኑ ጊዜ ምንም ንቁ ዘመቻ የለም።",
    alreadyCompleted: (code: string) =>
      `ለዚህ ዘመቻ ምዝገባዎ አስቀድሞ ተጠናቋል።\n\nየተሳታፊ ኮድ: ${code}\n\nየእርስዎ የQR ኮድ ይህ ነው:`,
    unfinishedRegistration:
      "ያልተጠናቀቀ ምዝገባ አለዎት።\n\nካቆሙበት መቀጠል ወይም እንደገና መጀመር ይችላሉ (እንደገና ከጀመሩ፣ የቀደሙት መልሶችዎ ይሰረዛሉ)።",
    btnStartAgain: "እንደገና ጀምር",
    multiSelectInstruction: "የሚፈልጉትን ሁሉ ይምረጡ፣ ከዚያ 'ቀጥል ➡️' የሚለውን ይጫኑ።",
    numberInstruction: "እባክዎ ቁጥር ያስገቡ።",
    btnContinue: "ቀጥል ➡️",
    prefixSelected: "ተመርጧል: ",
    selectAtLeastOne: "እባክዎ ከመቀጠልዎ በፊት ቢያንስ አንድ ምርጫ ይምረጡ።",
    answerNotAvailable: "ይህ መልስ በአሁኑ ጊዜ አይገኝም። እባክዎ ምዝገባውን እንደገና ይጀምሩ።",
    registrationNotFound: "ምዝገባዎ ሊገኝ አልቻለም። እባክዎ እንደገና ይጀምሩ።",
    genericError: "ስህተት ተከስቷል። እባክዎ እንደገና ይሞክሩ።",
    registrationComplete: (code: string) =>
      `🎉 ምዝገባዎ በተሳካ ሁኔታ ተጠናቋል!\n\nየተሳታፊ ኮድ: ${code}\n\nየእርስዎ የQR ኮድ ይህ ነው:`,
    registrationStatus: (status: string, reason?: string | null) =>
      `ምዝገባውን ስላጠናቀቁ እናመሰግናለን።\n\nሁኔታ: ${status}${reason ? `\nምክንያት: ${reason}` : ""}`,
    selectCategory: "እባክዎ ምድብ ይምረጡ:",
    featureNotAvailable: "ይህ አገልግሎት በአሁኑ ጊዜ አይገኝም። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።",
    doctorChooseCategory: "ጥያቄዎ ስለምንድን ነው? እባክዎ ምድብ ይምረጡ:",
    doctorQuestionPrompt:
      "እባክዎ የጤና ጥያቄዎን በአንድ መልእክት ይጻፉ።\n\n" +
      "ስምዎ እና የቴሌግራም መረጃዎ ለዶክተሩ አይገለጽም። መልሱ እዚሁ በቻት ይላክልዎታል።\n\n" +
      "ለመሰረዝ /start ይላኩ።",
    storyChooseCategory: "ለታሪክዎ የሚስማማውን ምድብ ይምረጡ:",
    storyPrompt:
      "እባክዎ ታሪክዎን በአንድ መልእክት ይጻፉ።\n\n" +
      "ታሪኩ ማንነትዎ ሳይገለጽ ይቀመጣል፤ ስምዎ፣ የተጠቃሚ ስምዎ ወይም የቴሌግራም መለያዎ አይመዘገብም።\n\n" +
      "ለመሰረዝ /start ይላኩ።",
    enterQuestionPrompt: "እባክዎ የጤና ጥያቄዎን ከታች ይጻፉ (ከ3000 ፊደላት ያልበለጠ):",
    enterStoryPrompt: "እባክዎ የማይገለጽ ታሪክዎን ከታች ይጻፉ (ከ3000 ፊደላት ያልበለጠ):",
    questionSubmitted: "✅ እናመሰግናለን! የጤና ጥያቄዎ ደርሶናል። ዶክተር በቅርቡ ይመልስልዎታል።",
    storySubmitted: "✅ ታሪክዎን ስላጋሩን እናመሰግናለን! በቡድናችን ይገመገማል።",
    textTooLong: "መልእክትዎ በጣም ረጅም ነው። እባክዎ ከ3000 ፊደላት በታች ያድርጉት።",
    cancelled: "ተሰርዟል። ወደ ዋናው ማውጫ በመመለስ ላይ...",
    notCurrentQuestion:
      "እባክዎ የአሁኑን ጥያቄ ይመልሱ። ካቆሙበት ለመቀጠል “🌸 የሞዴስ ድጋፍ ያግኙ” የሚለውን ይጫኑ።",
    answerWithButtons: "እባክዎ በጥያቄው ስር ያሉትን ቁልፎች በመጠቀም ይመልሱ።",
    assessmentUnavailable:
      "ግምገማው ገና ዝግጁ ስላልሆነ ምዝገባው በአሁኑ ጊዜ አይገኝም። እባክዎ ቆይተው እንደገና ይሞክሩ።",
    notADoctor: "እንደ ዶክተር አልተመዘገቡም።",
    doctorReplyPrompt: "መልስዎን በአንድ መልእክት ይጻፉ፤ ለተማሪዋ ይላካል።",
    doctorReplyRefused: "ይህ ጥያቄ ለእርስዎ አልተመደበም ወይም አስቀድሞ ተመልሷል።",
    doctorAnswerSent: "መልስዎ ለተማሪዋ ተልኳል።",
    doctorAnswerSaved:
      "መልስዎ ተቀምጧል፣ ነገር ግን ተማሪዋን በቴሌግራም ማግኘት አልተቻለም።",
    doctorNewQuestion: (category: string, text: string) =>
      `አዲስ የ${category} ጥያቄ:\n\n${text}`,
    btnReply: "መልስ ይስጡ",
    doctorAnswered: (question: string, answer: string) =>
      `ዶክተር ለጥያቄዎ መልስ ሰጥተዋል።\n\nጥያቄዎ:\n${question}\n\nመልስ:\n${answer}`,
    resultLabel: {
      ELIGIBLE: "ብቁ ነዎት",
      NOT_ELIGIBLE: "ብቁ አይደሉም",
      NEEDS_REVIEW: "ግምገማ ያስፈልገዋል",
    },
  },
}

const SYSTEM_REASONS_AM: Record<string, string> = {
  "The submitted assessment contains a disqualifying answer.":
    "የቀረበው ምዘና ለድጋፉ ብቁ የማያደርግ መልስ ይዟል።",
  "No eligibility rule matched the assessment score.":
    "ለምዘና ውጤቱ የሚስማማ የብቁነት ደንብ አልተገኘም።",
  "The applicant meets the eligibility threshold.":
    "አመልካቹ የብቁነት መስፈርቱን አሟልቷል።",
  "The applicant does not meet the eligibility threshold.":
    "አመልካቹ የብቁነት መስፈርቱን አላሟላም።",
  "Approved after review.":
    "ከግምገማ በኋላ ጸድቋል።",
  "Not approved after review.":
    "ከግምገማ በኋላ አልጸደቀም።",
}

export function localizeReason(
  reason: string | null | undefined,
  reasonAm: string | null | undefined,
  lang: string | null | undefined
) {
  if (lang !== "am") return reason
  if (reasonAm) return reasonAm
  if (!reason) return reason
  return SYSTEM_REASONS_AM[reason] ?? reason
}

export function t(lang: string | undefined | null) {
  const l = (lang === "am" ? "am" : "en") as SupportedLanguage
  return translations[l]
}
