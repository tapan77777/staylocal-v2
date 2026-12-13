import { cache } from 'react'
import type { Prisma } from '@prisma/client'

import { prisma } from '@/lib/prisma'
import { AdminError } from '@/lib/admin-errors'
import { activitySystemEnabled, activityWritesEnabled } from './flags'
import { PREVIEW_ACTIVITIES } from './preview-data'
import {
  activityOptionPackageSlug,
  activityPublicationProblems,
  activityWriteSchema,
  confirmedActivityOptionPrice,
  decodeActivityConfig,
  type ActivityRecord,
  type ActivityWrite,
  type AdminActivityRecord,
} from './schema'

const include = { trip: { include: { packages: true } }, package: true } as const

function asRecord(
  row: Prisma.ActivityContentGetPayload<{ include: typeof include }>,
  sessions: Awaited<ReturnType<typeof prisma.activitySession.findMany>>,
): ActivityRecord {
  const content = decodeActivityConfig(row.config).content
  const mappedSessions: ActivityRecord['sessions'] = sessions.map(item => ({
    id: item.id,
    key: item.key,
    label: item.label,
    startTime: item.startTime,
    endTime: item.endTime,
    status: item.status as ActivityRecord['sessions'][number]['status'],
    priceAdult: item.priceAdult,
    maxGuests: item.maxGuests,
    notes: item.notes,
  }))
  const options = content.pricingOptions.flatMap(option => {
    const pkg = row.trip.packages?.find(p => p.slug === activityOptionPackageSlug(option.key))
    return pkg ? [{ ...option, packageId: pkg.id }] : []
  })
  return {
    id: row.tripId,
    packageId: row.packageId,
    title: row.trip.title,
    slug: row.trip.slug,
    summary: row.trip.subtitle,
    destination: row.trip.location,
    startingPrice: row.package.priceOnRequest ? null : row.package.priceAdult,
    status: row.trip.status,
    updatedAt: row.updatedAt.toISOString(),
    content,
    sessions: mappedSessions,
    options,
  }
}

export async function readAdminActivity(id: number): Promise<AdminActivityRecord | null> {
  if (!activitySystemEnabled()) return null
  const classification = await prisma.tripClassification.findUnique({ where: { tripId: id } })
  if (classification?.kind !== 'ACTIVITY') return null
  const row = await prisma.activityContent.findUnique({ where: { tripId: id }, include })
  if (!row) return null
  const sessions = await prisma.activitySession.findMany({ where: { tripId: id }, orderBy: { key: 'asc' } })
  return {
    ...asRecord(row, sessions),
    privatePricing: decodeActivityConfig(row.config).privatePricing,
  }
}

export const getPublishedActivities = cache(async (): Promise<ActivityRecord[]> => {
  if (!activitySystemEnabled()) {
    // Allow non-production local UI preview before DB upgrade & flag activation; stay empty in test/prod.
    if (process.env.NODE_ENV === 'development' && process.env.VERCEL_ENV !== 'production') {
      return PREVIEW_ACTIVITIES
    }
    return []
  }

  const rows = await prisma.activityContent.findMany({
    where: {
      trip: { status: 'published', classification: { kind: 'ACTIVITY' } },
      package: { status: 'published' },
    },
    include,
    orderBy: { updatedAt: 'desc' },
  })
  const ids = rows.map(r => r.tripId)
  const sessions = ids.length
    ? await prisma.activitySession.findMany({ where: { tripId: { in: ids } }, orderBy: { key: 'asc' } })
    : []

  return rows
    .map(row => {
      const record = asRecord(row, sessions.filter(s => s.tripId === row.tripId))
      const publicOptions = record.options
        .filter(o => o.status === 'published' && row.trip.packages.some(p => p.id === o.packageId && p.status === 'published'))
        .map(o => {
          const confirmed = confirmedActivityOptionPrice(o, record.content.enquiryOnly)
          const pkg = row.trip.packages.find(p => p.id === o.packageId)!
          const sellingPrice = confirmed !== null && !pkg.priceOnRequest && pkg.priceAdult === confirmed ? confirmed : null
          return { ...o, sellingPrice, priceVerified: sellingPrice !== null }
        })
      const prices = publicOptions.map(o => o.sellingPrice).filter((p): p is number => p !== null && p > 0)
      const startingPrice = record.content.enquiryOnly
        ? null
        : record.content.pricingOptions.length
          ? prices.length
            ? Math.min(...prices)
            : null
          : record.startingPrice

      return {
        ...record,
        startingPrice,
        options: publicOptions,
        content: {
          ...record.content,
          pricingOptions: publicOptions.map(o => ({
            key: o.key,
            label: o.label,
            summary: o.summary,
            status: o.status,
            sellingPrice: o.sellingPrice,
            priceVerified: o.priceVerified,
            inclusions: o.inclusions,
          })),
        },
      }
    })
    .filter(item => !item.content.previewOnly)
})

