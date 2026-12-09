import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { listAssets } from '@/api/assets';
import { IconBubble } from '@/components/Icon';
import { Card, ListTile, Loading, Screen, SectionLabel } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';
import { fonts, radius, space, useTheme, type ThemePreference } from '@/theme';
import { formatNpr } from '@/utils/money';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
];

export default function ProfileTabScreen() {
  const { colors, typography, shadows, preference, setPreference } = useTheme();
  const user = useAuthStore((s) => s.user);
  const lock = useLockStore((s) => s.lock);
  const pinSet = useLockStore((s) => s.pinSet);
  const biometricEnabled = useLockStore((s) => s.biometricEnabled);

  const assetsQ = useQuery({
    queryKey: ['assets', { limit: 100 }],
    queryFn: () => listAssets({ limit: 100 }),
  });

  const assets = assetsQ.data?.assets ?? [];
  const active = assets.filter((a) => a.status === 'active');
  const netWorth = active.reduce((sum, a) => sum + (a.currentValuePaisa ?? 0), 0);

  if (assetsQ.isLoading && !assetsQ.data) {
    return (
      <Screen safeBottom={false} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading profile…" />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      safeBottom={false}
      refreshing={assetsQ.isRefetching && Boolean(assetsQ.data)}
      onRefresh={() => void assetsQ.refetch()}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md }}>
        <IconBubble name="person" size="md" tone="primary" />
        <View style={{ flex: 1 }}>
          <Text style={typography.h2}>{user?.name ?? 'Vault'}</Text>
          <Text style={[typography.caption, { marginTop: 2 }]}>{user?.email}</Text>
        </View>
      </View>

      <Card tone="primary">
        <Text style={[typography.micro, { color: 'rgba(255,255,255,0.7)' }]}>
          Active net worth
        </Text>
        <Text
          style={{
            fontFamily: fonts.extrabold,
            fontSize: 28,
            color: colors.white,
            marginTop: space.sm,
          }}
        >
          {formatNpr(netWorth)}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.75)', marginTop: space.sm, fontSize: 13 }}>
          {active.length} active · {assets.length} total assets
        </Text>
      </Card>

      <View style={{ marginTop: space.xl }}>
        <SectionLabel>Appearance</SectionLabel>
        <Card>
          <Text style={typography.h3}>Theme</Text>
          <Text style={[typography.caption, { marginTop: 2, marginBottom: space.md }]}>
            Defaults to dark. Choose light, dark, or follow the system.
          </Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {THEME_OPTIONS.map((opt) => {
              const activeOpt = preference === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    setPreference(opt.value);
                    void import('@/api/notifications').then(({ logClientActivity }) =>
                      logClientActivity({
                        category: 'system',
                        action: 'system.theme',
                        title: 'Theme changed',
                        message: `Appearance set to ${opt.label}.`,
                        meta: { preference: opt.value },
                      }),
                    );
                  }}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 12,
                      borderRadius: radius.lg,
                      borderWidth: 1,
                      borderColor: activeOpt ? colors.primary : colors.border,
                      backgroundColor: activeOpt ? colors.primaryContainer : colors.surfaceMuted,
                      ...shadows.shadowCard,
                    },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: fonts.semibold,
                      fontSize: 13,
                      color: activeOpt ? colors.onPrimaryContainer : colors.ink,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </View>

      <View style={{ marginTop: space.md }}>
        <SectionLabel>Shortcuts</SectionLabel>
        <Card>
          <ListTile
            icon="folder"
            title="Document vault"
            subtitle="Lalpurja, IDs, bills, policies"
            onPress={() => router.push('/(app)/(tabs)/documents')}
          />
          <ListTile
            icon="notifications"
            title="Notifications"
            subtitle="Category-wise operation log"
            onPress={() => router.push('/(app)/notifications')}
          />
          <ListTile
            icon="inventory-2"
            title="Browse assets"
            subtitle="Search and filter the vault"
            onPress={() => router.push('/(app)/(tabs)/assets')}
          />
          <ListTile
            icon="add-circle"
            title="Add asset"
            subtitle="Quick create an entry"
            tone="accent"
            onPress={() => router.push('/(app)/add')}
          />
          <ListTile
            icon="settings"
            title="Settings & security"
            subtitle={
              [pinSet ? 'PIN on' : 'No PIN', biometricEnabled ? 'Biometric' : null]
                .filter(Boolean)
                .join(' · ') || 'Account, lock, API'
            }
            tone="muted"
            onPress={() => router.push('/(app)/settings')}
          />
        </Card>
      </View>

      <View style={{ marginTop: space.md }}>
        <SectionLabel>Security</SectionLabel>
        <Card>
          <ListTile
            icon="lock"
            title="Lock vault now"
            subtitle="Immediately lock this device"
            tone="primary"
            onPress={() => {
              void import('@/api/notifications').then(({ logClientActivity }) =>
                logClientActivity({
                  category: 'security',
                  action: 'security.lock',
                  title: 'Vault locked',
                  message: 'Vault locked manually from Profile.',
                }),
              );
              lock();
              router.replace('/(lock)/unlock');
            }}
          />
          <ListTile
            icon="tune"
            title="Open settings"
            subtitle="Biometric, auto-lock, API, sign out"
            tone="muted"
            onPress={() => router.push('/(app)/settings')}
          />
        </Card>
      </View>
    </Screen>
  );
}
