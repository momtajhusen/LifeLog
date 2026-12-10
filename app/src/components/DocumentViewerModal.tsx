import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { File } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Icon } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';
import type { VaultDocumentFile } from '@/types/api';
import { isImageFile } from '@/utils/documentFiles';
import { downloadVaultFile } from '@/utils/downloadFile';

function buildPdfJsHtml(opts: { url?: string; base64?: string }): string {
  const sourceJson = opts.base64
    ? `{ data: Uint8Array.from(atob(${JSON.stringify(opts.base64)}), c => c.charCodeAt(0)) }`
    : `{ url: ${JSON.stringify(opts.url ?? '')} }`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #0B1220; color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, sans-serif; min-height: 100%; }
  #status { padding: 32px 16px; text-align: center; font-size: 14px; color: rgba(248,250,252,0.75); }
  #pages { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 12px 8px 24px; }
  canvas { display: block; width: 100%; height: auto; background: #fff; border-radius: 6px; box-shadow: 0 2px 12px rgba(0,0,0,0.45); }
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
<div id="status">Loading PDF...</div>
<div id="pages"></div>
<script>
  (async function() {
    const status = document.getElementById('status');
    const container = document.getElementById('pages');
    try {
      if (!window.pdfjsLib) throw new Error('PDF viewer failed to load');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument(${sourceJson}).promise;
      status.style.display = 'none';
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetWidth = Math.max(window.innerWidth - 16, 300);
      for (let num = 1; num <= pdf.numPages; num++) {
        const page = await pdf.getPage(num);
        const unscaled = page.getViewport({ scale: 1 });
        const scale = (targetWidth / unscaled.width) * dpr;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        container.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
      }
    } catch (err) {
      status.textContent = 'Unable to preview PDF: ' + (err && err.message ? err.message : String(err));
    }
  })();
</script>
</body>
</html>`;
}

function PdfPageView({ uri, width, height }: { uri: string; width: number; height: number }) {
  const [base64, setBase64] = useState<string | null>(null);
  const [loadingLocal, setLoadingLocal] = useState(false);

  const isRemote = /^https?:\/\//i.test(uri);
  const isDataUri = /^data:/i.test(uri);

  useEffect(() => {
    if (Platform.OS !== 'android' || isRemote) return;
    if (isDataUri) {
      const idx = uri.indexOf('base64,');
      setBase64(idx >= 0 ? uri.slice(idx + 7) : null);
      return;
    }
    let cancelled = false;
    setLoadingLocal(true);
    new File(uri)
      .base64()
      .then((b64) => {
        if (!cancelled) setBase64(b64);
      })
      .catch(() => {
        if (!cancelled) setBase64(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingLocal(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uri, isRemote, isDataUri]);

  const html = useMemo(() => {
    if (Platform.OS !== 'android') return null;
    if (isRemote) return buildPdfJsHtml({ url: uri });
    if (base64) return buildPdfJsHtml({ base64 });
    return null;
  }, [uri, isRemote, base64]);

  if (Platform.OS !== 'android') {
    return (
      <View style={{ width, height }}>
        <WebView
          source={{ uri }}
          style={{ flex: 1, backgroundColor: '#0B1220' }}
          originWhitelist={['*']}
          allowFileAccess
          allowFileAccessFromFileURLs
          allowingReadAccessToURL={uri}
          startInLoadingState
          nestedScrollEnabled
        />
      </View>
    );
  }

  if (loadingLocal || !html) {
    return (
      <View style={{ width, height, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1220' }}>
        <ActivityIndicator color="#F8FAFC" size="large" />
      </View>
    );
  }

  return (
    <View style={{ width, height }}>
      <WebView
        source={{ html, baseUrl: isRemote ? uri : 'https://localhost' }}
        style={{ flex: 1, backgroundColor: '#0B1220' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        allowFileAccess
        allowUniversalAccessFromFileURLs
        startInLoadingState
        nestedScrollEnabled
      />
    </View>
  );
}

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
      return <PdfPageView uri={item.uri} width={pageSize.width} height={pageSize.height} />;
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