export const getPublishedActivity = cache(async (slug: string): Promise<ActivityRecord | null> => {
  const list = await getPublishedActivities()
  return list.find(item => item.slug === slug) ?? null
})

export async function saveActivity(input: unknown, id?: number): Promise<AdminActivityRecord> {
  if (!activityWritesEnabled()) {
    throw new AdminError(
      'Adventure activity storage is not enabled for writing. Apply the reviewed upgrade to the intended database first.',
      503,
    )
  }

  const parsed = activityWriteSchema.safeParse(input)
  if (!parsed.success) {
    throw new AdminError(
      `Check ${parsed.error.issues[0]?.path.join('.') || 'payload'}: ${parsed.error.issues[0]?.message}`,
      400,
    )
  }

  const data = parsed.data
  data.content.highlights = data.content.highlights.filter(Boolean)
  data.content.inclusions = data.content.inclusions.filter(Boolean)
  data.content.exclusions = data.content.exclusions.filter(Boolean)
  data.content.whatToCarry = data.content.whatToCarry.filter(Boolean)
  data.content.medicalRestrictions = data.content.medicalRestrictions.filter(Boolean)
  data.content.pricingOptions = data.content.pricingOptions.map(o => ({
    ...o,
    inclusions: o.inclusions.filter(Boolean),
  }))

  if (data.status === 'published') {
    if (!data.publishConfirmed) {
      throw new AdminError('Review and explicitly confirm this activity before publishing.', 409)
    }
    const problems = activityPublicationProblems(data)
    if (problems.length) throw new AdminError(problems.join(' '), 422)
  }

  const tripId = await prisma.$transaction(
    async tx => {
      const old = id
        ? await tx.activityContent.findUnique({
            where: { tripId: id },
            include: { trip: { include: { classification: true } } },
          })
        : null

      if (id && (!old || old.trip.classification?.kind !== 'ACTIVITY')) {
        throw new AdminError('This record is not a standalone adventure activity.', 409)
      }
      if (old && (!data.expectedUpdatedAt || old.updatedAt.toISOString() !== data.expectedUpdatedAt)) {
        throw new AdminError('This activity changed since you opened it. Reload before saving.', 409)
      }
      if (old && old.trip.slug !== data.slug) {
        throw new AdminError('Existing public slugs are protected.', 409)
      }
      if (
        old &&
        input &&
        typeof input === 'object' &&
        !('privatePricing' in input)
      ) {
        data.privatePricing = decodeActivityConfig(old.config).privatePricing
      }
      if (
        old &&
        decodeActivityConfig(old.config).content.pricingOptions.some(
          o => !data.content.pricingOptions.some(next => next.key === o.key),
        )
      ) {
        throw new AdminError(
          'Saved activity options cannot be removed or renamed. Mark them draft to preserve booking history.',
          409,
        )
      }

      const optionPrices = data.content.pricingOptions
        .map(o => confirmedActivityOptionPrice(o, data.content.enquiryOnly))
        .filter((p): p is number => p !== null)
      const basePrice = data.content.pricingOptions.length
        ? optionPrices.length
          ? Math.min(...optionPrices)
          : null
        : data.startingPrice

      const tripData = activityIdentity({ ...data, startingPrice: basePrice })
      const trip = old
        ? await tx.trip.update({ where: { id }, data: tripData })
        : await tx.trip.create({
            data: { ...tripData, slug: data.slug, type: 'enquiry' },
          })

      const packageData = {
        label: data.title,
        days: 1,
        nights: 0,
        priceAdult: data.content.pricingOptions.length ? 0 : data.startingPrice ?? 0,
        priceOnRequest: data.content.pricingOptions.length > 0 || data.startingPrice === null,
        priceBasis: 'per person',
        status: data.status,
        image: data.content.hero.src,
        itinerary: JSON.stringify(
          data.content.steps.map(s => ({
            day: `Step ${s.step}`,
            title: s.title,
            desc: s.detail,
          })),
        ),
        inclusions: JSON.stringify(data.content.inclusions),
        exclusions: JSON.stringify(data.content.exclusions),
      }

      const canonicalPackage = old
        ? await tx.tripPackage.update({ where: { id: old.packageId }, data: packageData })
        : await tx.tripPackage.create({
            data: { ...packageData, tripId: trip.id, slug: 'activity-standard' },
          })

      for (const [sortOrder, option] of data.content.pricingOptions.entries()) {
        const confirmed = confirmedActivityOptionPrice(option, data.content.enquiryOnly)
        const optionPayload = {
          ...packageData,
          label: option.label,
          priceAdult: confirmed ?? 0,
          priceOnRequest: confirmed === null,
          status: data.status === 'published' && option.status === 'published' ? 'published' : 'draft',
          inclusions: JSON.stringify(option.inclusions),
          sortOrder: sortOrder + 1,
        }
        await tx.tripPackage.upsert({
          where: { tripId_slug: { tripId: trip.id, slug: activityOptionPackageSlug(option.key) } },
          create: { ...optionPayload, tripId: trip.id, slug: activityOptionPackageSlug(option.key) },
          update: optionPayload,
        })
      }

      await tx.tripClassification.upsert({
        where: { tripId: trip.id },
        create: { tripId: trip.id, kind: 'ACTIVITY' },
        update: {},
      })

      await tx.activityContent.upsert({
        where: { tripId: trip.id },
        create: {
          tripId: trip.id,
          packageId: canonicalPackage.id,
          config: {
            storageVersion: 1,
            content: data.content,
            privatePricing: data.privatePricing,
          } as Prisma.InputJsonValue,
        },
        update: {
          config: {
            storageVersion: 1,
            content: data.content,
            privatePricing: data.privatePricing,
          } as Prisma.InputJsonValue,
        },
      })

      const existingSessions = await tx.activitySession.findMany({ where: { tripId: trip.id } })
      if (data.sessions.some(s => s.id && !existingSessions.some(e => e.id === s.id))) {
        throw new AdminError('A session slot does not belong to this activity.', 400)
      }
      if (existingSessions.some(s => !data.sessions.some(next => next.id === s.id))) {
        throw new AdminError(
          'Existing activity sessions cannot be deleted. Mark them ARCHIVED to preserve booking history.',
          409,
        )
      }

      for (const session of data.sessions) {
        const sessionPayload = {
          key: session.key,
          label: session.label,
          startTime: session.startTime,
          endTime: session.endTime,
          status: session.status,
          priceAdult: session.priceAdult,
          maxGuests: session.maxGuests,
          notes: session.notes,
        }
        if (session.id) {
          await tx.activitySession.update({ where: { id: session.id }, data: sessionPayload })
        } else {
          await tx.activitySession.create({ data: { ...sessionPayload, tripId: trip.id } })
        }
      }

      return trip.id
    },
    { isolationLevel: 'Serializable', maxWait: 10_000, timeout: 30_000 },
  )

  return (await readAdminActivity(tripId))!
}

function activityIdentity(a: ActivityWrite) {
  return {
    title: a.title,
    subtitle: a.summary,
    location: a.destination,
    category: a.content.activityType,
    duration: a.content.durationLabel,
    difficulty: a.content.thrillLevel,
    price: a.startingPrice ?? 0,
    status: a.status,
    image: a.content.hero.src,
    gallery: JSON.stringify(a.content.gallery.map(m => m.src)),
    route: a.content.hubLocation,
    highlights: JSON.stringify(a.content.highlights),
    included: JSON.stringify(a.content.inclusions),
    notIncluded: JSON.stringify(a.content.exclusions),
    faqs: JSON.stringify(a.content.faqs),
  }
}
