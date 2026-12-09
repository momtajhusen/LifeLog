import { Tabs } from 'expo-router';
import { Pressable, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderActions, HeaderTitle } from '@/components/HeaderChrome';
import { AnimatedTabIcon } from '@/components/Motion';
import { fonts, screenHeaderOptionsWithInset, useTheme } from '@/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        ...screenHeaderOptionsWithInset(insets.top, colors),
        animation: 'fade',
        headerTitle: ({ children }) => <HeaderTitle>{String(children)}</HeaderTitle>,
        headerRight: () => <HeaderActions />,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 56 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius: 0,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarInactiveBackgroundColor: 'transparent',
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 11,
        },
        tabBarButton: ({ ref: _ref, href: _href, children, style, onPress, onLongPress, ...rest }) => (
          <Pressable
            {...rest}
            accessibilityRole="button"
            onPress={(e: GestureResponderEvent) => onPress?.(e)}
            onLongPress={(e: GestureResponderEvent) => onLongPress?.(e)}
            android_ripple={{ color: 'transparent' }}
            style={[style as object, { opacity: 1 }]}
          >
            {children}
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="dashboard" color={String(color)} size={size} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="documents"
        options={{
          title: 'Documents',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="folder" color={String(color)} size={size} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="assets"
        options={{
          title: 'Assets',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="inventory" color={String(color)} size={size} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="plans"
        options={{
          title: 'Plans',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon
              name="flag"
              color={String(color)}
              size={Math.max(20, size - 2)}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="person" color={String(color)} size={size} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
