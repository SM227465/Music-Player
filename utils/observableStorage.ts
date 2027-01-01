import AsyncStorage from '@react-native-async-storage/async-storage';

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

const notify = (key: string) => listeners.get(key)?.forEach((listener) => listener());

/** Runs `listener` whenever `key` is written, so every mounted screen stays in sync. */
export function subscribeToStorage(key: string, listener: Listener) {
  const set = listeners.get(key) ?? new Set<Listener>();
  listeners.set(key, set);
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

/** AsyncStorage that tells subscribers when a key changes. */
export const observableStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  getAllKeys: () => AsyncStorage.getAllKeys(),
  async setItem(key: string, value: string) {
    await AsyncStorage.setItem(key, value);
    notify(key);
  },
  async removeItem(key: string) {
    await AsyncStorage.removeItem(key);
    notify(key);
  },
  async multiRemove(keys: string[]) {
    await AsyncStorage.multiRemove(keys);
    keys.forEach(notify);
  },
};
