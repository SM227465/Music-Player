import React from 'react';
import { FlatList } from 'react-native';

import { usePlayer } from '@/contexts/PlayerContext';
import { EmptyState } from '../glass/Controls';
import { SongRow } from '../glass/SongRow';

const ROW_HEIGHT = 66;

export function QueueSheet() {
  const { queue, currentIndex, playSongAtIndex, removeFromQueue } = usePlayer();
  return (
    <FlatList
      data={queue}
      keyExtractor={(song, index) => `${song.id}-${index}`}
      initialScrollIndex={currentIndex > 2 && currentIndex < queue.length ? currentIndex - 1 : undefined}
      getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
      renderItem={({ item, index }) => (
        <SongRow
          song={item}
          isActive={index === currentIndex}
          onPress={() => playSongAtIndex(index)}
          action={{ icon: 'remove-circle-outline', label: `Remove ${item.name} from queue`, onPress: () => removeFromQueue(index) }}
        />
      )}
      ListEmptyComponent={<EmptyState icon="list" title="Queue is empty" message="Play a song, then add more from its options menu." />}
    />
  );
}
