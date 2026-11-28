import {
  AlertTriangle,
  Award,
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Gamepad2,
  Gift,
  HardHat,
  HeartPulse,
  Home,
  Laptop,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tags,
  Wallet,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { WealthScope } from "@/lib/api/wealth"
import {
  FARM_BUDGET_CATEGORY_STYLES,
  WEALTH_FARM_EXPENSE_CATEGORIES,
  WEALTH_FARM_INCOME_CATEGORIES,
} from "./farm-categories"

export const WEALTH_TABS = [
  { value: "overview", label: "Overview" },
  { value: "budget", label: "Budget" },
  { value: "categories", label: "Categories" },
  { value: "transactions", label: "Transactions" },
  { value: "loans", label: "Loans" },
] as const

export const WEALTH_SCOPES = [
  { value: "personal", label: "Personal" },
  { value: "farm", label: "Farm" },
] as const

export const BUDGET_CATEGORY_STYLES: Record<
  string,
  { icon: LucideIcon; color: string }
> = {
  food: { icon: Coffee, color: "from-orange-500 to-red-500" },
  transport: { icon: Car, color: "from-blue-500 to-cyan-500" },
  housing: { icon: Home, color: "from-green-500 to-emerald-500" },
  shopping: { icon: ShoppingBag, color: "from-purple-500 to-pink-500" },
  entertainment: { icon: Smartphone, color: "from-indigo-500 to-purple-500" },
  subscription: { icon: RefreshCw, color: "from-sky-500 to-blue-600" },
  medical: { icon: HeartPulse, color: "from-rose-500 to-red-600" },
  gaming: { icon: Gamepad2, color: "from-violet-500 to-fuchsia-600" },
  grocery: { icon: ShoppingCart, color: "from-lime-500 to-green-600" },
  construction: { icon: HardHat, color: "from-yellow-500 to-orange-600" },
  waste: { icon: AlertTriangle, color: "from-orange-500 to-amber-500" },
  other: { icon: Tags, color: "from-slate-500 to-slate-600" },
  salary: { icon: Briefcase, color: "from-emerald-500 to-green-600" },
  freelancing: { icon: Laptop, color: "from-cyan-500 to-teal-600" },
  bonus: { icon: Award, color: "from-amber-500 to-yellow-500" },
  gift: { icon: Gift, color: "from-pink-500 to-rose-500" },
  income_other: { icon: Banknote, color: "from-lime-500 to-emerald-600" },
  income: { icon: Wallet, color: "from-green-500 to-emerald-500" },
}

export function getCategoryStyle(category: string, scope: WealthScope = "personal") {
  const styles =
    scope === "farm"
      ? { ...BUDGET_CATEGORY_STYLES, ...FARM_BUDGET_CATEGORY_STYLES }
      : BUDGET_CATEGORY_STYLES

  return styles[category] ?? styles.other
}

export const WEALTH_EXPENSE_CATEGORIES = [
  { value: "food", label: "Food & Dining" },
  { value: "transport", label: "Transportation" },
  { value: "housing", label: "Housing" },
  { value: "shopping", label: "Shopping" },
  { value: "entertainment", label: "Entertainment" },
  { value: "subscription", label: "Subscription" },
  { value: "medical", label: "Medical" },
  { value: "gaming", label: "Gaming" },
  { value: "grocery", label: "Grocery" },
  { value: "construction", label: "Construction" },
  { value: "waste", label: "Waste Spending" },
  { value: "other", label: "Other" },
] as const

export const WEALTH_INCOME_CATEGORIES = [
  { value: "salary", label: "Salary" },
  { value: "freelancing", label: "Freelancing" },
  { value: "bonus", label: "Bonus" },
  { value: "gift", label: "Gift" },
  { value: "income_other", label: "Other" },
] as const

/** Legacy single income category — kept for existing records */
export const LEGACY_INCOME_CATEGORY = "income" as const

export const WEALTH_CATEGORIES = [...WEALTH_EXPENSE_CATEGORIES, ...WEALTH_INCOME_CATEGORIES] as const

export type WealthCategoryValue = (typeof WEALTH_CATEGORIES)[number]["value"] | typeof LEGACY_INCOME_CATEGORY

export const INCOME_CATEGORY_VALUES = [
  ...WEALTH_INCOME_CATEGORIES.map((category) => category.value),
  LEGACY_INCOME_CATEGORY,
] as const

export function isIncomeCategory(value: string) {
  return INCOME_CATEGORY_VALUES.includes(value as (typeof INCOME_CATEGORY_VALUES)[number])
}

export function getExpenseCategoriesForScope(scope: WealthScope) {
  return scope === "farm" ? WEALTH_FARM_EXPENSE_CATEGORIES : WEALTH_EXPENSE_CATEGORIES
}

export function getIncomeCategoriesForScope(scope: WealthScope) {
  return scope === "farm" ? WEALTH_FARM_INCOME_CATEGORIES : WEALTH_INCOME_CATEGORIES
}

export function getCategoryLabel(value: string, scope: WealthScope = "personal") {
  if (value === LEGACY_INCOME_CATEGORY) {
    return "Income"
  }

  const list =
    scope === "farm"
      ? [...WEALTH_FARM_EXPENSE_CATEGORIES, ...WEALTH_FARM_INCOME_CATEGORIES]
      : WEALTH_CATEGORIES

  return list.find((category) => category.value === value)?.label ?? value
}

export function getCategoryValue(label: string): WealthCategoryValue {
  const match = WEALTH_CATEGORIES.find((category) => category.label === label)
  if (match) {
    return match.value
  }

  if (label === "Income") {
    return LEGACY_INCOME_CATEGORY
  }

  return "other"
}
