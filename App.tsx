import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DriveProvider, useDrive } from './src/context/DriveContext';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ActiveDriveScreen } from './src/screens/ActiveDriveScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';

/**
 * Lightweight screen router. With only three tightly-coupled screens driven by a
 * single drive session, a full navigation library would add weight without
 * benefit — the active screen is derived from DriveContext state instead.
 */
const Router: React.FC = () => {
  const { screen } = useDrive();
  switch (screen) {
    case 'active':
      return <ActiveDriveScreen />;
    case 'summary':
      return <SummaryScreen />;
    case 'dashboard':
    default:
      return <DashboardScreen />;
  }
};

export default function App() {
  return (
    <SafeAreaProvider>
      <DriveProvider>
        <StatusBar style="light" />
        <Router />
      </DriveProvider>
    </SafeAreaProvider>
  );
}
