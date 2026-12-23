import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, RefreshControl, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api, formatAddress } from '../api';
import { ProductCard, CartBar, Loading, ErrorBox } from '../components/ui';
import { COLORS, GRADIENTS } from '../config';

const { width: SCREEN_W } = Dimensions.get('window');
const BANNER_W = SCREEN_W - 32;
const SEARCH_HINTS = ['"milk"', '"bread"', '"chips"', '"atta"', '"eggs"', '"curd"', '"coffee"'];
const shortName = (c) => c.name.split(/[,&]/)[0].trim();

// "Ends in 5h 12m" countdown to midnight for the deals block.
function DealTimer() {
  const calc = () => {
    const end = new Date(); end.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.floor((end - Date.now()) / 60000));
    return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => { const t = setInterval(() => setLeft(calc()), 30000); return () => clearInterval(t); }, []);
  return (
    <View style={styles.timer}>
      <Ionicons name="alarm-outline" size={12} color={COLORS.accentDark} />
      <Text style={styles.timerText}>Ends in {left}</Text>
    </View>
  );
}

function Rail({ rail, onSeeAll }) {
  const deals = rail.style === 'deals';
  const budget = rail.style === 'budget';
  const body = (
    <>
      <View style={styles.railHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.railTitle, deals && { color: '#fff' }]}>{rail.title}</Text>
          {deals && <Text style={styles.railSub}>Biggest discounts, refreshed daily</Text>}
          {budget && <Text style={[styles.railSub, { color: COLORS.muted }]}>Small prices, big savings</Text>}
        </View>
        {deals && <DealTimer />}
        {onSeeAll && (
          <TouchableOpacity onPress={onSeeAll} style={styles.seeAll}>
            <Text style={styles.seeAllText}>See all</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={rail.products}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
        renderItem={({ item }) => <ProductCard product={item} width={138} />}
      />
    </>
  );
  if (deals) {
    return <LinearGradient colors={GRADIENTS.deals} style={[styles.rail, styles.dealsBlock]}>{body}</LinearGradient>;
  }
  return <View style={[styles.rail, budget && styles.budgetBlock]}>{body}</View>;
}

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { selectedAddress, user, setEtaMinutes, setFreeDeliveryAbove, etaMinutes, setCoupon, syncCartProducts } = useApp();
  const [home, setHome] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [hint, setHint] = useState(0);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [tab, setTab] = useState(''); // '' = All, otherwise a category id
  const [tabProducts, setTabProducts] = useState({});
  const bannerRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const h = await api('/home');
      setHome(h);
      setEtaMinutes(h.etaMinutes);
      if (h.freeDeliveryAbove) setFreeDeliveryAbove(h.freeDeliveryAbove);
      syncCartProducts(h.rails.flatMap((r) => r.products));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [setEtaMinutes, setFreeDeliveryAbove, syncCartProducts]);

  useEffect(() => { load(); }, [load]);

  // Load a store tab's products the first time it is opened.
  useEffect(() => {
    if (!tab || tabProducts[tab]) return;
    api(`/products?category=${encodeURIComponent(tab)}`)
      .then((list) => setTabProducts((t) => ({ ...t, [tab]: list })))
      .catch((e) => setError(e.message));
  }, [tab, tabProducts]);

  useEffect(() => {
    const t = setInterval(() => setHint((i) => (i + 1) % SEARCH_HINTS.length), 2200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!home?.banners?.length || tab) return;
    const t = setInterval(() => {
      setBannerIndex((i) => {
        const next = (i + 1) % home.banners.length;
        bannerRef.current?.scrollToOffset({ offset: next * (BANNER_W + 10), animated: true });
        return next;
      });
    }, 3500);
    return () => clearInterval(t);
  }, [home, tab]);

  async function onRefresh() {
    setRefreshing(true);
    setTabProducts({});
    await load();
    setRefreshing(false);
  }

  const openCategory = (cat, subcategory) => cat && navigation.navigate('Category', { category: cat, subcategory });

  function onBanner(b) {
    if (b.code) {
      setCoupon(b.code);
      Alert.alert('Coupon saved 🎉', `${b.code} will be applied at checkout.`);
    } else if (b.category) {
      openCategory(home.categories.find((c) => c.id === b.category));
    }
  }

  const activeCat = home?.categories.find((c) => c.id === tab);
  const catList = tab ? tabProducts[tab] : null;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        stickyHeaderIndices={[1]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient colors={GRADIENTS.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <View style={{ flex: 1 }}>
            <View style={styles.etaBadge}>
              <Ionicons name="flash" size={12} color={COLORS.text} />
              <Text style={styles.etaBadgeText}>FreshCart</Text>
            </View>
            <Text style={styles.headerBig}>{etaMinutes} minutes</Text>
            <TouchableOpacity style={styles.addressRow} onPress={() => navigation.navigate('Addresses', { select: true })}>
              <Ionicons name="location" size={13} color={COLORS.sun} />
              {selectedAddress ? (
                <Text numberOfLines={1} style={styles.addressText}>
                  <Text style={{ fontWeight: '800' }}>{selectedAddress.label}</Text> · {formatAddress(selectedAddress)}
                </Text>
              ) : (
                <Text style={styles.addressText}>Add your delivery address</Text>
              )}
              <Ionicons name="chevron-down" size={13} color="#fff" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: COLORS.primary }}>{(user?.name || 'U')[0].toUpperCase()}</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Sticky: search + store tabs */}
        <View style={styles.stickyWrap}>
          <TouchableOpacity style={styles.search} onPress={() => navigation.navigate('Search')} activeOpacity={0.85}>
            <Ionicons name="search" size={18} color={COLORS.primary} />
            <Text style={styles.searchText}>Search {SEARCH_HINTS[hint]}</Text>
            <View style={styles.searchDivider} />
            <Ionicons name="mic-outline" size={18} color={COLORS.muted} />
          </TouchableOpacity>
          {home && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {[{ id: '', name: 'All', icon: '🛍️' }, ...home.categories].map((c) => {
                const active = tab === c.id;
                return (
                  <TouchableOpacity key={c.id || 'all'} style={styles.tab} onPress={() => setTab(c.id)}>
                    <Text style={[styles.tabIcon, !active && { opacity: 0.75 }]}>{c.icon}</Text>
                    <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>{c.id ? shortName(c) : 'All'}</Text>
                    <View style={[styles.tabLine, active && { backgroundColor: COLORS.accent }]} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        <ErrorBox message={error} onRetry={load} />
        {!home && !error && <Loading />}

        {/* ---------- ALL tab ---------- */}
        {home && !tab && (
          <>
            <FlatList
              ref={bannerRef}
              data={home.banners}
              horizontal
              snapToInterval={BANNER_W + 10}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              keyExtractor={(b) => String(b.id)}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, gap: 10 }}
              onMomentumScrollEnd={(e) => setBannerIndex(Math.round(e.nativeEvent.contentOffset.x / (BANNER_W + 10)))}
              renderItem={({ item: b }) => (
                <TouchableOpacity activeOpacity={0.9} onPress={() => onBanner(b)} style={{ width: BANNER_W }}>
                  <LinearGradient colors={b.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
                    <View style={styles.bannerCircle} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bannerTitle}>{b.title}</Text>
                      <Text style={styles.bannerSub}>{b.subtitle}</Text>
                      <View style={styles.bannerCta}>
                        <Text style={styles.bannerCtaText}>{b.code ? `Use code ${b.code}` : 'Shop now'}</Text>
                        <Ionicons name="arrow-forward" size={12} color={COLORS.text} />
                      </View>
                    </View>
                    <Text style={{ fontSize: 60 }}>{b.emoji}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            />
            <View style={styles.dots}>
              {home.banners.map((b, i) => <View key={b.id} style={[styles.dot, i === bannerIndex && styles.dotActive]} />)}
            </View>

            {/* Trust strip */}
            <View style={styles.trust}>
              {[['flash', `${etaMinutes} min delivery`], ['pricetag', 'Best prices'], ['leaf', 'Farm fresh']].map(([icon, label]) => (
                <View key={label} style={styles.trustItem}>
                  <Ionicons name={icon} size={14} color={COLORS.primary} />
                  <Text style={styles.trustText}>{label}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.section}>Shop by category</Text>
            <View style={styles.catGrid}>
              {home.categories.map((c) => (
                <TouchableOpacity key={c.id} style={styles.catItem} onPress={() => openCategory(c)}>
                  <View style={[styles.catTile, { backgroundColor: c.color }]}><Text style={{ fontSize: 34 }}>{c.icon}</Text></View>
                  <Text style={styles.catName} numberOfLines={2}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {home.rails.map((rail) => (
              <Rail
                key={rail.title}
                rail={rail}
                onSeeAll={rail.categoryId ? () => openCategory(home.categories.find((c) => c.id === rail.categoryId)) : null}
              />
            ))}
          </>
        )}

        {/* ---------- Category store tab ---------- */}
        {home && activeCat && (
          <>
            <View style={[styles.storeHero, { backgroundColor: activeCat.color }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.storeTitle}>{activeCat.name}</Text>
                <Text style={styles.storeSub}>{catList ? `${catList.length} products · delivered in ${etaMinutes} mins` : 'Loading…'}</Text>
              </View>
              <Text style={{ fontSize: 52 }}>{activeCat.icon}</Text>
            </View>
            <View style={styles.subGrid}>
              {activeCat.subcategories.map((s) => (
                <TouchableOpacity key={s} style={styles.subItem} onPress={() => openCategory(activeCat, s)}>
                  <View style={styles.subTile}><Text style={{ fontSize: 26 }}>{(catList || []).find((p) => p.subcategory === s)?.image || activeCat.icon}</Text></View>
                  <Text style={styles.catName} numberOfLines={2}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {!catList ? <Loading /> : activeCat.subcategories.map((s) => {
              const products = catList.filter((p) => p.subcategory === s);
              return products.length ? (
                <Rail key={s} rail={{ title: s, products }} onSeeAll={() => openCategory(activeCat, s)} />
              ) : null;
            })}
          </>
        )}

        {home && (
          <View style={styles.footer}>
            <Text style={styles.footerBig}>Fresh.{'\n'}Fast.{'\n'}FreshCart.</Text>
            <Text style={{ color: COLORS.faint, marginTop: 8 }}>Made with 🧡 for your kitchen</Text>
          </View>
        )}
      </ScrollView>
      <CartBar bottomOffset={8} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingBottom: 14 },
  etaBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.sun, alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  etaBadgeText: { fontSize: 11, fontWeight: '900', color: COLORS.text, letterSpacing: 0.3 },
  headerBig: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 2 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, maxWidth: '96%' },
  addressText: { fontSize: 13, color: '#fff', flexShrink: 1, opacity: 0.95 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  stickyWrap: { backgroundColor: GRADIENTS.header[1], paddingTop: 2, borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14,
    paddingHorizontal: 14, height: 46, marginHorizontal: 16,
  },
  searchText: { flex: 1, color: COLORS.muted, fontSize: 14 },
  searchDivider: { width: 1, height: 20, backgroundColor: COLORS.border },
  tabs: { paddingHorizontal: 10, paddingTop: 10, gap: 2 },
  tab: { alignItems: 'center', paddingHorizontal: 8, minWidth: 62 },
  tabIcon: { fontSize: 22 },
  tabText: { color: 'rgba(255,255,255,.8)', fontSize: 11, fontWeight: '600', marginTop: 3 },
  tabTextActive: { color: '#fff', fontWeight: '800' },
  tabLine: { height: 3, width: '80%', borderRadius: 3, marginTop: 6, backgroundColor: 'transparent' },
  banner: { borderRadius: 18, padding: 18, flexDirection: 'row', alignItems: 'center', height: 150, overflow: 'hidden' },
  bannerCircle: { position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,.12)' },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  bannerSub: { color: '#fff', opacity: 0.95, marginTop: 4, fontSize: 13 },
  bannerCta: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 12 },
  bannerCtaText: { fontWeight: '800', fontSize: 12, color: COLORS.text },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.border },
  dotActive: { backgroundColor: COLORS.accent, width: 16 },
  trust: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 14, backgroundColor: COLORS.primaryLight, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
  section: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginHorizontal: 16, marginTop: 20, marginBottom: 12 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10 },
  catItem: { width: '25%', paddingHorizontal: 6, marginBottom: 14 },
  catTile: { borderRadius: 16, height: 76, alignItems: 'center', justifyContent: 'center' },
  catName: { fontSize: 11, textAlign: 'center', marginTop: 6, color: COLORS.text, fontWeight: '600', lineHeight: 14 },
  rail: { marginTop: 18, paddingVertical: 4 },
  dealsBlock: { marginHorizontal: 0, paddingVertical: 16, marginTop: 22 },
  budgetBlock: { backgroundColor: COLORS.sunLight, paddingVertical: 16, marginTop: 22 },
  railHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12, gap: 8 },
  railTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  railSub: { fontSize: 12, color: 'rgba(255,255,255,.9)', marginTop: 2 },
  seeAll: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, borderRadius: 999, paddingLeft: 10, paddingRight: 6, paddingVertical: 4 },
  seeAllText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  timerText: { fontSize: 11, fontWeight: '800', color: COLORS.accentDark },
  storeHero: { flexDirection: 'row', alignItems: 'center', margin: 16, marginBottom: 4, borderRadius: 18, padding: 18 },
  storeTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text },
  storeSub: { color: COLORS.muted, marginTop: 4, fontSize: 12 },
  subGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, marginTop: 12 },
  subItem: { width: '25%', paddingHorizontal: 6, marginBottom: 12 },
  subTile: { height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border, alignSelf: 'center', width: 64 },
  footer: { padding: 24, paddingTop: 40 },
  footerBig: { fontSize: 38, fontWeight: '900', color: '#D9D0C4', lineHeight: 42 },
});
