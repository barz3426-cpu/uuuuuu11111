import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, TextInput, Alert, Image, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'الدفع نقداً', icon: 'cash-outline' as const },
  { id: 'card', label: 'بطاقة بنكية', icon: 'card-outline' as const },
  { id: 'stcpay', label: 'STC Pay', icon: 'phone-portrait-outline' as const },
];

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { cart, removeFromCart, updateCartQty, cartTotal, placeOrder, stores } = useApp();
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [payMethod, setPayMethod] = useState('cash');

  const storeId = cart[0]?.storeId;
  const store = stores.find(s => s.id === storeId);
  const deliveryFee = store?.deliveryFee ?? 0;
  const grandTotal = cartTotal + deliveryFee;
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleGetLocation = async () => {
    if (Platform.OS === 'web') {
      if (!navigator.geolocation) {
        Alert.alert('غير مدعوم', 'تحديد الموقع غير مدعوم في هذا المتصفح');
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        async pos => {
          const { latitude, longitude } = pos.coords;
          setCoords({ lat: latitude, lng: longitude });
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=ar`);
            const data = await res.json();
            const addr = data.display_name ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            setAddress(addr);
          } catch {
            setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
          }
          setLocating(false);
        },
        () => {
          Alert.alert('خطأ', 'لم نتمكن من تحديد موقعك');
          setLocating(false);
        }
      );
      return;
    }
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('إذن مرفوض', 'يلزم إذن الوصول إلى الموقع لتحديد عنوان التوصيل');
        setLocating(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lng: longitude });
      const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geo) {
        const parts = [geo.street, geo.district, geo.city, geo.region].filter(Boolean);
        setAddress(parts.join('، '));
      } else {
        setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      }
    } catch {
      Alert.alert('خطأ', 'تعذر تحديد الموقع، يرجى الإدخال يدوياً');
    }
    setLocating(false);
  };

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('تنبيه', 'الرجاء إدخال عنوان التوصيل أو تحديد موقعك');
      return;
    }
    if (cart.length === 0) return;
    setPlacing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await placeOrder({
      customerId: 'me',
      storeId: storeId!,
      storeName: store?.nameAr ?? 'المتجر',
      items: cart,
      total: grandTotal,
      status: 'pending',
      address,
      note,
    });
    setPlacing(false);
    router.replace('/(customer)/orders');
  };

  // Empty cart
  if (cart.length === 0) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#0B1929', '#0F2340']} style={[styles.headerEmpty, { paddingTop: topPad + 10 }]}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>السلة</Text>
          <View style={{ width: 42 }} />
        </LinearGradient>
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="cart-outline" size={52} color={Colors.teal} />
          </View>
          <Text style={styles.emptyTitle}>سلتك فارغة</Text>
          <Text style={styles.emptyText}>أضف منتجات من المتاجر لتتمكن من الطلب</Text>
          <Pressable style={styles.browseBtn} onPress={() => router.push('/(customer)')}>
            <LinearGradient colors={['#00B4A6', '#007A70']} style={styles.browseBtnGrad}>
              <Ionicons name="storefront-outline" size={18} color="#fff" />
              <Text style={styles.browseBtnText}>تصفح المتاجر</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#0B1929', '#0F2340']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-forward" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>السلة</Text>
          {store && (
            <Text style={styles.headerSub}>{store.nameAr} • {cart.reduce((s, c) => s + c.quantity, 0)} منتجات</Text>
          )}
        </View>
        <View style={{ width: 42 }} />
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
        {/* Cart Items */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bag" size={16} color={Colors.teal} />
            <Text style={styles.sectionTitle}>المنتجات المختارة</Text>
          </View>

          {cart.map((item, idx) => (
            <View key={item.product.id} style={[styles.cartItem, idx < cart.length - 1 && styles.cartItemBorder]}>
              {item.product.image ? (
                <Image source={item.product.image} resizeMode="cover" style={styles.productImg} />
              ) : (
                <View style={styles.productImgFallback}>
                  <Ionicons name="cube-outline" size={22} color={Colors.teal} />
                </View>
              )}

              <View style={styles.cartItemInfo}>
                <Text style={styles.productName}>{item.product.nameAr}</Text>
                <Text style={styles.productPrice}>{item.product.price} ر.س</Text>
              </View>

              <View style={styles.itemActions}>
                <View style={styles.qtyRow}>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      updateCartQty(item.product.id, item.quantity + 1);
                    }}
                  >
                    <Ionicons name="add" size={14} color="#fff" />
                  </Pressable>
                  <Text style={styles.qtyNum}>{item.quantity}</Text>
                  <Pressable
                    style={[styles.qtyBtn, styles.qtyBtnMinus]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      updateCartQty(item.product.id, item.quantity - 1);
                    }}
                  >
                    <Ionicons name={item.quantity === 1 ? 'trash-outline' : 'remove'} size={14} color={item.quantity === 1 ? Colors.error : Colors.teal} />
                  </Pressable>
                </View>
                <Text style={styles.itemTotal}>{(item.product.price * item.quantity)} ر.س</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Delivery Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location" size={16} color={Colors.teal} />
            <Text style={styles.sectionTitle}>عنوان التوصيل</Text>
          </View>

          <Pressable
            style={[styles.locationBtn, coords && styles.locationBtnActive]}
            onPress={handleGetLocation}
            disabled={locating}
          >
            {locating ? (
              <ActivityIndicator size="small" color={Colors.teal} />
            ) : (
              <Ionicons name={coords ? 'location' : 'locate-outline'} size={18} color={coords ? '#fff' : Colors.teal} />
            )}
            <Text style={[styles.locationBtnText, coords && styles.locationBtnTextActive]}>
              {locating ? 'جاري تحديد الموقع...' : coords ? 'تم تحديد الموقع ✓' : 'تحديد موقعي الحالي'}
            </Text>
          </Pressable>

          <View style={styles.addressInputWrap}>
            <Ionicons name="map-outline" size={18} color={Colors.text3} style={styles.addrIcon} />
            <TextInput
              style={styles.addressInput}
              placeholder="أو أدخل العنوان يدوياً..."
              placeholderTextColor={Colors.text3}
              value={address}
              onChangeText={setAddress}
              multiline
              textAlign="right"
            />
          </View>

          {coords && (
            <View style={styles.coordsBadge}>
              <Ionicons name="pin" size={12} color={Colors.teal} />
              <Text style={styles.coordsText}>{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</Text>
            </View>
          )}
        </View>

        {/* Payment Method */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="wallet" size={16} color={Colors.teal} />
            <Text style={styles.sectionTitle}>طريقة الدفع</Text>
          </View>
          <View style={styles.payRow}>
            {PAYMENT_METHODS.map(pm => (
              <Pressable
                key={pm.id}
                style={[styles.payChip, payMethod === pm.id && styles.payChipActive]}
                onPress={() => {
                  setPayMethod(pm.id);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Ionicons name={pm.icon} size={16} color={payMethod === pm.id ? '#fff' : Colors.text2} />
                <Text style={[styles.payChipText, payMethod === pm.id && styles.payChipTextActive]}>{pm.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="create-outline" size={16} color={Colors.teal} />
            <Text style={styles.sectionTitle}>ملاحظات (اختياري)</Text>
          </View>
          <View style={styles.noteWrap}>
            <TextInput
              style={styles.noteInput}
              placeholder="أي تعليمات إضافية للمطعم أو السائق..."
              placeholderTextColor={Colors.text3}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              textAlign="right"
            />
          </View>
        </View>

        {/* Order Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>ملخص الطلب</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryVal}>{cartTotal} ر.س</Text>
            <Text style={styles.summaryLbl}>المجموع الفرعي</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryVal, deliveryFee === 0 && { color: Colors.success }]}>
              {deliveryFee === 0 ? 'مجاني' : `${deliveryFee} ر.س`}
            </Text>
            <Text style={styles.summaryLbl}>رسوم التوصيل</Text>
          </View>
          {deliveryFee === 0 && (
            <View style={styles.freeDeliveryBadge}>
              <Ionicons name="bicycle" size={13} color={Colors.success} />
              <Text style={styles.freeDeliveryText}>توصيل مجاني لهذا المتجر</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.grandTotal}>{grandTotal} ر.س</Text>
            <Text style={styles.totalLabel}>الإجمالي</Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Checkout Bar */}
      <View style={[styles.checkoutBar, { paddingBottom: bottomPad + 10 }]}>
        <Pressable
          style={[styles.checkoutBtn, (placing || !address.trim()) && styles.checkoutBtnDisabled]}
          onPress={handlePlaceOrder}
          disabled={placing || !address.trim()}
        >
          <LinearGradient
            colors={address.trim() ? ['#00B4A6', '#007A70'] : ['#94A3B8', '#64748B']}
            style={styles.checkoutGrad}
          >
            {placing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
            )}
            <Text style={styles.checkoutText}>
              {placing ? 'جاري إرسال الطلب...' : `تأكيد الطلب • ${grandTotal} ر.س`}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  scroll: { flex: 1 },

  // Header
  header: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerEmpty: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: '#fff' },
  headerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  // Sections
  section: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14,
    borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'flex-end', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },

  // Cart Items
  cartItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  cartItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  productImg: { width: 62, height: 62, borderRadius: 14, resizeMode: 'cover' },
  productImgFallback: { width: 62, height: 62, borderRadius: 14, backgroundColor: Colors.teal + '15', alignItems: 'center', justifyContent: 'center' },
  cartItemInfo: { flex: 1 },
  productName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  productPrice: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3, marginTop: 2, textAlign: 'right' },
  itemActions: { alignItems: 'flex-end', gap: 6 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surface2, borderRadius: 10, padding: 4 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.teal, alignItems: 'center', justifyContent: 'center' },
  qtyBtnMinus: { backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.border },
  qtyNum: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, minWidth: 22, textAlign: 'center' },
  itemTotal: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.teal },

  // Location
  locationBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.teal + '12', borderWidth: 1.5, borderColor: Colors.teal,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, marginBottom: 10,
    justifyContent: 'center',
  },
  locationBtnActive: { backgroundColor: Colors.teal, borderColor: Colors.teal },
  locationBtnText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.teal },
  locationBtnTextActive: { color: '#fff' },
  addressInputWrap: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.surface2, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  addrIcon: { marginTop: 2 },
  addressInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, minHeight: 44 },
  coordsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: Colors.teal + '10', borderRadius: 8, padding: 8, marginTop: 8,
    justifyContent: 'center',
  },
  coordsText: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.teal },

  // Payment
  payRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' },
  payChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  payChipActive: { backgroundColor: Colors.teal, borderColor: Colors.teal },
  payChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  payChipTextActive: { color: '#fff' },

  // Notes
  noteWrap: { backgroundColor: Colors.surface2, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: Colors.border },
  noteInput: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, minHeight: 70 },

  // Summary
  summaryCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14, borderRadius: 18, padding: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    gap: 10,
  },
  summaryTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right', marginBottom: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLbl: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  summaryVal: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  freeDeliveryBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.success + '12', borderRadius: 8, padding: 8, justifyContent: 'flex-end',
  },
  freeDeliveryText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.success },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  grandTotal: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: Colors.teal },

  // Checkout
  checkoutBar: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 8,
  },
  checkoutBtn: { borderRadius: 16, overflow: 'hidden' },
  checkoutBtnDisabled: { opacity: 0.7 },
  checkoutGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  checkoutText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },

  // Empty
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 40 },
  emptyIconWrap: { width: 100, height: 100, borderRadius: 30, backgroundColor: Colors.teal + '12', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
  browseBtn: { borderRadius: 16, overflow: 'hidden', marginTop: 8 },
  browseBtnGrad: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 14 },
  browseBtnText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
});
