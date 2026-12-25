import { useFonts } from 'expo-font';

export function useAppFonts() {
  return useFonts({
    Amiri_400Regular: require('../assets/fonts/Amiri-Regular.ttf'),
    Amiri_700Bold: require('../assets/fonts/Amiri-Bold.ttf'),
    Cairo_400Regular: require('../assets/fonts/Cairo-Regular.ttf'),
    Cairo_700Bold: require('../assets/fonts/Cairo-Bold.ttf'),
  });
}
