import * as z from "zod"
import {
  LEGACY_INCOME_CATEGORY,
  WEALTH_CATEGORIES,
  WEALTH_EXPENSE_CATEGORIES,
} from "../_components/constants"
import {
  WEALTH_FARM_EXPENSE_CATEGORIES,
  WEALTH_FARM_INCOME_CATEGORIES,
} from "../_components/farm-categories"

const wealthCategoryValues = [
  ...WEALTH_CATEGORIES.map((category) => category.value),
  ...WEALTH_FARM_EXPENSE_CATEGORIES.map((category) => category.value),
  ...WEALTH_FARM_INCOME_CATEGORIES.map((category) => category.value),
  LEGACY_INCOME_CATEGORY,
] as unknown as [string, ...string[]]

const expenseCategoryValues = [
  ...WEALTH_EXPENSE_CATEGORIES.map((category) => category.value),
  ...WEALTH_FARM_EXPENSE_CATEGORIES.map((category) => category.value),
] as unknown as [string, ...string[]]

const datePattern = /^\d{4}-\d{2}-\d{2}$/

const transactionSchema = z.object({
  description: z.string().trim().min(1, "Description is required"),
  amount: z.coerce
    .number({ invalid_type_error: "Amount is required" })
    .positive("Amount must be greater than 0"),
  category: z
    .string()
    .min(1, "Category is required")
    .refine((value) => wealthCategoryValues.includes(value), "Category is required"),
  date: z.string().regex(datePattern, "Date is required"),
})

const transactionDefaultValues = {
  description: "",
  amount: "" as unknown as number,
  category: "",
  date: "",
}

type TransactionFormValues = z.input<typeof transactionSchema>

const budgetSchema = z
  .object({
    category: z
      .string()
      .min(1, "Category is required")
      .refine((value) => expenseCategoryValues.includes(value), "Category is required"),
    amount: z.coerce
      .number({ invalid_type_error: "Limit is required" })
      .positive("Limit must be greater than 0"),
    period_type: z.enum(["month", "year"]),
    year: z.coerce
      .number({ invalid_type_error: "Year is required" })
      .int()
      .min(2000)
      .max(2100),
    month: z.coerce.number().int().min(1).max(12).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.period_type === "month" && !data.month) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Month is required for monthly budgets",
        path: ["month"],
      })
    }
  })

const budgetDefaultValues = {
  category: "",
  amount: "" as unknown as number,
  period_type: "month" as const,
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
}

const budgetLimitSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Limit is required" })
    .positive("Limit must be greater than 0"),
})

const takeLoanSchema = z.object({
  lender: z.string().trim().min(1, "Lender is required").max(120),
  amount: z.coerce
    .number({ invalid_type_error: "Amount is required" })
    .positive("Amount must be greater than 0"),
  date: z.string().regex(datePattern, "Date is required"),
  note: z.string().max(255).optional(),
})

const payLoanSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Amount is required" })
    .positive("Amount must be greater than 0"),
  date: z.string().regex(datePattern, "Date is required"),
  note: z.string().max(255).optional(),
})

const takeLoanDefaultValues = {
  lender: "",
  amount: "" as unknown as number,
  date: "",
  note: "",
}

const payLoanDefaultValues = {
  amount: "" as unknown as number,
  date: "",
  note: "",
}

type BudgetFormValues = z.input<typeof budgetSchema>
type BudgetLimitFormValues = z.input<typeof budgetLimitSchema>
type TakeLoanFormValues = z.input<typeof takeLoanSchema>
type PayLoanFormValues = z.input<typeof payLoanSchema>

export {
  transactionSchema,
  transactionDefaultValues,
  budgetSchema,
  budgetDefaultValues,
  budgetLimitSchema,
  takeLoanSchema,
  takeLoanDefaultValues,
  payLoanSchema,
  payLoanDefaultValues,
}
export type {
  TransactionFormValues,
  BudgetFormValues,
  BudgetLimitFormValues,
  TakeLoanFormValues,
  PayLoanFormValues,
}
