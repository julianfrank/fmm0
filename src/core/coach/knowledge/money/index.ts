import type { CoachEntry } from "../../types";

// ------------------------- Money jargon -------------------------
export const MONEY_JARGON_ENTRIES: CoachEntry[] = [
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
];
