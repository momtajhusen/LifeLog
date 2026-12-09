import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { register } from '@/api/auth';
import { ApiClientError } from '@/api/client';
import { IconBubble } from '@/components/Icon';
import { Button, Card, Field, Label, Screen, Subtitle, Title } from '@/components/ui';
import { DEV_AUTH } from '@/constants/devAuth';
import { useAuthStore } from '@/stores/authStore';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';

export default function RegisterScreen() {
  const { typography } = useTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const [name, setName] = useState(DEV_AUTH.name);
  const [email, setEmail] = useState(DEV_AUTH.email);
  const [password, setPassword] = useState(DEV_AUTH.password);
  const [setupSecret, setSetupSecret] = useState(DEV_AUTH.setupSecret);
  const [loading, setLoading] = useState(false);

  const onRegister = async () => {
    setLoading(true);
    try {
      const data = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        setupSecret,
      });
      setSession(data.user);
      router.replace('/(auth)/setup-lock');
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Registration failed';
      Alert.alert('Could not register', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ marginBottom: space.lg }}>
          <IconBubble name="account-balance-wallet" size="lg" tone="primary" />
          <View style={{ height: space.sm }} />
          <Title>Create vault</Title>
          <Subtitle>
            One private account for the family. Needs the setup secret from backend `.env`.
          </Subtitle>
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.lg }}>
          <Hint icon="person" text="Your name" />
          <Hint icon="vpn-key" text="Setup secret" />
          <Hint icon="lock" text="Then set PIN" />
        </View>

        <Card>
          <Text style={typography.h3}>Account details</Text>
          <Text style={[typography.helper, { marginTop: 4, marginBottom: space.sm }]}>
            Fill each field clearly — all are required
          </Text>

          <Label first>Your name</Label>
          <Field
            leadingIcon="person-outline"
            value={name}
            onChangeText={setName}
            placeholder="Full name"
          />

          <Label hint="Used to sign in">Email</Label>
          <Field
            leadingIcon="mail-outline"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@email.com"
          />

          <Label hint="At least 10 characters">Password</Label>
          <Field
            leadingIcon="lock-outline"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Choose a strong password"
          />

          <Label hint="From backend SETUP_SECRET">Setup secret</Label>
          <Field
            leadingIcon="vpn-key"
            secureTextEntry
            value={setupSecret}
            onChangeText={setSetupSecret}
            placeholder="Setup secret"
          />

          <Button
            title="Create account"
            icon="check-circle"
            onPress={onRegister}
            loading={loading}
          />
        </Card>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Hint({
  icon,
  text,
}: {
  icon: 'person' | 'vpn-key' | 'lock';
  text: string;
}) {
  const { colors, shadows } = useTheme();
  const hintStyle = useMemo(() => makeHintStyle(colors, shadows), [colors, shadows]);
  return (
    <View style={hintStyle.box}>
      <IconBubble name={icon} size="sm" tone="muted" />
      <Text style={hintStyle.text}>{text}</Text>
    </View>
  );
}

function makeHintStyle(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    box: {
      flex: 1,
      alignItems: 'center' as const,
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 14,
      ...shadows.shadowCard,
    },
    text: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.muted,
      textAlign: 'center' as const,
    },
  };
}
