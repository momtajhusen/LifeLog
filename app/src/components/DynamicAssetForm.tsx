import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Image, Pressable, Switch, Text, View } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Asset, AssetType, FieldDefinition } from '@/types/api';
import { DatePickerField } from '@/components/DatePickerField';
import { Icon, IconBubble } from '@/components/Icon';
import { LandLocationField } from '@/components/LocationMapPicker';
import { PhotoSourceSheet } from '@/components/PhotoSourceSheet';
import { Button, Field, Label, SelectField } from '@/components/ui';
import { fieldLeadingIcon } from '@/utils/assetIcons';
import {
  isImageAttachment,
  isPdfAttachment,
  type AssetAttachment,
} from '@/utils/assetMedia';
import {
  captureFromCamera,
  pickFromGallery,
  pickPdfOrFile,
  type PhotoSource,
} from '@/utils/pickMedia';
import {
  GOLD_UNIT_OPTIONS,
  LAND_UNIT_OPTIONS,
  formatDisplayAmount,
  goldUnitFromGrams,
  gramsFromGoldUnit,
  isGoldTypeKey,
  isLandTypeKey,
  landUnitFromSqm,
  sqmFromLandUnit,
  type GoldUnit,
  type LandUnit,
} from '@/utils/localUnits';
import { rupeesToPaisa, paisaToRupees } from '@/utils/money';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';

type Props = {
  assetType: AssetType;
  initial?: Partial<Asset>;
  submitLabel?: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
};

const STATUSES = ['active', 'sold', 'gifted', 'lost', 'archived'] as const;

const STATUS_OPTIONS = STATUSES.map((s) => ({
  value: s,
  label: s.charAt(0).toUpperCase() + s.slice(1),
}));

/** Optional type fields that clutter the form — still kept on edit if already saved */
const HIDDEN_OPTIONAL_KEYS = new Set([
  'map_sheet',
  'boundaries',
  'jeweller',
  'bill_no',
  'gross_weight_g',
  'engine_no',
  'chassis_no',
  'account_or_boid',
  'category',
  'reference',
]);

function visibleTypeFields(fields: FieldDefinition[]) {
  return fields.filter((f) => f.required || !HIDDEN_OPTIONAL_KEYS.has(f.key));
}

function buildSchema(fields: FieldDefinition[]) {
  const shape: Record<string, z.ZodTypeAny> = {
    name: z.string().trim().min(1, 'Name is required'),
    ownerName: z.string().trim().min(1, 'Owner is required'),
    costRupees: z.string().optional(),
    currentValueRupees: z.string().optional(),
    status: z.enum(STATUSES).default('active'),
  };

  for (const field of fields) {
    let s: z.ZodTypeAny;
    switch (field.type) {
      case 'boolean':
        s = z.boolean().optional();
        break;
      case 'number':
      case 'money':
      case 'weight':
      case 'area':
        s = z.string().optional();
        break;
      case 'select':
        s = field.required
          ? z.string().min(1, `${field.label} is required`)
          : z.string().optional();
        break;
      default:
        s = field.required
          ? z.string().trim().min(1, `${field.label} is required`)
          : z.string().optional();
    }
    shape[`cv_${field.key}`] = s;
  }

  return z.object(shape);
}

function defaultsFrom(
  assetType: AssetType,
  initial: Partial<Asset> | undefined,
  goldUnit: GoldUnit,
  landUnit: LandUnit,
) {
  const values: Record<string, unknown> = {
    name: initial?.name ?? '',
    ownerName: initial?.owners?.[0]?.name ?? '',
    costRupees:
      initial?.costPaisa != null ? String(paisaToRupees(initial.costPaisa)) : '',
    currentValueRupees:
      initial?.currentValuePaisa != null
        ? String(paisaToRupees(initial.currentValuePaisa))
        : '',
    status: initial?.status ?? 'active',
  };

  for (const field of assetType.fields) {
    const raw = initial?.customValues?.[field.key];
    if (field.type === 'boolean') {
      values[`cv_${field.key}`] = Boolean(raw);
    } else if (field.type === 'money' && typeof raw === 'number') {
      values[`cv_${field.key}`] = String(paisaToRupees(raw));
    } else if (field.type === 'weight' && typeof raw === 'number') {
      values[`cv_${field.key}`] = formatDisplayAmount(goldUnitFromGrams(raw, goldUnit));
    } else if (field.type === 'area' && typeof raw === 'number') {
      values[`cv_${field.key}`] = formatDisplayAmount(landUnitFromSqm(raw, landUnit));
    } else {
      values[`cv_${field.key}`] = raw == null ? '' : String(raw);
    }
  }
  return values;
}

