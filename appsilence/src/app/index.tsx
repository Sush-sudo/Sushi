import { StyleSheet, Text, View, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { VolumeManager, RINGER_MODE } from 'react-native-volume-manager';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';

// Écoute les clics sur les boutons de la notification quand l'app est réduite
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { pressAction } = detail;

  if (type === EventType.ACTION_PRESS && pressAction) {
    try {
      if (pressAction.id === 'btn_silence') {
        await VolumeManager.setRingerMode(RINGER_MODE.silent);
        await VolumeManager.setVolume(0, { type: 'music', showUI: false });
      } else if (pressAction.id === 'btn_normal') {
        await VolumeManager.setRingerMode(RINGER_MODE.normal);
        await VolumeManager.setVolume(0.5, { type: 'music', showUI: false });
      }
    } catch (e) {
      console.log('Erreur background:', e);
    }
  }
});

export default function App() {
  const [isActive, setIsActive] = useState(false);
  const [isFaceDown, setIsFaceDown] = useState(false);

  const isFaceDownRef = useRef(false);
  const previousVolumeRef = useRef(0.5);
  const previousRingerRef = useRef<any>(RINGER_MODE.normal);

  // Écoute des boutons de la notification quand l'application est ouverte
  useEffect(() => {
    return notifee.onForegroundEvent(async ({ type, detail }) => {
      if (type === EventType.ACTION_PRESS && detail.pressAction) {
        if (detail.pressAction.id === 'btn_silence') {
          await VolumeManager.setRingerMode(RINGER_MODE.silent);
          await VolumeManager.setVolume(0, { type: 'music', showUI: false });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (detail.pressAction.id === 'btn_normal') {
          await VolumeManager.setRingerMode(RINGER_MODE.normal);
          await VolumeManager.setVolume(0.5, { type: 'music', showUI: false });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    });
  }, []);

  // Notification "Télécommande" classique épinglée (conforme Play Store)
  const toggleRemoteNotification = async (start: boolean) => {
    if (start) {
      const channelId = await notifee.createChannel({
        id: 'flipsilence_bg',
        name: 'Télécommande FlipSilence',
        importance: AndroidImportance.LOW,
      });

      await notifee.displayNotification({
        id: 'remote_control',
        title: 'FlipSilence est prêt 🔕',
        body: "Contrôlez le son directement d'ici :",
        android: {
          channelId,
          ongoing: true,
          actions: [
            { title: '🔕 SILENCE', pressAction: { id: 'btn_silence' } },
            { title: '🔔 NORMAL', pressAction: { id: 'btn_normal' } },
          ],
        },
      });
    } else {
      await notifee.cancelNotification('remote_control');
    }
  };

  const handleToggle = async () => {
    const nextState = !isActive;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (nextState) {
      try {
        const hasDndAccess = await VolumeManager.checkDndAccess();
        if (!hasDndAccess) {
          Alert.alert(
            'Autorisation requise',
            "Pour couper la sonnerie des appels, autorisez l'application.",
            [
              { text: 'Plus tard', style: 'cancel' },
              { text: 'Autoriser', onPress: () => VolumeManager.requestDndAccess() },
            ]
          );
          return;
        }
        await toggleRemoteNotification(true);
      } catch (e) {
        console.log(e);
      }
    } else {
      await toggleRemoteNotification(false);
    }

    setIsActive(nextState);
  };

  // Mode Réunion (Accéléromètre + Écran Noir OLED)
  useEffect(() => {
    let subscription: ReturnType<typeof Accelerometer.addListener> | undefined;

    if (isActive) {
      activateKeepAwakeAsync();
      Accelerometer.setUpdateInterval(500);

      subscription = Accelerometer.addListener(async (accelerometerData) => {
        const currentlyFaceDown = accelerometerData.z < -0.8;

        if (currentlyFaceDown && !isFaceDownRef.current) {
          try {
            const currentVol = await VolumeManager.getVolume();
            previousVolumeRef.current = currentVol.volume;
            previousRingerRef.current = await VolumeManager.getRingerMode() ?? RINGER_MODE.normal;

            await VolumeManager.setVolume(0, { type: 'music', showUI: false });
            await VolumeManager.setRingerMode(RINGER_MODE.silent);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (error) {}
          setIsFaceDown(true);
          isFaceDownRef.current = true;
        } else if (!currentlyFaceDown && isFaceDownRef.current) {
          try {
            await VolumeManager.setRingerMode(previousRingerRef.current);
            await VolumeManager.setVolume(previousVolumeRef.current, { type: 'music', showUI: false });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          } catch (error) {}
          setIsFaceDown(false);
          isFaceDownRef.current = false;
        }
      });
    } else {
      deactivateKeepAwake();
      setIsFaceDown(false);
      isFaceDownRef.current = false;
      if (subscription) subscription.remove();
    }

    return () => {
      deactivateKeepAwake();
      if (subscription) subscription.remove();
    };
  }, [isActive]);

  if (isFaceDown) {
    return (
      <View style={styles.ecoBlackScreen}>
        <StatusBar hidden={true} />
        <Text style={styles.ecoText}>Mode Réunion Actif</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content"></StatusBar>
      <View style={styles.header}>
        <Text style={styles.appTitle}>FlipSilence</Text>
        <View style={[styles.badge, isActive ? styles.badgeActive : styles.badgeInactive]}>
          <View style={[styles.dot, isActive ? styles.dotActive : styles.dotInactive]} />
          <Text style={[styles.badgeText, isActive ? styles.badgeTextActive : styles.badgeTextInactive]}>
            {isActive ? 'SURVEILLANCE ACTIVE' : 'EN PAUSE'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleToggle}
        style={[styles.mainButton, isActive ? styles.mainButtonActive : styles.mainButtonInactive]}
      >
        <Text style={styles.mainIcon}>{isActive ? '🔕' : '🔔'}</Text>
        <Text style={styles.buttonActionText}>
          {isActive ? 'APPUYER POUR ARRÊTER' : 'APPUYER POUR ACTIVER'}
        </Text>
      </TouchableOpacity>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>
          {isActive ? 'Télécommande activée' : 'Comment ça marche ?'}
        </Text>
        <Text style={styles.infoDescription}>
          {isActive
            ? "L'écran deviendra noir si vous retournez le téléphone.\nOu gérez le son via vos notifications !"
            : 'Activez le bouton pour débloquer le Mode Réunion et la télécommande.'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 60, paddingHorizontal: 24 },
  header: { alignItems: 'center' },
  appTitle: { fontSize: 28, fontWeight: '800', color: '#F8FAFC', letterSpacing: 1, marginBottom: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
  badgeActive: { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10B981' },
  badgeInactive: { backgroundColor: '#1E293B', borderColor: '#334155' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  dotActive: { backgroundColor: '#10B981' },
  dotInactive: { backgroundColor: '#64748B' },
  badgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  badgeTextActive: { color: '#34D399' },
  badgeTextInactive: { color: '#94A3B8' },
  mainButton: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center', borderWidth: 4, elevation: 10 },
  mainButtonActive: { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: '#10B981' },
  mainButtonInactive: { backgroundColor: '#1E293B', borderColor: '#334155' },
  mainIcon: { fontSize: 64, marginBottom: 12 },
  buttonActionText: { fontSize: 11, fontWeight: '700', color: '#CBD5E1', letterSpacing: 1 },
  infoCard: { backgroundColor: '#1E293B', padding: 20, borderRadius: 16, width: '100%', borderWidth: 1, borderColor: '#334155' },
  infoTitle: { fontSize: 16, fontWeight: '700', color: '#F8FAFC', marginBottom: 6, textAlign: 'center' },
  infoDescription: { fontSize: 14, color: '#94A3B8', textAlign: 'center', lineHeight: 20 },
  ecoBlackScreen: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  ecoText: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
});