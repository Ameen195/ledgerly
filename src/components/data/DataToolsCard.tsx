import { Download, FileJson, FileSpreadsheet, Upload } from 'lucide-react'
import { useState } from 'react'
import { useExport, type BackupState } from '../../hooks/useDataTransfer'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { ImportDialog } from './ImportDialog'

function describeLastBackup(days: number | null): string {
  if (days === null) return 'You haven’t downloaded a backup yet.'
  if (days === 0) return 'Last backup: today.'
  if (days === 1) return 'Last backup: yesterday.'
  return `Last backup: ${days} days ago.`
}

/** Export (JSON backup / CSV) and import, on the Settings page. */
export function DataToolsCard({ backup }: { backup: BackupState }) {
  const { exportData, busy } = useExport()
  const [importOpen, setImportOpen] = useState(false)
  const empty = backup.expenseCount === 0

  return (
    <Card as="section" aria-labelledby="data-title">
      <CardHeader
        id="data-title"
        title="Your data"
        description="Everything is stored only in this browser. Download a backup regularly; it’s the only copy that survives clearing browser data or losing this device."
      />

      {/* Two short lines (not one long one) so the text never wraps differently and moves the card. */}
      <p className="mb-4 text-sm text-ink" aria-live="polite">
        {backup.expenseCount.toLocaleString('en-IN')} {backup.expenseCount === 1 ? 'expense' : 'expenses'} saved on this device
        <br />
        <span className="text-muted">{empty ? 'Add an expense to enable export.' : describeLastBackup(backup.daysSinceBackup)}</span>
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-control border border-line p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <FileJson aria-hidden="true" className="size-4 text-accent" /> JSON backup
          </p>
          <p className="mt-1 text-xs text-muted">Complete: expenses, categories, budgets and currency. Use this to restore or move to another device.</p>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => void exportData('json')}
            disabled={busy !== null || empty}
            aria-busy={busy === 'json'}
            leadingIcon={<Download aria-hidden="true" className="size-4" />}
          >
            {busy === 'json' ? 'Preparing…' : 'Download backup'}
          </Button>
        </div>
        <div className="rounded-control border border-line p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <FileSpreadsheet aria-hidden="true" className="size-4 text-accent" /> CSV spreadsheet
          </p>
          <p className="mt-1 text-xs text-muted">Expenses only (date, amount, category, note), for Excel or Google Sheets.</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => void exportData('csv')}
            disabled={busy !== null || empty}
            aria-busy={busy === 'csv'}
            leadingIcon={<Download aria-hidden="true" className="size-4" />}
          >
            {busy === 'csv' ? 'Preparing…' : 'Download CSV'}
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-ink">Import</p>
          <p className="text-xs text-muted">From a Ledgerly backup (.json) or a CSV with date, amount and category columns. You’ll see a preview first.</p>
        </div>
        <Button variant="secondary" onClick={() => setImportOpen(true)} leadingIcon={<Upload aria-hidden="true" className="size-4" />} className="shrink-0">
          Import file…
        </Button>
      </div>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </Card>
  )
}
