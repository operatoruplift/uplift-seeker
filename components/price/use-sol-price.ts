import { useQuery } from '@tanstack/react-query'
import { fetchSolChart, fetchSolMarket, fetchSolPrices } from '@/lib/prices'

export function useSolPrices() {
  return useQuery({
    queryKey: ['coingecko', 'simple-price', 'solana'],
    queryFn: fetchSolPrices,
    refetchInterval: 60_000,
    staleTime: 30_000,
  })
}

export function useSolChart(vs: string) {
  return useQuery({
    queryKey: ['coingecko', 'market-chart', 'solana', vs],
    queryFn: () => fetchSolChart(vs),
    staleTime: 60_000,
  })
}

export function useSolMarket(vs: string) {
  return useQuery({
    queryKey: ['coingecko', 'markets', 'solana', vs],
    queryFn: () => fetchSolMarket(vs),
    staleTime: 60_000,
  })
}
