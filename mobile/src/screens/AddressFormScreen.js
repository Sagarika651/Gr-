import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui';
import { COLORS } from '../config';

export default function AddressFormScreen({ route, navigation }) {
  const editing = route.params?.address;
  const { user, saveAddress } = useApp();
  const [form, setForm] = useState({
    label: editing?.label || 'Home',
    house: editing?.house || '',
    area: editing?.area || '',
    landmark: editing?.landmark || '',
    receiverName: editing?.receiverName || user?.name || '',
    receiverPhone: editing?.receiverPhone || user?.phone || '',
    lat: editing?.lat ?? null,
    lng: editing?.lng ?? null,
  });
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function detectLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location permission needed', 'Allow location access to detect your address, or type it in.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lng } = pos.coords;
      let area = form.area;
      try {
        const [g] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (g) area = [g.name !== g.street ? g.name : null, g.street, g.district || g.subregion, g.city, g.postalCode].filter(Boolean).join(', ');
      } catch {}
      setForm((f) => ({ ...f, lat, lng, area }));
    } catch (e) {
      Alert.alert('Could not get location', 'Please turn on location (GPS) and try again.');
    } finally {
      setLocating(false);
    }
  }

  async function submit() {
    setSaving(true);
    try {
      await saveAddress(form, editing?.id);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save address', e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.locBtn} onPress={detectLocation} disabled={locating}>
          {locating ? <ActivityIndicator color={COLORS.primary} /> : <Ionicons name="locate" size={20} color={COLORS.primary} />}
          <View style={{ flex: 1 }}>
            <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Use my current location</Text>
            <Text style={{ color: COLORS.muted, fontSize: 12 }}>
              {form.lat != null ? `📍 Location pinned (${form.lat.toFixed(4)}, ${form.lng.toFixed(4)})` : 'Using GPS for accurate delivery'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.label}>Save address as</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
            {[['Home', 'home'], ['Work', 'briefcase'], ['Other', 'location']].map(([l, icon]) => (
              <TouchableOpacity key={l} style={[styles.chip, form.label === l && styles.chipActive]} onPress={() => set('label')(l)}>
                <Ionicons name={icon} size={14} color={form.label === l ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.chipText, form.label === l && { color: COLORS.primary }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label="Flat / House no / Floor / Building *" value={form.house} onChangeText={set('house')} placeholder="e.g. B-204, Sunshine Apartments" />
          <Field label="Area / Sector / Locality *" value={form.area} onChangeText={set('area')} placeholder="e.g. Sector 21, Gurugram 122016" multiline />
          <Field label="Nearby landmark (optional)" value={form.landmark} onChangeText={set('landmark')} placeholder="e.g. Near City Mall" />
        </View>

        <View style={styles.card}>
          <Text style={[styles.label, { fontSize: 15, color: COLORS.text }]}>Receiver details</Text>
          <Field label="Receiver's name *" value={form.receiverName} onChangeText={set('receiverName')} />
          <Field
            label="Receiver's phone *"
            value={form.receiverPhone}
            onChangeText={(t) => set('receiverPhone')(t.replace(/\D/g, '').slice(0, 10))}
            keyboardType="number-pad"
          />
        </View>

        <Button title={editing ? 'Update address' : 'Save address'} onPress={submit} loading={saving} disabled={!form.house || !form.area} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, ...props }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={[styles.input, props.multiline && { minHeight: 64, textAlignVertical: 'top' }]} placeholderTextColor={COLORS.faint} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  locBtn: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: COLORS.primaryLight },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12 },
  label: { fontSize: 12, color: COLORS.muted, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, fontSize: 15, color: COLORS.text },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  chipText: { fontWeight: '700', color: COLORS.muted },
});
