import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/colors';
import { useApp, Order } from '@/context/AppContext';
import MapWebView, { MapWebViewRef } from '@/components/MapWebView';

import * as Location from 'expo-location';
import { apiRequest } from '@/lib/query-client';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

// Simulated restaurant coords per store
const STORE_COORDS: Record<string, [number, number]> = {
  's1': [44.3661, 33.3152], 's2': [44.3802, 33.3406],
  's3': [44.3421, 33.2988], 's4': [44.4101, 33.3521],
  's5': [44.3950, 33.3210], 's6': [44.3580, 33.3680],
  's7': [44.3280, 33.2850], 's8': [44.4250, 33.3380],
  's9': [44.3720, 33.3050], 's10': [44.3890, 33.3290],
};

function getRestaurantCoords(order: Order): [number, number] {
  return STORE_COORDS[order.storeId] ?? [46.6753, 24.6877];
}

function getCustomerCoords(order: Order): [number, number] {
  const base = getRestaurantCoords(order);
  const seed = parseInt(order.id.slice(-4), 16) / 65535;
  return [base[0] + (seed - 0.5) * 0.06, base[1] + (seed - 0.5) * 0.05];
}

const STATUS_COLOR: Record<string, string> = {
  pending: '#F59E0B', accepted: '#3B82F6',
  preparing: '#8B5CF6', out_for_delivery: '#0EA5E9',
};

type DeliveryPhase = 'idle' | 'to_restaurant' | 'to_customer';