const LONG_TEXT_KEYS = new Set([
  'boundaries',
  'notes',
  'description',
  'address',
  'gps',
  'remark',
  'remarks',
]);

/** Compact inputs that can sit two-up; selects / toggles / long text stay full width. */
function isPairableField(field: FieldDefinition): boolean {
  if (field.type === 'select' || field.type === 'boolean') return false;
  if (LONG_TEXT_KEYS.has(field.key)) return false;
  if ((field.label?.length ?? 0) > 26) return false;
  return (
    field.type === 'text' ||
    field.type === 'number' ||
    field.type === 'date' ||
    field.type === 'money' ||
    field.type === 'weight' ||
    field.type === 'area'
  );
}

/** Walk fields in order; pack consecutive pairable fields into rows of 1–2. */
function groupFieldsIntoRows(fields: FieldDefinition[]): FieldDefinition[][] {
  const rows: FieldDefinition[][] = [];
  let pending: FieldDefinition | null = null;

  for (const field of fields) {
    if (!isPairableField(field)) {
      if (pending) {
        rows.push([pending]);
        pending = null;
      }
      rows.push([field]);
      continue;
    }
    if (pending) {
      rows.push([pending, field]);
      pending = null;
    } else {
      pending = field;
    }
  }
  if (pending) rows.push([pending]);
  return rows;
}

type SectionKey = 'basics' | 'money' | 'type' | 'papers';

