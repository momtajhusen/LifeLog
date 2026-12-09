import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { API_URL } from '@/api/config';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { Card, Screen, SectionLabel } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
} from '@/theme';

const AUTO_LOCK_OPTIONS = [
  { label: 'Now', ms: 0 },
  { label: '30s', ms: 30_000 },
  { label: '1 min', ms: 60_000 },
  { label: '5 min', ms: 300_000 },
] as const;

export default function SettingsScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const lock = useLockStore((s) => s.lock);
  const biometricEnabled = useLockStore((s) => s.biometricEnabled);
  const setBiometricEnabled = useLockStore((s) => s.setBiometricEnabled);
  const autoLockMs = useLockStore((s) => s.autoLockMs);
  const setAutoLockMs = useLockStore((s) => s.setAutoLockMs);
  const pinSet = useLockStore((s) => s.pinSet);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await qc.invalidateQueries();
    } finally {
      setRefreshing(false);
    }
  };

  const [logoutOpen, setLogoutOpen] = useState(false);

  const onLogout = () => setLogoutOpen(true);

  const onLockNow = () => {
    void import('@/api/notifications').then(({ logClientActivity }) =>
      logClientActivity({
        category: 'security',
        action: 'security.lock',
        title: 'Vault locked',
        message: 'Vault locked manually from Settings.',
      }),
    );
    lock();
    router.replace('/(lock)/unlock');
  };

  return (
    <Screen scroll refreshing={refreshing} onRefresh={() => void onRefresh()}>
      {/* Account */}
      <SectionLabel>Account</SectionLabel>
      <Card style={{ ...styles.groupCard, ...shadows.shadowCard }} elevated={false}>
        <View style={styles.accountHero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.name ?? 'U').trim().charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={typography.h3}>{user?.name ?? 'Account'}</Text>
            <Text style={[typography.caption, { marginTop: 3 }]} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
          <IconBubble name="verified-user" size="sm" tone="success" />
        </View>

        <View style={styles.divider} />

        <View style={styles.statusRow}>
          <StatusChip
            icon="lock"
            label={pinSet ? 'PIN on' : 'No PIN'}
            active={pinSet}
          />
          <StatusChip
            icon="fingerprint"
            label={biometricEnabled ? 'Biometric' : 'No bio'}
            active={biometricEnabled}
          />
          <StatusChip icon="shield" label="Private" active />
        </View>
      </Card>

      {/* Security */}
      <View style={{ marginTop: space['2xl'] }}>
        <SectionLabel>Security</SectionLabel>
      </View>
      <Card style={styles.groupCard}>
        <SettingsRow
          icon="fingerprint"
          tone="primary"
          title="Biometric unlock"
          subtitle={
            biometricEnabled ? 'Face ID / fingerprint enabled' : 'Unlock with PIN only'
          }
          trailing={
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              trackColor={{ true: colors.primary, false: colors.outlineVariant }}
              thumbColor={colors.white}
            />
          }
        />

        <View style={styles.divider} />

        <View style={styles.rowPad}>
          <View style={styles.rowIconTitle}>
            <IconBubble name="timer" size="sm" tone="accent" />
            <View style={{ flex: 1 }}>
              <Text style={typography.h3}>Auto-lock after</Text>
              <Text style={[typography.caption, { marginTop: 2 }]}>
                Lock the vault when the app is idle
              </Text>
            </View>
          </View>
          <View style={styles.chipRow}>
            {AUTO_LOCK_OPTIONS.map((opt) => {
              const active = autoLockMs === opt.ms;
              return (
                <Pressable
                  key={opt.ms}
                  onPress={() => setAutoLockMs(opt.ms)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.divider} />

        <SettingsRow
          icon="lock"
          tone="muted"
          title="Lock now"
          subtitle="Immediately lock this device"
          onPress={onLockNow}
          trailing={<Icon name="chevron-right" size={22} color={colors.subtle} />}
        />
      </Card>

      {/* Vault */}
      <View style={{ marginTop: space['2xl'] }}>
        <SectionLabel>Vault</SectionLabel>
      </View>
      <Card style={styles.groupCard}>
        <SettingsRow
          icon="cloud"
          tone="muted"
          title="API endpoint"
          subtitle={API_URL}
        />
        <View style={styles.divider} />
        <View style={styles.rowPad}>
          <View style={styles.rowIconTitle}>
            <IconBubble name="upcoming" size="sm" tone="accent" />
            <View style={{ flex: 1 }}>
              <Text style={typography.h3}>Coming soon</Text>
              <Text style={[typography.caption, { marginTop: 4, lineHeight: 18 }]}>
                Encrypted backup, reminders, and CSV export arrive in later phases.
                Document vault is available under Profile.
              </Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Session */}
      <View style={{ marginTop: space['2xl'] }}>
        <SectionLabel>Session</SectionLabel>
      </View>
      <Card style={styles.groupCard}>
        <SettingsRow
          icon="logout"
          tone="danger"
          title="Sign out"
          subtitle="You’ll need your password to sign in again"
          onPress={onLogout}
          trailing={<Icon name="chevron-right" size={22} color={colors.danger} />}
        />
      </Card>

      <Text
        style={[
          typography.caption,
          { textAlign: 'center', marginTop: space['2xl'], marginBottom: space.lg },
        ]}
      >
        LifeLog · private family vault
      </Text>

      <ConfirmModal
        visible={logoutOpen}
        title="Sign out?"
        message="You will need your password again."
        icon="logout"
        tone="danger"
        confirmLabel="Sign out"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          void logout().then(() => router.replace('/(auth)/login'));
        }}
      />
    </Screen>
  );
}

function StatusChip({
  icon,
  label,
  active,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={[styles.statusChip, active && styles.statusChipActive]}>
      <Icon
        name={icon}
        size={14}
        color={active ? colors.onPrimaryContainer : colors.muted}
      />
      <Text
        style={{
          fontFamily: fonts.semibold,
          fontSize: 11,
          color: active ? colors.onPrimaryContainer : colors.muted,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

function SettingsRow({
  icon,
  title,
  subtitle,
  tone = 'primary',
  trailing,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  tone?: 'primary' | 'accent' | 'muted' | 'danger' | 'success';
  trailing?: React.ReactNode;
  onPress?: () => void;
}) {
  const { colors, typography } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const body = (
    <View style={styles.settingsRow}>
      <IconBubble name={icon} tone={tone} size="sm" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={typography.h3}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.caption, { marginTop: 3 }]} numberOfLines={3}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.88 }]}>
      {body}
    </Pressable>
  );
}

function makeStyles(colors: ColorTokens) {
  return {
  groupCard: {
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
  },
  accountHero: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.onPrimary,
  },
  statusRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingBottom: space.md,
    paddingTop: space.sm,
  },
  statusChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusChipActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primaryContainer,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: space.sm,
  },
  settingsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
  },
  rowPad: {
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
  },
  rowIconTitle: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: space.md,
  },
  chipRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: space.sm,
    marginTop: space.md,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.ink,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },
};
}
