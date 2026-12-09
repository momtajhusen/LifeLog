import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
} from 'react-native';
import { contributePlan, deletePlan, getPlan, updatePlan } from '@/api/plans';
import { ConfirmModal } from '@/components/ConfirmModal';
import { IconBubble } from '@/components/Icon';
import {
  Button,
  Card,
  Empty,
  Field,
  IconButton,
  Label,
  Loading,
  Screen,
  SectionLabel,
} from '@/components/ui';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatBothCalendars } from '@/utils/bsDate';
import { formatNpr, rupeesToPaisa } from '@/utils/money';
import { planCategoryMeta } from '@/utils/planMeta';

export default function PlanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const qc = useQueryClient();
  const { colors, typography } = useTheme();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const planQ = useQuery({
    queryKey: ['plan', id],
    queryFn: () => getPlan(id),
    enabled: Boolean(id),
  });

  useLayoutEffect(() => {
    navigation.setOptions({ title: planQ.data?.plan?.title || 'Goal' });
  }, [navigation, planQ.data?.plan?.title]);

  const contribute = useMutation({
    mutationFn: async () => {
      const num = Number(amount.replace(/,/g, '').trim());
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error('Enter a valid amount');
      }
      return contributePlan(id, {
        amountPaisa: rupeesToPaisa(num),
        note: note.trim() || undefined,
      });
    },
    onSuccess: async () => {
      setAmount('');
      setNote('');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['plan', id] }),
        qc.invalidateQueries({ queryKey: ['plans'] }),
      ]);
    },
    onError: (err) => {
      Alert.alert('Could not add savings', err instanceof Error ? err.message : 'Try again');
    },
  });

  const toggleStatus = useMutation({
    mutationFn: (nextStatus: 'active' | 'completed') =>
      updatePlan(id, { status: nextStatus }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['plan', id] }),
        qc.invalidateQueries({ queryKey: ['plans'] }),
      ]);
    },
  });

  const remove = useMutation({
    mutationFn: () => deletePlan(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['plans'] });
      router.replace('/(app)/(tabs)/plans');
    },
  });

  if (planQ.isLoading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading goal…" />
      </Screen>
    );
  }

  const plan = planQ.data?.plan;
  if (!plan) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Empty title="Goal not found" icon="search-off" />
      </Screen>
    );
  }

  const meta = planCategoryMeta(plan.category);
  const pct =
    plan.progressPct ??
    (plan.targetPaisa > 0
      ? Math.min(100, Math.round((plan.savedPaisa / plan.targetPaisa) * 100))
      : 0);
  const remaining = Math.max(0, plan.targetPaisa - plan.savedPaisa);
  const done = plan.status === 'completed';

  const confirmDelete = () => setDeleteOpen(true);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen
        scroll
        refreshing={planQ.isRefetching && Boolean(planQ.data)}
        onRefresh={() => void planQ.refetch()}
      >
        {/* Compact header: icon + meta + actions on row 1, full-width title below */}
        <View style={{ marginBottom: space.md, gap: space.xs }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: space.sm,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                flex: 1,
                minWidth: 0,
              }}
            >
              <IconBubble name={meta.icon} size="sm" tone={done ? 'success' : 'primary'} />
              <Text style={[typography.caption, { flexShrink: 1 }]} numberOfLines={1}>
                {meta.label}
                {plan.category === 'trip' && plan.destination ? ` · ${plan.destination}` : ''}
                {plan.targetDate ? ` · ${plan.targetDate}` : ''}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
              <IconButton
                name={done ? 'replay' : 'check-circle-outline'}
                tone="primary"
                accessibilityLabel={done ? 'Mark active' : 'Mark completed'}
                onPress={() => toggleStatus.mutate(done ? 'active' : 'completed')}
              />
              <IconButton
                name="edit"
                tone="muted"
                accessibilityLabel="Edit"
                onPress={() => router.push(`/(app)/plans/edit/${plan._id}`)}
              />
              {remove.isPending ? (
                <View
                  style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
                >
                  <ActivityIndicator size="small" color={colors.danger} />
                </View>
              ) : (
                <IconButton
                  name="delete-outline"
                  tone="danger"
                  accessibilityLabel="Delete"
                  onPress={confirmDelete}
                />
              )}
            </View>
          </View>
          <Text style={typography.h2} numberOfLines={2}>
            {plan.title}
          </Text>
        </View>

        {/* Compact progress hero card */}
        <Card tone="primary" style={{ paddingVertical: space.md }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: space.sm,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 11,
                letterSpacing: 0.6,
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.78)',
              }}
            >
              Saved so far
            </Text>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.18)',
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: radius.full,
              }}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>
                {pct}%
              </Text>
            </View>
          </View>

          <Text
            style={{
              fontFamily: fonts.extrabold,
              fontSize: 26,
              lineHeight: 32,
              color: colors.white,
              marginTop: 4,
              letterSpacing: -0.5,
            }}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatNpr(plan.savedPaisa)}
          </Text>

          <View
            style={{
              height: 6,
              borderRadius: 3,
              backgroundColor: 'rgba(255,255,255,0.22)',
              marginTop: space.sm,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: '100%',
                width: `${pct}%`,
                borderRadius: 3,
                backgroundColor: colors.white,
              }}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: space.sm,
              gap: space.sm,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.medium,
                fontSize: 12,
                color: 'rgba(255,255,255,0.85)',
                flex: 1,
                minWidth: 0,
              }}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              Target {formatNpr(plan.targetPaisa)}
            </Text>
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 12,
                color: colors.white,
                flexShrink: 0,
              }}
              numberOfLines={1}
            >
              {remaining > 0 ? `${formatNpr(remaining)} left` : 'Goal reached'}
            </Text>
          </View>
        </Card>

        {/* Trip destination details */}
        {plan.category === 'trip' && plan.destination ? (
          <Card style={{ marginTop: space.md, paddingVertical: space.md }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
              }}
            >
              <IconBubble name="place" size="sm" tone="primary" />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={typography.caption}>Destination</Text>
                <Text
                  style={[typography.body, { marginTop: 2, fontFamily: fonts.semibold }]}
                  numberOfLines={1}
                >
                  {plan.destination}
                </Text>
              </View>
            </View>
          </Card>
        ) : null}

        {/* Compact Add savings card */}
        <Card style={{ marginTop: space.md }}>
          <SectionLabel>Add savings</SectionLabel>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Label first compact>
                Amount (NPR)
              </Label>
              <Field
                placeholder="25000"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
            <View style={{ flex: 1.2, minWidth: 0 }}>
              <Label first compact>
                Note
              </Label>
              <Field
                placeholder="Monthly saving"
                value={note}
                onChangeText={setNote}
              />
            </View>
          </View>
          <View style={{ marginTop: space.sm }}>
            <Button
              title="Add to goal"
              icon="add"
              onPress={() => contribute.mutate()}
              loading={contribute.isPending}
            />
          </View>
        </Card>

        {plan.notes ? (
          <Card style={{ marginTop: space.md, paddingVertical: space.md }} tone="muted">
            <Text style={typography.micro}>Notes</Text>
            <Text style={[typography.body, { marginTop: space.xs }]}>{plan.notes}</Text>
          </Card>
        ) : null}

        {/* Compact savings history */}
        <Card style={{ marginTop: space.md }}>
          <SectionLabel>
            Savings history ({plan.contributions?.length ?? 0})
          </SectionLabel>
          {!plan.contributions?.length ? (
            <Empty title="No entries yet" icon="history" />
          ) : (
            plan.contributions.map((c, idx) => (
              <View
                key={c._id ?? `${c.date}-${idx}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                  gap: space.sm,
                }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}
                    numberOfLines={1}
                  >
                    {c.note || 'Savings added'}
                  </Text>
                  {c.date ? (
                    <Text
                      style={[typography.caption, { marginTop: 2 }]}
                      numberOfLines={1}
                    >
                      {formatBothCalendars(c.date)}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 13,
                    color: colors.success,
                    flexShrink: 0,
                  }}
                  numberOfLines={1}
                >
                  +{formatNpr(c.amountPaisa)}
                </Text>
              </View>
            ))
          )}
        </Card>

        <View style={{ height: space.xl }} />

        <ConfirmModal
          visible={deleteOpen}
          title="Delete goal?"
          message="This cannot be undone."
          tone="danger"
          confirmLabel="Delete"
          loading={remove.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            setDeleteOpen(false);
            remove.mutate();
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
