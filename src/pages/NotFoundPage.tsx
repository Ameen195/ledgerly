import { ButtonLink } from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <section className="grid min-h-[50dvh] place-items-center text-center">
      <title>Page not found · Ledgerly</title>
      <div>
        <p className="text-sm font-medium text-accent">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page doesn’t exist</h1>
        <p className="mt-2 text-sm text-muted">The link may be broken, or the page was moved.</p>
        <ButtonLink to="/" className="mt-6">
          Back to dashboard
        </ButtonLink>
      </div>
    </section>
  )
}
