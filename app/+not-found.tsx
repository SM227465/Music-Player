import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState, PillButton } from '@/components/glass/Controls';
import { useTheme } from '@/constants/theme';

export default function NotFoundScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.background.primary }]}>
      <EmptyState
        icon="compass-outline"
        title="This page doesn't exist"
        message="The link may be old or mistyped."
        action={<PillButton label="Go home" icon="home" variant="accent" onPress={() => router.replace('/')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center' } });
