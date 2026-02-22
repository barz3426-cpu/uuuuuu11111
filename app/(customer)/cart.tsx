import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, TextInput, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { cart, removeFromCart, updateCartQty, cartTotal, placeOrder, stores } = useApp();
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);

  const storeId = cart[0]?.storeId;
  const store = stores.find(s => s.id === storeId);
  const deliveryFee = store?.deliveryFee ?? 0;
  const grandTotal = cartTotal + deliveryFee;

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      Alert.alert('تنبيه', 'الرجاء إدخال عنوان التوصيل');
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
    router.push('/(customer)/orders');
  };

  if (cart.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: topPad + 10 }]}>
          <Text style={styles.title}>السلة</Text>
        </View>
        <View style={styles.empty}>
          <Ionicons name="cart-outline" size={72} color={Colors.text3} />
          <Text style={styles.emptyTitle}>سلتك فارغة</Text>
          <Text style={styles.emptyText}>أضف منتجات من المتاجر لتتمكن من الطلب</Text>
          <Pressable style={styles.browseBtn} onPress={() => router.push('/(customer)')}>
            <Text style={styles.browseBtnText}>تصفح المتاجر</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.title}>السلة</Text>
        {store && <Text style={styles.storeName}>{store.nameAr}</Text>}
      </View>

      <FlatList
        data={cart}
        keyExtractor={c => c.product.id}
        renderItem={({ item }) => (
          <View style={styles.cartItem}>
            <Pressable
              style={styles.removeBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                removeFromCart(item.product.id);
              }}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.error} />
            </Pressable>
            <View style={styles.cartItemInfo}>
              <Text style={styles.productName}>{item.product.nameAr}</Text>
              <Text style={styles.productPrice}>{item.product.price} ر.س</Text>
            </View>
            <View style={styles.qtyControl}>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => updateCartQty(item.product.id, item.quantity - 1)}
              >
                <Ionicons name="remove" size={16} color={Colors.text} />
              </Pressable>
              <Text style={styles.qtyText}>{item.quantity}</Text>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => updateCartQty(item.product.id, item.quantity + 1)}
              >
                <Ionicons name="add" size={16} color={Colors.text} />
              </Pressable>
            </View>
          </View>
        )}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          <View style={styles.footer}>
            <View style={styles.addressSection}>
              <Text style={styles.inputLabel}>عنوان التوصيل</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="location-outline" size={18} color={Colors.text3} />
                <TextInput
                  style={styles.input}
                  placeholder="أدخل عنوانك بالتفصيل..."
                  placeholderTextColor={Colors.text3}
                  value={address}
                  onChangeText={setAddress}
                  multiline
                />
              </View>
              <Text style={[styles.inputLabel, { marginTop: 12 }]}>ملاحظات (اختياري)</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="document-text-outline" size={18} color={Colors.text3} />
                <TextInput
                  style={styles.input}
                  placeholder="أي تعليمات إضافية..."
                  placeholderTextColor={Colors.text3}
                  value={note}
                  onChangeText={setNote}
                />
              </View>
            </View>

            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryVal}>{cartTotal} ر.س</Text>
                <Text style={styles.summaryLbl}>المجموع الفرعي</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryVal}>{deliveryFee === 0 ? 'مجاني' : `${deliveryFee} ر.س`}</Text>
                <Text style={styles.summaryLbl}>رسوم التوصيل</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.grandTotal}>{grandTotal} ر.س</Text>
                <Text style={styles.totalLabel}>الإجمالي</Text>
              </View>
            </View>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      <View style={[styles.checkoutBar, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 10 }]}>
        <Pressable
          style={[styles.checkoutBtn, { opacity: placing ? 0.7 : 1 }]}
          onPress={handlePlaceOrder}
          disabled={placing}
        >
          <LinearGradient colors={['#00B4A6', '#007A70']} style={styles.checkoutGrad}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.checkoutText}>{placing ? 'جاري الإرسال...' : `تأكيد الطلب • ${grandTotal} ر.س`}</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { backgroundColor: '#0B1929', paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: '#fff' },
  storeName: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  list: { padding: 20, gap: 12, paddingBottom: 20 },
  cartItem: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  removeBtn: { padding: 4 },
  cartItemInfo: { flex: 1 },
  productName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  productPrice: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.teal, marginTop: 2, textAlign: 'right' },
  qtyControl: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surface2, borderRadius: 10, paddingHorizontal: 4, paddingVertical: 4,
  },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 8, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2, elevation: 1,
  },
  qtyText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, minWidth: 20, textAlign: 'center' },
  footer: { gap: 16 },
  addressSection: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 8 },
  inputLabel: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  inputWrap: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: Colors.surface2, borderRadius: 12, padding: 12 },
  input: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, textAlign: 'right' },
  summaryBox: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLbl: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  summaryVal: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  totalRow: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10, marginTop: 4 },
  totalLabel: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  grandTotal: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.teal },
  checkoutBar: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  checkoutBtn: { borderRadius: 16, overflow: 'hidden' },
  checkoutGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  checkoutText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
  browseBtn: { backgroundColor: Colors.teal, borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14, marginTop: 8 },
  browseBtnText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
});
