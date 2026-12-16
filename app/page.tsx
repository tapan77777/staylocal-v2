import Image from 'next/image'
import Link from 'next/link'
import { getPublicCatalogue } from '@/lib/public-catalogue'
import { brand, waLink } from '@/lib/config'
import PlannerSheet from '@/components/PlannerSheet'
import EnquiryForm from '@/components/EnquiryForm'
import s from './home.module.css'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: { absolute: 'StayLocal Trips — Treks, Tours & Travel Experiences' },
  description: 'Explore Himalayan treks, curated India tours and memorable group adventures with StayLocal. Discover authentic experiences and plan your next trip.',
  alternates: { canonical: `${brand.siteUrl}/` },
}

function regionOf(location: string, category: string): string {
  const l = (location || '').toLowerCase()
  if (l.includes('himachal') || l.includes('jibhi') || l.includes('tirthan') || l.includes('kasol') || l.includes('spiti') || l.includes('manali') || l.includes('shimla')) return 'Himachal Pradesh'
  if (l.includes('uttarakhand') || l.includes('rishikesh') || l.includes('nainital') || l.includes('mussoorie') || l.includes('dehradun') || l.includes('auli') || l.includes('kedar')) return 'Uttarakhand'
  if (l.includes('kashmir') || l.includes('srinagar') || l.includes('ladakh') || l.includes('leh')) return 'Kashmir & Ladakh'
  if (l.includes('rajasthan') || l.includes('jaipur') || l.includes('udaipur') || l.includes('jodhpur') || l.includes('jaisalmer')) return 'Rajasthan'
  if (l.includes('kerala') || l.includes('munnar') || l.includes('alleppey') || l.includes('wayanad')) return 'Kerala'
  if (l.includes('andaman') || l.includes('port blair') || l.includes('havelock') || l.includes('neil')) return 'Andaman Islands'
  if (l.includes('goa')) return 'Goa'
  if (l.includes('meghalaya') || l.includes('assam') || l.includes('sikkim') || l.includes('arunachal') || l.includes('nagaland') || l.includes('mizoram') || l.includes('tripura') || l.includes('manipur') || l.includes('shillong') || l.includes('gangtok')) return 'Northeast India'
  if (l.includes('karnataka') || l.includes('coorg') || l.includes('chikmagalur')) return 'Karnataka'
  if (l.includes('maharashtra') || l.includes('mumbai')) return 'Maharashtra'
  if (category) return category
  return location
}


