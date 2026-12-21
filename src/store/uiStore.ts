import { create } from 'zustand'
import { currentMonth } from '../lib/dates'
import type { ExpenseFilters } from '../lib/filters'

/**
 * Ephemeral UI state: which dialog is open, current filters, selected month.
 * Nothing here is persisted and nothing here is "data": expenses, categories
 * and budgets always come from IndexedDB via live queries.
 */

type ExpenseDialogState = { mode: 'closed' } | { mode: 'add' } | { mode: 'edit'; expenseId: number }

interface UiState {
  expenseDialog: ExpenseDialogState
  openAddExpense: () => void
  openEditExpense: (expenseId: number) => void
  closeExpenseDialog: () => void

  /** Month whose budget is being edited, or null when the budget dialog is closed. */
  budgetDialogMonth: string | null
  openBudgetDialog: (month: string) => void
  closeBudgetDialog: () => void

  /** Month shown on the Expenses and Insights pages ("YYYY-MM"). */
  selectedMonth: string
  setSelectedMonth: (month: string) => void

  expenseFilters: ExpenseFilters
  setExpenseQuery: (query: string) => void
  setExpenseCategory: (categoryId: number | null) => void
  clearExpenseFilters: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  expenseDialog: { mode: 'closed' },
  openAddExpense: () => set({ expenseDialog: { mode: 'add' } }),
  openEditExpense: (expenseId) => set({ expenseDialog: { mode: 'edit', expenseId } }),
  closeExpenseDialog: () => set({ expenseDialog: { mode: 'closed' } }),

  budgetDialogMonth: null,
  openBudgetDialog: (month) => set({ budgetDialogMonth: month }),
  closeBudgetDialog: () => set({ budgetDialogMonth: null }),

  selectedMonth: currentMonth(),
  setSelectedMonth: (selectedMonth) => set({ selectedMonth }),

  expenseFilters: { query: '', categoryId: null },
  setExpenseQuery: (query) => set((s) => ({ expenseFilters: { ...s.expenseFilters, query } })),
  setExpenseCategory: (categoryId) => set((s) => ({ expenseFilters: { ...s.expenseFilters, categoryId } })),
  clearExpenseFilters: () => set({ expenseFilters: { query: '', categoryId: null } }),
}))
