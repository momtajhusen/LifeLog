import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { contributePlan, listPlans } from '@/api/plans';
import { Icon, IconBubble } from '@/components/Icon';
import { AnimatedListItem } from '@/components/Motion';
import {
  Button,
  Card,
  Chip,
  Empty,
  Field,
  Label,
  Loading,
  Screen,
} from '@/components/ui';
import { fonts, radius, space, useTheme } from '@/theme';
import type { PlanCategory, VaultPlan } from '@/types/api';
import { formatNpr, rupeesToPaisa } from '@/utils/money';
import { PLAN_CATEGORIES, planCategoryMeta } from '@/utils/planMeta';
import {
  DEFAULT_PLAN_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

export default function PlansScreen() {
  const { colors, typography, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [category, setCategory] = useState<PlanCategory | 'all'>('all');
  const [quickPlan, setQuickPlan] = useState<VaultPlan | null>(null);
  const [quickAmount, setQuickAmount] = useState('');
  const [quickNote, setQuickNote] = useState('');

  const plansQ = useQuery({
    queryKey: ['plans', category],
    queryFn: () => listPlans({ category }),
    placeholderData: keepPreviousData,
  });

  const addSaving = useMutation({
    mutationFn: async () => {
      if (!quickPlan) return;
      const num = Number(quickAmount.replace(/,/g, '').trim());
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error('Enter a valid amount');
      }
      return contributePlan(quickPlan._id, {
        amountPaisa: rupeesToPaisa(num),
        note: quickNote.trim() || undefined,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['plans'] });
      if (quickPlan) {
        await qc.invalidateQueries({ queryKey: ['plan', quickPlan._id] });
      }
      setQuickPlan(null);
      setQuickAmount('');
      setQuickNote('');
    },
    onError: (err) => {
      Alert.alert('Could not add savings', err instanceof Error ? err.message : 'Try again');
    },
  });

  const plans = plansQ.data?.plans ?? [];
  const summary = plansQ.data?.summary;

  if (plansQ.isLoading && !plansQ.data) {
    return (
      <Screen safeBottom={false} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading plans…" />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      safeBottom={false}
      refreshing={plansQ.isRefetching && Boolean(plansQ.data)}
      onRefresh={() => void plansQ.refetch()}
    >
      {/* Hero summary */}
      <Card tone="primary" style={{ marginTop: 0 }}>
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
              fontSize: 12,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.75)',
            }}
          >
            Family savings goals
          </Text>
          <Pressable
            onPress={() => router.push('/(app)/plans/new')}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: 'rgba(255,255,255,0.2)',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: radius.full,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Icon name="add" size={16} color={colors.white} />
            <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>
              New goal
            </Text>
          </Pressable>
        </View>

        <Text
          style={{
            fontFamily: fonts.extrabold,
            fontSize: 30,
            lineHeight: 36,
            color: colors.white,
            marginTop: space.sm,
            letterSpacing: -0.6,
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {formatNpr(summary?.totalSavedPaisa ?? 0)}
        </Text>
        <Text
          style={{
            fontFamily: fonts.medium,
            fontSize: 13,
            color: 'rgba(255,255,255,0.8)',
            marginTop: 2,
          }}
        >
          of {formatNpr(summary?.totalTargetPaisa ?? 0)} target · {summary?.overallPct ?? 0}%
        </Text>

        {/* Progress bar */}
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: 'rgba(255,255,255,0.22)',
            marginTop: space.md,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${summary?.overallPct ?? 0}%`,
              borderRadius: 4,
              backgroundColor: colors.white,
            }}
          />
        </View>

        <Text
          style={{
            fontFamily: fonts.medium,
            fontSize: 12,
            color: 'rgba(255,255,255,0.75)',
            marginTop: space.md,
          }}
        >
          {summary?.activeCount ?? 0} active · {summary?.completedCount ?? 0} completed
        </Text>
      </Card>

      {/* Category filter chips */}
      <View
        style={{
          marginTop: space.md,
          marginHorizontal: -space.xl,
          height: 54,
          flexGrow: 0,
          flexShrink: 0,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0, height: 54 }}
          contentContainerStyle={{
            paddingHorizontal: space.xl,
            gap: space.sm,
            alignItems: 'center',
            height: 54,
          }}
        >
          <Chip
            label="All"
            active={category === 'all'}
            onPress={() => setCategory('all')}
          />
          {sortByUsage(
            PLAN_CATEGORIES,
            (c) => c.key,
            plansQ.data?.categoryCounts,
            DEFAULT_PLAN_CATEGORY_ORDER,
          ).map((c) => (
            <Chip
              key={c.key}
              label={c.label}
              active={category === c.key}
              onPress={() => setCategory(c.key)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Goals list */}
      <View style={{ marginTop: space.lg, gap: space.md }}>
        {plans.length === 0 ? (
          <Card>
            <Empty
              title="No savings goals yet"
              body="Ghar, education ya emergency fund ke liye apna pehla goal banao."
              icon="savings"
            />
            <View style={{ marginTop: space.md }}>
              <Button
                title="Create first goal"
                icon="add"
                onPress={() => router.push('/(app)/plans/new')}
              />
            </View>
          </Card>
        ) : (
          plans.map((plan, index) => {
            const meta = planCategoryMeta(plan.category);
            const pct =
              plan.progressPct ??
              (plan.targetPaisa > 0
                ? Math.min(100, Math.round((plan.savedPaisa / plan.targetPaisa) * 100))
                : 0);
            const remaining = Math.max(0, plan.targetPaisa - plan.savedPaisa);
            const done = plan.status === 'completed' || pct >= 100;

            return (
              <AnimatedListItem key={plan._id} index={index}>
              <Pressable
                onPress={() => router.push(`/(app)/plans/${plan._id}`)}
                style={({ pressed }) => [
                  {
                    backgroundColor: colors.surface,
                    borderRadius: radius.xl,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: space.lg,
                    ...shadows.shadowCard,
                  },
                  pressed && { opacity: 0.94 },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <IconBubble
                    name={meta.icon}
                    size="md"
                    tone={done ? 'success' : 'primary'}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={typography.h3} numberOfLines={1}>
                      {plan.title}
                    </Text>
                    <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
                      {meta.label}
                      {plan.category === 'trip' && plan.destination
                        ? ` · ${plan.destination}`
                        : ''}
                      {plan.targetDate ? ` · Target ${plan.targetDate}` : ''}
                    </Text>
                  </View>
                  {done ? (
                    <View
                      style={{
                        backgroundColor: colors.successContainer,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: radius.full,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.bold,
                          fontSize: 11,
                          color: colors.success,
                        }}
                      >
                        Done
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setQuickPlan(plan);
                        setQuickAmount('');
                        setQuickNote('');
                      }}
                      hitSlop={6}
                      style={({ pressed }) => [
                        {
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 3,
                          backgroundColor: colors.primarySoft,
                          borderWidth: 1,
                          borderColor: colors.primaryCardBorder,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: radius.full,
                        },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Icon name="add" size={14} color={colors.primary} />
                      <Text
                        style={{
                          fontFamily: fonts.bold,
                          fontSize: 12,
                          color: colors.primary,
                        }}
                      >
                        Add
                      </Text>
                    </Pressable>
                  )}
                </View>

                {/* Progress bar */}
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.surfaceContainerHigh,
                    marginTop: space.md,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      borderRadius: 4,
                      backgroundColor: done ? colors.success : colors.primary,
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
                      fontFamily: fonts.bold,
                      fontSize: 13,
                      color: colors.ink,
                      flex: 1,
                      minWidth: 0,
                    }}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {formatNpr(plan.savedPaisa)}{' '}
                    <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>
                      / {formatNpr(plan.targetPaisa)}
                    </Text>
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.bold,
                      fontSize: 12,
                      color: done ? colors.success : colors.primary,
                      flexShrink: 0,
                    }}
                    numberOfLines={1}
                  >
                    {pct}%
                  </Text>
                </View>
                {!done ? (
                  <Text
                    style={[typography.caption, { marginTop: 2 }]}
                    numberOfLines={1}
                  >
                    {formatNpr(remaining)} left
                  </Text>
                ) : null}
              </Pressable>
              </AnimatedListItem>
            );
          })
        )}
      </View>

      <View style={{ height: space['2xl'] }} />

      {/* Quick Add Savings Modal */}
      <Modal
        visible={Boolean(quickPlan)}
        transparent
        animationType="slide"
        onRequestClose={() => setQuickPlan(null)}
        statusBarTranslucent
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: colors.overlay,
            }}
            onPress={() => setQuickPlan(null)}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: space.xl,
              paddingTop: space.lg,
              paddingBottom: Math.max(insets.bottom, space.lg) + space.md,
              borderTopWidth: 1,
              borderColor: colors.border,
              gap: space.sm,
            }}
          >
            <Text style={typography.h2}>Add savings</Text>
            <Text style={typography.bodyMuted} numberOfLines={1}>
              {quickPlan?.title}
            </Text>

            <Label first compact>
              Amount (NPR) *
            </Label>
            <Field
              leadingIcon="payments"
              placeholder="e.g. 25000"
              keyboardType="decimal-pad"
              value={quickAmount}
              onChangeText={setQuickAmount}
            />

            <Label compact>Note (optional)</Label>
            <Field
              leadingIcon="edit"
              placeholder="e.g. Monthly saving"
              value={quickNote}
              onChangeText={setQuickNote}
            />

            <View style={{ marginTop: space.sm }}>
              <Button
                title="Save"
                icon="check"
                onPress={() => addSaving.mutate()}
                loading={addSaving.isPending}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