const categories = [
  { title: 'Treks', href: '/treks', photo: '/images/mountain-trail.jpg', text: 'High mountain trails' },
  { title: 'Tours', href: '/tours', photo: '/images/island-shore.jpg', text: 'Local stays and escapes' },
  { title: 'Adventures', href: '/adventures', photo: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=960&q=80', text: 'From river rapids to coral reefs' },
]
const reasons = [
  ['Local knowledge', 'We help you choose where to stay, when to visit and what to leave time for.'],
  ['Clear costs', 'See what’s included and what costs extra before you book.'],
  ['Your pace', 'Tell us who’s coming and how you like to travel. We’ll shape the days around you.'],
  ['Human support', 'Talk to our team directly, from your first question to departure day.'],
]
const paths = {
  peaks: 'M1 18 9 5l5 8 3-5 6 10M6 18h12',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  check: 'M4 12l5 5L20 6',
}
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export default async function Home() {
  const trips = await getPublicCatalogue()
  // Prefer one of each kind, then distinct legacy categories, then newest remaining trips.
  const kinds = new Map<string, typeof trips[number]>()
  const styles = new Map<string, typeof trips[number]>()
  for (const trip of trips) {
    const style = trip.category.trim().toLowerCase()
    const kind = trip.productKind ?? (style === 'trek' ? 'TREK' : 'TOUR')
    if (!kinds.has(kind)) kinds.set(kind, trip)
    if (style && !styles.has(style)) styles.set(style, trip)
  }
  const featured = [...new Set([...kinds.values(), ...styles.values(), ...trips])].slice(0, 3)
  const regions = new Set(trips.map(t => regionOf(t.location, t.category)).filter(Boolean))
  const chat = waLink('Hi StayLocal! I’d like help planning a trip.')
  const wordmark = <a className={s.brand} href="#home" aria-label="StayLocal home"><Icon name="peaks" />Stay<span>Local</span></a>
  return (
    <div className={s.home} id="home">
      <a className={s.skip} href="#main-content">Skip to content</a>
      <header><div className={s.wrap}>
        {wordmark}
        <nav aria-label="Main">
          {categories.map(c => <Link key={c.href} href={c.href}>{c.title}</Link>)}
          <Link href="/about">About us</Link>
        </nav>
        <a className={s.plan} href="#enquiry">Plan a trip <Icon name="up" /></a>
        <Link className={s.mobileLink} href="/trips"><Icon name="search" />Find trips</Link>
      </div></header>
      <main id="main-content">
        <section className={s.hero} aria-labelledby="intro">
          <Image src="/images/himalayan-peaks.jpg" alt="" fill sizes="(min-width: 1300px) 1232px, 100vw" preload />
          <div>
            <h1 id="intro">Go beyond<br /> the <em>ordinary.</em></h1>
            <p>See India through local eyes, with a trip planned around you.</p>
            <a className={s.primary} href="#explore">Explore experiences <Icon name="arrow" /></a>
          </div>
        </section>
        <section id="explore" className={s.wrap}>
          <div className={s.heading} id="destinations"><h2>How will you explore?</h2></div>
          <div className={s.categories}>
            {categories.map(c => (
              <Link className={s.category} key={c.href} href={c.href}>
                <Image src={c.photo} alt="" fill sizes={c.title === 'Adventures' ? '(min-width: 768px) 48vw, 100vw' : '50vw'} />
                <div><h3>{c.title}</h3><p>{c.text}</p></div><Icon name="up" />
              </Link>
            ))}
          </div>
        </section>
        {featured.length > 0 && <section className={s.wrap}>
          <div className={s.heading}><h2>Trips to inspire you</h2><Link href="/trips">View all <Icon name="arrow" /></Link></div>
          <div className={s.picks}>
            {featured.map(t => {
              const src = t.image || categories[t.productKind === 'TREK' ? 0 : t.productKind === 'ACTIVITY' ? 2 : 1].photo
              return <Link key={t.slug} className={s.card} href={t.publicPath}>
                <div className={s.photo}><Image src={src} alt="" fill sizes="(min-width: 768px) 32vw, 112px" unoptimized={!src.startsWith('/') && !src.startsWith('https://images.unsplash.com/')} /></div>
                <div className={s.info}>
                  <p>{t.durationRange || t.duration}</p>
                  <h3>{t.title}</h3>
                  <p className={s.place}>{t.location}</p>
                  <div>{t.enquiryOnly || t.priceOnRequest || !(t.price > 0) ? 'Ask for pricing' : <>From <strong>₹{t.price.toLocaleString('en-IN')}</strong> per person</>}</div>
                </div>
                <Icon name="arrow" />
              </Link>
            })}
          </div>
        </section>}
        <section className={s.why}>
          <div className={s.wrap}>
            <div className={s.story}>
              <h2>Why StayLocal?</h2>
              <p>Founded by Tapan Naik, StayLocal plans private and small-group journeys across India.</p>
              <Link href="/about">Meet StayLocal <Icon name="arrow" /></Link>
            </div>
            <div className={s.reasons}>{reasons.map(([title, text]) => <div key={title}><Icon name="check" /><h3>{title}</h3><p>{text}</p></div>)}</div>
          </div>
        </section>
        <div id="how-it-works">
          <EnquiryForm trips={trips.map(({ slug, title }) => ({ slug, title }))} />
        </div>
      </main>
      <footer className={s.wrap}>
        {wordmark}
        <nav aria-label="Footer">
          <Link href="/about">About</Link><Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cancellation">Cancellations</Link>
        </nav>
        <a className={s.desktopChat} href={chat}>WhatsApp <Icon name="up" /></a>
      </footer>
      <PlannerSheet destinations={Array.from(regions, key => ({ key, label: key }))} />
    </div>
  )
}
