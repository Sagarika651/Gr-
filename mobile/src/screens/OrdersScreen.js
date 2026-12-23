import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { rupees, STATUS } from '../api';
import { Empty, ErrorBox, CartBar } from '../components/ui';
import { COLORS } from '../config';

export default function OrdersScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const inTab = route.name === 'OrderAgain';
  const { authed, reorder } = useApp();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrders(await authed('/orders'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [authed]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function doReorder(o) {
    try {
      const { added, unavailable } = await reorder(o.items);
      if (!added) return Alert.alert('Out of stock', 'None of these items are available right now.');
      if (unavailable) Alert.alert('Some items unavailable', `${unavailable} item(s) were skipped.`);
      navigation.navigate('Cart');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  const active = (orders || []).filter((o) => ['payment_pending', 'placed', 'packed', 'out_for_delivery'].includes(o.status));

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {inTab && (
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.title}>Order again</Text>
        </View>
      )}
      <ErrorBox message={error} onRetry={load} />
      <FlatList
        data={orders || []}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 110, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={active.length > 0 ? (
          <TouchableOpacity style={styles.activeBanner} onPress={() => navigation.navigate('Track', { orderId: active[0].id })}>
            <Text style={{ fontSize: 26 }}>🛵</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{STATUS[active[0].status].title}</Text>
              <Text style={{ color: '#fff', opacity: 0.9, fontSize: 12 }}>Order #{active[0].id} · Tap to track</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        ) : null}
        ListEmptyComponent={orders && (
          <Empty icon="🧾" title="No orders yet" subtitle="Your past orders will show here so you can reorder in one tap" action="Start shopping" onAction={() => navigation.navigate('Tabs', { screen: 'Home' })} />
        )}
        renderItem={({ item: o }) => {
          const st = STATUS[o.status];
          return (
            <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Track', { orderId: o.id })} activeOpacity={0.85}>
              <View style={styles.row}>
                <View style={[styles.statusIcon, { backgroundColor: st.color + '18' }]}>
                  <Ionicons name={st.icon} size={20} color={st.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.status}>{st.title}</Text>
                  <Text style={styles.muted}>{rupees(o.total)} · {new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.faint} />
              </View>
              <View style={styles.thumbs}>
                {o.items.slice(0, 6).map((i) => (
                  <View key={i.productId} style={styles.thumb}><Text style={{ fontSize: 22 }}>{i.image}</Text></View>
                ))}
                {o.items.length > 6 && <View style={styles.thumb}><Text style={styles.muted}>+{o.items.length - 6}</Text></View>}
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.reorderBtn} onPress={() => doReorder(o)}>
                  <Ionicons name="repeat" size={16} color={COLORS.primary} />
                  <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Reorder</Text>
                </TouchableOpacity>
                {o.status === 'delivered' && !o.rating && (
                  <TouchableOpacity style={styles.rateBtn} onPress={() => navigation.navigate('Track', { orderId: o.id })}>
                    <Ionicons name="star-outline" size={16} color={COLORS.text} />
                    <Text style={{ fontWeight: '700', color: COLORS.text }}>Rate order</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />
      {inTab && <CartBar bottomOffset={8} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  activeBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.primary, borderRadius: 14, padding: 14 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  status: { fontWeight: '800', fontSize: 15, color: COLORS.text },
  muted: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12, borderTopWidth: 1, borderColor: COLORS.border, paddingTop: 12 },
  reorderBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  rateBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
});
