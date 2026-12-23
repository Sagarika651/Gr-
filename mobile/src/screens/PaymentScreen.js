import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui';
import { API_URL, COLORS } from '../config';

// Opens the server's payment page (Razorpay Checkout, or demo page without keys) in a WebView.
export default function PaymentScreen({ route, navigation }) {
  const { orderId, restoreCart } = route.params;
  const { token, authed, addMany } = useApp();
  const [result, setResult] = useState(null); // null | 'failed' | 'cancelled'
  const [key, setKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const handled = useRef(false);

  function onNav(e) {
    const url = e.url || '';
    if (!url.includes('/pay/result') || handled.current) return true;
    handled.current = true;
    const status = (url.match(/status=(\w+)/) || [])[1];
    if (status === 'success') navigation.replace('Track', { orderId, justPlaced: true });
    else setResult(status || 'failed');
    return false;
  }

  function retry() {
    handled.current = false;
    setResult(null);
    setKey((k) => k + 1);
  }

  async function payOnDelivery() {
    setBusy(true);
    try {
      await authed(`/orders/${orderId}/switch-to-cod`, { method: 'POST' });
      navigation.replace('Track', { orderId, justPlaced: true });
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelOrder() {
    setBusy(true);
    try {
      await authed(`/orders/${orderId}/cancel`, { method: 'POST' });
      if (restoreCart?.length) addMany(restoreCart); // put the items back in the cart
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 64 }}>⚠️</Text>
        <Text style={styles.title}>Payment {result === 'cancelled' ? 'cancelled' : 'failed'}</Text>
        <Text style={styles.sub}>No money was deducted. If it was, it will be refunded automatically within 5-7 days.</Text>
        <Button title="Try again" onPress={retry} style={styles.btn} />
        <Button title="Pay on delivery instead" variant="outline" onPress={payOnDelivery} loading={busy} style={styles.btn} />
        <Text style={styles.link} onPress={cancelOrder}>Cancel order</Text>
      </View>
    );
  }

  return (
    <WebView
      key={key}
      source={{ uri: `${API_URL}/pay/${orderId}?t=${encodeURIComponent(token)}` }}
      onShouldStartLoadWithRequest={onNav}
      onNavigationStateChange={onNav}
      startInLoadingState
      renderLoading={() => <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      onError={() => setResult('failed')}
    />
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '800', marginTop: 10, color: COLORS.text },
  sub: { color: COLORS.muted, textAlign: 'center', marginVertical: 10 },
  btn: { alignSelf: 'stretch', marginTop: 10 },
  link: { color: COLORS.danger, fontWeight: '700', marginTop: 20 },
});