function FormSection({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { colors, typography, shadows } = useTheme();
  const formStyles = useMemo(
    () => makeFormStyles(colors, shadows),
    [colors, shadows],
  );
  return (
    <View style={formStyles.section}>
      <Pressable
        onPress={onToggle}
        style={formStyles.sectionHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={{ flex: 1, paddingRight: space.md }}>
          <Text style={typography.h3}>{title}</Text>
          {subtitle ? (
            <Text style={[typography.helper, { marginTop: 2 }]}>{subtitle}</Text>
          ) : null}
        </View>
        <View style={formStyles.chevronWrap}>
          <Icon
            name={open ? 'expand-less' : 'expand-more'}
            size={24}
            color={colors.muted}
          />
        </View>
      </Pressable>
      {open ? <View style={formStyles.sectionBody}>{children}</View> : null}
    </View>
  );
}

export function DynamicAssetForm({ assetType, initial, submitLabel = 'Save', onSubmit }: Props) {
  const { colors, shadows } = useTheme();
  const formStyles = useMemo(
    () => makeFormStyles(colors, shadows),
    [colors, shadows],
  );
  const isGold = isGoldTypeKey(assetType.key);
  const isLand = isLandTypeKey(assetType.key);

  const savedGold = String(initial?.customValues?.weight_unit ?? 'tola');
  const savedLand = String(initial?.customValues?.area_unit ?? 'ropani');
  const [goldUnit, setGoldUnit] = useState<GoldUnit>(
    (GOLD_UNIT_OPTIONS.some((o) => o.value === savedGold) ? savedGold : 'tola') as GoldUnit,
  );
  const [landUnit, setLandUnit] = useState<LandUnit>(
    (LAND_UNIT_OPTIONS.some((o) => o.value === savedLand) ? savedLand : 'ropani') as LandUnit,
  );

  const shownFields = useMemo(
    () => visibleTypeFields(assetType.fields),
    [assetType.fields],
  );
  const schema = buildSchema(shownFields);
  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaultsFrom(assetType, initial, goldUnit, landUnit) as never,
  });

  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    basics: true,
    money: false,
    type: Boolean(shownFields.length),
    papers: true,
  });
  const [attachments, setAttachments] = useState<AssetAttachment[]>(
    () => initial?.attachments ?? [],
  );
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  const addAttachment = (next: AssetAttachment) => {
    setAttachments((prev) => {
      const withoutDup = prev.filter((a) => a.uri !== next.uri || a.name !== next.name);
      return [...withoutDup, next].slice(0, 20);
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const onPhotoSource = async (source: PhotoSource) => {
    setPhotoSheetOpen(false);
    // Let the sheet close before opening native camera/gallery (Android).
    await new Promise((r) => setTimeout(r, 320));
    const picked =
      source === 'camera' ? await captureFromCamera() : await pickFromGallery();
    if (picked) addAttachment(picked);
  };

  const onAddPdf = async () => {
    const picked = await pickPdfOrFile();
    if (picked) addAttachment(picked);
  };

  const onGoldUnitChange = (next: string) => {
    const nextUnit = next as GoldUnit;
    for (const field of assetType.fields) {
      if (field.type !== 'weight') continue;
      const key = `cv_${field.key}` as never;
      const raw = String(getValues(key) ?? '');
      if (!raw) continue;
      const grams = gramsFromGoldUnit(Number(raw), goldUnit);
      setValue(key, formatDisplayAmount(goldUnitFromGrams(grams, nextUnit)) as never);
    }
    setGoldUnit(nextUnit);
  };

  const onLandUnitChange = (next: string) => {
    const nextUnit = next as LandUnit;
    for (const field of assetType.fields) {
      if (field.type !== 'area') continue;
      const key = `cv_${field.key}` as never;
      const raw = String(getValues(key) ?? '');
      if (!raw) continue;
      const sqm = sqmFromLandUnit(Number(raw), landUnit);
      setValue(key, formatDisplayAmount(landUnitFromSqm(sqm, nextUnit)) as never);
    }
    setLandUnit(nextUnit);
  };

  const toggle = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const submit = handleSubmit(async (values) => {
    const customValues: Record<string, unknown> = {};
    for (const field of assetType.fields) {
      const hidden = HIDDEN_OPTIONAL_KEYS.has(field.key) && !field.required;
      if (hidden) {
        const existing = initial?.customValues?.[field.key];
        if (existing != null && existing !== '') customValues[field.key] = existing;
        continue;
      }
      const key = `cv_${field.key}` as const;
      const raw = (values as Record<string, unknown>)[key];
      if (raw === '' || raw === undefined || raw === null) continue;
      if (field.type === 'boolean') {
        customValues[field.key] = Boolean(raw);
      } else if (field.type === 'weight') {
        customValues[field.key] = gramsFromGoldUnit(Number(raw), goldUnit);
      } else if (field.type === 'area') {
        customValues[field.key] = sqmFromLandUnit(Number(raw), landUnit);
      } else if (field.type === 'number') {
        customValues[field.key] = Number(raw);
      } else if (field.type === 'money') {
        customValues[field.key] = rupeesToPaisa(Number(raw));
      } else {
        customValues[field.key] = raw;
      }
    }
    if (isGold) customValues.weight_unit = goldUnit;
    if (isLand) customValues.area_unit = landUnit;

    const cost = String((values as Record<string, unknown>).costRupees ?? '');
    const current = String((values as Record<string, unknown>).currentValueRupees ?? '');

    await onSubmit({
      name: (values as Record<string, unknown>).name,
      typeId: assetType._id,
      owners: [
        {
          name: (values as Record<string, unknown>).ownerName,
          sharePercent: 100,
        },
      ],
      costPaisa: cost ? rupeesToPaisa(Number(cost)) : undefined,
      currentValuePaisa: current ? rupeesToPaisa(Number(current)) : undefined,
      // Preserve optional extras already saved — not shown on form
      papersLocation: initial?.papersLocation,
      notes: initial?.notes,
      tags: initial?.tags,
      attachments,
      acquiredMethod: initial?.acquiredMethod,
      status: (values as Record<string, unknown>).status,
      customValues,
    });
  });

  return (
    <View style={formStyles.stack}>
      <FormSection
        title="Basics"
        subtitle="Name, owner, status"
        open={openSections.basics}
        onToggle={() => toggle('basics')}
      >
        <Label first compact>
          Name *
        </Label>
        <Controller
          control={control}
          name={'name' as never}
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              leadingIcon="edit"
              placeholder="e.g. Ancestral plot — Bhaktapur"
              value={String(value ?? '')}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message as string | undefined}
            />
          )}
        />

        <Label compact>Owner *</Label>
        <Controller
          control={control}
          name={'ownerName' as never}
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              leadingIcon="person-outline"
              placeholder="Primary owner name"
              value={String(value ?? '')}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.ownerName?.message as string | undefined}
            />
          )}
        />

        <Label compact>Status</Label>
        <Controller
          control={control}
          name={'status' as never}
          render={({ field: { onChange, value } }) => (
            <SelectField
              value={String(value ?? 'active')}
              options={STATUS_OPTIONS}
              onChange={onChange}
              leadingIcon="flag"
              placeholder="Select status"
            />
          )}
        />
      </FormSection>

      <FormSection
        title="Money"
        subtitle="NPR amounts"
        open={openSections.money}
        onToggle={() => toggle('money')}
      >
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Label first compact>
              Cost
            </Label>
            <Controller
              control={control}
              name={'costRupees' as never}
              render={({ field: { onChange, value } }) => (
                <Field
                  leadingIcon="payments"
                  placeholder="0"
                  value={String(value ?? '')}
                  onChangeText={onChange}
                  keyboardType="decimal-pad"
                />
              )}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Label first compact>
              Current
            </Label>
            <Controller
              control={control}
              name={'currentValueRupees' as never}
              render={({ field: { onChange, value } }) => (
                <Field
                  leadingIcon="trending-up"
                  placeholder="0"
                  value={String(value ?? '')}
                  onChangeText={onChange}
                  keyboardType="decimal-pad"
                />
              )}
            />
          </View>
        </View>
      </FormSection>

      {shownFields.length > 0 ? (
        <FormSection
          title={`${assetType.name} details`}
          subtitle={`${shownFields.length} field${shownFields.length === 1 ? '' : 's'}`}
          open={openSections.type}
          onToggle={() => toggle('type')}
        >
          {isGold ? (
            <View style={{ marginBottom: space.sm }}>
              <Label first compact hint="Weights convert to grams when saved">
                Weight unit / तौल इकाई
              </Label>
              <SelectField
                value={goldUnit}
                options={GOLD_UNIT_OPTIONS}
                onChange={onGoldUnitChange}
                leadingIcon="fitness-center"
                placeholder="Select unit"
              />
            </View>
          ) : null}

          {isLand ? (
            <View style={{ marginBottom: space.sm }}>
              <Label first compact hint="Area converts to m² when saved">
                Land unit / जग्गा इकाई
              </Label>
              <SelectField
                value={landUnit}
                options={LAND_UNIT_OPTIONS}
                onChange={onLandUnitChange}
                leadingIcon="straighten"
                placeholder="Select unit"
              />
            </View>
          ) : null}

          {groupFieldsIntoRows(shownFields).map((row, rowIndex) => (
            <View
              key={row.map((f) => f.key).join('-')}
              style={
                row.length > 1
                  ? { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }
                  : undefined
              }
            >
              {row.map((field) => {
                const unitHint =
                  field.type === 'weight' && isGold
                    ? GOLD_UNIT_OPTIONS.find((o) => o.value === goldUnit)?.label
                    : field.type === 'area' && isLand
                      ? LAND_UNIT_OPTIONS.find((o) => o.value === landUnit)?.label
                      : field.unitHint;
                return (
                  <View
                    key={field.key}
                    style={row.length > 1 ? { flex: 1, minWidth: 0 } : undefined}
                  >
                    <Label
                      first={rowIndex === 0 && !isGold && !isLand}
                      compact
                      hint={unitHint}
                    >
                      {field.label}
                      {field.required ? ' *' : ''}
                    </Label>
                    <Controller
                      control={control}
                      name={`cv_${field.key}` as never}
                      render={({ field: { onChange, onBlur, value } }) => {
                        if (field.key === 'gps') {
                          return (
                            <LandLocationField
                              value={String(value ?? '')}
                              onChange={onChange}
                            />
                          );
                        }
                        if (field.type === 'boolean') {
                          return (
                            <View style={formStyles.switchRow}>
                              <Text
                                style={{
                                  fontFamily: fonts.medium,
                                  color: colors.ink,
                                  fontSize: 15,
                                }}
                              >
                                {Boolean(value) ? 'Yes' : 'No'}
                              </Text>
                              <Switch
                                value={Boolean(value)}
                                onValueChange={onChange}
                                trackColor={{
                                  true: colors.primary,
                                  false: colors.outlineVariant,
                                }}
                              />
                            </View>
                          );
                        }
                        if (field.type === 'select' && field.options?.length) {
                          return (
                            <SelectField
                              value={String(value ?? '') || undefined}
                              options={field.options.map((opt) => ({
                                label: opt,
                                value: opt,
                              }))}
                              onChange={onChange}
                              leadingIcon="list"
                              placeholder={`Select ${field.label.toLowerCase()}`}
                              error={
                                (errors as Record<string, { message?: string }>)[
                                  `cv_${field.key}`
                                ]?.message
                              }
                            />
                          );
                        }
                        if (field.type === 'date') {
                          return (
                            <DatePickerField
                              value={String(value ?? '')}
                              onChange={onChange}
                              placeholder={`Select ${field.label.toLowerCase()}`}
                              title={field.label}
                              allowClear={!field.required}
                              error={
                                (errors as Record<string, { message?: string }>)[
                                  `cv_${field.key}`
                                ]?.message
                              }
                            />
                          );
                        }
                        const paired = row.length > 1;
                        return (
                          <Field
                            leadingIcon={paired ? undefined : fieldLeadingIcon(field.type)}
                            value={String(value ?? '')}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            keyboardType={
                              field.type === 'number' ||
                              field.type === 'money' ||
                              field.type === 'weight' ||
                              field.type === 'area'
                                ? 'decimal-pad'
                                : 'default'
                            }
                            placeholder={
                              field.type === 'area'
                                ? landUnit
                                : field.type === 'weight'
                                  ? goldUnit
                                  : field.type === 'money'
                                    ? 'NPR'
                                    : field.label
                            }
                            error={
                              (errors as Record<string, { message?: string }>)[
                                `cv_${field.key}`
                              ]?.message
                            }
                          />
                        );
                      }}
                    />
                  </View>
                );
              })}
            </View>
          ))}
        </FormSection>
      ) : null}

      <FormSection
        title="Photo / PDF"
        subtitle="Captured image becomes the list icon"
        open={openSections.papers}
        onToggle={() => toggle('papers')}
      >
        <Text style={[formStyles.hint, { marginBottom: space.md }]}>
          Photo → Camera or Gallery. Saved files also appear in the Documents vault.
        </Text>

        <View style={formStyles.mediaActions}>
          <Pressable
            onPress={() => setPhotoSheetOpen(true)}
            style={({ pressed }) => [formStyles.mediaBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="add-a-photo" size="sm" tone="primary" />
            <Text style={formStyles.mediaBtnText}>Photo</Text>
            <Text style={formStyles.mediaBtnSub}>Camera / Gallery</Text>
          </Pressable>
          <Pressable
            onPress={() => void onAddPdf()}
            style={({ pressed }) => [formStyles.mediaBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="picture-as-pdf" size="sm" tone="accent" />
            <Text style={formStyles.mediaBtnText}>PDF / file</Text>
            <Text style={formStyles.mediaBtnSub}>Document picker</Text>
          </Pressable>
        </View>

        <PhotoSourceSheet
          visible={photoSheetOpen}
          onClose={() => setPhotoSheetOpen(false)}
          onSelect={(source) => void onPhotoSource(source)}
        />

        {attachments.length === 0 ? (
          <Text style={formStyles.hint}>No files yet — type icon will show in lists.</Text>
        ) : (
          <View style={{ gap: space.sm, marginTop: space.md }}>
            {attachments.map((a, index) => (
              <View key={`${a.uri ?? a.name}-${index}`} style={formStyles.attachRow}>
                {isImageAttachment(a) && a.uri ? (
                  <Image source={{ uri: a.uri }} style={formStyles.attachThumb} />
                ) : (
                  <IconBubble
                    name={isPdfAttachment(a) ? 'picture-as-pdf' : 'attach-file'}
                    size="sm"
                    tone="muted"
                  />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={formStyles.attachName} numberOfLines={1}>
                    {a.name}
                  </Text>
                  <Text style={formStyles.hint} numberOfLines={1}>
                    {isImageAttachment(a)
                      ? 'List icon'
                      : a.mimeType || (isPdfAttachment(a) ? 'PDF' : 'File')}
                  </Text>
                </View>
                <Pressable
                  onPress={() => removeAttachment(index)}
                  hitSlop={8}
                  accessibilityLabel="Remove attachment"
                >
                  <Icon name="close" size={20} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </FormSection>

      <Button title={submitLabel} icon="check" onPress={submit} loading={isSubmitting} />
    </View>
  );
}

function makeFormStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
  stack: {
    gap: space['2xl'],
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    ...shadows.shadowCard,
  },
  sectionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: colors.surfaceMuted,
    borderBottomWidth: 0,
    minHeight: 60,
  },
  chevronWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sectionBody: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  switchRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.inputFill,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    minHeight: 48,
  },
  mediaActions: {
    flexDirection: 'row' as const,
    gap: space.sm,
  },
  mediaBtn: {
    flex: 1,
    alignItems: 'center' as const,
    gap: 6,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  mediaBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.ink,
    textAlign: 'center' as const,
  },
  mediaBtnSub: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.muted,
    textAlign: 'center' as const,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: space.sm,
  },
  attachRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  attachThumb: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceContainerHigh,
  },
  attachName: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.ink,
  },
};
}
