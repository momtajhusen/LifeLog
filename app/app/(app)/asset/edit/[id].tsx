import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { getAsset, listAssetTypes, updateAsset } from '@/api/assets';
import { ApiClientError } from '@/api/client';
import { AssetThumb } from '@/components/AssetThumb';
import { DynamicAssetForm } from '@/components/DynamicAssetForm';
import { Loading, Screen } from '@/components/ui';
import { space, useTheme } from '@/theme';

export default function EditAssetScreen() {
  const { typography } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();

  const assetQ = useQuery({
    queryKey: ['asset', id],
    queryFn: () => getAsset(id),
    enabled: Boolean(id),
  });
  const typesQ = useQuery({ queryKey: ['asset-types'], queryFn: listAssetTypes });

  if (assetQ.isLoading || typesQ.isLoading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading form…" />
      </Screen>
    );
  }

  const asset = assetQ.data?.asset;
  const type = typesQ.data?.assetTypes.find(
    (t) => t._id === asset?.typeId || t.key === asset?.typeKey,
  );

  if (!asset || !type) {
    return (
      <Screen>
        <Text style={typography.body}>Asset not found.</Text>
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      refreshing={
        (assetQ.isRefetching || typesQ.isRefetching) && Boolean(assetQ.data)
      }
      onRefresh={() => {
        void Promise.all([assetQ.refetch(), typesQ.refetch()]);
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          marginBottom: space.sm,
        }}
      >
        <AssetThumb
          typeKey={type.key}
          attachments={asset.attachments}
          size="md"
          tone="primary"
        />
        <View style={{ flex: 1 }}>
          <Text style={typography.h3}>{asset.name}</Text>
          <Text style={[typography.caption, { marginTop: 2 }]}>{type.name}</Text>
        </View>
      </View>

      <DynamicAssetForm
        assetType={type}
        initial={asset}
        submitLabel="Save changes"
        onSubmit={async (payload) => {
          try {
            const { typeId: _omit, ...rest } = payload;
            await updateAsset(id, rest);
            await qc.invalidateQueries({ queryKey: ['asset', id] });
            await qc.invalidateQueries({ queryKey: ['assets'] });
            await qc.invalidateQueries({ queryKey: ['documents'] });
            router.back();
          } catch (err) {
            Alert.alert(
              'Could not save',
              err instanceof ApiClientError ? err.message : 'Unknown error',
            );
          }
        }}
      />
      <View style={{ height: space['2xl'] }} />
    </Screen>
  );
}
