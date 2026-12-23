import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui';
import { COLORS, SUPPORT_PHONE, API_URL } from '../config';

export default function ProfileScreen({ navigation }) {
  const { user, updateProfile, logout, addresses } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await updateProfile({ name, email });
      setEditing(false);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  }

  const items = [
    ['receipt-outline', 'Your orders', () => navigation.navigate('Orders')],
    ['location-outline', `Saved addresses (${addresses.length})`, () => navigation.navigate('Addresses')],
    ['pricetags-outline', 'Coupons & offers', () => navigation.navigate('Cart')],
    ['call-outline', 'Help & support', () => Linking.openURL(`tel:${SUPPORT_PHONE}`)],
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 12 }}>
      <View style={styles.card}>
        {editing ? (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} />
            <Text style={styles.label}>Email (for invoices)</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Button title="Cancel" variant="outline" onPress={() => setEditing(false)} style={{ flex: 1 }} />
              <Button title="Save" onPress={save} loading={saving} style={{ flex: 1 }} />
            </View>
          </>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={styles.avatar}><Text style={{ fontSize: 26, fontWeight: '800' }}>{(user?.name || 'U')[0].toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user?.name || 'Add your name'}</Text>
              <Text style={styles.muted}>+91 {user?.phone}</Text>
              {!!user?.email && <Text style={styles.muted}>{user.email}</Text>}
            </View>
            <TouchableOpacity onPress={() => setEditing(true)}><Text style={{ color: COLORS.primary, fontWeight: '700' }}>Edit</Text></TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.card}>
        {items.map(([icon, label, onPress], i) => (
          <TouchableOpacity key={label} style={[styles.item, i > 0 && { borderTopWidth: 1, borderColor: COLORS.border }]} onPress={onPress}>
            <View style={styles.itemIcon}><Ionicons name={icon} size={18} color={COLORS.text} /></View>
            <Text style={styles.itemText}>{label}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.faint} />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.card, styles.item]}
        onPress={() => Alert.alert('Log out?', 'You will need to log in again with OTP.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Log out', style: 'destructive', onPress: logout },
        ])}
      >
        <View style={styles.itemIcon}><Ionicons name="log-out-outline" size={18} color={COLORS.danger} /></View>
        <Text style={[styles.itemText, { color: COLORS.danger }]}>Log out</Text>
      </TouchableOpacity>

      <Text style={styles.version}>FreshCart v1.0 · Server: {API_URL}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  muted: { color: COLORS.muted, marginTop: 2 },
  label: { color: COLORS.muted, fontSize: 12, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, color: COLORS.text },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  itemIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, fontSize: 15, color: COLORS.text },
  version: { textAlign: 'center', color: COLORS.faint, fontSize: 11, marginTop: 8 },
});