function buildDriverMapHTML(token: string, orders: Order[]): string {
  const pins = JSON.stringify(orders.map(o => ({
    id: o.id, storeName: o.storeName,
    address: o.address, total: o.total,
    itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    color: STATUS_COLOR[o.status] ?? '#F59E0B',
    restaurantCoords: getRestaurantCoords(o),
    customerCoords: getCustomerCoords(o),
  })));

  return `<!DOCTYPE html><html><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=no"/>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"><\/script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet"/>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:100%;height:100%;overflow:hidden;font-family:system-ui,sans-serif}
    #map{width:100%;height:100%}
    #loader{position:fixed;inset:0;z-index:999;background:#f4f6fa;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
    .spin{width:44px;height:44px;border:4px solid #e2e8f0;border-top-color:#F59E0B;border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    #loader p{font-size:15px;color:#64748b;font-weight:600}
    .mapboxgl-ctrl-group{display:none!important}
    .mapboxgl-popup-content{padding:0;border-radius:14px;overflow:hidden;min-width:220px}
    .mapboxgl-popup-tip{border-top-color:white!important}
    .popup{background:white;border-radius:14px;padding:14px;direction:rtl}
    .popup h3{font-size:15px;font-weight:700;color:#0C4A6E;margin-bottom:3px}
    .popup p{font-size:12px;color:#8A95A3;margin-bottom:10px;line-height:1.4}
    .popup-meta{display:flex;justify-content:space-between;margin-bottom:12px;background:#f4f6fa;border-radius:8px;padding:8px 10px}
    .popup-meta span{font-size:13px;color:#4A5568}
    .popup-meta strong{color:#F59E0B;font-size:16px}
    .accept-btn{background:linear-gradient(135deg,#F59E0B,#B45309);color:white;border:none;border-radius:10px;width:100%;padding:11px;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}
    .accept-btn:active{opacity:.85}
  </style>
</head>
<body>
  <div id="loader"><div class="spin"></div><p>جاري تحميل الخريطة...</p></div>
  <div id="map"></div>
  <script>
    var ORDERS = ${pins};
    var driverLng=44.3661, driverLat=33.3152;
    var activePopup=null;

    function post(obj){ var s=JSON.stringify(obj);try{if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else window.parent.postMessage(s,'*');}catch(e){} }

    function hideLoader(){ var el=document.getElementById('loader');if(el)el.style.display='none';post({type:'MAP_READY'}); }
    var loaderTimer=setTimeout(hideLoader,8000);

    mapboxgl.accessToken='${token}';
    var map=new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/streets-v12',center:[driverLng,driverLat],zoom:12,attributionControl:false,fadeDuration:0});

    map.on('load',function(){clearTimeout(loaderTimer);hideLoader();addMarkers();locateDriver();});
    map.on('error',function(){clearTimeout(loaderTimer);hideLoader();});

    var driverMarker=null;
    function locateDriver(){
      if(!navigator.geolocation){addDriverMarker(driverLng,driverLat);return;}
      navigator.geolocation.getCurrentPosition(function(p){
        driverLng=p.coords.longitude;driverLat=p.coords.latitude;
        addDriverMarker(driverLng,driverLat);
        map.flyTo({center:[driverLng,driverLat],zoom:13});
      },function(){addDriverMarker(driverLng,driverLat);});
    }
    function addDriverMarker(lng,lat){
      var el=document.createElement('div');
      el.style.cssText='width:48px;height:48px;background:#0EA5E9;border-radius:50%;border:4px solid white;box-shadow:0 4px 14px rgba(14,165,233,.5);display:flex;align-items:center;justify-content:center;font-size:22px;';
      el.innerHTML='🚗';
      if(driverMarker)driverMarker.remove();
      driverMarker=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([lng,lat]).addTo(map);
    }

    var orderMap={};
    ORDERS.forEach(function(o){ orderMap[o.id]=o; });

    function addMarkers(){
      ORDERS.forEach(function(o){
        var el=document.createElement('div');
        el.style.cssText='width:40px;height:40px;background:'+o.color+';border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 4px 12px rgba(0,0,0,.3);cursor:pointer;display:flex;align-items:center;justify-content:center;';
        el.innerHTML='<span style="transform:rotate(45deg);font-size:15px">📦</span>';

        var popup=new mapboxgl.Popup({offset:42,closeButton:false,maxWidth:'260px'});
        popup.setHTML(
          '<div class="popup">'+
          '<h3>'+o.storeName+'</h3>'+
          '<p>'+o.address+'</p>'+
          '<div class="popup-meta"><span>'+o.itemCount+' منتجات</span><strong>'+o.total+' د.ع</strong></div>'+
          '<button class="accept-btn" onclick="acceptOrder(\''+o.id+'\')">🟢 &nbsp;اقبل الطلب</button>'+
          '</div>'
        );

        new mapboxgl.Marker({element:el,anchor:'bottom'}).setLngLat(o.restaurantCoords).setPopup(popup).addTo(map);
        el.addEventListener('click',function(){ if(activePopup&&activePopup!==popup)activePopup.remove();activePopup=popup;post({type:'ORDER_TAPPED',id:o.id}); });
      });
    }

    function acceptOrder(orderId){
      var order=orderMap[orderId];
      if(!order)return;
      if(activePopup){activePopup.remove();activePopup=null;}
      post({type:'ORDER_ACCEPTED',id:orderId});
      // RN will send DRAW_TO_RESTAURANT after accepting
    }

    function clearRoute(){
      if(map.getLayer('route'))map.removeLayer('route');
      if(map.getSource('route'))map.removeSource('route');
    }

    function drawRoute(from,to,phase,orderId){
      clearRoute();
      var url='https://api.mapbox.com/directions/v5/mapbox/driving/'+from[0]+','+from[1]+';'+to[0]+','+to[1]+'?geometries=geojson&access_token=${token}';
      fetch(url).then(function(r){return r.json();}).then(function(d){
        if(!d.routes||!d.routes.length)return;
        var geom=d.routes[0].geometry;
        var dur=Math.round(d.routes[0].duration/60);
        var dist=(d.routes[0].distance/1000).toFixed(1);
        clearRoute();
        map.addSource('route',{type:'geojson',data:{type:'Feature',geometry:geom}});
        map.addLayer({id:'route',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':phase==='restaurant'?'#F59E0B':'#0EA5E9','line-width':6,'line-opacity':.9}});
        var bounds=new mapboxgl.LngLatBounds();
        geom.coordinates.forEach(function(c){bounds.extend(c);});
        map.fitBounds(bounds,{padding:70});
        post({type:'ROUTE_DRAWN',phase:phase,duration:dur,distance:dist,orderId:orderId});
      }).catch(function(){post({type:'ROUTE_ERROR'});});
    }

    // Listen for commands from RN
    window.addEventListener('message',function(e){
      try{
        var msg=typeof e.data==='string'?JSON.parse(e.data):e.data;
        if(msg.type==='DRAW_TO_RESTAURANT'){
          drawRoute([driverLng,driverLat],msg.restaurantCoords,'restaurant',msg.orderId);
        }
        if(msg.type==='DRAW_TO_CUSTOMER'){
          drawRoute(msg.restaurantCoords,msg.customerCoords,'customer',msg.orderId);
        }
        if(msg.type==='CLEAR_ROUTE'){clearRoute();}
        if(msg.type==='LOCATE'){locateDriver();}
      }catch(err){}
    });
  <\/script>
</body></html>`;
}

