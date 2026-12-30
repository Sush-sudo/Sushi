# 🔕 FlipSilence / Sushi
Simple flip to sush app

Once enabled, this application allows your Android phone to switch to silent mode if you place it face down on a table or any other surface.
Additional features will be available soon.

Une fois activée, cette application permet à votre téléphone Android de passer en mode silencieux si vous le posez face contre une table ou toute autre surface.
D'autres fonctionnalités seront bientôt disponibles.

Una vez activada, esta aplicación permite que tu teléfono Android pase al modo silencioso si lo colocas boca abajo sobre una mesa o cualquier otra superficie.
Pronto habrá más funcionalidades disponibles.

## EN Infos
An Android application built with **React Native** and **Expo** that lets you instantly silence your phone by flipping it face down (Meeting Mode) or remotely via a pinned notification (Remote Control).

---

## ✨ Features

- **Meeting Mode (OLED Black Screen):** Automatically detects when the phone is placed face down using the accelerometer, switches to a pure black screen to save battery, and mutes both the ringer and media volume.
- **Automatic Restoration:** Restores your previous ringer mode and volume level as soon as you pick the phone back up.
- **Notification Remote Control:** Displays a persistent notification with quick action buttons (**🔕 SILENCE** / **🔔 NORMAL**) accessible from any app or the lock screen.
- **Haptic Feedback:** Subtle vibration confirmation when toggling monitoring or switching sound modes.

---

## 🛠️ Tech Stack

- **Framework:** React Native / Expo (Expo Router)
- **Language:** TypeScript
- **Sensors & Hardware:** `expo-sensors` (Accelerometer), `expo-haptics`, `expo-keep-awake`
- **Audio / DND Management:** `react-native-volume-manager`
- **Interactive Notifications:** `@notifee/react-native`
- **Build & Deployment:** EAS Build (Android APK / AAB)

---

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) (LTS version recommended)
- An [Expo](https://expo.dev/) account and **EAS CLI** installed globally:
  ```bash
  npm install -g eas-cli
