import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import DOMPurify from 'dompurify'
import Layout from '../components/Layout'
import { HeroTitle } from '../components/motion/HeroStage'
import { Reveal } from '../components/motion/Effects'
import NotFoundPage from './NotFoundPage'
import { getPageLayer, type PageLayer } from '@/api/layers'

const BODY =
  'mx-auto max-w-3xl text-lg leading-relaxed [&_a]:text-coffee-accent [&_a]:underline [&_h1]:font-display [&_h1]:text-3xl [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-6 [&_h3]:font-semibold [&_img]:my-6 [&_img]:rounded-2xl [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_ul]:list-disc [&_ul]:pl-6'

/** /p/:slug: a page whose title and text come from a Tradly layer of type "page". */
export default function LayerPage() {
  const { slug = '' } = useParams()
  const [page, setPage] = useState<PageLayer | null | undefined>(undefined)

  useEffect(() => {
    let live = true
    setPage(undefined)
    getPageLayer(slug)
      .then((found) => live && setPage(found))
      .catch(() => live && setPage(null))
    return () => {
      live = false
    }
  }, [slug])

  if (page === null) return <NotFoundPage />
  return (
    <Layout className="py-8">
      {page && (
        <>
          <section className="mb-10 rounded-3xl bg-coffee-primary px-6 py-20 text-center text-coffee-primary-foreground">
            <HeroTitle text={page.title} className="font-display text-4xl font-bold md:text-6xl" />
          </section>
          <Reveal>
            <article className={BODY} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(page.content ?? '') }} />
          </Reveal>
        </>
      )}
    </Layout>
  )
}
