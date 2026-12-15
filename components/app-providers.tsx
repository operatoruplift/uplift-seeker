import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MobileWalletProvider } from '@wallet-ui/react-native-web3js'
import { PropsWithChildren } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from '@/components/auth/auth-provider'
import { ClusterProvider, useCluster } from '@/components/cluster/cluster-provider'
import { AppTheme } from '@/components/app-theme'
import { CurrencyProvider } from '@/components/price/currency-provider'
import { ReminderSync } from '@/components/reminders/reminder-sync'
import { AppConfig } from '@/constants/app-config'

const identity = { name: 'Uplift Pulse', uri: AppConfig.uri, icon: 'icon.png' }
const queryClient = new QueryClient()

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <AppTheme>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <CurrencyProvider>
            <ClusterProvider>
              <SolanaProvider>
                <AuthProvider>
                  <ReminderSync />
                  {children}
                </AuthProvider>
              </SolanaProvider>
            </ClusterProvider>
          </CurrencyProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </AppTheme>
  )
}

function SolanaProvider({ children }: PropsWithChildren) {
  const { selectedCluster } = useCluster()
  return (
    <MobileWalletProvider chain={selectedCluster.id} endpoint={selectedCluster.endpoint} identity={identity}>
      {children}
    </MobileWalletProvider>
  )
}
