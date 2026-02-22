import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/colors';
import { useApp, Order } from '@/context/AppContext';
import MapWebView from '@/components/MapWebView';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

// Riyadh area coordinates for simulating order locations
const ORDER_LOCATIONS: Record<string, [number, number]> = {
  's1': [46.6833, 24.6950],
  's2': [46.6753, 24.6877],
  's3': [46.7200, 24.6800],
  's4': [46.6600, 24.7100],
  's5': [46.6900, 24.6700],
  's6': [46.7100, 24.7000],
  's7': [46.6500, 24.6600],
  's8': [46.7300, 24.6900],
};

function getOrderCoords(order: Order): [number, number] {
  const base = ORDER_LOCATIONS[order.storeId] ?? [46.6753, 24.6877];
  const offset = parseInt(order.id.slice(-4), 16) / 65535;
  return [
    base[0] + (offset - 0.5) * 0.04,
    base[1] + (offset - 0.5) * 0.03,
  ];
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  accepted: '#3B82F6',
  preparing: '#8B5CF6',
  out_for_delivery: '#00B4A6',
};

function buildDriverMapHTML(token: string, orders: Order[], selectedId: string | null): string {
  const ordersJson = JSON.stringify(
    orders.map(o => ({
      id: o.id,
      storeName: o.storeName,
      address: o.address,
      status: o.status,
      total: o.total,
      itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      coords: getOrderCoords(o),
      color: STATUS_COLORS[o.status] ?? '#F59E0B',
    }))
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"><\/script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet" />
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html,body { width:100%;height:100%;overflow:hidden; font-family:system-ui,sans-serif; }
    #map { width:100%;height:100%; }
    #loader {
      position:fixed;inset:0;z-index:999;background:#f4f6fa;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
    }
    .spin {
      width:44px;height:44px;border:4px solid #e2e8f0;
      border-top-color:#F59E0B;border-radius:50%;
      animation:spin .8s linear infinite;
    }
    @keyframes spin{to{transform:rotate(360deg)}}
    #loader p { font-size:15px;color:#64748b;font-weight:600; }

    .popup {
      background:white;border-radius:14px;padding:14px;min-width:200px;
      box-shadow:0 4px 20px rgba(0,0,0,0.18);direction:rtl;
    }
    .popup-store { font-size:15px;font-weight:700;color:#0B1929;margin-bottom:4px; }
    .popup-addr { font-size:12px;color:#8A95A3;margin-bottom:10px;line-height:1.4; }
    .popup-row { display:flex;justify-content:space-between;margin-bottom:10px; }
    .popup-total { font-size:16px;font-weight:700;color:#F59E0B; }
    .popup-items { font-size:12px;color:#4A5568; }
    .route-btn {
      background:#F59E0B;color:white;border:none;border-radius:10px;
      width:100%;padding:10px;font-size:14px;font-weight:700;cursor:pointer;
      display:flex;align-items:center;justify-content:center;gap:6px;
    }
    .route-btn:active { opacity:0.85; }
    .route-btn.cancel { background:#EF4444; }
    .mapboxgl-ctrl-group { display:none!important; }
    .mapboxgl-popup-content { padding:0;border-radius:14px;overflow:hidden; }
    .mapboxgl-popup-tip { border-top-color:white!important; }
  </style>
</head>
<body>
  <div id="loader"><div class="spin"></div><p>جاري تحميل الخريطة...</p></div>
  <div id="map"></div>
  <script>
    var ORDERS = ${ordersJson};
    var token = '${token}';
    var activeRoute = false;
    var driverLng = 46.6753;
    var driverLat = 24.6877;
    var activePopup = null;

    function postMsg(obj) {
      var s = JSON.stringify(obj);
      try {
        if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
        else window.parent.postMessage(s, '*');
      } catch(e){}
    }

    function hideLoader() {
      var el = document.getElementById('loader');
      if(el) el.style.display='none';
      postMsg({ type: 'MAP_READY' });
    }
    var loaderTimer = setTimeout(hideLoader, 8000);

    mapboxgl.accessToken = token;
    var map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [driverLng, driverLat],
      zoom: 12,
      attributionControl: false,
      fadeDuration: 0,
    });

    map.on('load', function() {
      clearTimeout(loaderTimer);
      hideLoader();
      addOrderMarkers();
      locateDriver();
    });

    map.on('error', function() { clearTimeout(loaderTimer); hideLoader(); });

    var driverMarker = null;

    function locateDriver() {
      if (!navigator.geolocation) { addDriverMarker(driverLng, driverLat); return; }
      navigator.geolocation.getCurrentPosition(function(pos) {
        driverLng = pos.coords.longitude;
        driverLat = pos.coords.latitude;
        addDriverMarker(driverLng, driverLat);
        map.flyTo({ center: [driverLng, driverLat], zoom: 13 });
      }, function() {
        addDriverMarker(driverLng, driverLat);
      });
    }

    function addDriverMarker(lng, lat) {
      var el = document.createElement('div');
      el.style.cssText = 'width:46px;height:46px;background:#00B4A6;border-radius:50%;border:4px solid white;box-shadow:0 4px 14px rgba(0,180,166,0.5);display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;';
      el.innerHTML = '🚗';
      el.title = 'موقعي';
      if(driverMarker) driverMarker.remove();
      driverMarker = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map);
    }

    function addOrderMarkers() {
      ORDERS.forEach(function(order) {
        var el = document.createElement('div');
        var size = '42px';
        el.style.cssText = 'width:'+size+';height:'+size+';background:'+order.color+';border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 4px 12px rgba(0,0,0,0.3);cursor:pointer;display:flex;align-items:center;justify-content:center;';
        el.innerHTML = '<span style="transform:rotate(45deg);font-size:16px;">📦</span>';

        var popup = new mapboxgl.Popup({ offset: 40, closeButton: false, maxWidth: '260px' });
        popup.setHTML(buildPopupHTML(order));

        var marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat(order.coords)
          .setPopup(popup)
          .addTo(map);

        el.addEventListener('click', function() {
          if(activePopup && activePopup !== popup) activePopup.remove();
          activePopup = popup;
          postMsg({ type: 'ORDER_SELECTED', id: order.id });
        });
      });
    }

    function buildPopupHTML(order) {
      var statusLabel = { pending:'في الانتظار', accepted:'مقبول', preparing:'جاهز للاستلام', out_for_delivery:'في الطريق' };
      return '<div class="popup">' +
        '<div class="popup-store">' + order.storeName + '</div>' +
        '<div class="popup-addr">' + order.address + '</div>' +
        '<div class="popup-row">' +
          '<div class="popup-total">' + order.total + ' ر.س</div>' +
          '<div class="popup-items">' + order.itemCount + ' منتجات</div>' +
        '</div>' +
        '<button class="route-btn" id="routeBtn-'+order.id+'" onclick="toggleRoute('+JSON.stringify(order)+')">' +
          (activeRoute ? '❌  إلغاء المسار' : '🧭  وضع المسار') +
        '</button>' +
      '</div>';
    }

    function toggleRoute(order) {
      if (activeRoute) {
        clearRoute();
        activeRoute = false;
        if(activePopup) { activePopup.remove(); activePopup = null; }
      } else {
        drawRoute(order);
      }
    }

    function clearRoute() {
      if(map.getLayer('route-line')) map.removeLayer('route-line');
      if(map.getSource('route')) map.removeSource('route');
    }

    function drawRoute(order) {
      clearRoute();
      var url = 'https://api.mapbox.com/directions/v5/mapbox/driving/' +
        driverLng + ',' + driverLat + ';' +
        order.coords[0] + ',' + order.coords[1] +
        '?geometries=geojson&access_token=' + token;

      fetch(url).then(function(r){ return r.json(); }).then(function(data) {
        if(!data.routes || !data.routes.length) return;
        var route = data.routes[0].geometry;
        var duration = Math.round(data.routes[0].duration / 60);
        var distance = (data.routes[0].distance / 1000).toFixed(1);

        clearRoute();
        map.addSource('route', { type:'geojson', data:{ type:'Feature', geometry:route } });
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route',
          layout: { 'line-join':'round', 'line-cap':'round' },
          paint: { 'line-color':'#F59E0B', 'line-width':5, 'line-opacity':0.85 },
        });

        activeRoute = true;

        var bounds = new mapboxgl.LngLatBounds();
        route.coordinates.forEach(function(c) { bounds.extend(c); });
        map.fitBounds(bounds, { padding:60 });

        postMsg({ type: 'ROUTE_DRAWN', duration: duration, distance: distance, orderId: order.id });
      }).catch(function(e) {
        postMsg({ type: 'ROUTE_ERROR' });
      });
    }

    // Listen for messages from RN
    window.addEventListener && window.addEventListener('message', function(e) {
      try {
        var msg = JSON.parse(e.data);
        if(msg.type === 'LOCATE') locateDriver();
        if(msg.type === 'CLEAR_ROUTE') { clearRoute(); activeRoute = false; }
      } catch(err) {}
    });
  <\/script>
</body>
</html>`;
}

export default function DriverMapScreen() {
  const insets = useSafeAreaInsets();
  const { orders, updateOrderStatus } = useApp();
  const [mapReady, setMapReady] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ duration: number; distance: string } | null>(null);
  const [hasRoute, setHasRoute] = useState(false);
  const webRef = useRef<any>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const nearbyOrders = orders.filter(o => ['pending', 'accepted', 'preparing', 'out_for_delivery'].includes(o.status));

  // Auto-dismiss loader after 10s
  useEffect(() => {
    const t = setTimeout(() => setMapReady(true), 10000);
    return () => clearTimeout(t);
  }, []);

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        setMapReady(true);
      } else if (data.type === 'ORDER_SELECTED') {
        const order = nearbyOrders.find(o => o.id === data.id) ?? null;
        setSelectedOrder(order);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (data.type === 'ROUTE_DRAWN') {
        setRouteInfo({ duration: data.duration, distance: data.distance });
        setHasRoute(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (data.type === 'ROUTE_ERROR') {
        setRouteInfo(null);
      }
    } catch {}
  }, [nearbyOrders]);

  const clearRoute = () => {
    setRouteInfo(null);
    setHasRoute(false);
    if (webRef.current?.postMessage) {
      webRef.current.postMessage(JSON.stringify({ type: 'CLEAR_ROUTE' }));
    }
  };

  if (!MAPBOX_TOKEN) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#B45309', '#F59E0B']} style={[styles.header, { paddingTop: topPad + 10 }]}>
          <Text style={styles.headerTitle}>خريطة الطلبات</Text>
        </LinearGradient>
        <View style={styles.errorWrap}>
          <Ionicons name="map-outline" size={56} color={Colors.text3} />
          <Text style={styles.errorTitle}>مفتاح Mapbox غير مضبوط</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#B45309', '#F59E0B']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerRight}>
            <Text style={styles.headerTitle}>خريطة الطلبات</Text>
            <Text style={styles.headerSub}>{nearbyOrders.length} طلب قريب</Text>
          </View>
          <View style={styles.legend}>
            {[
              { color: '#F59E0B', label: 'انتظار' },
              { color: '#8B5CF6', label: 'جاهز' },
              { color: '#00B4A6', label: 'في الطريق' },
            ].map(l => (
              <View key={l.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                <Text style={styles.legendText}>{l.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </LinearGradient>

      {/* Route info banner */}
      {routeInfo && (
        <View style={styles.routeBanner}>
          <View style={styles.routeInfo}>
            <Ionicons name="navigate" size={18} color={Colors.warning} />
            <Text style={styles.routeText}>{routeInfo.duration} دقيقة • {routeInfo.distance} كم</Text>
          </View>
          <Pressable style={styles.clearRouteBtn} onPress={clearRoute}>
            <Ionicons name="close-circle" size={18} color={Colors.error} />
            <Text style={styles.clearRouteText}>إلغاء المسار</Text>
          </Pressable>
        </View>
      )}

      {/* Map */}
      <View style={styles.mapWrap}>
        <MapWebView
          html={buildDriverMapHTML(MAPBOX_TOKEN, nearbyOrders, selectedOrder?.id ?? null)}
          style={styles.webview}
          onMessage={handleMessage}
          onError={() => setMapReady(true)}
        />
        {!mapReady && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.warning} />
            <Text style={styles.loadingText}>جاري تحميل خريطة الطلبات...</Text>
          </View>
        )}
      </View>

      {/* Selected order card */}
      {selectedOrder && (
        <View style={[styles.orderCard, { paddingBottom: bottomPad + 10 }]}>
          <View style={styles.orderCardTop}>
            <Pressable onPress={() => setSelectedOrder(null)}>
              <Ionicons name="close-circle-outline" size={22} color={Colors.text3} />
            </Pressable>
            <View style={styles.orderCardMeta}>
              <Text style={styles.orderCardStore}>{selectedOrder.storeName}</Text>
              <Text style={styles.orderCardId}>#{selectedOrder.id.slice(-6)}</Text>
            </View>
          </View>

          <View style={styles.orderCardBody}>
            <View style={styles.orderDetailRow}>
              <Text style={styles.orderDetailVal}>{selectedOrder.address}</Text>
              <View style={styles.orderDetailLabel}>
                <Ionicons name="location-outline" size={14} color={Colors.text3} />
                <Text style={styles.orderDetailLabelText}>العنوان</Text>
              </View>
            </View>
            <View style={styles.orderDetailRow}>
              <Text style={styles.orderDetailVal}>{selectedOrder.total} ر.س</Text>
              <View style={styles.orderDetailLabel}>
                <Ionicons name="cash-outline" size={14} color={Colors.text3} />
                <Text style={styles.orderDetailLabelText}>القيمة</Text>
              </View>
            </View>
          </View>

          <View style={styles.orderCardActions}>
            {selectedOrder.status === 'preparing' && (
              <Pressable
                style={styles.actionBtnPickup}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  updateOrderStatus(selectedOrder.id, 'out_for_delivery');
                  setSelectedOrder({ ...selectedOrder, status: 'out_for_delivery' });
                }}
              >
                <LinearGradient colors={['#F59E0B', '#B45309']} style={styles.actionBtnGrad}>
                  <Ionicons name="bag-check" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>استلام من المتجر</Text>
                </LinearGradient>
              </Pressable>
            )}
            {selectedOrder.status === 'out_for_delivery' && (
              <Pressable
                style={styles.actionBtnDeliver}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  updateOrderStatus(selectedOrder.id, 'delivered');
                  setSelectedOrder(null);
                }}
              >
                <LinearGradient colors={['#22C55E', '#15803D']} style={styles.actionBtnGrad}>
                  <Ionicons name="checkmark-done-circle" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>تم التوصيل</Text>
                </LinearGradient>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Empty state */}
      {nearbyOrders.length === 0 && mapReady && !selectedOrder && (
        <View style={[styles.emptyBanner, { bottom: bottomPad + 16 }]}>
          <Ionicons name="bicycle-outline" size={22} color={Colors.warning} />
          <Text style={styles.emptyBannerText}>لا توجد طلبات قريبة حالياً</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1929' },
  header: { paddingHorizontal: 20, paddingBottom: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  headerRight: {},
  headerTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  headerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.65)', textAlign: 'right', marginTop: 2 },
  legend: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)' },

  routeBanner: {
    backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  routeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  routeText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.text },
  clearRouteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clearRouteText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.error },

  mapWrap: { flex: 1, position: 'relative' },
  webview: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: '#f4f6fa',
    alignItems: 'center', justifyContent: 'center', gap: 14, zIndex: 10,
  },
  loadingText: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },

  orderCard: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 8,
  },
  orderCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  orderCardMeta: { alignItems: 'flex-end' },
  orderCardStore: { fontSize: 17, fontFamily: 'Cairo_700Bold', color: Colors.text },
  orderCardId: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, marginTop: 2 },
  orderCardBody: { gap: 8, marginBottom: 12 },
  orderDetailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderDetailLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  orderDetailLabelText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  orderDetailVal: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, flex: 1, textAlign: 'right', marginLeft: 16 },
  orderCardActions: {},
  actionBtnPickup: { borderRadius: 14, overflow: 'hidden' },
  actionBtnDeliver: { borderRadius: 14, overflow: 'hidden' },
  actionBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  actionBtnText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },

  emptyBanner: {
    position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center',
    gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 5,
    justifyContent: 'center',
  },
  emptyBannerText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  errorTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
});
