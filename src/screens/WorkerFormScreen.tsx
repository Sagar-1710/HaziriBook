import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';

import { AppIcon } from '../components/AppIcon';
import { AppButton, Card, Field, Screen } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { RootNavigation, RootStackParamList } from '../navigation/types';
import { createWorker, deleteWorker, getWorker, updateWorker } from '../services/workers';
import { type } from '../theme/theme';

export default function WorkerFormScreen() {
  const navigation = useNavigation<RootNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, 'WorkerForm'>>();
  const workerId = route.params?.workerId;
  const { t, colors } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rate, setRate] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);

  useRefreshOnFocus(() => {
    if (!workerId) return;
    const worker = getWorker(workerId);
    if (!worker) return;
    setName(worker.name);
    setPhone(worker.phone ?? '');
    setRate(String(worker.daily_rate));
    setPhoto(worker.photo_uri);
  });

  useEffect(() => {
    navigation.setOptions({ title: workerId ? t('edit') : t('workersAdd') });
  }, [navigation, workerId, t]);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled) {
      const asset = result.assets?.[0];
      if (asset) setPhoto(asset.uri);
    }
  };

  const save = () => {
    const cleanName = name.trim();
    const dailyRate = Number(rate.replace(/[^0-9.]/g, ''));
    if (!cleanName) {
      Alert.alert(t('validationName'));
      return;
    }
    if (!Number.isFinite(dailyRate) || dailyRate <= 0) {
      Alert.alert(t('validationRate'));
      return;
    }
    const payload = {
      name: cleanName,
      phone: phone.trim() ? phone.trim() : null,
      daily_rate: dailyRate,
      photo_uri: photo,
    };
    if (workerId) updateWorker(workerId, payload);
    else createWorker(payload);
    navigation.goBack();
  };

  const remove = () => {
    if (!workerId) return;
    Alert.alert(t('workerDeleteTitle'), `${t('workerDeleteBody')}\n\n${t('deleteConfirm')}`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteWorker(workerId);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Card style={{ alignItems: 'center', gap: 10 }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: 96, height: 96, borderRadius: 48 }} />
        ) : (
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: colors.accentSoft,
              borderWidth: 1,
              borderColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="hardhat" size={44} color={colors.ink} accent={colors.accent} />
          </View>
        )}
        <AppButton label={t('workerPhoto')} variant="ghost" onPress={pickPhoto} style={{ alignSelf: 'stretch' }} />
      </Card>

      <Field label={t('name')} value={name} onChangeText={setName} placeholder="Ramesh Kumar" />
      <Field
        label={t('phone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="98765 43210"
      />
      <Field
        label={t('dailyRate')}
        value={rate}
        onChangeText={setRate}
        keyboardType="numeric"
        placeholder="700"
      />


      <AppButton label={t('save')} onPress={save} />

      {workerId ? (
        <>
          <Text style={{ fontSize: type.small, color: colors.muted, textAlign: 'center' }}>{t('deleteConfirm')}</Text>
          <AppButton label={t('delete')} variant="danger" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
