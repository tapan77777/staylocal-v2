import { adminAccess } from '@/lib/admin-access'
import { activitySystemEnabled, activityWritesEnabled } from '@/lib/activities/flags'

export async function GET() {
  const access = await adminAccess('content')
  if (!access.ok) return access.response

  return Response.json(
    {
      enabled: activitySystemEnabled(),
      writable: activityWritesEnabled(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
