import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef } from 'react';

/**
 * Screens read from SQLite synchronously, so "reload on focus" keeps every
 * screen correct after another screen writes something.
 */
export function useRefreshOnFocus(load: () => void, extraDependencies: unknown[] = []): void {
  const loadRef = useRef(load);
  loadRef.current = load;

  useFocusEffect(
    useCallback(() => {
      loadRef.current();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, extraDependencies)
  );
}
