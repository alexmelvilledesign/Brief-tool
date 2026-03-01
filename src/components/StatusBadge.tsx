const styles: Record<string, string> = {
  PENDING: 'badge bg-gray-100 text-gray-600',
  ALLOCATED: 'badge bg-blue-100 text-blue-700',
  IN_PROGRESS: 'badge bg-purple-100 text-purple-700',
  COMPLETED: 'badge bg-green-100 text-green-700',
  CANCELLED: 'badge bg-red-100 text-red-600',
  PENDING_APPROVAL: 'badge bg-amber-100 text-amber-700',
  APPROVED: 'badge bg-green-100 text-green-700',
  REJECTED: 'badge bg-red-100 text-red-600',
}

export default function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, ' ')
  return <span className={styles[status] ?? 'badge bg-gray-100 text-gray-600'}>{label}</span>
}
