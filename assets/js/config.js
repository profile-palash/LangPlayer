/*
 * LangPlayer site configuration.
 *
 * The feedback and sponsor forms send messages straight to Telegram through
 * the bot @langplayer_bot.
 *
 * WARNING: this site is public. Anyone who opens the site can read
 * TELEGRAM_BOT_TOKEN and use it to control @langplayer_bot. If that matters,
 * get a new token from BotFather and move delivery to a server-side step.
 */
window.LANGPLAYER_CONFIG = {
  // Token of @langplayer_bot (from BotFather).
  TELEGRAM_BOT_TOKEN: "9120554905:AAHbj63_XtAt5y8lMyrho7mbM2nphGypLrU",

  // Chat that receives the form messages: the owner's private chat with @langplayer_bot.
  // If this is emptied, the forms say the message was not sent and offer a
  // prefilled GitHub issue instead.
  TELEGRAM_CHAT_ID: "1568043342",

  // Public repository that hosts this website, the issues and the desktop downloads.
  GITHUB_REPO: "profile-palash/LangPlayer",

  // Buy Me a Coffee page.
  COFFEE_URL: "https://buymeacoffee.com/palash.hossain"
};
