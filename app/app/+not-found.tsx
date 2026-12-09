import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { space, useTheme } from '@/theme';

export default function NotFoundScreen() {
  const { colors, typography } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Missing' }} />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.bg,
          padding: space.xl,
        }}
      >
        <Text style={typography.h2}>Screen not found</Text>
        <Link href="/" style={{ marginTop: space.md }}>
          <Text style={[typography.h3, { color: colors.primary }]}>Go home</Text>
        </Link>
      </View>
    </>
  );
}
