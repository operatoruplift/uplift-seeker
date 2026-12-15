import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isCurrencyCode, type CurrencyCode } from '@/constants/currencies'
import { currencyFromLocale } from '@/lib/locale-currency'

const STORAGE_KEY = 'uplift-pulse.currency.v1'

type CurrencyContextValue = {
  currency: CurrencyCode
  setCurrency: (code: CurrencyCode) => void
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(currencyFromLocale)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY)
      if (!cancelled && saved && isCurrencyCode(saved)) setCurrencyState(saved)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code)
    void AsyncStorage.setItem(STORAGE_KEY, code)
  }, [])

  const value = useMemo(() => ({ currency, setCurrency }), [currency, setCurrency])
  return <CurrencyContext value={value}>{children}</CurrencyContext>
}

export function useCurrency() {
  const value = use(CurrencyContext)
  if (!value) throw new Error('useCurrency must be used inside CurrencyProvider')
  return value
}
