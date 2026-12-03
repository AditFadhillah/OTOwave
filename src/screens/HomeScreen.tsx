import { StyleSheet, Text, View, FlatList } from 'react-native';
import { useLibraryItems } from '../hooks/useLibraryItems';
import { usePlayAndOpen } from '../hooks/usePlayAndOpen';
import { playItem } from '../services/playerController';
import { useLibraryStore } from '../store/useLibraryStore';
import { TrackRow } from '../components/TrackRow';
import { colors } from '../theme';

export function HomeScreen() {
  const playAndOpen = usePlayAndOpen();
  const positions = useLibraryStore(s => s.positions);
  const allItems = useLibraryItems();
  const inProgress = allItems.filter(
    item => item.category !== 'music' && (positions[item.id] ?? 0) > 0,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Continue listening</Text>
      <FlatList
        data={inProgress}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TrackRow
            item={item}
            resumeAt={positions[item.id]}
            onPress={() => playAndOpen(() => playItem(item))}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Nothing in progress yet. Pick something from the Library tab.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 16,
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  empty: {
    color: colors.textMuted,
    padding: 16,
  },
});
