const styles: Record<string, string> = {
  URGENT: 'badge bg-red-100 text-red-700',
  HIGH: 'badge bg-orange-100 text-orange-700',
  MEDIUM: 'badge bg-yellow-100 text-yellow-700',
  LOW: 'badge bg-green-100 text-green-700',
}

export default function PriorityBadge({ priority }: { priority: string }) {
  return <span className={styles[priority] ?? 'badge bg-gray-100 text-gray-600'}>{priority}</span>
}
