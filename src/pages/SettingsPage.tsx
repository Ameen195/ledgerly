import { DataToolsCard } from '../components/data/DataToolsCard'
import { CategoryManager } from '../components/settings/CategoryManager'
import { CurrencySettings } from '../components/settings/CurrencySettings'
import { StorageStatusCard } from '../components/settings/StorageStatusCard'
import { ThemeSettings } from '../components/settings/ThemeSettings'
import { Card, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { PageContentSkeleton } from '../components/ui/Skeleton'
import { useCategories, useCategoryUsage, useStoredCurrency } from '../hooks/useData'
import { useBackupState } from '../hooks/useDataTransfer'
import { useStorageInfo } from '../hooks/useStorageInfo'

export default function SettingsPage() {
  const builtAt = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(__BUILD_TIME__))

  // The page loads the data its cards need and shows them together once all of
  // it is ready, so a card filling in never pushes the cards below it (layout shift).
  const categories = useCategories()
  const usage = useCategoryUsage()
  const backup = useBackupState()
  const currency = useStoredCurrency()
  const { info: storageInfo, refresh: refreshStorage } = useStorageInfo()

  const ready = categories !== undefined && usage !== undefined && backup !== undefined && currency !== undefined && storageInfo !== undefined

  return (
    <>
      <title>Settings · Ledgerly</title>
      <PageHeader title="Settings" description="Appearance, currency, categories and your data." />
      {!ready ? (
        <PageContentSkeleton label="Loading settings" columns="single" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
          <div className="space-y-4 lg:space-y-5">
            <ThemeSettings />
            <CurrencySettings currency={currency} />
            <DataToolsCard backup={backup} />
          </div>
          <div className="space-y-4 lg:space-y-5">
            <CategoryManager categories={categories} usage={usage} />
            <StorageStatusCard info={storageInfo} refresh={refreshStorage} />
            <Card as="section" aria-labelledby="about-title">
              <CardHeader id="about-title" title="About" description="Ledgerly works offline. No account, no tracking, no server." />
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                <dt className="text-muted">Version</dt>
                <dd className="tabular text-ink">{__APP_VERSION__}</dd>
                <dt className="text-muted">Built</dt>
                <dd className="tabular text-ink" data-testid="build-time">
                  {builtAt}
                </dd>
              </dl>
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
