import { AppleMaps, GoogleMaps } from 'expo-maps';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { useLockStore } from '@/stores/lockStore';
import { fonts, radius, space, useTheme } from '@/theme';
import {
  NEPAL_DEFAULT_CENTER,
  formatGps,
  type LatLng,
  parseGps,
} from '@/utils/geo';

type Props = {
  visible: boolean;
  value?: string | null;
  onClose: () => void;
  onConfirm: (gps: string) => void;
};

const DEFAULT_ZOOM = 14;

export function LocationMapPicker({ visible, value, onClose, onConfirm }: Props) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const appleRef = useRef<AppleMaps.MapView | null>(null);
  const googleRef = useRef<GoogleMaps.MapView | null>(null);

  const initial = useMemo(
    () => parseGps(value) ?? NEPAL_DEFAULT_CENTER,
    [value],
  );
  const [selected, setSelected] = useState<LatLng>(initial);
  const [camera, setCamera] = useState({
    coordinates: initial,
    zoom: DEFAULT_ZOOM,
  });
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const point = parseGps(value) ?? NEPAL_DEFAULT_CENTER;
    setSelected(point);
    setCamera({ coordinates: point, zoom: DEFAULT_ZOOM });
  }, [visible, value]);

  const moveCamera = (point: LatLng, zoom = DEFAULT_ZOOM) => {
    const config = { coordinates: point, zoom };
    if (Platform.OS === 'ios') {
      void appleRef.current?.setCameraPosition(config)?.catch(() => undefined);
    } else if (Platform.OS === 'android') {
      void googleRef.current?.setCameraPosition(config)?.catch(() => undefined);
    } else {
      setCamera(config);
    }
  };

  const onMapClick = (event: { coordinates?: { latitude?: number; longitude?: number } }) => {
    const lat = event.coordinates?.latitude;
    const lng = event.coordinates?.longitude;
    if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    setSelected({ latitude: lat, longitude: lng });
  };

  const useCurrentLocation = async () => {
    setLocating(true);
    const { setSuppressAutoLock } = useLockStore.getState();
    setSuppressAutoLock(true);
    try {
      const current = await Location.getForegroundPermissionsAsync();
      const perm = current.granted
        ? current
        : await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Location permission',
          'Allow location access to pin your land on the map.',
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const point = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      setSelected(point);
      moveCamera(point, 16);
    } catch {
      Alert.alert('Location', 'Could not read your current location. Try again.');
    } finally {
      setLocating(false);
      setTimeout(() => {
        useLockStore.getState().setSuppressAutoLock(false);
      }, 600);
    }
  };

  const markers = [
    {
      id: 'land-pin',
      coordinates: selected,
      title: 'Land location',
      ...(Platform.OS === 'ios' ? { systemImage: 'mappin.and.ellipse' } : {}),
    },
  ];

  const map =
    Platform.OS === 'ios' ? (
      <AppleMaps.View
        ref={appleRef}
        style={{ flex: 1 }}
        cameraPosition={camera}
        markers={markers}
        onMapClick={onMapClick}
        uiSettings={{ myLocationButtonEnabled: false, compassEnabled: true }}
      />
    ) : Platform.OS === 'android' ? (
      <GoogleMaps.View
        ref={googleRef}
        style={{ flex: 1 }}
        cameraPosition={camera}
        markers={markers}
        onMapClick={onMapClick}
        uiSettings={{ myLocationButtonEnabled: false, compassEnabled: true }}
      />
    ) : (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <Text style={{ fontFamily: fonts.medium, color: colors.muted, textAlign: 'center' }}>
          Maps are available on iOS and Android devices.
        </Text>
      </View>
    );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View
          style={{
            paddingTop: insets.top + space.sm,
            paddingHorizontal: space.lg,
            paddingBottom: space.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
            gap: space.xs,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close map"
              style={({ pressed }) => [{ padding: 4 }, pressed && { opacity: 0.7 }]}
            >
              <Icon name="close" size={24} color={colors.ink} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: fonts.extrabold,
                  fontSize: 18,
                  color: colors.ink,
                  letterSpacing: -0.2,
                }}
              >
                Land location
              </Text>
              <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>
                Tap map to place pin
              </Text>
            </View>
          </View>
          <Text
            style={{
              fontFamily: fonts.semibold,
              fontSize: 13,
              color: colors.primary,
              marginLeft: 36,
            }}
          >
            {formatGps(selected)}
          </Text>
        </View>

        <View style={{ flex: 1 }}>{map}</View>

        <View
          style={{
            paddingHorizontal: space.lg,
            paddingTop: space.md,
            paddingBottom: Math.max(insets.bottom, space.md) + space.sm,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            gap: space.sm,
            ...shadows.shadowRaised,
          }}
        >
          <Pressable
            onPress={() => void useCurrentLocation()}
            disabled={locating}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.sm,
                paddingVertical: space.md,
                borderRadius: radius.lg,
                borderWidth: 1.5,
                borderColor: colors.primaryCardBorder,
                backgroundColor: colors.primarySoft,
              },
              pressed && { opacity: 0.92 },
              locating && { opacity: 0.7 },
            ]}
          >
            {locating ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Icon name="my-location" size={20} color={colors.primary} />
            )}
            <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.ink }}>
              Use current location
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                {
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: space.md,
                  borderRadius: radius.lg,
                  backgroundColor: colors.surfaceContainerHigh,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.muted }}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onConfirm(formatGps(selected))}
              style={({ pressed }) => [
                {
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: space.md,
                  borderRadius: radius.lg,
                  backgroundColor: colors.primary,
                },
                pressed && { opacity: 0.92 },
              ]}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.onPrimary }}>
                Set location
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Compact form control: shows coords + opens map / uses GPS. */
export function LandLocationField({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const point = parseGps(value);

  const useCurrent = async () => {
    setLocating(true);
    const { setSuppressAutoLock } = useLockStore.getState();
    setSuppressAutoLock(true);
    try {
      const current = await Location.getForegroundPermissionsAsync();
      const perm = current.granted
        ? current
        : await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Location permission',
          'Allow location access to set land GPS from your phone.',
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      onChange(
        formatGps({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      );
    } catch {
      Alert.alert('Location', 'Could not read your current location. Try again.');
    } finally {
      setLocating(false);
      setTimeout(() => {
        useLockStore.getState().setSuppressAutoLock(false);
      }, 600);
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <View
        style={{
          borderWidth: 1.5,
          borderColor: point ? colors.primaryCardBorder : colors.border,
          backgroundColor: point ? colors.primarySoft : colors.surfaceMuted,
          borderRadius: radius.lg,
          padding: space.md,
          gap: 4,
        }}
      >
        <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>
          {point ? formatGps(point) : 'No location set'}
        </Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>
          {point ? 'Saved as lat, lng' : 'Map pe select karo ya current location'}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Pressable
          onPress={() => setOpen(true)}
          style={({ pressed }) => [
            {
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 12,
              borderRadius: radius.lg,
              backgroundColor: colors.primary,
            },
            pressed && { opacity: 0.92 },
          ]}
        >
          <Icon name="map" size={18} color={colors.onPrimary} />
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.onPrimary }}>
            Map
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void useCurrent()}
          disabled={locating}
          style={({ pressed }) => [
            {
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 12,
              borderRadius: radius.lg,
              borderWidth: 1.5,
              borderColor: colors.primaryCardBorder,
              backgroundColor: colors.primarySoft,
            },
            pressed && { opacity: 0.92 },
            locating && { opacity: 0.7 },
          ]}
        >
          {locating ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Icon name="my-location" size={18} color={colors.primary} />
          )}
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink }}>
            Current
          </Text>
        </Pressable>
        {point ? (
          <Pressable
            onPress={() => onChange('')}
            accessibilityLabel="Clear location"
            style={({ pressed }) => [
              {
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 14,
                borderRadius: radius.lg,
                backgroundColor: colors.surfaceContainerHigh,
              },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Icon name="close" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <LocationMapPicker
        visible={open}
        value={value}
        onClose={() => setOpen(false)}
        onConfirm={(gps) => {
          onChange(gps);
          setOpen(false);
        }}
      />
    </View>
  );
}

/** Read-only map strip for asset detail. */
export function LandMapPreview({ gps }: { gps: unknown }) {
  const { colors } = useTheme();
  const point = parseGps(gps);
  if (!point) return null;

  const cameraPosition = { coordinates: point, zoom: 15 };
  const markers = [
    {
      id: 'land-pin',
      coordinates: point,
      title: 'Land',
      ...(Platform.OS === 'ios' ? { systemImage: 'mappin.and.ellipse' } : {}),
    },
  ];

  return (
    <View
      style={{
        marginTop: space.md,
        borderRadius: radius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
        height: 180,
      }}
    >
      {Platform.OS === 'ios' ? (
        <AppleMaps.View
          style={{ flex: 1 }}
          cameraPosition={cameraPosition}
          markers={markers}
          uiSettings={{
            myLocationButtonEnabled: false,
            compassEnabled: false,
          }}
        />
      ) : Platform.OS === 'android' ? (
        <GoogleMaps.View
          style={{ flex: 1 }}
          cameraPosition={cameraPosition}
          markers={markers}
          uiSettings={{
            myLocationButtonEnabled: false,
            compassEnabled: false,
            scrollGesturesEnabled: false,
            zoomGesturesEnabled: false,
            rotationGesturesEnabled: false,
            tiltGesturesEnabled: false,
          }}
        />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.medium, color: colors.muted }}>{formatGps(point)}</Text>
        </View>
      )}
    </View>
  );
}
