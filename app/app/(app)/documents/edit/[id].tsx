import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { getDocument, listDocuments, updateDocument } from '@/api/documents';
import { ApiClientError } from '@/api/client';
import { Icon, IconBubble } from '@/components/Icon';
import { PhotoSourceSheet } from '@/components/PhotoSourceSheet';
import {
  Button,
  Card,
  Empty,
  Field,
  Label,
  Loading,
  Screen,
  SelectField,
} from '@/components/ui';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import type { DocumentCategory, VaultDocumentFile } from '@/types/api';
import { documentFilesOf, isImageFile } from '@/utils/documentFiles';
import {
  captureFromCamera,
  pickFromGallery,
  pickPdfOrFile,
  type PhotoSource,
} from '@/utils/pickMedia';
import {
  DEFAULT_DOC_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

const CATEGORY_OPTIONS: { label: string; value: DocumentCategory }[] = [
  { label: 'Land / Lalpurja', value: 'land' },
  { label: 'Identity', value: 'identity' },
  { label: 'Vehicle', value: 'vehicle' },
  { label: 'Insurance', value: 'insurance' },
  { label: 'Investment', value: 'investment' },
  { label: 'Receipt / Bill', value: 'receipt' },
  { label: 'Other', value: 'other' },
];

export default function EditDocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);
  const qc = useQueryClient();
  const docCountsQ = useQuery({
    queryKey: ['documents', { category: 'all', limit: 1 }],
    queryFn: () => listDocuments({ limit: 1 }),
  });
  const sortedCategoryOptions = useMemo(
    () =>
      sortByUsage(
        CATEGORY_OPTIONS,
        (o) => o.value,
        docCountsQ.data?.categoryCounts,
        DEFAULT_DOC_CATEGORY_ORDER,
      ),
    [docCountsQ.data?.categoryCounts],
  );

  const docQ = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id),
    enabled: Boolean(id),
  });

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('other');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<VaultDocumentFile[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  useEffect(() => {
    const doc = docQ.data?.document;
    if (!doc || hydrated) return;
    setTitle(doc.title ?? '');
    setCategory(doc.category ?? 'other');
    setNotes(doc.notes ?? '');
    setFiles(documentFilesOf(doc));
    setHydrated(true);
  }, [docQ.data?.document, hydrated]);

  const addFile = (file: VaultDocumentFile) => {
    setFiles((prev) => {
      const withoutDup = prev.filter((f) => f.uri !== file.uri || f.name !== file.name);
      return [...withoutDup, file].slice(0, 30);
    });
  };

  const onPhotoSource = async (source: PhotoSource) => {
    setPhotoSheetOpen(false);
    await new Promise((r) => setTimeout(r, 320));
    const file =
      source === 'camera' ? await captureFromCamera() : await pickFromGallery();
    if (file) {
      addFile({
        name: file.name,
        mimeType: file.mimeType,
        size: file.size,
        uri: file.uri,
      });
    }
  };

  const onAddPdf = async () => {
    const file = await pickPdfOrFile();
    if (file) {
      addFile({
        name: file.name,
        mimeType: file.mimeType,
        size: file.size,
        uri: file.uri,
      });
    }
  };

  const onSave = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Give this document a short name.');
      return;
    }
    if (!files.length) {
      Alert.alert('File required', 'Keep at least one photo or PDF.');
      return;
    }
    setSaving(true);
    try {
      await updateDocument(id, {
        title: title.trim(),
        category,
        files,
        notes: notes.trim() || '',
      });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      await qc.invalidateQueries({ queryKey: ['document', id] });
      await qc.invalidateQueries({ queryKey: ['notifications'] });
      router.back();
    } catch (err) {
      Alert.alert(
        'Could not save',
        err instanceof ApiClientError ? err.message : 'Unknown error',
      );
    } finally {
      setSaving(false);
    }
  };

  if (docQ.isLoading || !hydrated) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading document…" />
      </Screen>
    );
  }

  if (!docQ.data?.document) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Empty title="Document not found" icon="search-off" />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      refreshing={docQ.isRefetching && Boolean(docQ.data)}
      onRefresh={() => void docQ.refetch()}
    >
      <Text style={[typography.caption, { marginBottom: space.md }]}>
        Title, category, notes badlo — aur photos / PDFs add karo.
      </Text>

      <Card style={styles.card}>
        <Label first compact>
          Title *
        </Label>
        <Field
          leadingIcon="title"
          placeholder="e.g. Lalpurja — Bhaktapur kitta 12"
          value={title}
          onChangeText={setTitle}
        />

        <Label compact>Category</Label>
        <SelectField
          value={category}
          options={sortedCategoryOptions}
          onChange={(v) => setCategory(v as DocumentCategory)}
          leadingIcon="folder"
          placeholder="Select category"
        />

        <Label compact hint="Add more — Camera / Gallery / PDF">
          Files * ({files.length})
        </Label>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Pressable
            onPress={() => setPhotoSheetOpen(true)}
            style={({ pressed }) => [styles.attachBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="add-a-photo" size="sm" tone="primary" />
            <Text style={styles.attachText}>Photo</Text>
            <Text style={styles.attachSub}>Camera / Gallery</Text>
          </Pressable>
          <Pressable
            onPress={() => void onAddPdf()}
            style={({ pressed }) => [styles.attachBtn, pressed && { opacity: 0.9 }]}
          >
            <IconBubble name="picture-as-pdf" size="sm" tone="accent" />
            <Text style={styles.attachText}>PDF / File</Text>
            <Text style={styles.attachSub}>Add another</Text>
          </Pressable>
        </View>

        {files.length === 0 ? (
          <Text style={[typography.helper, { marginTop: space.sm }]}>
            No files — add at least one.
          </Text>
        ) : (
          <View style={{ gap: space.sm, marginTop: space.md }}>
            {files.map((f, index) => (
              <View key={`${f.uri ?? f.name}-${index}`} style={styles.picked}>
                {isImageFile(f) && f.uri ? (
                  <Image source={{ uri: f.uri }} style={styles.thumb} />
                ) : (
                  <IconBubble
                    name={f.mimeType?.includes('pdf') ? 'picture-as-pdf' : 'attach-file'}
                    size="sm"
                    tone="muted"
                  />
                )}
                <Text style={[typography.caption, { flex: 1 }]} numberOfLines={2}>
                  {f.name}
                </Text>
                <Pressable
                  onPress={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                  hitSlop={8}
                >
                  <Icon name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Label compact>Notes</Label>
        <Field
          leadingIcon="notes"
          placeholder="Optional note"
          value={notes}
          onChangeText={setNotes}
          multiline
          style={{ minHeight: 72, textAlignVertical: 'top', paddingTop: 12 }}
        />

        <View style={{ marginTop: space.lg }}>
          <Button
            title="Save changes"
            icon="check"
            onPress={() => void onSave()}
            loading={saving}
          />
        </View>
      </Card>

      <PhotoSourceSheet
        visible={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        onSelect={(source) => void onPhotoSource(source)}
      />
    </Screen>
  );
}

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    card: {
      ...shadows.shadowCard,
    },
    attachBtn: {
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
    attachText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.ink,
      textAlign: 'center' as const,
    },
    attachSub: {
      fontFamily: fonts.regular,
      fontSize: 10,
      color: colors.muted,
      textAlign: 'center' as const,
    },
    picked: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      padding: space.sm,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    thumb: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      backgroundColor: colors.surfaceContainerHigh,
    },
  };
}
