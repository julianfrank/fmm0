import type { ExpenseCategory } from "../../../types";

export const LOG_PREFIX = "[PDFImport:ai-extract]";

export const MAX_TEXT_CHARS = 12000;

export const ALLOWED_CATEGORIES: ExpenseCategory[] = [
  "food",
  "transport",
  "education",
  "entertainment",
  "clothes",
  "subscriptions",
  "health",
  "housing",
  "utilities",
  "other",
];

export const CATEGORY_ALIASES: Record<string, ExpenseCategory> = {
  groceries: "food",
  grocery: "food",
  dining: "food",
  restaurant: "food",
  meal: "food",
  travel: "transport",
  taxi: "transport",
  uber: "transport",
  gas: "transport",
  fuel: "transport",
  school: "education",
  books: "education",
  tuition: "education",
  movies: "entertainment",
  games: "entertainment",
  fun: "entertainment",
  clothing: "clothes",
  apparel: "clothes",
  shoes: "clothes",
  shopping: "clothes",
  subscription: "subscriptions",
  streaming: "subscriptions",
  medical: "health",
  pharmacy: "health",
  doctor: "health",
  rent: "housing",
  mortgage: "housing",
  utility: "utilities",
  electric: "utilities",
  electricity: "utilities",
  water: "utilities",
  internet: "utilities",
  phone: "utilities",
};
