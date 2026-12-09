import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { createAsset, listAssets, listAssetTypes } from '@/api/assets';
import { ApiClientError } from '@/api/client';
import { AssetThumb } from '@/components/AssetThumb';
import { Icon, IconBubble } from '@/components/Icon';
import { PhotoSourceSheet } from '@/components/PhotoSourceSheet';
import { Button, Card, Field, Label, Loading, Screen, SelectField } from '@/components/ui';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import { typeIcon } from '@/utils/assetIcons';
import {
  isImageAttachment,
  isPdfAttachment,
  type AssetAttachment,
} from '@/utils/assetMedia';
import {
  GOLD_UNIT_OPTIONS,
  LAND_UNIT_OPTIONS,
  gramsFromGoldUnit,
  isGoldTypeKey,
  isLandTypeKey,
  sqmFromLandUnit,
  type GoldUnit,
  type LandUnit,
} from '@/utils/localUnits';
import { rupeesToPaisa } from '@/utils/money';
import {
  captureFromCamera,
  pickFromGallery,
  pickPdfOrFile,
  type PhotoSource,
} from '@/utils/pickMedia';
import {
  DEFAULT_ASSET_TYPE_ORDER,
  countByKey,
  sortByUsage,
} from '@/utils/sortCategories';

export default function AddTabScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);
  const qc = useQueryClient();
  const typesQ = useQuery({ queryKey: ['asset-types'], queryFn: listAssetTypes });
  const assetsForCountsQ = useQuery({
    queryKey: ['assets', { limit: 100 }],
    queryFn: () => listAssets({ limit: 100 }),
  });
  const types = useMemo(() => {
    const counts = countByKey(assetsForCountsQ.data?.assets, (a) => a.typeKey);
    return sortByUsage(
      typesQ.data?.assetTypes ?? [],
      (t) => t.key,
      counts,
      DEFAULT_ASSET_TYPE_ORDER,
    );
  }, [typesQ.data?.assetTypes, assetsForCountsQ.data?.assets]);

  const [typeId, setTypeId] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [cost, setCost] = useState('');
  const [current, setCurrent] = useState('');
  const [measure, setMeasure] = useState('');
  const [goldUnit, setGoldUnit] = useState<GoldUnit>('tola');
  const [landUnit, setLandUnit] = useState<LandUnit>('ropani');
  const [saving, setSaving] = useState(false);
  const [attachments, setAttachments] = useState<AssetAttachment[]>([]);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  const selected = types.find((t) => t._id === typeId);
  const isGold = selected ? isGoldTypeKey(selected.key) : false;
  const isLand = selected ? isLandTypeKey(selected.key) : false;

  const addAttachment = (next: AssetAttachment) => {
    setAttachments((prev) => {
      const withoutDup = prev.filter((a) => a.uri !== next.uri || a.name !== next.name);
      return [...withoutDup, next].slice(0, 20);
    });
  };

  const onPhotoSource = async (source: PhotoSource) => {
    setPhotoSheetOpen(false);
    await new Promise((r) => setTimeout(r, 320));
    const picked =
      source === 'camera' ? await captureFromCamera() : await pickFromGallery();
    if (picked) addAttachment(picked);
  };

  const onAddPdf = async () => {
    const picked = await pickPdfOrFile();
    if (picked) addAttachment(picked);
  };

  const openFullForm = () => {
    if (typeId) {
      router.push({ pathname: '/(app)/asset/new', params: { typeId } });
    } else {
      router.push('/(app)/asset/new');
    }
  };

  const onQuickCreate = async () => {
    if (!typeId || !selected) {
      Alert.alert('Choose a type', 'Pick an asset type first.');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Name required', 'Give this asset a short name.');
      return;
    }
    if (!owner.trim()) {
      Alert.alert('Owner required', 'Enter the primary owner.');
      return;
    }

    const customValues: Record<string, unknown> = {};
    if (measure.trim()) {
      const n = Number(measure);
      if (isGold) {
        customValues.net_weight_g = gramsFromGoldUnit(n, goldUnit);
        customValues.weight_unit = goldUnit;
      } else if (isLand) {
        customValues.area_sqm = sqmFromLandUnit(n, landUnit);
        customValues.area_unit = landUnit;
      }
    }

    setSaving(true);
    try {
      const { asset } = await createAsset({
        name: name.trim(),
        typeId,
        owners: [{ name: owner.trim(), sharePercent: 100 }],
        status: 'active',
        costPaisa: cost ? rupeesToPaisa(Number(cost)) : undefined,
        currentValuePaisa: current ? rupeesToPaisa(Number(current)) : undefined,
        attachments,
        customValues,
      });
      await qc.invalidateQueries({ queryKey: ['assets'] });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      setName('');
      setOwner('');
      setCost('');
      setCurrent('');
      setMeasure('');
      setAttachments([]);
      router.push(`/(app)/asset/${asset._id}`);
    } catch (err) {
      Alert.alert(
        'Could not create',
        err instanceof ApiClientError ? err.message : 'Unknown error',
      );
    } finally {
      setSaving(false);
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
      <Text style={[typography.caption, { marginBottom: space.md }]}>
        Quick create — essentials only. Use full form for type-specific details.
      </Text>

      <Card style={styles.card}>
        <Label first compact>
          Asset type *
        </Label>
        <SelectField
          value={typeId}
          options={types.map((t) => ({ label: t.name, value: t._id }))}
          onChange={(id) => {
            setTypeId(id);
            setMeasure('');
          }}
          leadingIcon="category"
          placeholder="Select type"
        />

        {selected ? (
          <View style={styles.typePreview}>
            <AssetThumb
              typeKey={selected.key}
              attachments={attachments}
              size="sm"
              tone="primary"
            />
            <Text style={[typography.caption, { flex: 1 }]}>
              {attachments.length
                ? `${attachments.length} file${attachments.length === 1 ? '' : 's'} · photo becomes list icon`
                : `${selected.fields.length} detail field${selected.fields.length === 1 ? '' : 's'} on full form`}
            </Text>
          </View>
        ) : null}

        <View style={styles.pair}>
          <View style={styles.half}>
            <Label compact>Name *</Label>
            <Field placeholder="Asset name" value={name} onChangeText={setName} />
          </View>
          <View style={styles.half}>
            <Label compact>Owner *</Label>
            <Field placeholder="Owner" value={owner} onChangeText={setOwner} />
          </View>
        </View>

        <View style={styles.pair}>
          <View style={styles.half}>
            <Label compact>Cost (NPR)</Label>
            <Field
              placeholder="0"
              value={cost}
              onChangeText={setCost}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.half}>
            <Label compact>Current</Label>
            <Field
              placeholder="0"
              value={current}
              onChangeText={setCurrent}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {isGold ? (
          <View style={styles.pair}>
            <View style={styles.half}>
              <Label compact hint="Net weight">
                Weight / तौल
              </Label>
              <Field
                placeholder="0"
                value={measure}
                onChangeText={setMeasure}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.half}>
              <Label compact>Unit / इकाई</Label>
              <SelectField
                value={goldUnit}
                options={GOLD_UNIT_OPTIONS}
                onChange={(v) => setGoldUnit(v as GoldUnit)}
                leadingIcon="fitness-center"
                placeholder="Unit"
              />
            </View>
          </View>
        ) : null}

        {isLand ? (
          <View style={styles.pair}>
            <View style={styles.half}>
              <Label compact hint="Land area">
                Area / क्षेत्रफल
              </Label>
              <Field
                placeholder="0"
                value={measure}
                onChangeText={setMeasure}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.half}>
              <Label compact>Unit / इकाई</Label>
              <SelectField
                value={landUnit}
                options={LAND_UNIT_OPTIONS}
                onChange={(v) => setLandUnit(v as LandUnit)}
                leadingIcon="straighten"
                placeholder="Unit"
              />
            </View>
          </View>
        ) : null}

        <Label compact hint="Photo asks Camera or Gallery · also saves to Documents">
          Photo / PDF
        </Label>
        <View style={styles.mediaActions}>
          <Pressable
            onPress={() => setPhotoSheetOpen(true)}
            style={({ pressed }) => [styles.mediaBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="add-a-photo" size="sm" tone="primary" />
            <Text style={styles.mediaBtnText}>Photo</Text>
            <Text style={styles.mediaBtnSub}>Camera / Gallery</Text>
          </Pressable>
          <Pressable
            onPress={() => void onAddPdf()}
            style={({ pressed }) => [styles.mediaBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="picture-as-pdf" size="sm" tone="accent" />
            <Text style={styles.mediaBtnText}>PDF</Text>
            <Text style={styles.mediaBtnSub}>File picker</Text>
          </Pressable>
        </View>
        {attachments.length > 0 ? (
          <View style={{ gap: space.sm, marginTop: space.sm }}>
            {attachments.map((a, index) => (
              <View key={`${a.uri ?? a.name}-${index}`} style={styles.attachRow}>
                {isImageAttachment(a) && a.uri ? (
                  <Image source={{ uri: a.uri }} style={styles.attachThumb} />
                ) : (
                  <IconBubble
                    name={isPdfAttachment(a) ? 'picture-as-pdf' : 'attach-file'}
                    size="sm"
                    tone="muted"
                  />
                )}
                <Text style={[typography.caption, { flex: 1 }]} numberOfLines={1}>
                  {a.name}
                </Text>
                <Pressable
                  onPress={() => setAttachments((prev) => prev.filter((_, i) => i !== index))}
                  hitSlop={8}
                >
                  <Icon name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <Button
          title="Create asset"
          icon="check"
          onPress={() => void onQuickCreate()}
          loading={saving}
        />
        <Button
          title="Open full form"
          variant="secondary"
          icon="open-in-new"
          onPress={openFullForm}
        />
      </Card>

      <PhotoSourceSheet
        visible={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        onSelect={(source) => void onPhotoSource(source)}
      />

      <Text style={[typography.micro, { marginTop: space.xl, marginBottom: space.sm }]}>
        Quick picks
      </Text>
      <View style={styles.picks}>
        {types.slice(0, 6).map((t) => {
          const active = typeId === t._id;
          return (
            <Pressable
              key={t._id}
              onPress={() => {
                setTypeId(t._id);
                setMeasure('');
              }}
              style={({ pressed }) => [
                styles.pick,
                active && styles.pickActive,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Icon
                name={typeIcon(t.key)}
                size={16}
                color={active ? colors.onPrimary : colors.muted}
              />
              <Text style={[styles.pickText, active && styles.pickTextActive]}>{t.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const staticStyles = {
  card: {
    paddingVertical: space.md,
  },
  pair: {
    flexDirection: 'row' as const,
    gap: space.sm,
    alignItems: 'flex-start' as const,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  picks: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: space.sm,
    paddingBottom: space.xl,
  },
};

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    ...staticStyles,
    typePreview: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      marginTop: space.md,
      padding: space.sm,
      backgroundColor: colors.surfaceMuted,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pick: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.shadowCard,
    },
    pickActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pickText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.ink,
    },
    pickTextActive: {
      color: colors.onPrimary,
    },
    mediaActions: {
      flexDirection: 'row' as const,
      gap: space.sm,
      marginBottom: space.sm,
    },
    mediaBtn: {
      flex: 1,
      alignItems: 'center' as const,
      gap: 6,
      paddingVertical: space.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    mediaBtnText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.ink,
    },
    mediaBtnSub: {
      fontFamily: fonts.regular,
      fontSize: 10,
      color: colors.muted,
      textAlign: 'center' as const,
    },
    attachRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      paddingVertical: space.sm,
      paddingHorizontal: space.sm,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    attachThumb: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      backgroundColor: colors.surfaceContainerHigh,
    },
  };
}
