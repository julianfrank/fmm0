import type { CoachEntry } from "../types";

// ------------------------- App help -------------------------
export const APP_HELP_ENTRIES: CoachEntry[] = [
  {
    id: "app-add-asset",
    title: "Add an asset",
    keywords: [
      "add asset",
      "add an asset",
      "new asset",
      "adding asset",
      "add money",
      "add a thing i own",
    ],
    group: "app",
    answer:
      'Open the Assets tab (the wallet icon) and tap Add asset.\n\n• Give it a name, like "Bike" or "Savings".\n• Pick a type so it is easy to recognise.\n• Type what it is worth right now.\n\nTap Save and it appears in your list and your net worth straight away.',
  },
  {
    id: "app-add-expense",
    title: "Log an expense",
    keywords: [
      "add expense",
      "add an expense",
      "log expense",
      "log spending",
      "record spending",
      "add spending",
      "track spending",
    ],
    group: "app",
    answer:
      "Open the Expenses tab (the receipt icon) and tap Add expense.\n\n• Write what you bought.\n• Choose a category.\n• Enter the amount and the date.\n\nTap Save. Your monthly total and net worth update immediately.",
  },
  {
    id: "app-edit-delete",
    title: "Edit or delete an entry",
    keywords: ["edit", "delete", "remove", "change", "mistake", "wrong amount", "fix"],
    group: "app",
    answer:
      "Every asset and expense row has two small buttons: a pencil to edit it and a bin to delete it.\n\nTap the pencil, change the details and save. To delete, tap the bin and confirm.",
  },
  {
    id: "app-networth-calc",
    title: "How net worth is calculated",
    keywords: [
      "how is my net worth calculated",
      "how is net worth calculated",
      "how does the app calculate",
      "net worth formula",
      "why did my net worth change",
    ],
    group: "app",
    answer:
      "Your statement is simple: Net worth = total assets − total expenses.\n\nEvery asset you add raises it, and every expense you log lowers it. The number at the top of Home is always the current month.",
  },
  {
    id: "app-statement",
    title: "Monthly net worth statement",
    keywords: [
      "monthly statement",
      "monthly net worth statement",
      "statement",
      "history",
      "this month",
      "last month",
      "progress over time",
    ],
    group: "app",
    answer:
      "Home is your Monthly Net Worth Statement: what you own, what you spent this month, and the difference.\n\nBelow it, the History list keeps one snapshot per month, so you can see whether things are trending up or down over time.",
  },
  {
    id: "app-security",
    title: "Is my data safe?",
    keywords: [
      "safe",
      "secure",
      "security",
      "privacy",
      "private",
      "encrypted",
      "encryption",
      "who can see",
      "data safe",
      "is my data safe",
    ],
    group: "app",
    answer:
      "Yes. Everything stays on this device in your browser — nothing is uploaded to a server.\n\nYour data is locked with AES-GCM encryption, and the key comes from your password using PBKDF2. The password itself is never stored anywhere. That also means: if you forget it, nobody (not even us) can recover your data.",
  },
  {
    id: "app-change-password",
    title: "Change your password",
    keywords: ["change password", "change my password", "new password", "update password"],
    group: "app",
    answer:
      "Go to Settings → Change password.\n\nType your current password, then your new one twice. The app re-encrypts all your data with the new password right away. You will need the new password the next time you unlock.",
  },
  {
    id: "app-forgot-password",
    title: "Forgot password",
    keywords: [
      "forgot password",
      "forgot my password",
      "lost password",
      "reset password",
      "cannot unlock",
      "can't unlock",
    ],
    group: "app",
    answer:
      "Sorry — because your password is never stored, there is no way to recover it or your data.\n\nIf you cannot unlock, the only option is to start fresh. On the setup screen a new password starts a new, empty vault.",
  },
  {
    id: "app-lock",
    title: "Lock the app",
    keywords: ["lock app", "lock the app", "lock button", "lock now"],
    group: "app",
    answer:
      "Tap the Lock button (in the header on a phone, or at the bottom of the side menu on a computer). It forgets the encryption key in memory and returns you to the password screen.",
  },
  {
    id: "app-erase",
    title: "Erase all data",
    keywords: ["erase", "delete everything", "start over", "reset data", "wipe", "clear all"],
    group: "app",
    answer:
      "Settings → Erase everything deletes the encrypted vault, your OpenRouter key and your session, then takes you back to the setup screen.\n\nThis cannot be undone, so use it only if you really want a clean slate.",
  },
  {
    id: "app-or-key",
    title: "Connect an AI key (OpenRouter)",
    keywords: ["openrouter", "api key", "ai coach", "connect ai", "ai key", "enable ai"],
    group: "app",
    answer:
      "Coach Kanaku works offline with built-in notes. To let her answer wider questions with AI:\n\n1. Get a key at openrouter.ai.\n2. Open Settings → Coach Kanaku.\n3. Paste the key and save.\n\nThe key is encrypted with your password and never leaves your browser except to call OpenRouter when you ask a question. Remove it in the same place anytime.",
  },
  {
    id: "app-coach-kanaka",
    title: "Who is Coach Kanaku?",
    keywords: ["who are you", "what are you", "coach kanaku", "help bot", "who is this"],
    group: "app",
    answer:
      "I'm Coach Kanaku, your money coach inside this app. I explain how Family Money Manager works and what money words mean — like net worth, budget or compound interest.\n\nI'm not a financial adviser, so for big decisions also talk to a grown-up you trust.",
  },
];
