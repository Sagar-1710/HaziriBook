import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PinPad } from '../components/PinPad';
import { useApp } from '../context/AppProvider';

export default function LockScreen() {
  const { t, colors, tryUnlock } = useApp();
  const [error, setError] = useState<string | null>(null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <PinPad
        title={t('lockTitle')}
        subtitle={t('lockSubtitle')}
        error={error}
        onSubmit={(pin) => {
          const accepted = tryUnlock(pin);
          setError(accepted ? null : t('lockWrong'));
          return accepted;
        }}
      />
    </SafeAreaView>
  );
}
