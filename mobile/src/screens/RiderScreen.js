import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Linking, RefreshControl, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { rupees, formatAddress } from '../api';
import { Button, ErrorBox, Loading } from '../components/ui';
import { COLORS } from '../config';

// Delivery partner home: go online, see assigned orders, navigate, call, collect cash, mark delivered.
export default function RiderScreen() {
  const insets = useSafeAreaInsets();
  const { user, authed, logout } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const watcher = useRef(null);

  const load = useCallback(async () => {
    try {
      setData(await authed('/rider/orders'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [authed]);

  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]));

  // Share live location while online so customers can see how far away you are.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      watcher.current?.remove();
      watcher.current = null;
      if (!data?.online) return;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      watcher.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 15000, distanceInterval: 30 },
        (pos) => authed('/rider/location', { method: 'POST', body: { lat: pos.coords.latitude, lng: pos.coords.longitude } }).catch(() => {})
      );
    })();
    return () => { cancelled = true; watcher.current?.remove(); };
  }, [data?.online, authed]);

  async function toggleOnline(v) {
    try {
      await authed('/rider/online', { method: 'POST', body: { online: v } });
      load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  async function advance(order) {
    const next = order.status === 'packed' ? 'out_for_delivery' : 'delivered';
    const run = async () => {
      setBusyId(order.id);
      try {
        await authed(`/rider/orders/${order.id}/status`, { method: 'POST', body: { status: next } });
        load();
      } catch (e) {
        Alert.alert('Error', e.message);
      } finally {
        setBusyId(null);
      }
    };
    if (next === 'delivered') {
      const cash = order.paymentMethod === 'cod' ? `\n\nCollect ${rupees(order.total)} in cash/UPI before confirming.` : '';
      Alert.alert('Mark as delivered?', `Order #${order.id}${cash}`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delivered', onPress: run }]);
    } else run();
  }

  function openMaps(a) {
    const q = a.lat != null ? `${a.lat},${a.lng}` : encodeURIComponent(formatAddress(a));
    const url = Platform.OS === 'ios' ? `maps://?daddr=${q}` : `google.navigation:q=${q}`;
    Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${q}`));
  }

  if (!data) return error ? <ErrorBox message={error} onRetry={load} /> : <Loading />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }, data.online ? { backgroundColor: COLORS.primary } : { backgroundColor: '#3A4442' }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>Hi {user?.name?.split(' ')[0] || 'Partner'} 👋</Text>
          <Text style={styles.statusText}>{data.online ? "You're online – ready for orders" : "You're offline"}</Text>
        </View>
        <Switch value={data.online} onValueChange={toggleOnline} trackColor={{ true: '#7FD1C9', false: '#999' }} thumbColor="#fff" />
      </View>

      <View style={styles.stats}>
        {[['Delivered today', data.stats.deliveredToday], ['Cash to collect', rupees(data.stats.cashToCollect)], ['Tips today', rupees(data.stats.tipsToday)]].map(([l, v]) => (
          <View key={l} style={styles.stat}><Text style={styles.statVal}>{v}</Text><Text style={styles.statLabel}>{l}</Text></View>
        ))}
      </View>

      <Text style={styles.section}>Active orders ({data.active.length})</Text>
      {data.active.length === 0 && (
        <View style={styles.empty}><Text style={{ fontSize: 44 }}>🛵</Text><Text style={{ color: COLORS.muted, marginTop: 6 }}>{data.online ? 'Waiting for new orders…' : 'Go online to receive orders'}</Text></View>
      )}
      {data.active.map((o) => (
        <View key={o.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.orderId}>#{o.id}</Text>
            <View style={[styles.pill, o.status === 'out_for_delivery' && { backgroundColor: COLORS.sunLight }]}>
              <Text style={styles.pillText}>{o.status === 'packed' ? 'Ready for pickup' : 'Out for delivery'}</Text>
            </View>
          </View>
          <Text style={styles.cust}>{o.address.receiverName || 'Customer'}</Text>
          <Text style={styles.addr}>{formatAddress(o.address)}</Text>
          {!!o.instructions && <Text style={styles.note}>📝 {o.instructions}</Text>}
          <Text style={styles.items}>{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</Text>
          <View style={[styles.payBox, o.paymentMethod === 'cod' ? { backgroundColor: COLORS.sunLight } : { backgroundColor: COLORS.primaryLight }]}>
            <Ionicons name={o.paymentMethod === 'cod' ? 'cash-outline' : 'checkmark-circle'} size={16} color={COLORS.text} />
            <Text style={{ fontWeight: '700', color: COLORS.text }}>
              {o.paymentMethod === 'cod' ? `Collect ${rupees(o.total)}` : `Prepaid ${rupees(o.total)}`}
            </Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => Linking.openURL(`tel:${o.address.receiverPhone}`)}>
              <Ionicons name="call" size={18} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => openMaps(o.address)}>
              <Ionicons name="navigate" size={18} color={COLORS.accent} />
            </TouchableOpacity>
            <Button
              title={o.status === 'packed' ? 'Picked up – start delivery' : 'Mark delivered'}
              onPress={() => advance(o)}
              loading={busyId === o.id}
              style={{ flex: 1, paddingVertical: 12 }}
            />
          </View>
        </View>
      ))}

      {data.completed.length > 0 && (
        <>
          <Text style={styles.section}>Recently delivered</Text>
          {data.completed.slice(0, 10).map((o) => (
            <View key={o.id} style={[styles.card, styles.row]}>
              <Text style={{ color: COLORS.text }}>#{o.id} · {o.address.area || o.address.house}</Text>
              <Text style={{ fontWeight: '700', color: COLORS.text }}>{rupees(o.total)}</Text>
            </View>
          ))}
        </>
      )}

      <TouchableOpacity style={{ alignSelf: 'center', marginTop: 20 }} onPress={logout}>
        <Text style={{ color: COLORS.danger, fontWeight: '700' }}>Log out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  hello: { color: '#fff', fontSize: 20, fontWeight: '800' },
  statusText: { color: '#fff', opacity: 0.9, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 8, padding: 12 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  statVal: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  statLabel: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  section: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginHorizontal: 14, marginTop: 8, marginBottom: 8 },
  empty: { alignItems: 'center', padding: 30 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginHorizontal: 12, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '800', fontSize: 16, color: COLORS.text },
  pill: { backgroundColor: COLORS.primaryLight, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: '800', color: COLORS.text },
  cust: { fontWeight: '700', marginTop: 8, color: COLORS.text },
  addr: { color: COLORS.muted, marginTop: 2 },
  note: { color: COLORS.text, marginTop: 6, fontSize: 12 },
  items: { color: COLORS.muted, fontSize: 12, marginTop: 6 },
  payBox: { flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 8, padding: 8, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' },
  iconBtn: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
});
