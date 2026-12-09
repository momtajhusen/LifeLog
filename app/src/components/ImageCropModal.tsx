import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  PanResponder,
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';
import {
  clearImageCropRequest,
  setImageCropListener,
} from '@/utils/imageCropBridge';

type Rect = { x: number; y: number; w: number; h: number };
type Handle = 'move' | 'tl' | 'tr' | 'bl' | 'br';

const MIN_CROP = 48;
const HANDLE = 28;

function fitContain(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number,
): Rect & { scale: number } {
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const w = imgW * scale;
  const h = imgH * scale;
  return {
    x: (boxW - w) / 2,
    y: (boxH - h) / 2,
    w,
    h,
    scale,
  };
}

function clampCrop(crop: Rect, bounds: Rect): Rect {
  let { x, y, w, h } = crop;
  w = Math.max(MIN_CROP, Math.min(w, bounds.w));
  h = Math.max(MIN_CROP, Math.min(h, bounds.h));
  x = Math.min(Math.max(x, bounds.x), bounds.x + bounds.w - w);
  y = Math.min(Math.max(y, bounds.y), bounds.y + bounds.h - h);
  return { x, y, w, h };
}

/** Root-mounted free-size crop UI driven by `requestImageCrop`. */
export function ImageCropHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [busy, setBusy] = useState(false);

  const resolveRef = useRef<
    ((result: { uri: string; width?: number; height?: number } | null) => void) | null
  >(null);
  const cropRef = useRef(crop);
  const boundsRef = useRef<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const handleRef = useRef<Handle>('move');
  const startCropRef = useRef<Rect>(crop);

  useEffect(() => {
    cropRef.current = crop;
  }, [crop]);

  const finish = useCallback(
    (result: { uri: string; width?: number; height?: number } | null) => {
      const resolve = resolveRef.current;
      resolveRef.current = null;
      setOpen(false);
      setUri(null);
      setBusy(false);
      clearImageCropRequest();
      resolve?.(result);
    },
    [],
  );

  useEffect(() => {
    setImageCropListener((req) => {
      if (!req) {
        setOpen(false);
        setUri(null);
        return;
      }
      resolveRef.current = req.resolve;
      setUri(req.uri);
      setNatural({ width: req.width ?? 0, height: req.height ?? 0 });
      setOpen(true);
      setBusy(false);

      if (!req.width || !req.height) {
        Image.getSize(
          req.uri,
          (w, h) => setNatural({ width: w, height: h }),
          () => setNatural({ width: 1000, height: 1000 }),
        );
      }
    });
    return () => setImageCropListener(null);
  }, []);

  const display = useMemo(() => {
    if (!natural.width || !natural.height || !box.width || !box.height) return null;
    return fitContain(natural.width, natural.height, box.width, box.height);
  }, [natural, box]);

  useEffect(() => {
    if (!display) return;
    boundsRef.current = { x: display.x, y: display.y, w: display.w, h: display.h };
    const inset = 0.08;
    const next = clampCrop(
      {
        x: display.x + display.w * inset,
        y: display.y + display.h * inset,
        w: display.w * (1 - inset * 2),
        h: display.h * (1 - inset * 2),
      },
      boundsRef.current,
    );
    setCrop(next);
  }, [display?.x, display?.y, display?.w, display?.h]);

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ width, height });
  };

  const applyGesture = useCallback(
    (_e: GestureResponderEvent, g: PanResponderGestureState) => {
      const bounds = boundsRef.current;
      const start = startCropRef.current;
      const handle = handleRef.current;
      let next: Rect = { ...start };

      if (handle === 'move') {
        next = {
          ...start,
          x: start.x + g.dx,
          y: start.y + g.dy,
        };
      } else if (handle === 'tl') {
        next = {
          x: start.x + g.dx,
          y: start.y + g.dy,
          w: start.w - g.dx,
          h: start.h - g.dy,
        };
      } else if (handle === 'tr') {
        next = {
          x: start.x,
          y: start.y + g.dy,
          w: start.w + g.dx,
          h: start.h - g.dy,
        };
      } else if (handle === 'bl') {
        next = {
          x: start.x + g.dx,
          y: start.y,
          w: start.w - g.dx,
          h: start.h + g.dy,
        };
      } else if (handle === 'br') {
        next = {
          x: start.x,
          y: start.y,
          w: start.w + g.dx,
          h: start.h + g.dy,
        };
      }

      // Keep opposite corner fixed when resizing below min.
      if (next.w < MIN_CROP) {
        if (handle === 'tl' || handle === 'bl') next.x = start.x + start.w - MIN_CROP;
        next.w = MIN_CROP;
      }
      if (next.h < MIN_CROP) {
        if (handle === 'tl' || handle === 'tr') next.y = start.y + start.h - MIN_CROP;
        next.h = MIN_CROP;
      }

      setCrop(clampCrop(next, bounds));
    },
    [],
  );

  const makePan = useCallback(
    (handle: Handle) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          handleRef.current = handle;
          startCropRef.current = cropRef.current;
        },
        onPanResponderMove: applyGesture,
      }),
    [applyGesture],
  );

  const panMove = useMemo(() => makePan('move'), [makePan]);
  const panTl = useMemo(() => makePan('tl'), [makePan]);
  const panTr = useMemo(() => makePan('tr'), [makePan]);
  const panBl = useMemo(() => makePan('bl'), [makePan]);
  const panBr = useMemo(() => makePan('br'), [makePan]);

  const onSkip = () => {
    if (!uri) return finish(null);
    finish({ uri, width: natural.width || undefined, height: natural.height || undefined });
  };

  const onDiscard = () => finish(null);

  const onCrop = async () => {
    if (!uri || !display || !natural.width) return;
    setBusy(true);
    try {
      const scale = display.scale;
      const originX = Math.round((crop.x - display.x) / scale);
      const originY = Math.round((crop.y - display.y) / scale);
      const width = Math.round(crop.w / scale);
      const height = Math.round(crop.h / scale);

      const safe = {
        originX: Math.max(0, Math.min(originX, natural.width - 1)),
        originY: Math.max(0, Math.min(originY, natural.height - 1)),
        width: Math.max(1, Math.min(width, natural.width - Math.max(0, originX))),
        height: Math.max(1, Math.min(height, natural.height - Math.max(0, originY))),
      };

      const result = await manipulateAsync(uri, [{ crop: safe }], {
        compress: 0.9,
        format: SaveFormat.JPEG,
      });
      finish({
        uri: result.uri,
        width: result.width,
        height: result.height,
      });
    } catch {
      setBusy(false);
      // Keep modal open; user can skip.
    }
  };

  return (
    <Modal
      visible={open && Boolean(uri)}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onSkip}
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
          }}
        >
          <Pressable
            onPress={onDiscard}
            hitSlop={10}
            style={iconBtn}
            accessibilityLabel="Discard photo"
          >
            <Icon name="close" size={22} color="#F8FAFC" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: '#F8FAFC' }}>
              Crop photo
            </Text>
            <Text
              style={{
                fontFamily: fonts.medium,
                fontSize: 12,
                color: 'rgba(248,250,252,0.65)',
                marginTop: 2,
              }}
            >
              Free size — drag corners or move the box
            </Text>
          </View>
        </View>

        <View style={{ flex: 1, marginHorizontal: space.sm }} onLayout={onStageLayout}>
          {uri ? (
            <Image
              source={{ uri }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
            />
          ) : null}

          {display ? (
            <View pointerEvents="box-none" style={StyleSheetAbs.fill}>
              {/* Dim outside crop */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: display.x,
                  top: display.y,
                  width: display.w,
                  height: Math.max(0, crop.y - display.y),
                  backgroundColor: 'rgba(0,0,0,0.55)',
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: display.x,
                  top: crop.y + crop.h,
                  width: display.w,
                  height: Math.max(0, display.y + display.h - (crop.y + crop.h)),
                  backgroundColor: 'rgba(0,0,0,0.55)',
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: display.x,
                  top: crop.y,
                  width: Math.max(0, crop.x - display.x),
                  height: crop.h,
                  backgroundColor: 'rgba(0,0,0,0.55)',
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: crop.x + crop.w,
                  top: crop.y,
                  width: Math.max(0, display.x + display.w - (crop.x + crop.w)),
                  height: crop.h,
                  backgroundColor: 'rgba(0,0,0,0.55)',
                }}
              />

              <View
                {...panMove.panHandlers}
                style={{
                  position: 'absolute',
                  left: crop.x,
                  top: crop.y,
                  width: crop.w,
                  height: crop.h,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  backgroundColor: 'transparent',
                }}
              />

              <HandleView
                {...panTl.panHandlers}
                left={crop.x}
                top={crop.y}
                color={colors.primary}
              />
              <HandleView
                {...panTr.panHandlers}
                left={crop.x + crop.w}
                top={crop.y}
                color={colors.primary}
              />
              <HandleView
                {...panBl.panHandlers}
                left={crop.x}
                top={crop.y + crop.h}
                color={colors.primary}
              />
              <HandleView
                {...panBr.panHandlers}
                left={crop.x + crop.w}
                top={crop.y + crop.h}
                color={colors.primary}
              />
            </View>
          ) : null}
        </View>

        <View
          style={{
            paddingHorizontal: space.md,
            paddingTop: space.md,
            paddingBottom: Math.max(insets.bottom, space.md),
            flexDirection: 'row',
            gap: space.sm,
          }}
        >
          <Pressable
            onPress={onSkip}
            disabled={busy}
            style={({ pressed }) => [
              actionBtn,
              {
                backgroundColor: 'rgba(255,255,255,0.1)',
                opacity: pressed || busy ? 0.7 : 1,
              },
            ]}
          >
            <Text style={actionText}>Skip</Text>
          </Pressable>
          <Pressable
            onPress={() => void onCrop()}
            disabled={busy}
            style={({ pressed }) => [
              actionBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed || busy ? 0.85 : 1,
                flex: 1.4,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <>
                <Icon name="crop" size={18} color={colors.onPrimary} />
                <Text style={[actionText, { color: colors.onPrimary }]}>Crop</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function HandleView({
  left,
  top,
  color,
  ...pan
}: {
  left: number;
  top: number;
  color: string;
} & ReturnType<typeof PanResponder.create>['panHandlers']) {
  return (
    <View
      {...pan}
      style={{
        position: 'absolute',
        left: left - HANDLE / 2,
        top: top - HANDLE / 2,
        width: HANDLE,
        height: HANDLE,
        borderRadius: HANDLE / 2,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: '#F8FAFC',
        zIndex: 2,
      }}
    />
  );
}

const StyleSheetAbs = {
  fill: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
};

const iconBtn = {
  width: 40,
  height: 40,
  borderRadius: 20,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  backgroundColor: 'rgba(255,255,255,0.1)',
};

const actionBtn = {
  flex: 1,
  minHeight: 48,
  borderRadius: radius.lg,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  flexDirection: 'row' as const,
  gap: 8,
  paddingHorizontal: space.md,
};

const actionText = {
  fontFamily: fonts.semibold,
  fontSize: 15,
  color: '#F8FAFC',
};
