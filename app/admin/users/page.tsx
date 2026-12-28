import { prisma } from '@/lib/prisma'
import AdminUsersTable from '@/components/admin/AdminUsersTable'
import { requireAdmin } from '@/lib/requireAdmin'

export const dynamic = 'force-dynamic'

export default async function AdminUsers() {
  const session = await requireAdmin('admin')
  const currentUserId = Number((session.user as { id?: string } | undefined)?.id) || null
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  })

  const rows = users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAtLabel: new Date(u.createdAt).toLocaleDateString('en-IN'),
  }))

  return (
    <>
      <h1 style={{ fontFamily: 'var(--font-playfair)', fontSize: 26, fontWeight: 700, marginBottom: 16 }}>Users</h1>
      <AdminUsersTable users={rows} currentUserId={currentUserId} />
    </>
  )
}
