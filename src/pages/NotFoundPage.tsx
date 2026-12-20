import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Layout from '@/src/components/Layout'
import { Button } from '@/src/components/ui/button'
import { locale } from '@/src/components/layout/locale'
import { applyPageMeta } from '@/src/lib/pageMeta'

// Any address the app has no page for. Hosts answer these with the app shell and a 200, so the page marks itself noindex to keep
// retired or made-up URLs out of search and AI indexes (it replaces the earlier redirect of every unknown path to the homepage).
export default function NotFoundPage() {
  useEffect(() => applyPageMeta({ noindex: true }), [])
  return (
    <Layout className="py-16">
      <div className="mx-auto max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold text-foreground">{locale.labels.pageNotFound}</h1>
        <p className="text-sm text-muted-foreground">{locale.labels.pageNotFoundBody}</p>
        <Button asChild><Link to="/">{locale.labels.home}</Link></Button>
      </div>
    </Layout>
  )
}
