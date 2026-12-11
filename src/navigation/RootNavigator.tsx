import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import {
  createBottomTabNavigator,
  BottomTabBar,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator, type NativeStackHeaderProps } from '@react-navigation/native-stack';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlayerDock } from '../components/PlayerDock';
import { HomeOptions } from '../components/HomeOptions';
import { BackIcon, HomeIcon, LibraryIcon, PlaylistIcon } from '../components/icons';
import { EditItemScreen } from '../screens/EditItemScreen';
import { FullPlayerScreen } from '../screens/FullPlayerScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { PlaylistDetailScreen } from '../screens/PlaylistDetailScreen';
import { PlaylistsScreen } from '../screens/PlaylistsScreen';
import { colors } from '../theme';
import type { PlaylistStackParamList, RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const PlaylistStack = createNativeStackNavigator<PlaylistStackParamList>();

const renderHomeIcon = ({ color, size }: { color: string; size: number }) => (
  <HomeIcon color={color} size={size} />
);

const renderHomeOptions = () => <HomeOptions />;

const renderLibraryIcon = ({ color, size }: { color: string; size: number }) => (
  <LibraryIcon color={color} size={size} />
);

const renderPlaylistIcon = ({ color, size }: { color: string; size: number }) => (
  <PlaylistIcon color={color} size={size} />
);

function TabBarWithMiniPlayer(props: BottomTabBarProps) {
  return (
    <View>
      <PlayerDock />
      <BottomTabBar {...props} />
    </View>
  );
}

function PlaylistHeader({ back, navigation, options, route }: NativeStackHeaderProps) {
  const insets = useSafeAreaInsets();
  const title = options.title ?? route.name;
  return (
    <View style={[styles.playlistHeader, { paddingTop: insets.top }]}>
      <View style={styles.playlistHeaderContent}>
        {back ? (
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}
            accessibilityRole="button" accessibilityLabel="Go back">
            <BackIcon color={colors.text} />
          </Pressable>
        ) : null}
        <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">{title}</Text>
      </View>
    </View>
  );
}

const renderPlaylistHeader = (props: NativeStackHeaderProps) => <PlaylistHeader {...props} />;

function PlaylistScreens() {
  return (
    <PlaylistStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        ...(Platform.OS === 'android' ? { header: renderPlaylistHeader } : {}),
      }}>
      <PlaylistStack.Screen
        name="PlaylistList"
        component={PlaylistsScreen}
        options={{ title: 'Playlists' }}
      />
      <PlaylistStack.Screen
        name="PlaylistDetail"
        component={PlaylistDetailScreen}
        options={{ title: 'Playlist' }}
      />
    </PlaylistStack.Navigator>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.surfaceAlt },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
      }}
      tabBar={TabBarWithMiniPlayer}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: renderHomeIcon,
          headerRight: renderHomeOptions,
        }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryScreen}
        options={{
          tabBarIcon: renderLibraryIcon,
        }}
      />
      <Tab.Screen
        name="Playlists"
        component={PlaylistScreens}
        options={{
          tabBarIcon: renderPlaylistIcon,
          headerShown: false,
        }}
      />
      </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  playlistHeader: {
    backgroundColor: colors.surface,
  },
  playlistHeaderContent: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 48,
    justifyContent: 'center',
    marginRight: 16,
  },
  headerTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 20,
    fontWeight: '500',
  },
});

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.surface },
};

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="FullPlayer"
          component={FullPlayerScreen}
          options={{
            presentation: 'modal',
            title: 'Now playing',
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="EditItem"
          component={EditItemScreen}
          options={{
            presentation: 'modal',
            title: 'Edit audio',
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
      </Stack.Navigator>

    </NavigationContainer>
  );
}
