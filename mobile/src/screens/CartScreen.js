import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api, rupees, formatAddress } from '../api';
import { ProductImage, AddButton, Button, Row, Card, Empty } from '../components/ui';
import { COLORS } from '../config';

const TIPS = [0, 10, 20, 30, 50];
const INSTRUCTIONS = [
  ['notifications-off-outline', "Don't ring the bell"],
  ['home-outline', 'Leave at the door'],
  ['call-outline', 'Avoid calling'],
  ['shield-checkmark-outline', 'Leave with security'],
];

export default function CartScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const {
    cartLines, cartCount, token, authed, clearCart, selectedAddress, coupon, setCoupon, etaMinutes, addMany,
  } = useApp();
  const [quote, setQuote] = useState(null);
  const [quoteErrors, setQuoteErrors] = useState([]);
  const [tip, setTip] = useState(0);
  const [couponInput, setCouponInput] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [showCoupons, setShowCoupons] = useState(false);
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [payment, setPayment] = useState('cod');
  const [placing, setPlacing] = useState(false);
  const reqId = useRef(0);

  useEffect(() => { api('/coupons').then(setCoupons).catch(() => {}); }, []);

  // Ask the server for the exact bill whenever the cart changes.
  const itemsKey = cartLines.map((l) => `${l.product.id}:${l.qty}`).join(',');
  useEffect(() => {
    if (!cartLines.length) return;
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const res = await api('/cart/quote', {
          method: 'POST',
          token,
          body: { items: cartLines.map((l) => ({ productId: l.product.id, qty: l.qty })), couponCode: coupon, tip },
        });
        if (id === reqId.current) { setQuote(res.bill); setQuoteErrors(res.errors); }
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [itemsKey, coupon, tip]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cartLines.length) {
    return <Empty icon="🛒" title="Your cart is empty" subtitle="Add items to get started" action="Browse products" onAction={() => navigation.navigate('Tabs', { screen: 'Home' })} />;
  }

  const bill = quote;
  const couponState = bill?.coupon;
  const toggleNote = (n) => setNotes((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]));

  async function placeOrder() {
    if (!selectedAddress) {
      navigation.navigate('Addresses', { select: true });
      return;
    }
    if (quoteErrors.length) return Alert.alert('Please review your cart', quoteErrors[0].error);
    if (couponState?.error) return Alert.alert('Coupon not applicable', couponState.error + '\n\nRemove the coupon to continue.');

    setPlacing(true);
    try {
      const order = await authed('/orders', {
        method: 'POST',
        body: {
          items: cartLines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          addressId: selectedAddress.id,
          couponCode: coupon || undefined,
          tip,
          instructions: [...notes, noteText.trim()].filter(Boolean).join(' · '),
          paymentMethod: payment,
        },
      });
      const snapshot = cartLines;
      clearCart();
      if (order.status === 'payment_pending') {
        navigation.replace('Payment', { orderId: order.id, restoreCart: snapshot });
      } else {
        navigation.replace('Track', { orderId: order.id, justPlaced: true });
      }
    } catch (e) {
      Alert.alert('Could not place order', e.message);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 30 }}>
        {bill?.totalSavings > 0 && (
          <View style={styles.savings}>
            <Text style={styles.savingsText}>🎉 You're saving {rupees(bill.totalSavings)} on this order</Text>
          </View>
        )}

        <Card>
          <View style={styles.etaRow}>
            <View style={styles.etaIcon}><Ionicons name="timer-outline" size={20} color={COLORS.primary} /></View>
            <View>
              <Text style={styles.etaTitle}>Delivery in {etaMinutes} minutes</Text>
              <Text style={styles.muted}>Shipment of {cartCount} item{cartCount > 1 ? 's' : ''}</Text>
            </View>
          </View>
          {cartLines.map(({ product, qty }) => {
            const err = quoteErrors.find((e) => e.productId === product.id);
            return (
              <View key={product.id} style={styles.line}>
                <View style={{ width: 64 }}><ProductImage product={product} size={64} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lineName} numberOfLines={2}>{product.name}</Text>
                  <Text style={styles.muted}>{product.unit}</Text>
                  {err && <Text style={{ color: COLORS.danger, fontSize: 12 }}>{err.error}</Text>}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <AddButton product={product} compact />
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {product.mrp > product.price && <Text style={styles.strike}>{rupees(product.mrp * qty)}</Text>}
                    <Text style={styles.linePrice}>{rupees(product.price * qty)}</Text>
                  </View>
                </View>
              </View>
            );
          })}
          <TouchableOpacity style={styles.addMore} onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}>
            <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
            <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Add more items</Text>
          </TouchableOpacity>
        </Card>

        {/* Coupons */}
        <Card>
          <TouchableOpacity style={styles.cardHead} onPress={() => setShowCoupons(!showCoupons)}>
            <Ionicons name="pricetags" size={18} color={COLORS.accent} />
            <Text style={styles.cardTitle}>{coupon ? `Coupon ${coupon}` : 'View coupons & offers'}</Text>
            <Ionicons name={showCoupons ? 'chevron-up' : 'chevron-forward'} size={18} color={COLORS.muted} />
          </TouchableOpacity>
          {coupon ? (
            <View style={[styles.couponApplied, couponState?.error && { backgroundColor: COLORS.dangerLight }]}>
              <Text style={{ flex: 1, color: couponState?.error ? COLORS.danger : COLORS.primary, fontWeight: '600' }}>
                {couponState?.error || (couponState ? `${rupees(couponState.discount)} saved with ${coupon}` : 'Checking…')}
              </Text>
              <TouchableOpacity onPress={() => setCoupon('')}><Text style={{ color: COLORS.danger, fontWeight: '700' }}>Remove</Text></TouchableOpacity>
            </View>
          ) : null}
          {showCoupons && (
            <View style={{ marginTop: 10 }}>
              <View style={styles.couponInputRow}>
                <TextInput
                  style={styles.couponInput}
                  placeholder="Enter coupon code"
                  autoCapitalize="characters"
                  value={couponInput}
                  onChangeText={setCouponInput}
                  placeholderTextColor={COLORS.faint}
                />
                <TouchableOpacity disabled={!couponInput.trim()} onPress={() => { setCoupon(couponInput.trim().toUpperCase()); setCouponInput(''); setShowCoupons(false); }}>
                  <Text style={{ color: couponInput.trim() ? COLORS.primary : COLORS.faint, fontWeight: '800' }}>APPLY</Text>
                </TouchableOpacity>
              </View>
              {coupons.map((c) => (
                <View key={c.code} style={styles.couponRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: COLORS.text }}>{c.code}</Text>
                    <Text style={styles.muted}>{c.description}</Text>
                  </View>
                  <TouchableOpacity onPress={() => { setCoupon(c.code); setShowCoupons(false); }}>
                    <Text style={{ color: COLORS.primary, fontWeight: '800' }}>{coupon === c.code ? 'APPLIED' : 'APPLY'}</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Bill */}
        <Card>
          <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Bill details</Text>
          {bill ? (
            <>
              <Row icon="document-text-outline" label="Items total" strike={bill.productSavings > 0 ? rupees(bill.mrpTotal) : null} value={rupees(bill.itemTotal)} />
              <Row icon="bicycle-outline" label="Delivery charge" sub={bill.deliveryFee ? `Free delivery above ${rupees(bill.freeDeliveryAbove)}` : null}
                value={bill.deliveryFee ? rupees(bill.deliveryFee) : 'FREE'} green={!bill.deliveryFee} />
              <Row icon="bag-handle-outline" label="Handling charge" value={rupees(bill.handlingFee)} />
              {bill.smallCartFee > 0 && <Row icon="cart-outline" label="Small cart charge" sub="No small cart charge above ₹99" value={rupees(bill.smallCartFee)} />}
              {bill.tip > 0 && <Row icon="heart-outline" label="Delivery partner tip" value={rupees(bill.tip)} />}
              {bill.couponDiscount > 0 && <Row icon="pricetag-outline" label={`Coupon (${bill.coupon.code})`} value={'-' + rupees(bill.couponDiscount)} green />}
              <View style={styles.divider} />
              <Row label="Grand total" value={rupees(bill.total)} bold />
            </>
          ) : <Text style={styles.muted}>Calculating…</Text>}
        </Card>

        {/* Tip */}
        <Card>
          <Text style={styles.cardTitle}>Tip your delivery partner</Text>
          <Text style={[styles.muted, { marginVertical: 6 }]}>100% of the tip goes to them. Your kindness means a lot!</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {TIPS.map((t) => (
              <TouchableOpacity key={t} style={[styles.chip, tip === t && styles.chipActive]} onPress={() => setTip(t)}>
                <Text style={[styles.chipText, tip === t && { color: COLORS.primary }]}>{t === 0 ? 'No tip' : `😊 ₹${t}`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Instructions */}
        <Card>
          <Text style={styles.cardTitle}>Delivery instructions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {INSTRUCTIONS.map(([icon, label]) => (
              <TouchableOpacity key={label} style={[styles.noteChip, notes.includes(label) && styles.chipActive]} onPress={() => toggleNote(label)}>
                <Ionicons name={icon} size={16} color={notes.includes(label) ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.chipText, { fontSize: 12 }, notes.includes(label) && { color: COLORS.primary }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.noteInput}
            placeholder="Any other instructions for the delivery partner?"
            value={noteText}
            onChangeText={setNoteText}
            maxLength={120}
            placeholderTextColor={COLORS.faint}
          />
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Cancellation policy</Text>
          <Text style={[styles.muted, { marginTop: 4 }]}>
            You can cancel your order until it is packed. Once packed, it can't be cancelled. Online payments for cancelled orders are refunded to the original payment method.
          </Text>
        </Card>
      </ScrollView>

      {/* Sticky footer: address + payment + place order */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={styles.addrRow} onPress={() => navigation.navigate('Addresses', { select: true })}>
          <Ionicons name={selectedAddress?.label === 'Work' ? 'briefcase' : 'home'} size={18} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            {selectedAddress ? (
              <>
                <Text style={{ fontWeight: '700', color: COLORS.text }}>Delivering to {selectedAddress.label}</Text>
                <Text style={styles.muted} numberOfLines={1}>{formatAddress(selectedAddress)}</Text>
              </>
            ) : (
              <Text style={{ fontWeight: '700', color: COLORS.text }}>Add a delivery address</Text>
            )}
          </View>
          <Text style={{ color: COLORS.primary, fontWeight: '700' }}>{selectedAddress ? 'Change' : 'Add'}</Text>
        </TouchableOpacity>

        <View style={styles.payRow}>
          {[['cod', 'cash-outline', 'Cash/UPI on delivery'], ['online', 'card-outline', 'Pay online']].map(([k, icon, label]) => (
            <TouchableOpacity key={k} style={[styles.payOpt, payment === k && styles.payActive]} onPress={() => setPayment(k)}>
              <Ionicons name={icon} size={16} color={payment === k ? COLORS.primary : COLORS.muted} />
              <Text style={[styles.payText, payment === k && { color: COLORS.primary }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[styles.placeBtn, (placing || !bill) && { opacity: 0.6 }]} onPress={placeOrder} disabled={placing || !bill}>
          <View>
            <Text style={styles.placeTotal}>{bill ? rupees(bill.total) : '…'}</Text>
            <Text style={styles.placeSub}>TOTAL</Text>
          </View>
          <Text style={styles.placeText}>
            {placing ? 'Placing order…' : !selectedAddress ? 'Select address' : payment === 'online' ? 'Proceed to pay' : 'Place order'}
          </Text>
          <Ionicons name="caret-forward" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  savings: { backgroundColor: COLORS.accentLight, borderRadius: 12, padding: 12, marginBottom: 12, alignItems: 'center' },
  savingsText: { color: COLORS.accentDark, fontWeight: '800' },
  etaRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 },
  etaIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  etaTitle: { fontWeight: '800', fontSize: 16, color: COLORS.text },
  muted: { color: COLORS.muted, fontSize: 12 },
  line: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderColor: COLORS.border },
  lineName: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  strike: { color: COLORS.faint, fontSize: 12, textDecorationLine: 'line-through' },
  linePrice: { fontWeight: '800', fontSize: 13, color: COLORS.text },
  addMore: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderColor: COLORS.border },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontWeight: '800', fontSize: 15, color: COLORS.text },
  couponApplied: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, borderRadius: 8, padding: 10, marginTop: 10, gap: 8 },
  couponInputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, marginBottom: 6 },
  couponInput: { flex: 1, height: 44, color: COLORS.text },
  couponRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 6 },
  chip: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  chipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  chipText: { color: COLORS.text, fontWeight: '600' },
  noteChip: { flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, width: '48%' },
  noteInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, marginTop: 10, color: COLORS.text },
  footer: { backgroundColor: '#fff', paddingHorizontal: 12, paddingTop: 10, borderTopLeftRadius: 16, borderTopRightRadius: 16, elevation: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10 },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderColor: COLORS.border },
  payRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  payOpt: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingVertical: 9 },
  payActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  payText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  placeBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  placeTotal: { color: '#fff', fontWeight: '800', fontSize: 16 },
  placeSub: { color: '#fff', fontSize: 10, opacity: 0.85 },
  placeText: { flex: 1, color: '#fff', fontWeight: '800', fontSize: 17, textAlign: 'right' },
});
