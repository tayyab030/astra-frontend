"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ListRowsSkeleton } from "@/components/skeletons"
import { TabsContent } from "@/components/ui/tabs"
import { DatePicker } from "@/components/ui/date-picker"
import { useOpenActionParam } from "@/hooks/useOpenActionParam"
import { useCurrency } from "@/hooks/useCurrency"
import { cn } from "@/lib/utils"
import type { PayLoanPayload, TakeLoanPayload, WealthLoan } from "@/lib/api/wealth"
import {
  payLoanDefaultValues,
  payLoanSchema,
  takeLoanDefaultValues,
  takeLoanSchema,
  type PayLoanFormValues,
  type TakeLoanFormValues,
} from "../_schemas/wealth.schema"
import { FormFieldError } from "./FormFieldError"
import { WealthEmptyState } from "./WealthEmptyState"
import { Landmark } from "lucide-react"

const primaryButtonClassName =
  "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white border border-cyan-400/20 font-mono shadow-lg shadow-cyan-500/25"

const inputClassName =
  "font-mono bg-slate-900/50 border-slate-600/50 text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:ring-cyan-500/20"

function today() {
  return new Date().toISOString().split("T")[0]
}

function formatDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

interface LoansTabProps {
  loans: WealthLoan[]
  outstanding: number
  isLoading?: boolean
  onTakeLoan: (payload: TakeLoanPayload) => Promise<unknown>
  onPayLoan: (payload: { id: string; data: PayLoanPayload }) => Promise<unknown>
  isTakingLoan?: boolean
  isPayingLoan?: boolean
}

