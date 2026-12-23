import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { rupees, formatAddress, STATUS } from '../api';
import { Card, Row, Loading, ErrorBox, Button } from '../components/ui';
import { COLORS, GRADIENTS, SUPPORT_PHONE } from '../config';

const STEPS = [
  ['placed', 'Order confirmed', 'receipt-outline'],
  ['packed', 'Packed', 'cube-outline'],
  ['out_for_delivery', 'On the way', 'bicycle-outline'],
  ['delivered', 'Delivered', 'home-outline'],
];
const LIVE = ['payment_pending', 'placed', 'packed', 'out_for_delivery'];

function distanceKm(a, b) {
  if ([a?.lat, a?.lng, b?.lat, b?.lng].some((v) => typeof v !== 'number')) return null;
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export default function TrackOrderScreen({ route, navigation }) {
  const { orderId, justPlaced } = route.params;
  const { authed, reorder } = useApp();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    try {
      setOrder(await authed(`/orders/${orderId}`));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [authed, orderId]);

  // Poll every 5s while the order is live and the screen is visible.
  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(() => { load(); setNow(Date.now()); }, 5000);
      return () => clearInterval(t);
    }, [load])
  );
  useEffect(() => {
    if (order && !LIVE.includes(order.status)) setNow(Date.now());
  }, [order]);

  if (!order) return error ? <ErrorBox message={error} onRetry={load} /> : <Loading />;

  const st = STATUS[order.status];
  const live = LIVE.includes(order.status);
  const stepIndex = STEPS.findIndex(([s]) => s === order.status);
  const minsLeft = order.etaAt ? Math.max(1, Math.ceil((new Date(order.etaAt).getTime() - now) / 60000)) : null;
  const riderKm = distanceKm(order.rider, order.address);

  const headline = {
    payment_pending: 'Complete payment to confirm',
    placed: justPlaced ? 'Order placed! 🎉' : 'Order confirmed',
    packed: 'Your order is packed',
    out_for_delivery: 'Your order is on the way',
    delivered: 'Order delivered ✅',
    cancelled: 'Order cancelled',
  }[order.status];

  function cancel() {
    Alert.alert('Cancel order?', 'Are you sure you want to cancel this order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, cancel', style: 'destructive',
        onPress: async () => {
          try { setOrder(await authed(`/orders/${orderId}/cancel`, { method: 'POST' })); } catch (e) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  }

  async function doReorder() {
    try {
      const { added, unavailable } = await reorder(order.items);
      if (!added) return Alert.alert('Out of stock', 'None of these items are available right now.');
      if (unavailable) Alert.alert('Some items unavailable', `${unavailable} item(s) are out of stock and were skipped.`);
      navigation.navigate('Cart');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  async function rate() {
    try { setOrder(await authed(`/orders/${orderId}/rate`, { method: 'POST', body: { rating: stars, comment } })); } catch (e) { Alert.alert('Error', e.message); }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <LinearGradient colors={order.status === 'cancelled' ? GRADIENTS.danger : order.status === 'payment_pending' ? GRADIENTS.warning : GRADIENTS.success} style={styles.hero}>
        <Text style={styles.heroSmall}>Order #{order.id}</Text>
        <Text style={styles.heroTitle}>{headline}</Text>
        {live && order.status !== 'payment_pending' && minsLeft && (
          <View style={styles.etaPill}>
            <Ionicons name="time" size={14} color={COLORS.primary} />
            <Text style={styles.etaText}>Arriving in {minsLeft} min{minsLeft > 1 ? 's' : ''}</Text>
          </View>
        )}
        {order.status === 'delivered' && order.deliveredAt && (
          <Text style={styles.heroSub}>Delivered at {new Date(order.deliveredAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Text>
        )}
      </LinearGradient>

      <View style={{ padding: 12, marginTop: -24 }}>
        {order.status === 'payment_pending' && (
          <Card>
            <Text style={{ fontWeight: '700', color: COLORS.text, marginBottom: 10 }}>Your payment of {rupees(order.total)} is pending.</Text>
            <Button title="Pay now" onPress={() => navigation.navigate('Payment', { orderId: order.id })} />
          </Card>
        )}

        {order.status !== 'cancelled' && order.status !== 'payment_pending' && (
          <Card>
            {STEPS.map(([key, label, icon], i) => {
              const done = i <= stepIndex;
              const at = order.statusHistory.find((h) => h.status === key)?.at;
              return (
                <View key={key} style={styles.step}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={[styles.stepDot, done && styles.stepDone]}>
                      <Ionicons name={done ? 'checkmark' : icon} size={14} color={done ? '#fff' : COLORS.faint} />
                    </View>
                    {i < STEPS.length - 1 && <View style={[styles.stepLine, i < stepIndex && { backgroundColor: COLORS.primary }]} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <Text style={[styles.stepLabel, done && { color: COLORS.text, fontWeight: '800' }]}>{label}</Text>
                    {at && <Text style={styles.muted}>{new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Text>}
                  </View>
                </View>
              );
            })}
          </Card>
        )}

        {order.rider && order.status !== 'delivered' && order.status !== 'cancelled' && (
          <Card style={styles.riderCard}>
            <View style={styles.riderAvatar}><Text style={{ fontSize: 26 }}>🛵</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: COLORS.text }}>{order.rider.name}</Text>
              <Text style={styles.muted}>
                {order.status === 'out_for_delivery' ? 'is on the way to you' : 'will pick up your order'}
                {riderKm != null && order.status === 'out_for_delivery' ? ` · ${riderKm < 1 ? Math.round(riderKm * 1000) + ' m' : riderKm.toFixed(1) + ' km'} away` : ''}
              </Text>
            </View>
            <TouchableOpacity style={styles.callBtn} onPress={() => Linking.openURL(`tel:${order.rider.phone}`)}>
              <Ionicons name="call" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </Card>
        )}

        {order.status === 'delivered' && (
          <Card>
            {order.rating ? (
              <Text style={{ color: COLORS.text }}>You rated this order {'⭐'.repeat(order.rating.rating)}. Thank you!</Text>
            ) : (
              <>
                <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.text }}>How was your order?</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <TouchableOpacity key={n} onPress={() => setStars(n)}>
                      <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={32} color="#f5a623" />
                    </TouchableOpacity>
                  ))}
                </View>
                {stars > 0 && (
                  <>
                    <TextInput style={styles.input} placeholder="Tell us more (optional)" value={comment} onChangeText={setComment} placeholderTextColor={COLORS.faint} />
                    <Button title="Submit rating" onPress={rate} style={{ marginTop: 10 }} />
                  </>
                )}
              </>
            )}
          </Card>
        )}

        <Card>
          <Text style={styles.cardTitle}>Delivering to</Text>
          <Text style={{ color: COLORS.text, fontWeight: '700' }}>{order.address.label}</Text>
          <Text style={styles.muted}>{formatAddress(order.address)}</Text>
          <Text style={styles.muted}>{order.address.receiverName} · {order.address.receiverPhone}</Text>
          {!!order.instructions && <Text style={[styles.muted, { marginTop: 6 }]}>📝 {order.instructions}</Text>}
        </Card>

        <Card>
          <Text style={styles.cardTitle}>{order.items.length} item{order.items.length > 1 ? 's' : ''} in this order</Text>
          {order.items.map((i) => (
            <View key={i.productId} style={styles.item}>
              <View style={styles.itemImg}><Text style={{ fontSize: 22 }}>{i.image}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.text }} numberOfLines={1}>{i.name}</Text>
                <Text style={styles.muted}>{i.unit} × {i.qty}</Text>
              </View>
              <Text style={{ fontWeight: '700', color: COLORS.text }}>{rupees(i.price * i.qty)}</Text>
            </View>
          ))}
        </Card>

        {order.bill && (
          <Card>
            <Text style={styles.cardTitle}>Bill summary</Text>
            <Row label="Items total" value={rupees(order.bill.itemTotal)} />
            <Row label="Delivery charge" value={order.bill.deliveryFee ? rupees(order.bill.deliveryFee) : 'FREE'} />
            <Row label="Handling charge" value={rupees(order.bill.handlingFee)} />
            {order.bill.smallCartFee > 0 && <Row label="Small cart charge" value={rupees(order.bill.smallCartFee)} />}
            {order.bill.tip > 0 && <Row label="Tip" value={rupees(order.bill.tip)} />}
            {order.bill.couponDiscount > 0 && <Row label={`Coupon (${order.bill.coupon.code})`} value={'-' + rupees(order.bill.couponDiscount)} green />}
            <Row label="Grand total" value={rupees(order.total)} bold />
            <Text style={[styles.muted, { marginTop: 6 }]}>
              {order.paymentMethod === 'online' ? 'Paid online' : 'Cash/UPI on delivery'} · {{
                paid: 'Paid', pending: 'Payment pending', cod_pending: 'Pay at delivery', failed: 'Payment failed', refund_pending: 'Refund in progress',
              }[order.paymentStatus]}
            </Text>
          </Card>
        )}

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {['payment_pending', 'placed'].includes(order.status) && (
            <Button title="Cancel order" variant="outline" onPress={cancel} style={{ flex: 1, borderColor: COLORS.danger }} />
          )}
          {['delivered', 'cancelled'].includes(order.status) && <Button title="Reorder" icon="repeat" onPress={doReorder} style={{ flex: 1 }} />}
          <Button title="Help" icon="call-outline" variant="outline" onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)} style={{ flex: 1 }} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20, paddingBottom: 44 },
  heroSmall: { color: '#fff', opacity: 0.9, fontWeight: '600' },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '900', marginTop: 4 },
  heroSub: { color: '#fff', marginTop: 6 },
  etaPill: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: '#fff', alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 12 },
  etaText: { color: COLORS.primary, fontWeight: '800' },
  step: { flexDirection: 'row', gap: 12 },
  stepDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  stepDone: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  stepLine: { width: 2, flex: 1, backgroundColor: COLORS.border, marginVertical: 2 },
  stepLabel: { color: COLORS.muted, fontSize: 14, marginTop: 3 },
  muted: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  riderCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  riderAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.sunLight, alignItems: 'center', justifyContent: 'center' },
  callBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontWeight: '800', fontSize: 15, color: COLORS.text, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  itemImg: { width: 42, height: 42, borderRadius: 8, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, color: COLORS.text },
});
