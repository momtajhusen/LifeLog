import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { getPlan, listPlans, updatePlan } from '@/api/plans';
import { DatePickerField } from '@/components/DatePickerField';
import { Button, Card, Empty, Field, Label, Loading, Screen, SelectField } from '@/components/ui';
import { space } from '@/theme';
import type { PlanCategory, PlanStatus } from '@/types/api';
import { paisaToRupees, rupeesToPaisa } from '@/utils/money';
import { PLAN_CATEGORIES } from '@/utils/planMeta';
import {
  DEFAULT_PLAN_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

const CATEGORY_OPTIONS = PLAN_CATEGORIES.map((c) => ({
  value: c.key,
  label: c.label,
}));

const STATUS_OPTIONS: Array<{ value: PlanStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
];

export default function EditPlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const plansForCountsQ = useQuery({
    queryKey: ['plans', 'all'],
    queryFn: () => listPlans({ category: 'all' }),
  });
  const sortedCategoryOptions = useMemo(
    () =>
      sortByUsage(
        CATEGORY_OPTIONS,
        (o) => o.value,
        plansForCountsQ.data?.categoryCounts,
        DEFAULT_PLAN_CATEGORY_ORDER,
      ),
    [plansForCountsQ.data?.categoryCounts],
  );

  const planQ = useQuery({
    queryKey: ['plan', id],
    queryFn: () => getPlan(id),
    enabled: Boolean(id),
  });

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlanCategory>('home');
  const [destination, setDestination] = useState('');
  const [status, setStatus] = useState<PlanStatus>('active');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const plan = planQ.data?.plan;
    if (!plan || initialized) return;
    setTitle(plan.title);
    setCategory(plan.category);
    setDestination(plan.destination ?? '');
    setStatus(plan.status);
    setTarget(String(paisaToRupees(plan.targetPaisa)));
    setSaved(String(paisaToRupees(plan.savedPaisa)));
    setTargetDate(plan.targetDate ?? '');
    setNotes(plan.notes ?? '');
    setInitialized(true);
  }, [planQ.data?.plan, initialized]);

  const save = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error('Goal title is required');
      const targetNum = Number(target.replace(/,/g, '').trim());
      if (!Number.isFinite(targetNum) || targetNum <= 0) {
        throw new Error('Enter a valid target amount');
      }
      const savedNum = saved.trim() ? Number(saved.replace(/,/g, '').trim()) : 0;
      if (!Number.isFinite(savedNum) || savedNum < 0) {
        throw new Error('Enter a valid saved amount');
      }
      return updatePlan(id, {
        title: cleanTitle,
        category,
        destination:
          category === 'trip' ? destination.trim() || null : null,
        status,
        targetPaisa: rupeesToPaisa(targetNum),
        savedPaisa: rupeesToPaisa(savedNum),
        targetDate: targetDate.trim() || null,
        notes: notes.trim() || null,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['plan', id] }),
        qc.invalidateQueries({ queryKey: ['plans'] }),
      ]);
      router.back();
    },
    onError: (err) => {
      Alert.alert('Could not update goal', err instanceof Error ? err.message : 'Try again');
    },
  });

  if (planQ.isLoading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading goal…" />
      </Screen>
    );
  }

  if (!planQ.data?.plan) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Empty title="Goal not found" icon="search-off" />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Card>
        <Label first compact>
          Goal name *
        </Label>
        <Field
          leadingIcon="flag"
          placeholder="e.g. Family home, Pokhara trip"
          value={title}
          onChangeText={setTitle}
        />

        <Label compact>Category</Label>
        <SelectField
          value={category}
          options={sortedCategoryOptions}
          onChange={(v) => setCategory(v as PlanCategory)}
          leadingIcon="category"
          placeholder="Select category"
        />

        {category === 'trip' ? (
          <>
            <Label compact>Destination</Label>
            <Field
              leadingIcon="place"
              placeholder="e.g. Pokhara, Mustang, Thailand"
              value={destination}
              onChangeText={setDestination}
            />
          </>
        ) : null}

        <Label compact>Status</Label>
        <SelectField
          value={status}
          options={STATUS_OPTIONS}
          onChange={(v) => setStatus(v as PlanStatus)}
          leadingIcon="check-circle-outline"
          placeholder="Select status"
        />

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Label compact>Target (NPR) *</Label>
            <Field
              leadingIcon="payments"
              placeholder="e.g. 500000"
              keyboardType="decimal-pad"
              value={target}
              onChangeText={setTarget}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Label compact>Saved (NPR)</Label>
            <Field
              leadingIcon="savings"
              placeholder="0"
              keyboardType="decimal-pad"
              value={saved}
              onChangeText={setSaved}
            />
          </View>
        </View>

        <Label compact>Target date (optional)</Label>
        <DatePickerField
          value={targetDate}
          onChange={setTargetDate}
          placeholder="Select target date"
          title="Target date"
        />

        <Label compact>Notes (optional)</Label>
        <Field
          leadingIcon="notes"
          placeholder="Short note about this goal"
          value={notes}
          onChangeText={setNotes}
        />

        <View style={{ marginTop: space.md }}>
          <Button
            title="Save changes"
            icon="check"
            onPress={() => save.mutate()}
            loading={save.isPending}
          />
        </View>
      </Card>
    </Screen>
  );
}
