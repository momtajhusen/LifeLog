import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { createPlan, listPlans } from '@/api/plans';
import { DatePickerField } from '@/components/DatePickerField';
import { Button, Card, Field, Label, Screen, SelectField } from '@/components/ui';
import { space } from '@/theme';
import type { PlanCategory } from '@/types/api';
import { rupeesToPaisa } from '@/utils/money';
import { PLAN_CATEGORIES } from '@/utils/planMeta';
import {
  DEFAULT_PLAN_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

const CATEGORY_OPTIONS = PLAN_CATEGORIES.map((c) => ({
  value: c.key,
  label: c.label,
}));

export default function NewPlanScreen() {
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
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlanCategory>('home');
  const [destination, setDestination] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');

  const create = useMutation({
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
      return createPlan({
        title: cleanTitle,
        category,
        destination:
          category === 'trip' ? destination.trim() || undefined : undefined,
        targetPaisa: rupeesToPaisa(targetNum),
        savedPaisa: rupeesToPaisa(savedNum),
        targetDate: targetDate.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['plans'] });
      router.back();
    },
    onError: (err) => {
      Alert.alert('Could not create goal', err instanceof Error ? err.message : 'Try again');
    },
  });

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
            <Label compact>Already saved</Label>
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
            title="Create goal"
            icon="check"
            onPress={() => create.mutate()}
            loading={create.isPending}
          />
        </View>
      </Card>
    </Screen>
  );
}
