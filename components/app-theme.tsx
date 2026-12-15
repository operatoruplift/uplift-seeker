import { PropsWithChildren } from 'react'
import { DarkTheme, ThemeProvider } from 'expo-router'
import { theme } from '@/constants/theme'

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.bg,
    card: theme.bg,
    text: theme.text,
    border: theme.line,
    primary: theme.gold,
  },
}

export function AppTheme({ children }: PropsWithChildren) {
  return <ThemeProvider value={navTheme}>{children}</ThemeProvider>
}
