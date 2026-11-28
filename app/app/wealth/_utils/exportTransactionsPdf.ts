import { format } from "date-fns"
import jsPDF from "jspdf"
import autoTable, { type CellHookData } from "jspdf-autotable"
import type { WealthScope, WealthTransaction } from "@/lib/api/wealth"
import { getCategoryLabel } from "../_components/constants"

export type ExportTransactionsPdfOptions = {
  transactions: WealthTransaction[]
  scope: WealthScope
  formatCurrency: (amount: number, options?: {
    minimumFractionDigits?: number
    maximumFractionDigits?: number
    showSign?: boolean
  }) => string
  searchQuery?: string
  categoryFilter?: string
  userName?: string
}

const MARGIN_X = 14
const PAGE_WIDTH = 210
const CONTENT_RIGHT = PAGE_WIDTH - MARGIN_X
const HEAD_FILL: [number, number, number] = [8, 145, 178]
const ALT_ROW: [number, number, number] = [241, 247, 255]

function addFooter(doc: jsPDF, userName: string) {
  const pageCount = doc.getNumberOfPages()
  const timestamp = format(new Date(), "MMM-dd-yyyy @ hh:mm a")
  const who = userName.trim() || "you"
  const footerText = `ASTRA wealth transactions for ${who} · ${timestamp}`

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    const pageHeight = doc.internal.pageSize.height
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(footerText, MARGIN_X, pageHeight - 12)
    doc.text(`${i}/${pageCount}`, CONTENT_RIGHT, pageHeight - 12, {
      align: "right",
    })
    doc.setTextColor(0, 0, 0)
  }
}

function zebraBody(data: CellHookData) {
  if (data.section !== "body") return
  data.cell.styles.fillColor =
    data.row.index % 2 === 0 ? ALT_ROW : [255, 255, 255]
}

function formatDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return format(new Date(`${value}T00:00:00`), "MMM d, yyyy")
}

function clip(value: string, max = 48) {
  const text = value.trim() || "—"
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function exportTransactionsPdf(options: ExportTransactionsPdfOptions) {
  const {
    transactions,
    scope,
    formatCurrency,
    searchQuery = "",
    categoryFilter = "all",
    userName = "",
  } = options

  const doc = new jsPDF()
  const generatedAt = format(new Date(), "MMM d, yyyy · h:mm a")
  const dateStamp = format(new Date(), "yyyy-MM-dd")
  const scopeLabel = scope === "farm" ? "Farm" : "Personal"
  const filename = `astra-wealth-transactions-${scope}-${dateStamp}.pdf`

  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.setTextColor(8, 145, 178)
  doc.text("ASTRA Wealth Transactions", MARGIN_X, 20)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.setTextColor(71, 85, 105)
  doc.text(`${scopeLabel} scope`, MARGIN_X, 27)
  doc.setFontSize(9)
  doc.text(`Generated: ${generatedAt}`, MARGIN_X, 33)
  doc.text(`Visible rows: ${transactions.length}`, MARGIN_X, 38)

  const filterParts: string[] = []
  if (searchQuery.trim()) {
    filterParts.push(`Search: "${searchQuery.trim()}"`)
  }
  if (categoryFilter !== "all") {
    filterParts.push(`Category: ${getCategoryLabel(categoryFilter, scope)}`)
  }
  const hasFilters = filterParts.length > 0

  if (hasFilters) {
    doc.text(`Filters: ${filterParts.join(" · ")}`, MARGIN_X, 43)
  } else {
    doc.text("Filters: none (overall view)", MARGIN_X, 43)
  }

  doc.setDrawColor(8, 145, 178)
  doc.setLineWidth(0.8)
  doc.line(MARGIN_X, 47, CONTENT_RIGHT, 47)

  let tableStart = 52

  // Overall summary only when no filters are applied
  if (!hasFilters) {
    const incomeTotal = transactions
      .filter((t) => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0)
    const expenseTotal = transactions
      .filter((t) => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0)

    autoTable(doc, {
      startY: 52,
      head: [["Income", "Expenses", "Net"]],
      body: [[
        formatCurrency(incomeTotal, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        formatCurrency(expenseTotal, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        formatCurrency(incomeTotal - expenseTotal, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
          showSign: true,
        }),
      ]],
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: {
        fillColor: HEAD_FILL,
        textColor: 255,
        fontStyle: "bold",
        fontSize: 8,
      },
      margin: { left: MARGIN_X, right: MARGIN_X, bottom: 22 },
    })

    const last = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
    tableStart = last ? last.finalY + 10 : 70
  }

  const netTotal = transactions.reduce((sum, t) => sum + t.amount, 0)

  autoTable(doc, {
    startY: tableStart,
    head: [["Date", "Description", "Category", "Amount"]],
    body:
      transactions.length > 0
        ? transactions.map((transaction) => [
            formatDate(transaction.date),
            clip(transaction.description, 42),
            clip(getCategoryLabel(transaction.category, scope), 22),
            formatCurrency(transaction.amount, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
              showSign: transaction.amount > 0,
            }),
          ])
        : [["—", "No matching transactions", "—", "—"]],
    foot:
      transactions.length > 0
        ? [[
            "",
            "",
            "Total",
            formatCurrency(netTotal, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
              showSign: netTotal > 0,
            }),
          ]]
        : undefined,
    styles: { fontSize: 8, cellPadding: 2.5, overflow: "linebreak" },
    headStyles: {
      fillColor: HEAD_FILL,
      textColor: 255,
      fontStyle: "bold",
      fontSize: 8,
    },
    footStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 70 },
      2: { cellWidth: 40 },
      3: { cellWidth: 36, halign: "right" },
    },
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 22 },
    didParseCell: zebraBody,
  })

  addFooter(doc, userName)
  doc.save(filename)
  return filename
}
