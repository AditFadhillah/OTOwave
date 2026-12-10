import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import {
  createBottomTabNavigator,
  BottomTabBar,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { PlayerDock } from '../components/PlayerDock';
import { HomeOptions } from '../components/HomeOptions';
import { HomeIcon, LibraryIcon, PlaylistIcon } from '../components/icons';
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

function PlaylistScreens() {
  return (
    <PlaylistStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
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
