import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, TextInput, Alert, Image, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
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
  const params = useLocalSearchParams<{ pickedLat?: string; pickedLng?: string; pickedAddress?: string }>();

  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [payMethod, setPayMethod] = useState('cash');

  const storeId = cart[0]?.storeId;
  const store = stores.find(s => s.id === storeId);
  const deliveryFee = store?.deliveryFee ?? 0;
  const grandTotal = cartTotal + deliveryFee;
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  // Receive picked location from map picker
  useFocusEffect(
    useCallback(() => {
      if (params.pickedLat && params.pickedLng && params.pickedAddress) {
        setCoords({ lat: parseFloat(params.pickedLat), lng: parseFloat(params.pickedLng) });
        setAddress(params.pickedAddress);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, [params.pickedLat, params.pickedLng, params.pickedAddress])
  );

  const handleOpenMap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/map-picker');
  };

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('تنبيه', 'الرجاء تحديد موقع التوصيل على الخريطة أو إدخال العنوان يدوياً');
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
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); updateCartQty(item.product.id, item.quantity + 1); }}
                  >
                    <Ionicons name="add" size={14} color="#fff" />
                  </Pressable>
                  <Text style={styles.qtyNum}>{item.quantity}</Text>
                  <Pressable
                    style={[styles.qtyBtn, styles.qtyBtnMinus]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); updateCartQty(item.product.id, item.quantity - 1); }}
                  >
                    <Ionicons name={item.quantity === 1 ? 'trash-outline' : 'remove'} size={14} color={item.quantity === 1 ? Colors.error : Colors.teal} />
                  </Pressable>
                </View>
                <Text style={styles.itemTotal}>{item.product.price * item.quantity} ر.س</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Delivery Location */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location" size={16} color={Colors.teal} />
            <Text style={styles.sectionTitle}>موقع التوصيل</Text>
          </View>

          {/* Map picker button */}
          <Pressable style={styles.mapPickerBtn} onPress={handleOpenMap}>
            <LinearGradient colors={coords ? ['#00B4A6', '#007A70'] : ['#1E3A5F', '#0F2340']} style={styles.mapPickerGrad}>
              <View style={styles.mapPickerLeft}>
                <View style={styles.mapPickerIconWrap}>
                  <Ionicons name="map" size={22} color="#fff" />
                </View>
                <View style={styles.mapPickerText}>
                  <Text style={styles.mapPickerTitle}>
                    {coords ? 'تم تحديد الموقع ✓' : 'تحديد الموقع على الخريطة'}
                  </Text>
                  <Text style={styles.mapPickerSub}>
                    {coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : 'اضغط لفتح خريطة Mapbox'}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-back" size={18} color="rgba(255,255,255,0.7)" />
            </LinearGradient>
          </Pressable>

          {/* Address preview / manual input */}
          {(address || coords) && (
            <View style={styles.addressPreview}>
              <Ionicons name="pin" size={15} color={Colors.teal} style={{ marginTop: 2 }} />
              <Text style={styles.addressPreviewText} numberOfLines={3}>{address}</Text>
            </View>
          )}

          <View style={styles.orDivider}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>أو أدخل يدوياً</Text>
            <View style={styles.orLine} />
          </View>

          <View style={styles.addressInputWrap}>
            <Ionicons name="map-outline" size={18} color={Colors.text3} style={styles.addrIcon} />
            <TextInput
              style={styles.addressInput}
              placeholder="أدخل العنوان يدوياً..."
              placeholderTextColor={Colors.text3}
              value={address}
              onChangeText={setAddress}
              multiline
              textAlign="right"
            />
          </View>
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
                onPress={() => { setPayMethod(pm.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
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
              placeholder="أي تعليمات إضافية..."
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

        <View style={{ height: 130 }} />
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
  header: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerEmpty: { paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: '#fff' },
  headerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  section: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14,
    borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'flex-end', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },

  // Cart items
  cartItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  cartItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  productImg: { width: 62, height: 62, borderRadius: 14 },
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

  // Map picker
  mapPickerBtn: { borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  mapPickerGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, gap: 12 },
  mapPickerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  mapPickerIconWrap: {
    width: 46, height: 46, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  mapPickerText: { flex: 1 },
  mapPickerTitle: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  mapPickerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)', textAlign: 'right', marginTop: 2 },

  addressPreview: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: Colors.teal + '0F', borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: Colors.teal + '30', marginBottom: 12,
    justifyContent: 'flex-end',
  },
  addressPreviewText: { flex: 1, fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right', lineHeight: 20 },

  orDivider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  orText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },

  addressInputWrap: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.surface2, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  addrIcon: { marginTop: 2 },
  addressInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, minHeight: 44 },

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
