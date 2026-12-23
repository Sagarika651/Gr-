import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, FlatList, TouchableOpacity, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../api';
import { ProductCard, CartBar, Empty, ErrorBox } from '../components/ui';
import { COLORS } from '../config';

const TRENDING = ['Milk', 'Bread', 'Eggs', 'Chips', 'Ice cream', 'Paneer', 'Coffee', 'Atta', 'Banana', 'Detergent'];

export default function SearchScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { recentSearches, addRecentSearch, clearRecentSearches } = useApp();
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!q.trim()) { setResults(null); return; }
    const t = setTimeout(() => {
      api('/products?q=' + encodeURIComponent(q.trim()))
        .then((r) => { setResults(r); setError(''); })
        .catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const pick = (term) => { setQ(term); addRecentSearch(term); Keyboard.dismiss(); };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={22} color={COLORS.text} /></TouchableOpacity>
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder='Search for "atta, dal, coke"'
            value={q}
            onChangeText={setQ}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => addRecentSearch(q)}
            placeholderTextColor={COLORS.faint}
          />
          {!!q && <TouchableOpacity onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={COLORS.faint} /></TouchableOpacity>}
        </View>
      </View>

      <ErrorBox message={error} />

      {results === null ? (
        <View style={{ padding: 16, backgroundColor: '#fff', flex: 1 }}>
          {recentSearches.length > 0 && (
            <>
              <View style={styles.headRow}>
                <Text style={styles.head}>Recent searches</Text>
                <TouchableOpacity onPress={clearRecentSearches}><Text style={{ color: COLORS.primary, fontWeight: '700' }}>clear</Text></TouchableOpacity>
              </View>
              <View style={styles.chips}>
                {recentSearches.map((r) => (
                  <TouchableOpacity key={r} style={styles.chip} onPress={() => pick(r)}>
                    <Ionicons name="time-outline" size={14} color={COLORS.muted} />
                    <Text style={styles.chipText}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          <Text style={[styles.head, { marginTop: 20 }]}>Trending searches</Text>
          <View style={styles.chips}>
            {TRENDING.map((r) => (
              <TouchableOpacity key={r} style={styles.chip} onPress={() => pick(r)}>
                <Ionicons name="trending-up" size={14} color={COLORS.primary} />
                <Text style={styles.chipText}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={results}
          numColumns={2}
          keyExtractor={(p) => String(p.id)}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={() => { Keyboard.dismiss(); addRecentSearch(q); }}
          columnWrapperStyle={{ gap: 8 }}
          contentContainerStyle={{ padding: 8, gap: 8, paddingBottom: 110 }}
          ListHeaderComponent={results.length ? <Text style={styles.count}>Showing results for "{q}"</Text> : null}
          renderItem={({ item }) => <ProductCard product={item} />}
          ListEmptyComponent={<Empty icon="🔍" title={`No results for "${q}"`} subtitle="Try searching for something else" />}
        />
      )}
      <CartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingBottom: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: COLORS.border },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 44, backgroundColor: '#fff' },
  input: { flex: 1, fontSize: 15, color: COLORS.text },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  head: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { color: COLORS.text },
  count: { color: COLORS.muted, margin: 4, marginBottom: 4 },
});
