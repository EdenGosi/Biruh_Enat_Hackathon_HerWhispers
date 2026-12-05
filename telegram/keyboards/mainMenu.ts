import { InlineKeyboard } from "grammy";
import { t } from "../i18n";

export function mainMenuKeyboard(lang: string = "en") {
  const tr = t(lang);
  return new InlineKeyboard()
    .text(tr.btnDoctor, "doctor_question")
    .row()
    .text(tr.btnStory, "anonymous_story")
    .row()
    .text(tr.btnPadSupport, "get_pad_support")
    .row()
    .text(tr.btnChangeLanguage, "change_language");
}

export function languageKeyboard() {
  return new InlineKeyboard()
    .text("🇬🇧 English", "set_lang:en")
    .text("🇪🇹 አማርኛ", "set_lang:am");
}
