import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { formatAddress } from '../api';
import { Button } from '../components/ui';
import { COLORS } from '../config';

const ICON = { Home: 'home', Work: 'briefcase', Other: 'location' };

export default function AddressesScreen({ route, navigation }) {
  const select = route.params?.select;
  const { addresses, selectedAddress, setAddressId, deleteAddress, refreshAddresses } = useApp();

  useFocusEffect(useCallback(() => { refreshAddresses().catch(() => {}); }, [refreshAddresses]));

  function choose(a) {
    setAddressId(a.id);
    if (select) navigation.goBack();
  }

  function confirmDelete(a) {
    Alert.alert('Delete address?', formatAddress(a), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAddress(a.id).catch((e) => Alert.alert('Error', e.message)) },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <FlatList
        data={addresses}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        ListHeaderComponent={
          <TouchableOpacity style={styles.addRow} onPress={() => navigation.navigate('AddressForm', { select })}>
            <Ionicons name="add" size={22} color={COLORS.primary} />
            <Text style={styles.addText}>Add a new address</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', padding: 30 }}>
            <Text style={{ fontSize: 50 }}>📍</Text>
            <Text style={{ color: COLORS.muted, marginTop: 8, textAlign: 'center' }}>No saved addresses yet. Add one to start ordering.</Text>
          </View>
        }
        renderItem={({ item: a }) => {
          const active = selectedAddress?.id === a.id;
          return (
            <TouchableOpacity style={[styles.card, active && styles.cardActive]} onPress={() => choose(a)} activeOpacity={0.8}>
              <View style={styles.icon}><Ionicons name={ICON[a.label] || 'location'} size={20} color={COLORS.text} /></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.label}>{a.label}</Text>
                  {active && <View style={styles.badge}><Text style={styles.badgeText}>Selected</Text></View>}
                </View>
                <Text style={styles.addr}>{formatAddress(a)}</Text>
                <Text style={styles.muted}>{a.receiverName} · {a.receiverPhone}</Text>
                <View style={{ flexDirection: 'row', gap: 18, marginTop: 10 }}>
                  <TouchableOpacity onPress={() => navigation.navigate('AddressForm', { address: a })}><Text style={styles.action}>Edit</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => confirmDelete(a)}><Text style={[styles.action, { color: COLORS.danger }]}>Delete</Text></TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
      {select && addresses.length > 0 && (
        <View style={{ padding: 12, backgroundColor: '#fff' }}>
          <Button title="Deliver here" onPress={() => navigation.goBack()} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 6 },
  addText: { flex: 1, color: COLORS.primary, fontWeight: '700', fontSize: 15 },
  card: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#fff' },
  cardActive: { borderColor: COLORS.primary },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '800', fontSize: 15, color: COLORS.text },
  badge: { backgroundColor: COLORS.primaryLight, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { color: COLORS.primary, fontSize: 10, fontWeight: '800' },
  addr: { color: COLORS.text, marginTop: 4, lineHeight: 19 },
  muted: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  action: { color: COLORS.primary, fontWeight: '700' },
});
