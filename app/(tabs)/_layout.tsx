import { Tabs } from 'expo-router'
import React from 'react'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { theme } from '@/constants/theme'

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarStyle: {
          backgroundColor: theme.bg,
          borderTopColor: theme.line,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: theme.gold,
        tabBarInactiveTintColor: theme.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="commit"
        options={{
          title: 'Commit',
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="flag" size={24} color={typeof color === 'string' ? color : theme.gold} />
          ),
        }}
      />
      <Tabs.Screen
        name="proof"
        options={{
          title: 'Proof',
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="photo-camera" size={24} color={typeof color === 'string' ? color : theme.gold} />
          ),
        }}
      />
      <Tabs.Screen
        name="pulse"
        options={{
          title: 'Pulse',
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="show-chart" size={24} color={typeof color === 'string' ? color : theme.gold} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="settings" size={24} color={typeof color === 'string' ? color : theme.gold} />
          ),
        }}
      />
    </Tabs>
  )
}
