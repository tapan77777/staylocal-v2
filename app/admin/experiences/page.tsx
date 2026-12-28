import { prisma } from '@/lib/prisma'
import AddExperience from '@/components/admin/AddExperience'
import AdminExperiencesTable from '@/components/admin/AdminExperiencesTable'
import { requireAdmin } from '@/lib/requireAdmin'
import styles from '../admin-shell.module.css'

export const dynamic = 'force-dynamic'

export default async function AdminExperiences() {
  const session = await requireAdmin()
  const canDelete = (session.user as { role?: string } | undefined)?.role === 'admin'
  const experiences = await prisma.experience.findMany({ orderBy: { createdAt: 'desc' } })

  const rows = experiences.map(e => ({
    id: e.id,
    title: e.title,
    location: e.location,
    category: e.category,
    status: e.status,
  }))

  return (
    <>
      <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 20 }}>Experiences</h1>
      <div className={styles.twoCol}>
        <AdminExperiencesTable experiences={rows} canDelete={canDelete} />
        <AddExperience />
      </div>
    </>
  )
}
