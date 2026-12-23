import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { rupees, discountPct } from '../api';
import { COLORS } from '../config';

const CATEGORY_BG = {
  'fruits-veg': '#E6F4EC', dairy: '#E8F1F8', staples: '#FBF0DE', munchies: '#FFEDE3', sweet: '#FBE8EE',
  drinks: '#E2F4F2', 'tea-coffee': '#F3ECE4', instant: '#FFF3D9', cleaning: '#ECEEF9', personal: '#F3EAF7',
  baby: '#FCEBF1', pet: '#EAF3EA',
};

export function ProductImage({ product, size = 90, radius = 10 }) {
  const bg = CATEGORY_BG[product.category] || COLORS.bg;
  if (product.imageUrl) {
    return (
      <View style={{ width: '100%', height: size, borderRadius: radius, backgroundColor: '#fff', overflow: 'hidden' }}>
        <Image source={{ uri: product.imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
      </View>
    );
  }
  return (
    <View style={{ width: '100%', height: size, borderRadius: radius, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.55 }}>{product.image}</Text>
    </View>
  );
}

// Green "ADD" button that turns into a − qty + stepper.
export function AddButton({ product, compact }) {
  const { cart, add, remove } = useApp();
  const qty = cart[product.id]?.qty || 0;
  const h = compact ? 30 : 34;

  if (product.stock === 0) {
    return (
      <View style={[styles.addBtn, { height: h, borderColor: COLORS.border, backgroundColor: COLORS.bg }]}>
        <Text style={{ color: COLORS.faint, fontWeight: '700', fontSize: 11 }}>SOLD OUT</Text>
      </View>
    );
  }
  if (qty === 0) {
    return (
      <TouchableOpacity style={[styles.addBtn, { height: h }]} onPress={() => add(product)} activeOpacity={0.7}>
        <Text style={styles.addText}>ADD</Text>
      </TouchableOpacity>
    );
  }
  return (
    <View style={[styles.stepper, { height: h }]}>
      <TouchableOpacity style={styles.stepBtn} onPress={() => remove(product.id)} hitSlop={8}>
        <Ionicons name="remove" size={16} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.stepQty}>{qty}</Text>
      <TouchableOpacity style={styles.stepBtn} onPress={() => add(product)} disabled={qty >= product.stock} hitSlop={8}>
        <Ionicons name="add" size={16} color={qty >= product.stock ? 'rgba(255,255,255,.4)' : '#fff'} />
      </TouchableOpacity>
    </View>
  );
}

export function ProductCard({ product, width }) {
  const navigation = useNavigation();
  const off = discountPct(product);
  const { etaMinutes } = useApp();
  return (
    <Pressable
      style={[styles.card, width ? { width } : { flex: 1 }]}
      onPress={() => navigation.navigate('Product', { id: product.id, product })}
    >
      <View>
        <ProductImage product={product} size={width ? width - 24 : 110} />
        {off > 0 && (
          <View style={styles.offBadge}>
            <Text style={styles.offText}>{off}%</Text>
            <Text style={styles.offText}>OFF</Text>
          </View>
        )}
      </View>
      <View style={styles.eta}>
        <Ionicons name="time-outline" size={10} color={COLORS.muted} />
        <Text style={styles.etaText}>{etaMinutes} MINS</Text>
      </View>
      <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
      <Text style={styles.unit} numberOfLines={1}>{product.unit}</Text>
      <Text style={styles.save}>{off > 0 ? `SAVE ${rupees(product.mrp - product.price)}` : ' '}</Text>
      <View style={styles.bottom}>
        <View>
          <Text style={styles.price}>{rupees(product.price)}</Text>
          {off > 0 && <Text style={styles.mrp}>{rupees(product.mrp)}</Text>}
        </View>
        <AddButton product={product} compact />
      </View>
    </Pressable>
  );
}

// Floating cart bar with a free-delivery progress strip (Instamart style).
export function CartBar({ bottomOffset = 0 }) {
  const navigation = useNavigation();
  const { cartCount, cartTotal, cartLines, freeDeliveryAbove } = useApp();
  const insets = useSafeAreaInsets();
  if (cartCount === 0) return null;
  const thumbs = cartLines.slice(-3).map((l) => l.product);
  const left = Math.max(0, freeDeliveryAbove - cartTotal);
  const progress = Math.min(1, cartTotal / freeDeliveryAbove);
  return (
    <View style={[styles.cartWrap, { bottom: 10 + bottomOffset + (bottomOffset ? 0 : insets.bottom) }]}>
      <View style={styles.freeStrip}>
        <Ionicons name={left ? 'bicycle' : 'checkmark-circle'} size={14} color={left ? COLORS.accentDark : COLORS.primary} />
        <Text style={styles.freeText}>
          {left ? <>Add <Text style={{ fontWeight: '800' }}>{rupees(left)}</Text> more for FREE delivery</> : <Text style={{ fontWeight: '800', color: COLORS.primary }}>Yay! You get FREE delivery</Text>}
        </Text>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress * 100}%` }, !left && { backgroundColor: COLORS.primary }]} /></View>
      </View>
      <TouchableOpacity activeOpacity={0.9} style={styles.cartBar} onPress={() => navigation.navigate('Cart')}>
        <View style={styles.thumbStack}>
          {thumbs.map((p, i) => (
            <View key={p.id} style={[styles.cartThumb, { marginLeft: i ? -14 : 0, zIndex: i }]}><Text style={{ fontSize: 18 }}>{p.image}</Text></View>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cartBarText}>View cart</Text>
          <Text style={styles.cartBarSub}>{cartCount} item{cartCount > 1 ? 's' : ''} · {rupees(cartTotal)}</Text>
        </View>
        <View style={styles.cartArrow}><Ionicons name="chevron-forward" size={18} color={COLORS.primary} /></View>
      </TouchableOpacity>
    </View>
  );
}

export function Button({ title, onPress, disabled, loading, style, variant = 'primary', icon }) {
  const outline = variant === 'outline';
  return (
    <TouchableOpacity
      style={[styles.button, outline && styles.buttonOutline, (disabled || loading) && { opacity: 0.55 }, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={outline ? COLORS.primary : '#fff'} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon && <Ionicons name={icon} size={18} color={outline ? COLORS.primary : '#fff'} />}
          <Text style={[styles.buttonText, outline && { color: COLORS.primary }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Row({ label, value, bold, green, strike, icon, sub }) {
  return (
    <View style={styles.row}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
        {icon && <Ionicons name={icon} size={14} color={COLORS.muted} />}
        <View>
          <Text style={[styles.rowText, bold && styles.bold]}>{label}</Text>
          {sub ? <Text style={{ fontSize: 11, color: COLORS.muted }}>{sub}</Text> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {strike ? <Text style={[styles.rowText, { textDecorationLine: 'line-through', color: COLORS.faint }]}>{strike}</Text> : null}
        <Text style={[styles.rowText, bold && styles.bold, green && { color: COLORS.accent }]}>{value}</Text>
      </View>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}

export function Empty({ icon = '🛒', title, subtitle, action, onAction }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Text style={{ fontSize: 64 }}>{icon}</Text>
      <Text style={{ fontSize: 18, fontWeight: '700', marginTop: 12, color: COLORS.text, textAlign: 'center' }}>{title}</Text>
      {subtitle ? <Text style={{ color: COLORS.muted, marginTop: 6, textAlign: 'center' }}>{subtitle}</Text> : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: 20, paddingHorizontal: 32 }} /> : null}
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.error}>
      <Text style={{ color: COLORS.danger, flex: 1 }}>{message}</Text>
      {onRetry && (
        <TouchableOpacity onPress={onRetry}><Text style={{ color: COLORS.danger, fontWeight: '700' }}>Retry</Text></TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 8, borderWidth: 1, borderColor: COLORS.border },
  offBadge: {
    position: 'absolute', top: 0, left: 6, backgroundColor: COLORS.accent, paddingHorizontal: 5, paddingVertical: 3,
    borderBottomLeftRadius: 6, borderBottomRightRadius: 6, alignItems: 'center',
  },
  offText: { color: '#fff', fontSize: 9, fontWeight: '800', lineHeight: 11 },
  eta: {
    flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.bg, alignSelf: 'flex-start',
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, marginTop: 8,
  },
  etaText: { fontSize: 9, fontWeight: '700', color: COLORS.muted },
  name: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginTop: 6, minHeight: 34, lineHeight: 17 },
  unit: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  save: { fontSize: 10, fontWeight: '800', color: COLORS.accentDark, marginTop: 4, letterSpacing: 0.3 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  price: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  mrp: { fontSize: 11, color: COLORS.faint, textDecorationLine: 'line-through' },
  addBtn: {
    minWidth: 66, borderWidth: 1, borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight,
    borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
  },
  addText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  stepper: {
    minWidth: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 4,
  },
  stepBtn: { padding: 4 },
  stepQty: { color: '#fff', fontWeight: '800', fontSize: 13, minWidth: 14, textAlign: 'center' },
  cartWrap: {
    position: 'absolute', left: 12, right: 12, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff',
    elevation: 8, shadowColor: '#0A4F4C', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
  },
  freeStrip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, flexWrap: 'wrap' },
  freeText: { fontSize: 12, color: COLORS.text, flex: 1 },
  progressTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: COLORS.accentLight },
  progressFill: { height: 3, backgroundColor: COLORS.accent },
  cartBar: { backgroundColor: COLORS.primary, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumbStack: { flexDirection: 'row' },
  cartThumb: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.primary },
  cartBarText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  cartBarSub: { color: '#fff', fontSize: 12, opacity: 0.9 },
  cartArrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  button: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 15, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.primary },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  rowText: { fontSize: 13, color: COLORS.text },
  bold: { fontWeight: '800', fontSize: 15 },
  panel: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 },
  error: {
    flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: COLORS.dangerLight,
    padding: 12, borderRadius: 10, margin: 12,
  },
});
