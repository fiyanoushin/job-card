// Display helpers shared by the screens.

/** "2026-12-16" -> "16/12/2026" */
export function formatDate(value) {
  if (!value) return ''
  const [y, m, d] = value.split('-')
  return `${d}/${m}/${y}`
}

/** "14:30:00" -> "02:30 PM" */
export function formatTime(value) {
  if (!value) return ''
  const [h, m] = value.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

/** "1500.5" -> "₹1,500.50" */
export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return ''
  return rupees.format(Number(value))
}

/** Today's date in the browser's time zone, as "YYYY-MM-DD". */
export function today() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

const amount = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "55555" -> "55,555.00" (no ₹ sign, for narrow printed columns) */
export function formatAmount(value) {
  if (value === null || value === undefined || value === '') return ''
  return amount.format(Number(value))
}
