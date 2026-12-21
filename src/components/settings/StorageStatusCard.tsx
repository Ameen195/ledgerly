import { HardDrive, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import { useState } from 'react'
import { requestPersistence, type PersistenceStatus } from '../../db/persistence'
import type { StorageInfo } from '../../hooks/useStorageInfo'
import { describeStorageUsage } from '../../lib/storage'
import { toast } from '../../store/toastStore'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { ProgressBar } from '../ui/ProgressBar'

const STATUS_COPY: Record<PersistenceStatus, { title: string; body: string }> = {
  granted: {
    title: 'Persistent storage is on',
    body: 'The browser won’t clear your data on its own to free up space.',
  },
  'not-granted': {
    title: 'Persistent storage is off',
    body: 'If the device runs low on space, the browser may clear site data, including your expenses. Browsers usually grant this to installed apps and sites you use often.',
  },
  unsupported: {
    title: 'Persistent storage isn’t available',
    body: 'This browser doesn’t let sites ask for it. Your data is still saved, but keep regular backups.',
  },
}

/** Persistent-storage permission and usage, where the browser reports them. Data comes from useStorageInfo (on the page). */
export function StorageStatusCard({ info, refresh }: { info: StorageInfo; refresh: () => Promise<void> }) {
  const [requesting, setRequesting] = useState(false)

  const handleRequest = async () => {
    setRequesting(true)
    const result = await requestPersistence()
    await refresh()
    setRequesting(false)
    if (result === 'granted') toast.success('Persistent storage is on.')
    else toast.info('The browser didn’t grant persistent storage. Installing Ledgerly as an app usually helps. Keep downloading backups.')
  }

  const StatusIcon = info.status === 'granted' ? ShieldCheck : info.status === 'not-granted' ? ShieldAlert : ShieldQuestion
  const usage = info.estimate ? describeStorageUsage(info.estimate.usageBytes, info.estimate.quotaBytes) : null

  return (
    <Card as="section" aria-labelledby="storage-title">
      <CardHeader id="storage-title" title="Storage" description="Where your data lives: this browser, on this device." />

      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={
              info.status === 'granted'
                ? 'grid size-9 shrink-0 place-items-center rounded-full bg-success-soft text-success'
                : 'grid size-9 shrink-0 place-items-center rounded-full bg-warning-soft text-warning'
            }
          >
            <StatusIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink" data-testid="persistence-status">
              {STATUS_COPY[info.status].title}
            </p>
            <p className="mt-0.5 text-sm text-muted">{STATUS_COPY[info.status].body}</p>
            {info.status === 'not-granted' ? (
              <Button size="sm" variant="secondary" className="mt-2" onClick={() => void handleRequest()} disabled={requesting} aria-busy={requesting}>
                {requesting ? 'Asking…' : 'Ask the browser to keep my data'}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="border-t border-line pt-4">
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <HardDrive aria-hidden="true" className="size-4 text-muted" /> Space used
          </p>
          {usage ? (
            <>
              <p className="mt-1 text-sm text-muted" data-testid="storage-usage">
                <span className="tabular text-ink">{usage.usedLabel}</span> used
                {usage.ratio !== null ? (
                  <>
                    {' '}
                    of about <span className="tabular text-ink">{usage.quotaLabel}</span> this site may use
                  </>
                ) : null}
                . Includes the app’s offline files.
              </p>
              {usage.ratio !== null ? (
                <ProgressBar
                  className="mt-2"
                  value={usage.ratio}
                  label="Storage used"
                  valueText={`${usage.usedLabel} of ${usage.quotaLabel}`}
                  tone={usage.ratio > 0.9 ? 'danger' : 'accent'}
                />
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-sm text-muted" data-testid="storage-usage">
              This browser doesn’t report how much space is used.
            </p>
          )}
        </div>

        <p className="rounded-control bg-elevated px-3 py-2.5 text-xs text-muted">
          Even with persistent storage, your data is removed if you clear this site’s data, use private browsing, uninstall the browser or reset the
          device. A downloaded backup is the only copy that survives that.
        </p>
      </div>
    </Card>
  )
}
