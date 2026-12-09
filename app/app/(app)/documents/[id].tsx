import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { deleteDocument, getDocument } from '@/api/documents';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DocumentViewerModal } from '@/components/DocumentViewerModal';
import { Icon, IconBubble } from '@/components/Icon';
import { Card, Empty, IconButton, Loading, Screen, SectionLabel } from '@/components/ui';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatBothCalendars } from '@/utils/bsDate';
import { documentFilesOf, isImageFile } from '@/utils/documentFiles';
import { downloadVaultFile } from '@/utils/downloadFile';

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const qc = useQueryClient();
  const { colors, typography } = useTheme();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const docQ = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id),
    enabled: Boolean(id),
  });

  useLayoutEffect(() => {
    navigation.setOptions({ title: docQ.data?.document?.title || 'Document' });
  }, [navigation, docQ.data?.document?.title]);

  const remove = useMutation({
    mutationFn: () => deleteDocument(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['documents'] });
      await qc.invalidateQueries({ queryKey: ['notifications'] });
      router.replace('/(app)/(tabs)/documents');
    },
  });

  const doc = docQ.data?.document;
  const files = useMemo(() => (doc ? documentFilesOf(doc) : []), [doc]);

  if (docQ.isLoading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading document…" />
      </Screen>
    );
  }

  if (!doc) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Empty title="Document not found" icon="search-off" />
      </Screen>
    );
  }

  const openViewer = (index: number) => {
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const confirmDelete = () => setDeleteOpen(true);

  return (
    <Screen
      scroll
      refreshing={docQ.isRefetching && Boolean(docQ.data)}
      onRefresh={() => void docQ.refetch()}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          marginBottom: space.md,
        }}
      >
        <IconBubble
          name={files.some((f) => f.mimeType?.includes('pdf')) ? 'picture-as-pdf' : 'description'}
          size="md"
          tone="primary"
        />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={typography.h2} numberOfLines={2}>
            {doc.title}
          </Text>
          <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
            {files.length} file{files.length === 1 ? '' : 's'}
            {doc.updatedAt ? ` · ${formatBothCalendars(doc.updatedAt)}` : ''}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          {files.length > 0 ? (
            <IconButton
              name="visibility"
              tone="primary"
              accessibilityLabel="View"
              onPress={() => openViewer(0)}
            />
          ) : null}
          {files[0]?.uri ? (
            <IconButton
              name="download"
              tone="muted"
              accessibilityLabel="Download"
              onPress={() =>
                void downloadVaultFile({
                  uri: files[0]?.uri,
                  name: files[0]?.name,
                  mimeType: files[0]?.mimeType,
                })
              }
            />
          ) : null}
          <IconButton
            name="edit"
            tone="muted"
            accessibilityLabel="Edit"
            onPress={() => router.push(`/(app)/documents/edit/${doc._id}`)}
          />
          {remove.isPending ? (
            <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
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

      <Card>
        <SectionLabel>Files</SectionLabel>
        {files.length === 0 ? (
          <Empty title="No file attached" icon="attach-file" />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {files.map((f, index) => {
              const image = isImageFile(f);
              return (
                <View
                  key={`${f.uri ?? f.name}-${index}`}
                  style={{
                    width: '48%' as unknown as number,
                    aspectRatio: 1,
                    borderRadius: radius.lg,
                    overflow: 'hidden',
                    backgroundColor: colors.surfaceMuted,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Pressable
                    onPress={() => openViewer(index)}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                      pressed && { opacity: 0.92 },
                    ]}
                  >
                    {image && f.uri ? (
                      <Image
                        source={{ uri: f.uri }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={{ alignItems: 'center', gap: 6, padding: space.md }}>
                        <IconBubble name="picture-as-pdf" size="md" tone="muted" />
                        <Text
                          style={[typography.helper, { textAlign: 'center' }]}
                          numberOfLines={2}
                        >
                          {f.name}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                  <View
                    style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 8,
                      flexDirection: 'row',
                      gap: 6,
                    }}
                    pointerEvents="box-none"
                  >
                    <Pressable
                      onPress={() => openViewer(index)}
                      hitSlop={6}
                      accessibilityLabel="View file"
                      style={({ pressed }) => [
                        {
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: 'rgba(11,18,32,0.72)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Icon name="visibility" size={16} color="#F8FAFC" />
                    </Pressable>
                    {f.uri ? (
                      <Pressable
                        onPress={() =>
                          void downloadVaultFile({
                            uri: f.uri,
                            name: f.name,
                            mimeType: f.mimeType,
                          })
                        }
                        hitSlop={6}
                        accessibilityLabel="Download file"
                        style={({ pressed }) => [
                          {
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: 'rgba(11,18,32,0.72)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          },
                          pressed && { opacity: 0.85 },
                        ]}
                      >
                        <Icon name="download" size={16} color="#F8FAFC" />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Card style={{ marginTop: space.md }}>
        <SectionLabel>Details</SectionLabel>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingVertical: space.sm,
          }}
        >
          <Text style={typography.caption}>Category</Text>
          <Text style={{ fontFamily: fonts.medium, color: colors.ink }}>{doc.category}</Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingVertical: space.sm,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Text style={typography.caption}>Updated</Text>
          <Text
            style={{ fontFamily: fonts.medium, color: colors.ink, flex: 1, textAlign: 'right' }}
            numberOfLines={2}
          >
            {doc.updatedAt ? formatBothCalendars(doc.updatedAt) : '—'}
          </Text>
        </View>
      </Card>

      {doc.notes ? (
        <Card style={{ marginTop: space.md }} tone="muted">
          <Text style={typography.micro}>Notes</Text>
          <Text style={[typography.body, { marginTop: space.sm }]}>{doc.notes}</Text>
        </Card>
      ) : null}

      <DocumentViewerModal
        visible={viewerOpen}
        title={doc.title}
        files={files}
        initialIndex={viewerIndex}
        onClose={() => setViewerOpen(false)}
      />

      <ConfirmModal
        visible={deleteOpen}
        title="Delete document?"
        message="This removes the vault entry (not the original files)."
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
  );
}
