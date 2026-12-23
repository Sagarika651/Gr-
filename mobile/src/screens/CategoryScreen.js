import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { ProductCard, CartBar, Loading, ErrorBox, Empty } from '../components/ui';
import { COLORS } from '../config';

// Left sidebar of sub-categories, product grid on the right.
export default function CategoryScreen({ route, navigation }) {
  const { category, subcategory: initialSub } = route.params;
  const [sub, setSub] = useState(initialSub || '');
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('relevance');

  useLayoutEffect(() => {
    navigation.setOptions({
      title: category.name,
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('Search')}><Ionicons name="search" size={22} color={COLORS.text} /></TouchableOpacity>
      ),
    });
  }, [navigation, category]);

  const load = () => {
    setProducts(null);
    api(`/products?category=${encodeURIComponent(category.id)}`)
      .then((p) => { setProducts(p); setError(''); })
      .catch((e) => setError(e.message));
  };
  useEffect(load, [category.id]); // eslint-disable-line react-hooks/exhaustive-deps

  let shown = (products || []).filter((p) => !sub || p.subcategory === sub);
  if (sort === 'low') shown = [...shown].sort((a, b) => a.price - b.price);
  if (sort === 'high') shown = [...shown].sort((a, b) => b.price - a.price);
  if (sort === 'discount') shown = [...shown].sort((a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp);
  // in-stock items first
  shown = [...shown].sort((a, b) => (b.stock > 0) - (a.stock > 0));

  const subs = ['', ...category.subcategories];

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: COLORS.bg }}>
      <ScrollView style={styles.sidebar} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {subs.map((s) => {
          const active = s === sub;
          return (
            <TouchableOpacity key={s || 'all'} style={[styles.sideItem, active && styles.sideActive]} onPress={() => setSub(s)}>
              {active && <View style={styles.sideBar} />}
              <View style={[styles.sideIcon, { backgroundColor: active ? category.color : COLORS.bg }]}>
                <Text style={{ fontSize: 24 }}>{s ? category.icon : '🛒'}</Text>
              </View>
              <Text style={[styles.sideText, active && { fontWeight: '800', color: COLORS.text }]} numberOfLines={2}>{s || 'All'}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={{ flex: 1 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortBar} contentContainerStyle={{ gap: 8, padding: 8 }}>
          {[['relevance', 'Relevance'], ['low', 'Price: Low to High'], ['high', 'Price: High to Low'], ['discount', '% Off']].map(([k, label]) => (
            <TouchableOpacity key={k} style={[styles.sortChip, sort === k && styles.sortActive]} onPress={() => setSort(k)}>
              <Text style={[styles.sortText, sort === k && { color: COLORS.primary, fontWeight: '700' }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ErrorBox message={error} onRetry={load} />
        {!products && !error ? <Loading /> : (
          <FlatList
            data={shown}
            numColumns={2}
            keyExtractor={(p) => String(p.id)}
            columnWrapperStyle={{ gap: 6 }}
            contentContainerStyle={{ padding: 6, gap: 6, paddingBottom: 110 }}
            renderItem={({ item }) => <ProductCard product={item} />}
            ListEmptyComponent={<Empty icon="📦" title="Nothing here yet" subtitle="Try another section" />}
          />
        )}
      </View>
      <CartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 84, flexGrow: 0, backgroundColor: '#fff', borderRightWidth: 1, borderColor: COLORS.border },
  sideItem: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 },
  sideActive: { backgroundColor: COLORS.primaryLight },
  sideBar: { position: 'absolute', right: 0, top: 8, bottom: 8, width: 4, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, backgroundColor: COLORS.primary },
  sideIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sideText: { fontSize: 11, textAlign: 'center', marginTop: 5, color: COLORS.muted },
  sortBar: { flexGrow: 0, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: COLORS.border },
  sortChip: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  sortActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  sortText: { fontSize: 12, color: COLORS.text },
});
