import { useEffect } from 'react'

export default function Admin() {
  useEffect(() => {
    window.location.href = '/admin.html'
  }, [])

  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Opening admin portal...</p>
    </div>
  )
}
