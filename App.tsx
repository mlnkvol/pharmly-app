import './src/i18n';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { initDatabase } from './src/database/db';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      initDatabase();
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setReady(true);
    }
  }, []);

  if (!ready) {
    return (
      <View style={styles.splash}>
        <Text style={styles.logo}>💊</Text>
        <Text style={styles.title}>Аптеки Києва</Text>
        <ActivityIndicator color="#42A5F5" size="large" style={{ marginTop: 24 }} />
      </View>
    );
  }

  return <AppNavigator />;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#0D47A1', alignItems: 'center', justifyContent: 'center' },
  logo:   { fontSize: 80 },
  title:  { fontSize: 28, fontWeight: '800', color: '#fff', marginTop: 16 },
});