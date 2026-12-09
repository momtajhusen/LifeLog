import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Icon } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';
import type { VaultDocumentFile } from '@/types/api';
import { isImageFile } from '@/utils/documentFiles';
import { downloadVaultFile } from '@/utils/downloadFile';

type Props = {
  visible: boolean;
  title: string;
  files: VaultDocumentFile[];
  initialIndex?: number;
  onClose: () => void;
};

/** Full-screen viewer with left/right swipe between images / PDFs. */
export function DocumentViewerModal({
  visible,
  title,
  files,
  initialIndex = 0,
  onClose,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<VaultDocumentFile>>(null);
  const [index, setIndex] = useState(initialIndex);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });

  const clampIndex = useCallback(
    (i: number) => Math.min(Math.max(i, 0), Math.max(files.length - 1, 0)),
    [files.length],
  );

  useEffect(() => {
    if (!visible) return;
    const next = clampIndex(initialIndex);
    setIndex(next);
    // Wait a frame so FlatList has layout before jumping.
    const t = requestAnimationFrame(() => {
      if (pageSize.width > 0) {
        listRef.current?.scrollToIndex({ index: next, animated: false });
      }
    });
    return () => cancelAnimationFrame(t);
  }, [visible, initialIndex, clampIndex, pageSize.width]);

  const goTo = (i: number) => {
    const next = clampIndex(i);
    setIndex(next);
    listRef.current?.scrollToIndex({ index: next, animated: true });
  };

  const onPagerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setPageSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    }
  };

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageSize.width <= 0) return;
    const next = clampIndex(Math.round(e.nativeEvent.contentOffset.x / pageSize.width));
    setIndex(next);
  };

  const renderPage = useCallback(
    ({ item }: { item: VaultDocumentFile }) => {
      const image = isImageFile(item);
      if (!item.uri) {
        return (
          <View
            style={{
              width: pageSize.width,
              height: pageSize.height,
              alignItems: 'center',
              justifyContent: 'center',
              padding: space.xl,
            }}
          >
            <Text style={{ fontFamily: fonts.medium, color: colors.muted, textAlign: 'center' }}>
              No file to preview.
            </Text>
          </View>
        );
      }
      if (image) {
        return (
          <View
            style={{
              width: pageSize.width,
              height: pageSize.height,
              justifyContent: 'center',
              backgroundColor: '#000',
            }}
          >
            <Image
              source={{ uri: item.uri }}
              style={{ width: pageSize.width, height: pageSize.height }}
              resizeMode="contain"
            />
          </View>
        );
      }
      return (
        <View style={{ width: pageSize.width, height: pageSize.height }}>
          <WebView
            source={{ uri: item.uri }}
            style={{ flex: 1, backgroundColor: '#0B1220' }}
            originWhitelist={['*']}
            allowFileAccess
            allowFileAccessFromFileURLs
            allowingReadAccessToURL={item.uri}
            startInLoadingState
            nestedScrollEnabled
          />
        </View>
      );
    },
    [pageSize.width, pageSize.height, colors.muted],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1, backgroundColor: '#0B1220' }}>
        <View
          style={{
            paddingTop: insets.top + space.sm,
            paddingHorizontal: space.md,
            paddingBottom: space.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255,255,255,0.12)',
          }}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={({ pressed }) => [
              {
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
              pressed && { opacity: 0.85 },
            ]}
            accessibilityLabel="Close viewer"
          >
            <Icon name="close" size={22} color="#F8FAFC" />
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{ fontFamily: fonts.semibold, fontSize: 16, color: '#F8FAFC' }}
              numberOfLines={1}
            >
              {title}
            </Text>
            {files.length > 1 ? (
              <Text
                style={{
                  fontFamily: fonts.medium,
                  fontSize: 12,
                  color: 'rgba(248,250,252,0.65)',
                  marginTop: 2,
                }}
              >
                {index + 1} / {files.length}
              </Text>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {files[index]?.uri ? (
              <Pressable
                onPress={() => {
                  const f = files[index];
                  if (!f?.uri) return;
                  void downloadVaultFile({
                    uri: f.uri,
                    name: f.name,
                    mimeType: f.mimeType,
                  });
                }}
                accessibilityLabel="Download"
                style={({ pressed }) => [navBtn, pressed && { opacity: 0.85 }]}
              >
                <Icon name="download" size={22} color="#F8FAFC" />
              </Pressable>
            ) : null}
            {files.length > 1 ? (
              <>
                <Pressable
                  onPress={() => goTo(index - 1)}
                  disabled={index <= 0}
                  style={({ pressed }) => [
                    navBtn,
                    (index <= 0 || pressed) && { opacity: 0.4 },
                  ]}
                >
                  <Icon name="chevron-left" size={22} color="#F8FAFC" />
                </Pressable>
                <Pressable
                  onPress={() => goTo(index + 1)}
                  disabled={index >= files.length - 1}
                  style={({ pressed }) => [
                    navBtn,
                    (index >= files.length - 1 || pressed) && { opacity: 0.4 },
                  ]}
                >
                  <Icon name="chevron-right" size={22} color="#F8FAFC" />
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <View style={{ flex: 1 }} onLayout={onPagerLayout}>
          {pageSize.width > 0 && pageSize.height > 0 ? (
            <FlatList
              ref={listRef}
              data={files}
              keyExtractor={(item, i) => `${item.uri ?? item.name}-${i}`}
              horizontal
              pagingEnabled
              bounces={files.length > 1}
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              disableIntervalMomentum
              initialScrollIndex={clampIndex(initialIndex)}
              getItemLayout={(_, i) => ({
                length: pageSize.width,
                offset: pageSize.width * i,
                index: i,
              })}
              onMomentumScrollEnd={onMomentumScrollEnd}
              onScrollToIndexFailed={({ index: failedIndex }) => {
                requestAnimationFrame(() => {
                  listRef.current?.scrollToIndex({
                    index: clampIndex(failedIndex),
                    animated: false,
                  });
                });
              }}
              renderItem={renderPage}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>

        {files.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: space.md,
              paddingTop: space.sm,
              paddingBottom: Math.max(insets.bottom, space.md),
              gap: space.sm,
            }}
            style={{
              maxHeight: 88 + insets.bottom,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,0.12)',
              backgroundColor: '#0B1220',
            }}
          >
            {files.map((f, i) => {
              const active = i === index;
              const thumbImage = isImageFile(f);
              return (
                <Pressable
                  key={`${f.uri ?? f.name}-${i}`}
                  onPress={() => goTo(i)}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: radius.md,
                    overflow: 'hidden',
                    borderWidth: 2,
                    borderColor: active ? colors.primary : 'rgba(255,255,255,0.2)',
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {thumbImage && f.uri ? (
                    <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <Icon name="picture-as-pdf" size={22} color="#F8FAFC" />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <View style={{ height: insets.bottom, backgroundColor: '#0B1220' }} />
        )}
      </View>
    </Modal>
  );
}

const navBtn = {
  width: 36,
  height: 36,
  borderRadius: 18,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  backgroundColor: 'rgba(255,255,255,0.1)',
};
