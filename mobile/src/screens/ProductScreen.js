import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api, rupees, discountPct } from '../api';
import { ProductImage, AddButton, ProductCard, CartBar } from '../components/ui';
import { COLORS } from '../config';

export default function ProductScreen({ route }) {
  const { id, product: initial } = route.params;
  const { etaMinutes } = useApp();
  const [product, setProduct] = useState(initial || null);

  useEffect(() => {
    api(`/products/${id}`).then(setProduct).catch(() => {});
  }, [id]);

  if (!product) return null;
  const off = discountPct(product);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.imageBox}>
          <ProductImage product={product} size={260} radius={0} />
        </View>

        <View style={styles.info}>
          <View style={styles.eta}>
            <Ionicons name="time-outline" size={12} color={COLORS.text} />
            <Text style={styles.etaText}>{etaMinutes} MINS</Text>
          </View>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.unit}>{product.unit}</Text>

          <View style={styles.priceRow}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.price}>{rupees(product.price)}</Text>
                {off > 0 && <Text style={styles.mrp}>MRP {rupees(product.mrp)}</Text>}
                {off > 0 && <View style={styles.offTag}><Text style={styles.offText}>{off}% OFF</Text></View>}
              </View>
              <Text style={styles.tax}>(Inclusive of all taxes)</Text>
            </View>
            <AddButton product={product} />
          </View>
          {product.stock > 0 && product.stock < 10 && (
            <Text style={{ color: COLORS.danger, marginTop: 8, fontWeight: '600' }}>Only {product.stock} left</Text>
          )}
        </View>

        <View style={styles.promise}>
          {[['flash', 'Superfast delivery', `Get your order delivered in ~${etaMinutes} minutes`], ['pricetag', 'Best prices & offers', 'Best price destination with offers directly from manufacturers'], ['repeat', 'Easy returns', 'Raise a request within 48 hours of delivery']].map(([icon, title, sub]) => (
            <View key={title} style={styles.promiseRow}>
              <View style={styles.promiseIcon}><Ionicons name={icon} size={18} color={COLORS.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: COLORS.text }}>{title}</Text>
                <Text style={{ color: COLORS.muted, fontSize: 12 }}>{sub}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.info}>
          <Text style={styles.sectionTitle}>Product details</Text>
          <Text style={styles.detailLabel}>Description</Text>
          <Text style={styles.detail}>{product.description}</Text>
          <Text style={styles.detailLabel}>Unit</Text>
          <Text style={styles.detail}>{product.unit}</Text>
          {product.subcategory ? (<><Text style={styles.detailLabel}>Type</Text><Text style={styles.detail}>{product.subcategory}</Text></>) : null}
        </View>

        {product.similar?.length > 0 && (
          <View style={{ marginTop: 12 }}>
            <Text style={[styles.sectionTitle, { marginHorizontal: 14 }]}>Similar products</Text>
            <FlatList
              data={product.similar}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(p) => String(p.id)}
              contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
              renderItem={({ item }) => <ProductCard product={item} width={140} />}
            />
          </View>
        )}
      </ScrollView>
      <CartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  imageBox: { backgroundColor: '#fff', paddingVertical: 10 },
  info: { backgroundColor: '#fff', padding: 16, marginTop: 10 },
  eta: { flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: COLORS.bg, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  etaText: { fontSize: 11, fontWeight: '800', color: COLORS.text },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginTop: 10 },
  unit: { color: COLORS.muted, marginTop: 4 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  price: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  mrp: { color: COLORS.faint, textDecorationLine: 'line-through' },
  offTag: { backgroundColor: COLORS.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  offText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  tax: { color: COLORS.faint, fontSize: 11, marginTop: 2 },
  promise: { backgroundColor: '#fff', padding: 16, marginTop: 10, gap: 14 },
  promiseRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  promiseIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  detailLabel: { fontWeight: '700', color: COLORS.text, marginTop: 8 },
  detail: { color: COLORS.muted, marginTop: 2, lineHeight: 19 },
});
