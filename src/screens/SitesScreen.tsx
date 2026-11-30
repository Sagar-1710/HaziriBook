import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { AppButton, Card, EmptyState, Field, Screen, SectionTitle } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import { addSite, deleteSite, listSites } from '../services/sites';
import { type } from '../theme/theme';
import type { Site } from '../types';

export default function SitesScreen() {
  const { t, colors } = useApp();
  const [sites, setSites] = useState<Site[]>([]);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  useRefreshOnFocus(() => setSites(listSites()));

  const save = () => {
    if (!name.trim()) return;
    addSite({ name, location: location.trim() ? location.trim() : null });
    setName('');
    setLocation('');
    setSites(listSites());
  };

  const remove = (site: Site) => {
    Alert.alert(t('delete'), `${t('sitesDeleteBody')}\n\n${t('deleteConfirm')}`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteSite(site.id);
          setSites(listSites());
        },
      },
    ]);
  };

  return (
    <Screen>
      <Card>
        <Field label={t('sitesName')} value={name} onChangeText={setName} placeholder="Site A" />
        <Field label={t('sitesLocation')} value={location} onChangeText={setLocation} placeholder="Kothrud" />
        <AppButton label={t('sitesAdd')} onPress={save} />
      </Card>

      <SectionTitle>{t('sitesTitle')}</SectionTitle>

      {sites.length === 0 ? <EmptyState title={t('sitesTitle')} body={t('sitesEmpty')} /> : null}

      {sites.map((site) => (
        <Card key={site.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: type.h3, fontWeight: '700', color: colors.ink }}>{site.name}</Text>
            {site.location ? (
              <Text style={{ fontSize: type.small, color: colors.muted }}>{site.location}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('delete')}
            onPress={() => remove(site)}
            style={{ paddingHorizontal: 10, minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ fontSize: type.small, fontWeight: '700', color: colors.danger }}>{t('delete')}</Text>
          </Pressable>
        </Card>
      ))}
    </Screen>
  );
}
