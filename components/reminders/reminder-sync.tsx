import { useEffect } from 'react'
import { useSolPrices } from '@/components/price/use-sol-price'
import { loadCommitments } from '@/lib/commitments'
import { fiatValue, formatFiat } from '@/lib/format'
import { cancelDailyReminders, ensureReminderChannel, refreshDailyReminder, reminderBody } from '@/lib/reminders'

export function ReminderSync() {
  const prices = useSolPrices()

  useEffect(() => {
    void ensureReminderChannel()
  }, [])

  useEffect(() => {
    const book = prices.data
    if (!book) return
    let cancelled = false
    void (async () => {
      const [latest] = await loadCommitments()
      if (cancelled) return
      if (!latest || latest.proofs.length >= latest.days) {
        await cancelDailyReminders()
        return
      }
      const code = latest.fiat.toLowerCase()
      const price = book.prices[code]
      if (price == null) return
      const body = reminderBody(
        formatFiat(fiatValue(latest.depositSol, price, code), code),
        latest.proofHour,
        latest.proofMinute,
      )
      await refreshDailyReminder({ body, hour: latest.proofHour, minute: latest.proofMinute })
    })()
    return () => {
      cancelled = true
    }
  }, [prices.data])

  return null
}
