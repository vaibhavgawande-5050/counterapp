import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
// Removed file copying to avoid Android content URI issues
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  profile: 'profile',
  counter: 'counter'
};

export default function App() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [imageUri, setImageUri] = useState(null);

  const [count, setCount] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);

  // Hydrate from storage on mount
  useEffect(() => {
    (async () => {
      try {
        const [profileJson, counterJson] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.profile),
          AsyncStorage.getItem(STORAGE_KEYS.counter)
        ]);

        if (profileJson) {
          const profile = JSON.parse(profileJson);
          setName(profile?.name || '');
          setPhone(profile?.phone || '');
          setImageUri(profile?.imageUri || null);
        }
        if (counterJson) {
          const saved = JSON.parse(counterJson);
          setCount(Number(saved?.count) || 0);
          // Always start stopped when app opens to avoid unexpected background timers
          setIsRunning(false);
        }
      } catch (e) {
        console.warn('Failed to load saved data', e);
      }
    })();
  }, []);

  // Persist counter on change
  useEffect(() => {
    (async () => {
      try {
        await AsyncStorage.setItem(
          STORAGE_KEYS.counter,
          JSON.stringify({ count })
        );
      } catch {}
    })();
  }, [count]);

  // Timer management
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setCount(prev => prev + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning]);

  const onStart = useCallback(() => setIsRunning(true), []);
  const onStop = useCallback(() => setIsRunning(false), []);
  const onReset = useCallback(() => {
    setIsRunning(false);
    setCount(0);
  }, []);

  const onSaveProfile = useCallback(async () => {
    try {
      const trimmedName = name.trim();
      const digitsOnly = phone.replace(/\D/g, '');
      setPhone(digitsOnly);

      const toSave = { name: trimmedName, phone: digitsOnly, imageUri };
      await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(toSave));
      Alert.alert('Saved', 'Profile saved for offline use');
    } catch (e) {
      Alert.alert('Error', 'Could not save profile');
    }
  }, [name, phone, imageUri]);

  const pickImageFromGallery = useCallback(async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Media library permission is needed to pick an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.8
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      // Use the original picked uri directly; more reliable on Android
      setImageUri(asset.uri);
    } catch (e) {
      const msg = e?.message || String(e);
      Alert.alert('Error', `Could not pick image: ${msg}`);
    }
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={styles.root}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Counter App</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Profile</Text>

            <TouchableOpacity style={styles.imagePicker} onPress={pickImageFromGallery}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.avatar} />
              ) : (
                <Text style={styles.imagePlaceholder}>Pick image from gallery</Text>
              )}
            </TouchableOpacity>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name"
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone"
              style={styles.input}
              keyboardType="phone-pad"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={onSaveProfile}>
              <Text style={styles.primaryBtnText}>Save Profile</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Counter</Text>
            <Text style={styles.counter}>{count}</Text>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.controlBtn, isRunning && styles.disabledBtn]} onPress={onStart} disabled={isRunning}>
                <Text style={styles.controlBtnText}>Start</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.controlBtn} onPress={onStop}>
                <Text style={styles.controlBtnText}>Stop</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.controlBtn} onPress={onReset}>
                <Text style={styles.controlBtnText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b0f14' },
  root: { flex: 1 },
  scroll: { padding: 16 },
  title: { color: 'white', fontSize: 24, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  section: { backgroundColor: '#121720', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#1f2632' },
  sectionTitle: { color: '#a8c1ff', fontSize: 16, fontWeight: '600', marginBottom: 12 },
  imagePicker: { height: 120, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f1420', borderRadius: 12, borderWidth: 1, borderColor: '#1f2632', marginBottom: 12 },
  avatar: { width: 120, height: 120, borderRadius: 12, resizeMode: 'cover' },
  imagePlaceholder: { color: '#6b7a90' },
  input: { backgroundColor: '#0f1420', color: 'white', borderWidth: 1, borderColor: '#1f2632', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  primaryBtn: { backgroundColor: '#3b82f6', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '600' },
  counter: { color: 'white', fontSize: 48, fontWeight: '800', textAlign: 'center', marginVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  controlBtn: { flex: 1, marginHorizontal: 4, backgroundColor: '#1e293b', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  disabledBtn: { opacity: 0.5 },
  controlBtnText: { color: 'white', fontWeight: '600' }
});


