// src/utils/coach.ts
// Penny, the in-app Help Bot: offline knowledge base + optional OpenRouter answers.

export type CoachGroup = "app" | "money" | "habit";

export interface CoachEntry {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  group: CoachGroup;
}

export const COACH_ENTRIES: CoachEntry[] = [
  // ------------------------- App help -------------------------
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
      "Penny works offline with built-in notes. To let her answer wider questions with AI:\n\n1. Get a key at openrouter.ai.\n2. Open Settings → Penny AI.\n3. Paste the key and save.\n\nThe key is encrypted with your password and never leaves your browser except to call OpenRouter when you ask a question. Remove it in the same place anytime.",
  },
  {
    id: "app-penny",
    title: "Who is Penny?",
    keywords: ["who are you", "what are you", "penny", "help bot", "who is this"],
    group: "app",
    answer:
      "I'm Penny, your money coach inside this app. I explain how Family Money Manager works and what money words mean — like net worth, budget or compound interest.\n\nI'm not a financial adviser, so for big decisions also talk to a grown-up you trust.",
  },

  // ------------------------- Money jargon -------------------------
  {
    id: "net-worth",
    title: "Net worth",
    keywords: ["net worth", "what is net worth", "networth"],
    group: "money",
    answer:
      "Net worth is what you own minus what you owe.\n\nExample: you have 500 in savings and a bike worth 200, and you owe a friend 50 → your net worth is 500 + 200 − 50 = 650.\n\nIn this app, Home shows your total assets minus the expenses you have logged this month.",
  },
  {
    id: "asset",
    title: "Asset",
    keywords: ["asset", "assets", "what is an asset"],
    group: "money",
    answer:
      "An asset is anything you own that has value. Cash, savings, a phone, a bike, gold, or money someone owes you are all assets.\n\nAdd each one to the Assets tab with what it is worth today.",
  },
  {
    id: "liability",
    title: "Liability (debt)",
    keywords: ["liability", "liabilities", "debt", "owe", "what is debt"],
    group: "money",
    answer:
      "A liability is money you owe — a debt. Examples: money borrowed from a friend, a phone plan you have not paid, or a loan.\n\nDebts get smaller when you pay them off but grow if interest is added.",
  },
  {
    id: "income",
    title: "Income",
    keywords: ["income", "earn", "earnings", "allowance", "make money", "paycheck"],
    group: "money",
    answer:
      "Income is money coming in — allowance, a first paycheck, gifts, or money from a small job.\n\nA useful habit: when income arrives, split it right away — some to spend, some to save.",
  },
  {
    id: "expense",
    title: "Expense",
    keywords: ["expense", "expenses", "spending", "what is an expense"],
    group: "money",
    answer:
      "An expense is money going out. Even small ones count: a snack, a bus ride, a game subscription.\n\nLogging expenses in the Expenses tab is the fastest way to see where your money actually goes.",
  },
  {
    id: "budget",
    title: "Budget",
    keywords: ["budget", "budgeting", "make a budget", "how to budget"],
    group: "money",
    answer:
      "A budget is a plan for your money: you decide how much goes to each thing before you spend it.\n\nA simple start is the 50/30/20 split — 50% for needs, 30% for things you enjoy, 20% for saving. With a small allowance, even 60/30/10 works: spend, save, give.",
  },
  {
    id: "needs-wants",
    title: "Needs vs wants",
    keywords: [
      "needs vs wants",
      "needs and wants",
      "need or want",
      "need vs want",
      "difference between need and want",
    ],
    group: "money",
    answer:
      "A need is something you must have to live and learn — food, transport to school, medicine.\n\nA want is something that is nice to have — a new game, a snack you do not need, the latest shoes. Wants are fine! Just pay for needs and savings first.",
  },
  {
    id: "interest",
    title: "Interest",
    keywords: ["interest", "simple interest", "what is interest"],
    group: "money",
    answer:
      'Interest is the "rent" paid on money.\n\n• When you save in a bank, the bank pays you interest.\n• When you borrow, you pay interest on what you owe.\n\nThe amount is a percentage of the money, usually per year.',
  },
  {
    id: "compound-interest",
    title: "Compound interest",
    keywords: ["compound interest", "compounding", "compound"],
    group: "money",
    answer:
      "Compound interest is earning interest on your interest.\n\nExample: save 100 at 10% a year. After one year you have 110. Next year the interest is paid on 110, so you get 11 — not 10.\n\nOver years the snowball gets surprisingly big. It is the reason saving early matters.",
  },
  {
    id: "savings-account",
    title: "Savings",
    keywords: ["savings account", "savings", "save money", "saving"],
    group: "money",
    answer:
      "Savings is money you put aside for later instead of spending now — a savings account at a bank, a jar, or a separate fund on your banking app.\n\nA popular (and easy) rule: pay yourself first — move some money to savings as soon as it arrives.",
  },
  {
    id: "emergency-fund",
    title: "Emergency fund",
    keywords: ["emergency fund", "emergency", "rainy day", "rainy day fund"],
    group: "money",
    answer:
      "An emergency fund is money kept for surprises — a broken phone, a flat bike tyre, a sudden ride home.\n\nStart small: even a little set aside each week means one surprise does not wreck your month.",
  },
  {
    id: "inflation",
    title: "Inflation",
    keywords: ["inflation", "inflation rate"],
    group: "money",
    answer:
      "Inflation is prices rising over time. If inflation is 3% a year, something that costs 100 today costs about 103 next year.\n\nThat is why money sitting still loses buying power over the long run.",
  },
  {
    id: "credit-score",
    title: "Credit score",
    keywords: ["credit score", "credit rating", "creditworthiness"],
    group: "money",
    answer:
      "A credit score is a number lenders use to guess how reliably you pay money back. It goes up when you borrow a little and repay on time, and down when you miss payments.\n\nYou start building it when you get credit — like a credit card in your name or, in some countries, a phone contract.",
  },
  {
    id: "credit-card",
    title: "Credit and debit cards",
    keywords: [
      "credit card",
      "debit card",
      "credit",
      "debit",
      "difference between credit and debit",
    ],
    group: "money",
    answer:
      "A debit card spends money you already have in your account. A credit card lets you spend the bank's money and pay it back later — and if you do not pay it all back, interest charges start.\n\nRule of thumb: a credit card is a shortcut, not extra income.",
  },
  {
    id: "apr",
    title: "APR",
    keywords: ["apr", "annual percentage rate"],
    group: "money",
    answer:
      "APR means Annual Percentage Rate. It is the yearly cost of borrowing money, including some fees — so it is a fair way to compare loans.\n\nA lower APR means borrowing is cheaper.",
  },
  {
    id: "investing",
    title: "Investing",
    keywords: ["invest", "investing", "investment", "investments"],
    group: "money",
    answer:
      "Investing means putting money into something — a business, a fund, shares — hoping it grows over time. Unlike a savings account, the value can go down as well as up.\n\nIt is usually a long-term plan, not a quick win.",
  },
  {
    id: "stocks",
    title: "Stocks and shares",
    keywords: ["stocks", "shares", "stock market", "share"],
    group: "money",
    answer:
      "A share (or stock) is a small slice of a company. If the company does well, your slice may be worth more; if it does badly, less.\n\nShare prices move up and down every day, which is why people spread money across many things.",
  },
  {
    id: "diversification",
    title: "Diversification",
    keywords: ["diversification", "diversify", "diversified"],
    group: "money",
    answer:
      'Diversification means not putting all your eggs in one basket — spreading money across different things so one bad result does not wipe you out.\n\nIt is the "don\'t bet everything on one horse" idea for investing.',
  },
  {
    id: "loan",
    title: "Loans and borrowing",
    keywords: ["loan", "borrow", "borrowing", "lend"],
    group: "money",
    answer:
      "A loan is money you borrow and promise to pay back, usually with interest added.\n\nBefore borrowing, ask: can I pay it back on time, and is the thing I am buying worth the extra cost?",
  },
  {
    id: "tax",
    title: "Tax",
    keywords: ["tax", "taxes", "income tax"],
    group: "money",
    answer:
      'Tax is money people pay to the government to fund things like roads, schools and hospitals. It usually comes out of what you earn or buy.\n\nOn a paycheck, the "take-home" amount is what is left after tax is taken off.',
  },
  {
    id: "gross-net",
    title: "Gross vs net income",
    keywords: ["gross", "gross income", "net income", "take home", "take-home pay"],
    group: "money",
    answer:
      "Gross income is the total you earn before anything is taken out. Net income (take-home pay) is what actually lands in your account after tax and other deductions.\n\nAlways budget with the number that actually arrives.",
  },
  {
    id: "savings-rate",
    title: "Savings rate",
    keywords: ["savings rate", "save percentage"],
    group: "money",
    answer:
      "Your savings rate is the share of your income you keep instead of spend.\n\nExample: you get 100, spend 80, save 20 → your savings rate is 20%. Raising it by even 5% adds up fast.",
  },
  {
    id: "opportunity-cost",
    title: "Opportunity cost",
    keywords: ["opportunity cost"],
    group: "money",
    answer:
      "Opportunity cost is what you give up when you choose one thing over another.\n\nSpending 200 on new headphones has an opportunity cost: that 200 could have been a month of bus rides or a chunk of a new laptop.",
  },
  {
    id: "scams",
    title: "Scams and money safety",
    keywords: ["scam", "scams", "phishing", "fraud", "too good to be true", "online safety"],
    group: "money",
    answer:
      'If an offer sounds too good to be true, it usually is. Never send money to "unlock" a prize, never share a password or a code sent to your phone, and check links before you tap.\n\nA real bank or service will never ask for your password by message.',
  },

  // ------------------------- Habits -------------------------
  {
    id: "how-much-save",
    title: "How much should I save?",
    keywords: ["how much should i save", "how much to save", "saving goal", "saving target"],
    group: "habit",
    answer:
      "Start with a small, steady percentage rather than a big scary number. Even 10% of whatever you receive is a real start.\n\nPick one goal (a phone, a trip, an emergency stash), set a target, and split it over the weeks you have. Small and regular beats big and rarely.",
  },
  {
    id: "first-paycheck",
    title: "Your first paycheck",
    keywords: ["first paycheck", "first job", "first pay", "started working"],
    group: "habit",
    answer:
      "Nice! A simple first-paycheck routine:\n\n• Check the take-home amount (after tax).\n• Move a set slice to savings the same day.\n• Plan the rest for the week.\n• Tap Add expense here whenever you spend it.",
  },
  {
    id: "tracking",
    title: "Why track spending?",
    keywords: ["why track", "track my money", "tracking money", "does tracking help"],
    group: "habit",
    answer:
      'Because it turns "where did my money go?" into a clear list.\n\nMost people are surprised by one small category — snacks, rides, subscriptions. Log for two weeks and you will see your own pattern. No guessing, no shame.',
  },
  {
    id: "money-mistakes",
    title: "Bounced back from a bad month",
    keywords: [
      "money mistakes",
      "mistake",
      "overspent",
      "budget failed",
      "bad month",
      "spent too much",
    ],
    group: "habit",
    answer:
      "A bad month is information, not failure — everyone has them.\n\n• Look at the biggest items and pick one repeatable fix.\n• Reset a small goal for next month.\n• Keep logging, even when it is not pretty.\n\nOne month never decides your money story.",
  },
];

