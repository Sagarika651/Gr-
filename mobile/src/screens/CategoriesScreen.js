import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { Loading, ErrorBox, CartBar } from '../components/ui';
import { COLORS } from '../config';

export default function CategoriesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [cats, setCats] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/categories').then((c) => { setCats(c); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.title}>All categories</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Search')}><Ionicons name="search" size={22} color={COLORS.text} /></TouchableOpacity>
      </View>
      <ErrorBox message={error} onRetry={load} />
      {!cats && !error ? <Loading /> : (
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 110 }}>
          {(cats || []).map((c) => (
            <View key={c.id} style={{ marginBottom: 18 }}>
              <TouchableOpacity style={styles.catHead} onPress={() => navigation.navigate('Category', { category: c })}>
                <Text style={styles.catTitle}>{c.icon}  {c.name}</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
              </TouchableOpacity>
              <View style={styles.grid}>
                {c.subcategories.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={styles.subItem}
                    onPress={() => navigation.navigate('Category', { category: c, subcategory: s })}
                  >
                    <View style={[styles.subTile, { backgroundColor: c.color }]}><Text style={{ fontSize: 30 }}>{c.icon}</Text></View>
                    <Text style={styles.subName} numberOfLines={2}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      <CartBar bottomOffset={8} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  catHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  catTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  subItem: { width: '25%', paddingHorizontal: 5, marginBottom: 10 },
  subTile: { height: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  subName: { fontSize: 11, textAlign: 'center', marginTop: 5, fontWeight: '600', color: COLORS.text },
});
