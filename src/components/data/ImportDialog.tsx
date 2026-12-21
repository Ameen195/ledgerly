import { CircleAlert, FileUp, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useMemo, useState, type DragEvent } from 'react'
import { commitImport, readSnapshot, type DataSnapshot } from '../../db/dataTransfer'
import { useExport } from '../../hooks/useDataTransfer'
import { cn } from '../../lib/cn'
import { describeWriteError } from '../../lib/dbErrors'
import { formatShortDate } from '../../lib/dates'
import { buildImportPlan, MAX_IMPORT_BYTES, parseImportText, type ImportMode, type ImportPlan, type ParsedImport } from '../../lib/importPlan'
import { formatMinor, getCurrency } from '../../lib/money'
import { toast } from '../../store/toastStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { controlClasses } from '../ui/formStyles'

const CONFIRM_WORD = 'REPLACE'
const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
const MAX_LISTED_ERRORS = 200

interface Loaded {
  fileName: string
  parsed: ParsedImport
  existing: DataSnapshot
}

type Step = { kind: 'choose'; error?: string } | { kind: 'reading' } | { kind: 'preview'; loaded: Loaded }

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<Step>({ kind: 'choose' })
  const [importing, setImporting] = useState(false)

  // Start fresh every time the dialog opens.
  useEffect(() => {
    if (!open) return
    return () => {
      setStep({ kind: 'choose' })
      setImporting(false)
    }
  }, [open])

  const handleFile = async (file: File) => {
    if (file.size > MAX_IMPORT_BYTES) {
      setStep({ kind: 'choose', error: `“${file.name}” is ${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is 5 MB.` })
      return
    }
    setStep({ kind: 'reading' })
    try {
      const text = await file.text()
      const result = parseImportText(text, file.name)
      if (!result.ok) {
        setStep({ kind: 'choose', error: `${file.name}: ${result.error}` })
        return
      }
      setStep({ kind: 'preview', loaded: { fileName: file.name, parsed: result.data, existing: await readSnapshot() } })
    } catch (error) {
      console.error(error)
      setStep({ kind: 'choose', error: `“${file.name}” could not be read.` })
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!importing) onClose()
      }}
      title="Import expenses"
      description={step.kind === 'preview' ? 'Check what will change. Nothing is saved until you confirm.' : 'Choose a Ledgerly backup (.json) or a CSV file.'}
      closeOnBackdrop={false}
      size="lg"
    >
      {step.kind === 'preview' ? (
        <ImportPreview
          loaded={step.loaded}
          importing={importing}
          setImporting={setImporting}
          onBack={() => setStep({ kind: 'choose' })}
          onDone={onClose}
        />
      ) : (
        <FilePicker busy={step.kind === 'reading'} error={step.kind === 'choose' ? step.error : undefined} onFile={handleFile} onCancel={onClose} />
      )}
    </Dialog>
  )
}

/* ------------------------------ File picker ------------------------------ */

function FilePicker({
  busy,
  error,
  onFile,
  onCancel,
}: {
  busy: boolean
  error: string | undefined
  onFile: (file: File) => void
  onCancel: () => void
}) {
  const inputId = useId()
  const errorId = useId()
  const [dragging, setDragging] = useState(false)

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <div className="space-y-4">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors',
          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
          dragging ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent',
        )}
      >
        <FileUp aria-hidden="true" className="size-8 text-muted" strokeWidth={1.5} />
        <span className="mt-3 text-sm font-medium text-ink">{busy ? 'Reading file…' : 'Choose a file or drop it here'}</span>
        <span className="mt-1 text-xs text-muted">.json backup or .csv · up to 5 MB · read on this device, never uploaded</span>
        <input
          id={inputId}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="sr-only"
          disabled={busy}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = '' // allow choosing the same file again
            if (file) onFile(file)
          }}
        />
      </label>

      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-2 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}

      <details className="text-sm text-muted">
        <summary className="cursor-pointer font-medium text-ink">CSV format</summary>
        <p className="mt-2">
          The first row must name the columns: <code className="text-ink">date</code>, <code className="text-ink">amount</code>,{' '}
          <code className="text-ink">category</code> and optionally <code className="text-ink">note</code>, in any order. Dates as YYYY-MM-DD;
          amounts like 1250.50. Unknown categories are created for you.
        </p>
        <pre className="mt-2 overflow-x-auto rounded-control bg-elevated p-3 text-xs text-ink">
          date,amount,category,note{'\n'}2026-12-01,1250.50,Food,Groceries{'\n'}2026-12-02,45,Transport,Metro
        </pre>
      </details>

      <div className="flex justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

