import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { createAsset, listAssets, listAssetTypes } from '@/api/assets';
import { ApiClientError } from '@/api/client';
import { IconBubble } from '@/components/Icon';
import { DynamicAssetForm } from '@/components/DynamicAssetForm';
import { Card, Empty, Loading, Screen, SelectField } from '@/components/ui';
import { space, useTheme } from '@/theme';
import type { AssetType } from '@/types/api';
import { typeIcon } from '@/utils/assetIcons';
import {
  DEFAULT_ASSET_TYPE_ORDER,
  countByKey,
  sortByUsage,
} from '@/utils/sortCategories';

export default function NewAssetScreen() {
  const { typography } = useTheme();
  const qc = useQueryClient();
  const { typeId: typeIdParam } = useLocalSearchParams<{ typeId?: string }>();
  const typesQ = useQuery({ queryKey: ['asset-types'], queryFn: listAssetTypes });
  const assetsForCountsQ = useQuery({
    queryKey: ['assets', { limit: 100 }],
    queryFn: () => listAssets({ limit: 100 }),
  });
  const [selectedId, setSelectedId] = useState<string | undefined>(
    typeof typeIdParam === 'string' ? typeIdParam : undefined,
  );

  useEffect(() => {
    if (typeof typeIdParam === 'string' && typeIdParam) {
      setSelectedId(typeIdParam);
    }
  }, [typeIdParam]);

  const types = useMemo(() => {
    const counts = countByKey(assetsForCountsQ.data?.assets, (a) => a.typeKey);
    return sortByUsage(
      typesQ.data?.assetTypes ?? [],
      (t) => t.key,
      counts,
      DEFAULT_ASSET_TYPE_ORDER,
    );
  }, [typesQ.data?.assetTypes, assetsForCountsQ.data?.assets]);
  const selected: AssetType | null = useMemo(
    () => types.find((t) => t._id === selectedId) ?? null,
    [types, selectedId],
  );

  const typeOptions = types.map((t) => ({ label: t.name, value: t._id }));

  const onSubmit = async (payload: Record<string, unknown>) => {
    try {
      const { asset } = await createAsset(payload);
      await qc.invalidateQueries({ queryKey: ['assets'] });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      router.replace(`/(app)/asset/${asset._id}`);
    } catch (err) {
      Alert.alert(
        'Could not save',
        err instanceof ApiClientError ? err.message : 'Unknown error',
      );
    }
  };

  if (typesQ.isLoading && !typesQ.data) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading types…" />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      refreshing={typesQ.isRefetching && Boolean(typesQ.data)}
      onRefresh={() => void typesQ.refetch()}
    >
      <Text style={[typography.caption, { marginBottom: space.sm }]}>
        Choose a type, then fill each section — tap a header to expand.
      </Text>

      <Card>
        <Text style={typography.h3}>Asset type</Text>
        <Text style={[typography.helper, { marginTop: 2, marginBottom: space.md }]}>
          Land, gold, vehicle, investment…
        </Text>
        <SelectField
          value={selectedId}
          options={typeOptions}
          onChange={setSelectedId}
          leadingIcon="category"
          placeholder="Select asset type"
        />
      </Card>

      <View style={{ height: space.md }} />

      {!selected ? (
        <Card tone="muted">
          <Empty
            title="Pick a type first"
            body="Sections open below after you choose a category."
            icon="category"
          />
        </Card>
      ) : (
        <>
          <Card tone="muted">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <IconBubble name={typeIcon(selected.key)} size="md" tone="primary" />
              <View style={{ flex: 1 }}>
                <Text style={typography.h3}>{selected.name}</Text>
                <Text style={[typography.caption, { marginTop: 4 }]}>
                  {selected.fields.length} detail field
                  {selected.fields.length === 1 ? '' : 's'}
                  {selected.description ? ` · ${selected.description}` : ''}
                </Text>
              </View>
            </View>
          </Card>

          <View style={{ height: space.md }} />

          <DynamicAssetForm
            assetType={selected}
            submitLabel="Create asset"
            onSubmit={onSubmit}
          />
        </>
      )}

      <View style={{ height: space['3xl'] }} />
    </Screen>
  );
}
