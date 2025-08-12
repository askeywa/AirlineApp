import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Button, StyleSheet, Linking } from 'react-native';
import Constants from 'expo-constants';

export default function App() {
  const [backendUrl, setBackendUrl] = useState('http://localhost:8080');
  const [health, setHealth] = useState<string>('unknown');

  useEffect(() => {
    const check = async () => {
      try {
        const resp = await fetch(`${backendUrl}/health`);
        const json = await resp.json();
        setHealth(json.ok ? 'ok' : 'not ok');
      } catch (e) {
        setHealth('unreachable');
      }
    };
    check();
  }, [backendUrl]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>AirlineApp Setup Helper</Text>

      <Text style={styles.label}>Backend URL</Text>
      <TextInput value={backendUrl} onChangeText={setBackendUrl} style={styles.input} autoCapitalize="none" />

      <Text style={styles.label}>Health: {health}</Text>

      <View style={{ height: 20 }} />

      <Text style={styles.subtitle}>Steps</Text>
      <Text>1. Start backend: cd backend && npm install && npm run dev</Text>
      <Text>2. Expose webhook: ngrok http 8080</Text>
      <Text>3. Configure WhatsApp webhook to https://&lt;your-tunnel&gt;/webhook</Text>
      <Text>4. Message your WA Business number with: "NYC to LON on 2025-01-10 ±2 days for 1"</Text>

      <View style={{ height: 20 }} />
      <Button title="Open README" onPress={() => Linking.openURL('https://example.com')} />

      <View style={{ marginTop: 20 }}>
        <Text>App version: {Constants.expoConfig?.version}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  subtitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  label: { fontSize: 14, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 8 },
});