/* -------------------------------- Preview -------------------------------- */

function ImportPreview({
  loaded,
  importing,
  setImporting,
  onBack,
  onDone,
}: {
  loaded: Loaded
  importing: boolean
  setImporting: (v: boolean) => void
  onBack: () => void
  onDone: () => void
}) {
  const { fileName, parsed, existing } = loaded
  const [mode, setMode] = useState<ImportMode>('merge')
  const [acknowledged, setAcknowledged] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [commitError, setCommitError] = useState<string>()
  const { exportData, busy: exporting } = useExport()
  const ackId = useId()
  const confirmId = useId()

  const plan: ImportPlan = useMemo(() => buildImportPlan(parsed, existing, mode), [parsed, existing, mode])
  const currency = existing.currency
  const money = (minor: number) => formatMinor(minor, currency)
  const addTotal = plan.toAdd.reduce((sum, r) => sum + r.amountMinor, 0)

  const needsAck = plan.invalid.length > 0 && plan.toAdd.length > 0
  const replaceConfirmed = mode !== 'replace' || confirmText.trim().toUpperCase() === CONFIRM_WORD
  const canImport = plan.toAdd.length > 0 && (!needsAck || acknowledged) && replaceConfirmed && !importing

  const handleImport = async () => {
    setImporting(true)
    setCommitError(undefined)
    try {
      const result = await commitImport(parsed, mode)
      const skipped = [
        result.duplicates > 0 ? `${result.duplicates} already here` : null,
        result.invalid > 0 ? `${result.invalid} with errors` : null,
      ].filter(Boolean)
      toast.success(
        `${mode === 'replace' ? 'Replaced with' : 'Imported'} ${count(result.added, 'expense', 'expenses')}${skipped.length ? `; skipped ${skipped.join(' and ')}` : ''}.`,
      )
      onDone()
    } catch (error) {
      console.error(error)
      setCommitError(describeWriteError(error))
      setImporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        <span className="font-medium break-all text-ink">{fileName}</span> · {parsed.format === 'json' ? 'Ledgerly backup' : 'CSV'} ·{' '}
        {parsed.totalRows.toLocaleString('en-IN')} {parsed.totalRows === 1 ? 'row' : 'rows'}
      </p>

      {/* Mode */}
      <fieldset disabled={importing}>
        <legend className="mb-1.5 text-sm font-medium text-ink">How to import</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ['merge', 'Merge', 'Add new expenses. Ones you already have are skipped.'],
              [
                'replace',
                parsed.format === 'json' ? 'Restore backup' : 'Replace',
                parsed.format === 'json'
                  ? 'Delete everything here and use this backup’s expenses, categories, budgets and currency.'
                  : 'Delete all current expenses and use this file’s. Categories and budgets stay.',
              ],
            ] as const
          ).map(([value, title, description]) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                mode === value ? (value === 'replace' ? 'border-danger bg-danger-soft' : 'border-accent bg-accent-soft') : 'border-line hover:border-line-strong',
              )}
            >
              <input
                type="radio"
                name="import-mode"
                value={value}
                checked={mode === value}
                onChange={() => {
                  setMode(value)
                  setConfirmText('')
                }}
                className="mt-1 size-4 accent-[var(--accent)]"
              />
              <span>
                <span className="block text-sm font-medium text-ink">{title}</span>
                <span className="block text-xs text-muted">{description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Summary */}
      <section aria-labelledby="import-summary-title">
        <h3 id="import-summary-title" className="sr-only">
          Summary
        </h3>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Will be added" value={plan.toAdd.length} detail={plan.toAdd.length > 0 ? money(addTotal) : undefined} tone="accent" />
          {mode === 'merge' ? <Stat label="Already here, skipped" value={plan.duplicates.length} /> : null}
          <Stat label="With errors, skipped" value={plan.invalid.length} tone={plan.invalid.length > 0 ? 'danger' : undefined} />
        </dl>

        <ul className="mt-3 space-y-1 text-sm text-muted">
          {plan.newCategories.length > 0 ? (
            <li>
              {plan.fullRestore ? 'Categories after restore: ' : 'New categories: '}
              <span className="text-ink">{plan.newCategories.map((c) => c.name).join(', ')}</span>
            </li>
          ) : null}
          {plan.budgets.length > 0 ? (
            <li>
              {plan.budgets.length} {plan.budgets.length === 1 ? 'budget' : 'budgets'} will be {mode === 'replace' ? 'restored' : 'added (months you haven’t set)'}.
            </li>
          ) : null}
          {plan.currencyChange ? (
            <li>
              Currency will change from <span className="text-ink">{plan.currencyChange.from}</span> to <span className="text-ink">{plan.currencyChange.to}</span>, as in the
              backup.
            </li>
          ) : null}
        </ul>

        {plan.currencyMismatch ? (
          <Notice tone="warning">
            This backup is in {getCurrency(plan.currencyMismatch.file).code}, but you’re using {getCurrency(plan.currencyMismatch.current).code}. Amounts are imported as
            they are, <strong>not converted</strong>: {formatMinor(100000, plan.currencyMismatch.file)} becomes {formatMinor(100000, plan.currencyMismatch.current)}.
          </Notice>
        ) : null}
        {plan.warnings.map((w) => (
          <Notice key={w} tone="warning">
            {w}
          </Notice>
        ))}
      </section>

      {/* Row errors */}
      {plan.invalid.length > 0 ? (
        <section aria-labelledby="import-errors-title">
          <h3 id="import-errors-title" className="mb-1.5 text-sm font-medium text-ink">
            Rows that won’t be imported ({plan.invalid.length.toLocaleString('en-IN')})
          </h3>
          <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-control border border-line text-sm" tabIndex={0} aria-labelledby="import-errors-title">
            {plan.invalid.slice(0, MAX_LISTED_ERRORS).map((issue) => (
              <li key={issue.row} className="flex gap-3 px-3 py-2">
                <span className="tabular w-16 shrink-0 font-medium text-danger">{parsed.format === 'csv' ? 'Row' : 'Item'} {issue.row}</span>
                <span className="text-muted">{issue.messages.join(' ')}</span>
              </li>
            ))}
            {plan.invalid.length > MAX_LISTED_ERRORS ? (
              <li className="px-3 py-2 text-muted">…and {(plan.invalid.length - MAX_LISTED_ERRORS).toLocaleString('en-IN')} more. Fix the file and import again.</li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {/* Sample */}
      {plan.toAdd.length > 0 ? (
        <section aria-labelledby="import-sample-title">
          <h3 id="import-sample-title" className="mb-1.5 text-sm font-medium text-ink">
            {plan.toAdd.length > 5 ? `First 5 of ${count(plan.toAdd.length, 'expense', 'expenses')} to add` : 'To add'}
          </h3>
          <div className="overflow-x-auto rounded-control border border-line">
            <table className="w-full text-sm">
              <thead className="bg-elevated text-left text-xs text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Date</th>
                  <th scope="col" className="px-3 py-2 font-medium">Category</th>
                  <th scope="col" className="px-3 py-2 font-medium">Note</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {plan.toAdd.slice(0, 5).map((r) => (
                  <tr key={r.row}>
                    <td className="px-3 py-2 whitespace-nowrap text-muted">{formatShortDate(r.date)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.categoryName}</td>
                    <td className="max-w-[12rem] truncate px-3 py-2 text-muted">{r.note || '—'}</td>
                    <td className="tabular px-3 py-2 text-right whitespace-nowrap">{money(r.amountMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <Notice tone="info">
          {parsed.candidates.length === 0
            ? 'There are no valid expenses in this file, so there is nothing to import.'
            : 'Every valid expense in this file is already here. There is nothing new to import.'}
        </Notice>
      )}

      {/* Confirmations */}
      {needsAck ? (
        <label htmlFor={ackId} className="flex cursor-pointer items-start gap-3 text-sm text-ink">
          <input id={ackId} type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} disabled={importing} className="mt-0.5 size-4 accent-[var(--accent)]" />
          <span>
            Import the {count(plan.toAdd.length, 'valid expense', 'valid expenses')} and skip the {count(plan.invalid.length, 'row', 'rows')} listed above.
          </span>
        </label>
      ) : null}

      {mode === 'replace' && plan.toAdd.length > 0 ? (
        <div className="space-y-3 rounded-control border border-danger/40 bg-danger-soft p-3">
          <p className="flex items-start gap-2 text-sm text-ink">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
            <span>
              This permanently deletes the <strong>{count(existing.expenses.length, 'expense', 'expenses')}</strong>
              {plan.fullRestore ? `, ${count(existing.categories.length, 'category', 'categories')} and ${count(existing.budgets.length, 'budget', 'budgets')}` : ''} on this device. It can’t be undone
              unless you have a backup.
            </span>
          </p>
          {existing.expenses.length > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => void exportData('json')} disabled={exporting !== null || importing}>
              {exporting ? 'Preparing…' : 'Download a backup first'}
            </Button>
          ) : null}
          <div>
            <label htmlFor={confirmId} className="mb-1.5 block text-sm font-medium text-ink">
              Type {CONFIRM_WORD} to confirm
            </label>
            <input
              id={confirmId}
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={importing}
              className={controlClasses(false, 'h-10 max-w-xs uppercase')}
            />
          </div>
        </div>
      ) : null}

      {commitError ? (
        <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            Import failed and nothing was changed. {commitError}
          </span>
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center">
        <Button variant="ghost" onClick={onBack} disabled={importing} className="sm:mr-auto">
          Choose another file
        </Button>
        <Button variant="secondary" onClick={onDone} disabled={importing}>
          Cancel
        </Button>
        <Button variant={mode === 'replace' ? 'danger' : 'primary'} onClick={() => void handleImport()} disabled={!canImport} aria-busy={importing}>
          {importing
            ? 'Importing…'
            : mode === 'replace'
              ? `Replace with ${count(plan.toAdd.length, 'expense', 'expenses')}`
              : `Import ${count(plan.toAdd.length, 'expense', 'expenses')}`}
        </Button>
      </div>
    </div>
  )
}

function Stat({ label, value, detail, tone }: { label: string; value: number; detail?: string; tone?: 'accent' | 'danger' }) {
  return (
    <div className="rounded-control border border-line px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={cn('tabular text-xl font-semibold', tone === 'accent' && 'text-ink', tone === 'danger' && 'text-danger')}>
        {value.toLocaleString('en-IN')}
        {detail ? <span className="ml-1.5 text-xs font-normal text-muted">{detail}</span> : null}
      </dd>
    </div>
  )
}

function Notice({ tone, children }: { tone: 'warning' | 'info'; children: React.ReactNode }) {
  return (
    <p className={cn('mt-3 flex items-start gap-2 rounded-control px-3 py-2.5 text-sm', tone === 'warning' ? 'bg-warning-soft text-ink' : 'bg-elevated text-muted')}>
      {tone === 'warning' ? <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" /> : null}
      <span>{children}</span>
    </p>
  )
}
