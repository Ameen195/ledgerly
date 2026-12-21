import { CloudOff } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'
import { toast } from '../../store/toastStore'

/**
 * Tells people they are offline, and that this is fine: everything still
 * works and saves to the device. Announces "back online" when it returns.
 */
export function OfflineBanner() {
  const online = useOnlineStatus()
  const wasOffline = useRef(false)

  useEffect(() => {
    if (!online) wasOffline.current = true
    else if (wasOffline.current) {
      wasOffline.current = false
      toast.info('You’re back online.')
    }
  }, [online])

  return (
    <div role="status" aria-live="polite">
      {online ? null : (
        <div className="mb-4 flex items-start gap-3 rounded-card border border-line bg-elevated px-4 py-3 text-sm lg:mb-6">
          <CloudOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
          <p className="text-muted">
            <span className="font-medium text-ink">You’re offline.</span> Everything still works, and your changes are saved on
            this device.
          </p>
        </div>
      )}
    </div>
  )
}