export function LoansTab({
  loans,
  outstanding,
  isLoading,
  onTakeLoan,
  onPayLoan,
  isTakingLoan,
  isPayingLoan,
}: LoansTabProps) {
  const { formatCurrency } = useCurrency()
  const [showTake, setShowTake] = useState(false)
  const [payingLoan, setPayingLoan] = useState<WealthLoan | null>(null)

  const takeForm = useForm<TakeLoanFormValues>({
    resolver: zodResolver(takeLoanSchema),
    defaultValues: { ...takeLoanDefaultValues, date: today() },
  })

  const payForm = useForm<PayLoanFormValues>({
    resolver: zodResolver(payLoanSchema),
    defaultValues: { ...payLoanDefaultValues, date: today() },
  })

  const openTake = () => {
    takeForm.reset({ ...takeLoanDefaultValues, date: today() })
    setShowTake(true)
  }

  useOpenActionParam("take-loan", openTake)

  const openPay = (loan: WealthLoan) => {
    payForm.reset({
      amount: loan.remaining_amount,
      date: today(),
      note: "",
    })
    setPayingLoan(loan)
  }

  const submitTake = takeForm.handleSubmit(async (data) => {
    try {
      await onTakeLoan({
        lender: data.lender.trim(),
        amount: Number(data.amount),
        date: data.date,
        note: data.note?.trim() || undefined,
      })
      setShowTake(false)
    } catch {
      // toast from mutation
    }
  })

  const submitPay = payForm.handleSubmit(async (data) => {
    if (!payingLoan) return
    try {
      await onPayLoan({
        id: payingLoan.id,
        data: {
          amount: Number(data.amount),
          date: data.date,
          note: data.note?.trim() || undefined,
        },
      })
      setPayingLoan(null)
    } catch {
      // toast from mutation
    }
  })

  const takeDate = takeForm.watch("date")
  const payDate = payForm.watch("date")

  return (
    <TabsContent value="loans" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-mono text-slate-200">Loans</h2>
          <p className="text-sm font-mono text-slate-400">
            Outstanding {formatCurrency(outstanding)}
          </p>
        </div>
        <Button className={primaryButtonClassName} onClick={openTake} disabled={isTakingLoan}>
          <Landmark className="mr-2 h-4 w-4" />
          Take Loan
        </Button>
      </div>

      <Card className="bg-gradient-to-br from-slate-800/50 to-slate-700/50 border-slate-600/30 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="font-mono text-slate-200">Loan ledger</CardTitle>
          <CardDescription className="font-mono text-slate-400">
            Money you borrowed, and payments against it
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <ListRowsSkeleton count={4} />
          ) : loans.length === 0 ? (
            <WealthEmptyState
              icon={Landmark}
              title="No loans yet"
              description="Record a loan you took, then pay it down over time."
            />
          ) : (
            <div className="space-y-4">
              {loans.map((loan) => (
                <div
                  key={loan.id}
                  className="rounded-lg border border-slate-600/30 bg-slate-900/30 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold font-mono text-slate-200 truncate">{loan.lender}</p>
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono capitalize",
                            loan.status === "paid"
                              ? "border-green-500/40 text-green-300"
                              : "border-amber-500/40 text-amber-300"
                          )}
                        >
                          {loan.status}
                        </Badge>
                      </div>
                      <p className="text-sm font-mono text-slate-400">
                        Taken {formatDate(loan.taken_date)}
                        {loan.note ? ` · ${loan.note}` : ""}
                      </p>
                    </div>
                    {loan.status === "open" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="font-mono border-slate-600/50 bg-slate-900/50 text-slate-200 hover:bg-slate-800"
                        onClick={() => openPay(loan)}
                        disabled={isPayingLoan}
                      >
                        Pay Loan
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm font-mono">
                    <div>
                      <p className="text-slate-500">Principal</p>
                      <p className="text-slate-200">{formatCurrency(loan.principal_amount)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Paid</p>
                      <p className="text-green-400">{formatCurrency(loan.paid_amount)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Remaining</p>
                      <p className="text-amber-300">{formatCurrency(loan.remaining_amount)}</p>
                    </div>
                  </div>
                  {loan.payments.length > 0 && (
                    <div className="space-y-1 border-t border-slate-600/30 pt-2">
                      {loan.payments.map((payment) => (
                        <p key={payment.id} className="text-xs font-mono text-slate-400">
                          {formatDate(payment.date)} · {formatCurrency(payment.amount)}
                          {payment.note ? ` · ${payment.note}` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showTake} onOpenChange={setShowTake}>
        <DialogContent className="bg-gradient-to-br from-slate-800/95 to-slate-700/95 border-cyan-500/20 backdrop-blur-sm">
          <DialogHeader>
            <DialogTitle className="font-mono text-slate-200">Take Loan</DialogTitle>
            <DialogDescription className="font-mono text-slate-400">
              Record money you borrowed
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitTake}>
            <div className="space-y-2">
              <Label htmlFor="loan-lender" className="font-mono text-cyan-200">
                Lender
              </Label>
              <Input
                id="loan-lender"
                placeholder="Who you borrowed from"
                {...takeForm.register("lender")}
                className={cn(inputClassName, takeForm.formState.errors.lender && "border-red-500/70")}
              />
              <FormFieldError message={takeForm.formState.errors.lender?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="loan-amount" className="font-mono text-cyan-200">
                Amount
              </Label>
              <Input
                id="loan-amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...takeForm.register("amount")}
                className={cn(inputClassName, takeForm.formState.errors.amount && "border-red-500/70")}
              />
              <FormFieldError message={takeForm.formState.errors.amount?.message} />
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-cyan-200">Date</Label>
              <DatePicker
                value={takeDate}
                onChange={(value) => value && takeForm.setValue("date", value, { shouldValidate: true })}
                placeholder="Pick a date"
                className="space-y-0"
                buttonClassName={cn(inputClassName, takeForm.formState.errors.date && "border-red-500/70")}
              />
              <FormFieldError message={takeForm.formState.errors.date?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="loan-note" className="font-mono text-cyan-200">
                Note
              </Label>
              <Input
                id="loan-note"
                placeholder="Optional"
                {...takeForm.register("note")}
                className={inputClassName}
              />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 font-mono" disabled={isTakingLoan}>
              Take Loan
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={payingLoan !== null} onOpenChange={(open) => !open && setPayingLoan(null)}>
        <DialogContent className="bg-gradient-to-br from-slate-800/95 to-slate-700/95 border-cyan-500/20 backdrop-blur-sm">
          <DialogHeader>
            <DialogTitle className="font-mono text-slate-200">Pay Loan</DialogTitle>
            <DialogDescription className="font-mono text-slate-400">
              {payingLoan
                ? `${payingLoan.lender} · remaining ${formatCurrency(payingLoan.remaining_amount)}`
                : "Record a payment"}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitPay}>
            <div className="space-y-2">
              <Label htmlFor="pay-amount" className="font-mono text-cyan-200">
                Amount
              </Label>
              <Input
                id="pay-amount"
                type="number"
                step="0.01"
                min="0"
                {...payForm.register("amount")}
                className={cn(inputClassName, payForm.formState.errors.amount && "border-red-500/70")}
              />
              <FormFieldError message={payForm.formState.errors.amount?.message} />
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-cyan-200">Date</Label>
              <DatePicker
                value={payDate}
                onChange={(value) => value && payForm.setValue("date", value, { shouldValidate: true })}
                placeholder="Pick a date"
                className="space-y-0"
                buttonClassName={cn(inputClassName, payForm.formState.errors.date && "border-red-500/70")}
              />
              <FormFieldError message={payForm.formState.errors.date?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-note" className="font-mono text-cyan-200">
                Note
              </Label>
              <Input id="pay-note" placeholder="Optional" {...payForm.register("note")} className={inputClassName} />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 font-mono" disabled={isPayingLoan}>
              Pay Loan
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TabsContent>
  )
}
