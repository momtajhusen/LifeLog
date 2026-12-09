import { useQuery } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { getRegistrationStatus, login } from '@/api/auth';
import { ApiClientError } from '@/api/client';
import { AnimatedSection } from '@/components/Motion';
import { BrandMark, Button, Field, Screen } from '@/components/ui';
import { DEV_AUTH } from '@/constants/devAuth';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';
import { fonts, space, useTheme } from '@/theme';

export default function LoginScreen() {
  const { colors, typography } = useTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const pinSet = useLockStore((s) => s.pinSet);
  const unlock = useLockStore((s) => s.unlock);
  const [email, setEmail] = useState(DEV_AUTH.email);
  const [password, setPassword] = useState(DEV_AUTH.password);
  const [loading, setLoading] = useState(false);

  const status = useQuery({
    queryKey: ['registration-status'],
    queryFn: getRegistrationStatus,
  });

  const onLogin = async () => {
    setLoading(true);
    try {
      const data = await login({ email: email.trim(), password });
      setSession(data.user);
      unlock();
      router.replace(pinSet ? '/(app)/(tabs)' : '/(auth)/setup-lock');
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Login failed';
      Alert.alert('Could not sign in', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll safeTop>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flexGrow: 1 }}
      >
        <AnimatedSection
          index={0}
          style={{ alignItems: 'center', marginTop: space['2xl'], marginBottom: space['2xl'] }}
        >
          <BrandMark size="lg" />
          <Text
            style={{
              fontFamily: fonts.extrabold,
              fontSize: 28,
              letterSpacing: -0.6,
              color: colors.ink,
              marginTop: space.lg,
            }}
          >
            LifeLog
          </Text>
          <Text style={[typography.bodyMuted, { marginTop: 6, textAlign: 'center' }]}>
            Private family vault
          </Text>
        </AnimatedSection>

        <AnimatedSection index={1} style={{ gap: space.md }}>
          <Field
            leadingIcon="mail-outline"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
          />
          <Field
            leadingIcon="lock-outline"
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
          />
          <Button title="Sign in" icon="login" onPress={onLogin} loading={loading} />
        </AnimatedSection>

        <View style={{ marginTop: space['2xl'], alignItems: 'center' }}>
          {status.data?.registrationOpen ? (
            <Text style={[typography.bodyMuted, { textAlign: 'center' }]}>
              New vault?{' '}
              <Link
                href="/(auth)/register"
                style={{ fontFamily: fonts.bold, color: colors.primary }}
              >
                Create account
              </Link>
            </Text>
          ) : (
            <Text style={[typography.caption, { textAlign: 'center', color: colors.subtle }]}>
              Invitation only
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
