import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui';
import { COLORS, GRADIENTS } from '../config';

const EMOJIS = ['🥦', '🍎', '🥛', '🍞', '🧀', '🍫', '🥤', '🧃', '🍌', '🥚', '🍪', '🧴'];

export default function LoginScreen() {
  const { sendOtp, verifyOtp, updateProfile } = useApp();
  const [step, setStep] = useState('phone'); // phone | otp | name
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [timer, setTimer] = useState(0);
  const otpRef = useRef(null);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  async function requestOtp() {
    setError('');
    setBusy(true);
    try {
      const res = await sendOtp(phone);
      setDevOtp(res.devOtp || '');
      setStep('otp');
      setTimer(30);
      setTimeout(() => otpRef.current?.focus(), 300);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmOtp(code = otp) {
    setError('');
    setBusy(true);
    try {
      const res = await verifyOtp(phone, code);
      if (res.isNew) setStep('name');
      // otherwise the navigator switches to the app automatically
    } catch (e) {
      setError(e.message);
      setOtp('');
    } finally {
      setBusy(false);
    }
  }

  async function saveName() {
    if (!name.trim()) return setError('Please enter your name');
    setBusy(true);
    try {
      await updateProfile({ name: name.trim() });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#fff' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={GRADIENTS.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.top}>
          <SafeAreaView edges={['top']} style={styles.emojiWall}>
            {EMOJIS.map((e, i) => (
              <View key={i} style={styles.emojiTile}><Text style={{ fontSize: 30 }}>{e}</Text></View>
            ))}
          </SafeAreaView>
        </LinearGradient>

        <View style={styles.body}>
          <View style={styles.logo}><Text style={{ fontSize: 30 }}>🛒</Text></View>
          <Text style={styles.title}>Groceries in minutes</Text>
          <Text style={styles.tagline}>Fresh. Fast. <Text style={{ color: COLORS.accent }}>FreshCart.</Text></Text>

          {step === 'phone' && (
            <>
              <Text style={styles.sub}>Log in or sign up</Text>
              <View style={styles.phoneBox}>
                <Text style={styles.cc}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Enter mobile number"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={(t) => setPhone(t.replace(/\D/g, ''))}
                  placeholderTextColor={COLORS.faint}
                  autoFocus
                />
              </View>
              {!!error && <Text style={styles.error}>{error}</Text>}
              <Button title="Continue" onPress={requestOtp} disabled={phone.length !== 10} loading={busy} style={{ marginTop: 14, alignSelf: 'stretch' }} />
              <Text style={styles.terms}>By continuing, you agree to our Terms of Service & Privacy Policy</Text>
            </>
          )}

          {step === 'otp' && (
            <>
              <Text style={styles.sub}>We've sent a verification code to</Text>
              <Text style={{ fontWeight: '700', fontSize: 15, marginBottom: 16 }}>+91 {phone}</Text>
              <TextInput
                ref={otpRef}
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={4}
                value={otp}
                onChangeText={(t) => {
                  const v = t.replace(/\D/g, '');
                  setOtp(v);
                  if (v.length === 4) confirmOtp(v);
                }}
                placeholder="• • • •"
                placeholderTextColor={COLORS.faint}
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
              />
              {!!devOtp && (
                <TouchableOpacity style={styles.devBox} onPress={() => { setOtp(devOtp); confirmOtp(devOtp); }}>
                  <Ionicons name="construct-outline" size={14} color="#8a6100" />
                  <Text style={styles.devText}>Test mode (no SMS set up): your OTP is {devOtp}. Tap to fill.</Text>
                </TouchableOpacity>
              )}
              {!!error && <Text style={styles.error}>{error}</Text>}
              <Button title="Verify" onPress={() => confirmOtp()} disabled={otp.length !== 4} loading={busy} style={{ marginTop: 14, alignSelf: 'stretch' }} />
              <View style={styles.resendRow}>
                <TouchableOpacity onPress={() => { setStep('phone'); setOtp(''); setError(''); }}>
                  <Text style={styles.link}>Change number</Text>
                </TouchableOpacity>
                {timer > 0 ? (
                  <Text style={{ color: COLORS.muted }}>Resend in {timer}s</Text>
                ) : (
                  <TouchableOpacity onPress={requestOtp}><Text style={styles.link}>Resend OTP</Text></TouchableOpacity>
                )}
              </View>
            </>
          )}

          {step === 'name' && (
            <>
              <Text style={styles.sub}>Welcome! What should we call you?</Text>
              <TextInput
                style={[styles.phoneBox, styles.phoneInput, { paddingHorizontal: 14 }]}
                placeholder="Your name"
                value={name}
                onChangeText={setName}
                autoFocus
                placeholderTextColor={COLORS.faint}
              />
              {!!error && <Text style={styles.error}>{error}</Text>}
              <Button title="Start shopping" onPress={saveName} loading={busy} style={{ marginTop: 14, alignSelf: 'stretch' }} />
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { height: 280, overflow: 'hidden' },
  emojiWall: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, padding: 16, paddingTop: 30 },
  emojiTile: { width: 68, height: 68, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.14)', alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, alignItems: 'center', padding: 24, marginTop: -36, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  logo: { width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center', marginTop: -50, borderWidth: 4, borderColor: '#fff' },
  title: { fontSize: 24, fontWeight: '900', marginTop: 14, color: COLORS.text },
  tagline: { fontSize: 14, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  sub: { color: COLORS.muted, marginTop: 6, marginBottom: 18, fontSize: 15 },
  phoneBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, alignSelf: 'stretch', height: 52 },
  cc: { paddingHorizontal: 14, fontWeight: '700', fontSize: 16, borderRightWidth: 1, borderColor: COLORS.border },
  phoneInput: { flex: 1, fontSize: 16, paddingHorizontal: 12, color: COLORS.text },
  otpInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, height: 56, width: 200, textAlign: 'center', fontSize: 26, letterSpacing: 12, fontWeight: '700', color: COLORS.text },
  devBox: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: COLORS.sunLight, padding: 10, borderRadius: 8, marginTop: 14 },
  devText: { color: '#8a6100', fontSize: 12, flexShrink: 1 },
  error: { color: COLORS.danger, marginTop: 10, textAlign: 'center' },
  terms: { color: COLORS.faint, fontSize: 11, textAlign: 'center', marginTop: 16 },
  resendRow: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 16 },
  link: { color: COLORS.primary, fontWeight: '700' },
});