export default function DriverMapScreen() {
  const insets = useSafeAreaInsets();
  const { orders, updateOrderStatus } = useApp();
  const mapRef = useRef<MapWebViewRef>(null);
  const [mapReady, setMapReady] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [phase, setPhase] = useState<DeliveryPhase>('idle');
  const [routeInfo, setRouteInfo] = useState<{ duration: number; distance: string } | null>(null);
  const locationInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (phase === 'to_customer' && selectedOrder) {
      const updateLocation = async () => {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') return;
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          await apiRequest('POST', '/api/driver/location', {
            orderId: selectedOrder.id,
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
          });
        } catch (err) {
          console.error('Error updating driver location:', err);
        }
      };
      updateLocation();
      locationInterval.current = setInterval(updateLocation, 10000);
    } else {
      if (locationInterval.current) {
        clearInterval(locationInterval.current);
        locationInterval.current = null;
      }
    }
    return () => {
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, [phase, selectedOrder]);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const nearbyOrders = orders.filter(o =>
    ['pending', 'accepted', 'preparing', 'out_for_delivery'].includes(o.status)
  );

  useEffect(() => {
    const t = setTimeout(() => setMapReady(true), 10000);
    return () => clearTimeout(t);
  }, []);

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      switch (data.type) {
        case 'MAP_READY':
          setMapReady(true);
          break;

        case 'ORDER_TAPPED': {
          const order = nearbyOrders.find(o => o.id === data.id) ?? null;
          setSelectedOrder(order);
          if (phase === 'idle') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        }

        case 'ORDER_ACCEPTED': {
          const order = nearbyOrders.find(o => o.id === data.id) ?? null;
          if (order) {
            setSelectedOrder(order);
            setPhase('to_restaurant');
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            updateOrderStatus(order.id, 'accepted');
            // Draw route from driver to restaurant immediately after accepting
            mapRef.current?.send({
              type: 'DRAW_TO_RESTAURANT',
              orderId: order.id,
              restaurantCoords: getRestaurantCoords(order),
            });
          }
          break;
        }

        case 'ROUTE_DRAWN':
          setRouteInfo({ duration: data.duration, distance: data.distance });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;

        case 'ROUTE_ERROR':
          setRouteInfo(null);
          break;
      }
    } catch {}
  }, [nearbyOrders, phase]);

  const handleArrivedAtRestaurant = () => {
    if (!selectedOrder) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateOrderStatus(selectedOrder.id, 'out_for_delivery');
    setPhase('to_customer');
    setRouteInfo(null);
    mapRef.current?.send({
      type: 'DRAW_TO_CUSTOMER',
      orderId: selectedOrder.id,
      restaurantCoords: getRestaurantCoords(selectedOrder),
      customerCoords: getCustomerCoords(selectedOrder),
    });
  };

  const handleDelivered = () => {
    if (!selectedOrder) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateOrderStatus(selectedOrder.id, 'delivered');
    mapRef.current?.send({ type: 'CLEAR_ROUTE' });
    setSelectedOrder(null);
    setPhase('idle');
    setRouteInfo(null);
  };

  const handleCancel = () => {
    mapRef.current?.send({ type: 'CLEAR_ROUTE' });
    setPhase('idle');
    setRouteInfo(null);
    setSelectedOrder(null);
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
          <View style={styles.legend}>
            {[{ color: '#F59E0B', label: 'انتظار' }, { color: '#8B5CF6', label: 'جاهز' }, { color: '#0EA5E9', label: 'في الطريق' }].map(l => (
              <View key={l.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                <Text style={styles.legendText}>{l.label}</Text>
              </View>
            ))}
          </View>
          <View>
            <Text style={styles.headerTitle}>خريطة الطلبات</Text>
            <Text style={styles.headerSub}>{nearbyOrders.length} طلب متاح</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Route progress banner */}
      {phase !== 'idle' && (
        <View style={styles.routeBanner}>
          <LinearGradient
            colors={phase === 'to_restaurant' ? ['#FEF3C7', '#FDE68A'] : ['#CCFBF1', '#99F6E4']}
            style={styles.routeBannerGrad}
          >
            <View style={styles.routeBannerLeft}>
              <View style={[styles.routePhaseIcon, { backgroundColor: phase === 'to_restaurant' ? '#F59E0B' : '#0EA5E9' }]}>
                <Ionicons name={phase === 'to_restaurant' ? 'restaurant' : 'person'} size={16} color="#fff" />
              </View>
              <View>
                <Text style={styles.routePhaseLabel}>
                  {phase === 'to_restaurant' ? `إلى مطعم ${selectedOrder?.storeName ?? ''}` : 'إلى موقع الزبون'}
                </Text>
                {routeInfo && (
                  <Text style={styles.routeEta}>{routeInfo.duration} دقيقة • {routeInfo.distance} كم</Text>
                )}
              </View>
            </View>
            <Pressable onPress={handleCancel} style={styles.cancelRouteBtn}>
              <Ionicons name="close-circle-outline" size={22} color={Colors.text3} />
            </Pressable>
          </LinearGradient>
        </View>
      )}

      {/* Map */}
      <View style={styles.mapWrap}>
        <MapWebView
          ref={mapRef}
          html={buildDriverMapHTML(MAPBOX_TOKEN, nearbyOrders)}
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

      {/* Bottom action card */}
      {selectedOrder && phase !== 'idle' && (
        <View style={[styles.actionCard, { paddingBottom: bottomPad + 12 }]}>
          {/* Order summary */}
          <View style={styles.orderSummary}>
            <View style={styles.orderSummaryRight}>
              <Text style={styles.orderSummaryStore}>{selectedOrder.storeName}</Text>
              <Text style={styles.orderSummaryAddress} numberOfLines={1}>{selectedOrder.address}</Text>
            </View>
            <View style={[styles.orderSummaryBadge, { backgroundColor: phase === 'to_restaurant' ? '#FEF3C7' : '#CCFBF1' }]}>
              <Text style={[styles.orderSummaryTotal, { color: phase === 'to_restaurant' ? '#B45309' : '#047857' }]}>
                {selectedOrder.total} د.ع
              </Text>
            </View>
          </View>

          {/* Action button */}
          {phase === 'to_restaurant' && (
            <Pressable style={styles.actionBtn} onPress={handleArrivedAtRestaurant}>
              <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.actionBtnGrad}>
                <Ionicons name="storefront" size={20} color="#fff" />
                <Text style={styles.actionBtnText}>وصلت</Text>
              </LinearGradient>
            </Pressable>
          )}

          {phase === 'to_customer' && (
            <Pressable style={styles.actionBtn} onPress={handleDelivered}>
              <LinearGradient colors={['#22C55E', '#15803D']} style={styles.actionBtnGrad}>
                <Ionicons name="checkmark-done-circle" size={20} color="#fff" />
                <Text style={styles.actionBtnText}>وصلت للزبون ✓</Text>
              </LinearGradient>
            </Pressable>
          )}
        </View>
      )}

      {/* Empty hint */}
      {nearbyOrders.length === 0 && mapReady && (
        <View style={[styles.emptyFloat, { bottom: bottomPad + 16 }]}>
          <Ionicons name="bicycle-outline" size={20} color={Colors.warning} />
          <Text style={styles.emptyFloatText}>لا توجد طلبات متاحة حالياً</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0C4A6E' },

  header: { paddingHorizontal: 20, paddingBottom: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 19, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  headerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.65)', textAlign: 'right', marginTop: 2 },
  legend: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.75)' },

  // Route banner
  routeBanner: { overflow: 'hidden' },
  routeBannerGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  routeBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  routePhaseIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  routePhaseLabel: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.text },
  routeEta: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text2, marginTop: 2 },
  cancelRouteBtn: { padding: 4 },

  mapWrap: { flex: 1, position: 'relative' },
  webview: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: '#f4f6fa',
    alignItems: 'center', justifyContent: 'center', gap: 14, zIndex: 10,
  },
  loadingText: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },

  // Action card
  actionCard: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 8,
  },
  orderSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  orderSummaryRight: { flex: 1, marginLeft: 10 },
  orderSummaryStore: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  orderSummaryAddress: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', marginTop: 2 },
  orderSummaryBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  orderSummaryTotal: { fontSize: 16, fontFamily: 'Cairo_700Bold' },
  actionBtn: { borderRadius: 16, overflow: 'hidden' },
  actionBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  actionBtnText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },

  emptyFloat: {
    position: 'absolute', left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 5,
    justifyContent: 'center',
  },
  emptyFloatText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  errorTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
});
