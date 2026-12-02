import { redirect } from 'next/navigation'
import { getAdminFromCookies } from '@/lib/auth'

export default async function AdminPage() {
  const isAdmin = await getAdminFromCookies()
  if (isAdmin) {
    redirect('/admin/dashboard')
  } else {
    redirect('/admin/login')
  }
}
