
import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#121212',
          },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="workout" />
        <Stack.Screen name="history" />
        <Stack.Screen name="workout-detail" />
        <Stack.Screen name="edit-workout" />
        <Stack.Screen name="routine" />
        <Stack.Screen name="custom-exercise" />
        <Stack.Screen name="exercise-library" />
        <Stack.Screen name="progression"/>
      </Stack>

    </ThemeProvider>
  );
}
