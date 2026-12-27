import type { ExtractedTransaction } from "../types";
import type { ExpenseCategory } from "../../../types";

export interface RawExtracted extends ExtractedTransaction {
  category?: ExpenseCategory;
}