export const COACH_SUGGESTIONS: string[] = [
  "What is net worth?",
  "How do I add an asset?",
  "Explain compound interest",
  "How do I keep my data safe?",
  "How should I budget my allowance?",
];

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "what",
  "how",
  "do",
  "does",
  "did",
  "i",
  "my",
  "me",
  "to",
  "of",
  "in",
  "on",
  "for",
  "and",
  "or",
  "can",
  "you",
  "with",
  "about",
  "it",
  "this",
  "that",
  "should",
  "why",
  "when",
  "which",
  "if",
  "get",
  "have",
  "has",
  "will",
  "got",
  "at",
  "by",
  "from",
  "as",
  "am",
  "not",
  "no",
  "so",
  "too",
  "please",
  "tell",
  "explain",
  "meaning",
  "means",
  "much",
  "many",
]);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function matchEntry(question: string): CoachEntry | null {
  const q = ` ${question
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
  let best: { entry: CoachEntry; score: number } | null = null;

  for (const entry of COACH_ENTRIES) {
    let score = 0;
    for (const kw of entry.keywords) {
      const re = new RegExp(`(^|\\s)${escapeRegExp(kw)}(?=\\s|$)`);
      if (re.test(q)) score += kw.includes(" ") ? 6 : 3;
    }
    for (const tok of entry.title.toLowerCase().split(/[^a-z']+/)) {
      if (tok.length > 2 && !STOPWORDS.has(tok) && q.includes(` ${tok} `)) score += 1;
    }
    if (score > 0 && (best === null || score > best.score)) best = { entry, score };
  }

  return best && best.score >= 3 ? best.entry : null;
}

const GREETING_RE = /^(hi|hey|hello|yo|hiya|sup|hi there|good (morning|afternoon|evening))\b/i;
const THANKS_RE = /(thanks|thank you|thx|cheers)\b/i;

export function localAnswer(question: string): string {
  const t = question.trim();
  if (!t) return "Ask me anything about the app or a money word — I am listening!";
  if (GREETING_RE.test(t)) {
    return "Hey! I'm Penny, your money coach. Ask me how the app works or what any money word means — like net worth, budget or compound interest.";
  }
  if (THANKS_RE.test(t)) {
    return "Anytime! Come back whenever a money word shows up that you want decoded.";
  }
  const entry = matchEntry(t);
  if (entry) return entry.answer;
  return (
    "I don't have a note on that one yet. Try one of these:\n\n" +
    "• What is net worth?\n" +
    "• How do I add an asset?\n" +
    "• Explain compound interest\n" +
    "• How do I keep my data safe?\n\n" +
    "Tip: add an OpenRouter key in Settings to unlock AI answers for any question."
  );
}

// ------------------------- Optional OpenRouter AI -------------------------

const SYSTEM_PROMPT = `You are Penny, the friendly money coach inside "Family Money Manager" — a private finance app for teenagers.
App facts you can explain (tabs: Home, Assets, Expenses, Coach, Settings):
- Home shows the Monthly Net Worth Statement: net worth = total assets minus total expenses logged this month, plus a month-by-month history.
- Assets tab: add, edit, delete things you own (name, type, value, note).
- Expenses tab: add, edit, delete spending (description, category, amount, date).
- Coach tab: this chat. Settings: display name, change password (re-encrypts data), OpenRouter key, erase everything, lock.
- Data is encrypted in the browser with AES-GCM; the key is derived from the user's password with PBKDF2 and the password is never stored. Losing the password means the data cannot be recovered.
- The OpenRouter API key is stored encrypted and only used to call OpenRouter when the user asks a question.

Style: talk to a smart teenager. Plain words first, then the term. Keep answers under 120 words, use a short bulleted list when it helps, and give one concrete example with small numbers. Never shame the user about money. Do not give medical, legal or tax advice. If you do not know something, say so plainly.`;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export const DEFAULT_AI_MODEL = "openrouter/free";

/**
 * Everything below talks to OpenRouter through the official `@openrouter/sdk`
 * client (no manual fetch calls). The SDK is bundled into the single-file
 * build, so the app stays fully offline until the user asks an AI question.
 */
import { OpenRouter } from "@openrouter/sdk";

const AI_LOG = "[AI:coach]";
const AI_TIMEOUT_MS = 25000;

/** Assistant content can be a plain string or an array of typed parts
 * (text/image/audio/…). Keep only the text parts and join them. */
function contentToText(content: unknown): string | null {
  if (typeof content === "string") {
    const t = content.trim();
    return t.length > 0 ? t : null;
  }
  if (Array.isArray(content)) {
    const parts: string[] = [];
    for (const part of content) {
      if (
        part !== null &&
        typeof part === "object" &&
        (part as { type?: unknown }).type === "text"
      ) {
        const text = (part as { text?: unknown }).text;
        if (typeof text === "string") parts.push(text);
      }
    }
    const t = parts.join("").trim();
    return t.length > 0 ? t : null;
  }
  return null;
}

/** Turn any SDK/HTTP failure into one stable, pattern-matchable message:
 * "AI request failed (401): …", "AI request timed out: …",
 * "Could not reach OpenRouter: …". Settings' key test and the PDF import
 * pipeline both key off these shapes. */
function describeAIError(err: unknown): string {
  const anyErr = err as { statusCode?: unknown; body?: unknown; name?: unknown } | null;
  const status = anyErr && typeof anyErr.statusCode === "number" ? anyErr.statusCode : null;
  const name = anyErr?.name ?? "";
  let raw = err instanceof Error ? err.message : String(err);
  if (typeof anyErr?.body === "string" && anyErr.body.length > 0) {
    // OpenRouter error bodies look like {"error":{"code":…,"message":…}}.
    try {
      const parsed = JSON.parse(anyErr.body) as { error?: { message?: string } };
      if (parsed?.error?.message) raw = parsed.error.message;
    } catch {
      /* body was not JSON - keep the raw message */
    }
  }
  if (status !== null) return `AI request failed (${status}): ${raw}`;
  if (
    name === "RequestTimeoutError" ||
    name === "RequestAbortedError" ||
    /abort|timed? ?out/i.test(raw)
  )
    return `AI request timed out: ${raw}`;
  if (name === "ConnectionError" || /failed to fetch|network|load failed/i.test(raw))
    return `Could not reach OpenRouter: ${raw}`;
  return `AI request failed: ${raw}`;
}

export async function askAI(
  key: string,
  history: ChatTurn[],
  question: string,
  model: string = DEFAULT_AI_MODEL,
): Promise<string> {
  console.info(AI_LOG, "chat.send start", {
    model,
    historyTurns: history.length,
    questionLength: question.length,
    keyPreview: `${key.slice(0, 7)}…${key.slice(-4)}`,
  });
  let res;
  try {
    const openRouter = new OpenRouter({ apiKey: key });
    res = await openRouter.chat.send(
      {
        appTitle: "Family Money Manager",
        chatRequest: {
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...history
              .slice(-8)
              .map((turn) =>
                turn.role === "user"
                  ? { role: "user" as const, content: turn.content }
                  : { role: "assistant" as const, content: turn.content },
              ),
            { role: "user", content: question },
          ],
          stream: false,
        },
      },
      { timeoutMs: AI_TIMEOUT_MS },
    );
  } catch (err) {
    const described = describeAIError(err);
    console.error(AI_LOG, "chat.send failed", {
      model,
      errName: err instanceof Error ? err.name : typeof err,
      errMessage: err instanceof Error ? err.message : String(err),
      described,
    });
    throw new Error(described);
  }

  const choice = res.choices?.[0];
  const message = choice?.message;
  const text = contentToText(message?.content);

  if (!text) {
    // Full dump so "AI returned no text" is diagnosable straight from the console.
    console.error(AI_LOG, "empty AI content", {
      model,
      servedModel: message?.model ?? null,
      choiceCount: res.choices?.length ?? 0,
      finishReason: choice?.finishReason ?? null,
      messageKeys: message ? Object.keys(message) : [],
      contentIsArray: Array.isArray(message?.content),
      contentPreview: typeof message?.content === "string" ? message.content.slice(0, 200) : null,
      reasoning: message?.reasoning ?? null,
      refusal: message?.refusal ?? null,
      usage: res.usage ?? null,
      choices: res.choices,
    });
    throw new Error("AI returned no text");
  }

  console.info(AI_LOG, "chat.send done", {
    model,
    servedModel: message?.model ?? null,
    finishReason: choice?.finishReason ?? null,
    textLength: text.length,
    preview: text.slice(0, 200),
  });
  return text;
}

// List text-chat models accessible with the given key, ordered cheapest first.
// Used in Settings so users can pick another model before testing their key.
export async function fetchAIModels(key: string): Promise<string[]> {
  console.info(AI_LOG, "models.list start");
  let page;
  try {
    const openRouter = new OpenRouter({ apiKey: key });
    // models.list returns a PageIterator; the object itself is the first page.
    page = await openRouter.models.list(
      {
        limit: 500,
        sort: "pricing-low-to-high",
        outputModalities: "text",
        endpoints: "/api/v1/chat/completions",
      },
      { timeoutMs: AI_TIMEOUT_MS },
    );
  } catch (err) {
    const described = describeAIError(err);
    console.error(AI_LOG, "models.list failed", {
      errName: err instanceof Error ? err.name : typeof err,
      errMessage: err instanceof Error ? err.message : String(err),
      described,
    });
    throw new Error(described);
  }
  const models = page.result?.data ?? [];
  console.info(AI_LOG, "models.list done", {
    pageModelCount: models.length,
    totalCount: page.result?.totalCount ?? null,
    hasNextPage: page.result?.links?.next != null,
  });
  const ids = models
    .map((m) => m.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  return ids.slice(0, 200);
}
