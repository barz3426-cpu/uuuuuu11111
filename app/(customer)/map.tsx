import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp, Store } from '@/context/AppContext';
import MapWebView, { MapWebViewRef } from '@/components/MapWebView';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

const RIYADH_LNG = 46.6753;
const RIYADH_LAT = 24.6877;

const CATEGORY_LABELS: Record<string, string> = {
  all: 'الكل',
  restaurants: 'مطاعم',
  grocery: 'بقالة',
  maintenance: 'صيانة',
  cars: 'سيارات',
  gold: 'ذهب',
  hotels: 'فنادق',
  animals: 'حيوانات',
  engineering: 'هندسة',
};

const CATEGORY_COLORS: Record<string, string> = {
  restaurants: '#EF4444',
  grocery: '#22C55E',
  maintenance: '#F59E0B',
  cars: '#3B82F6',
  gold: '#EAB308',
  hotels: '#8B5CF6',
  hotels_alt: '#8B5CF6',
  animals: '#EC4899',
  engineering: '#06B6D4',
};

function pinColor(category: string): string {
  return CATEGORY_COLORS[category] ?? '#0EA5E9';
}

function buildStoresMapHTML(token: string, stores: Store[]): string {
  const pins = JSON.stringify(
    stores.map(s => ({
      id: s.id,
      name: s.nameAr,
      category: s.category,
      rating: s.rating,
      deliveryFee: s.deliveryFee,
      deliveryTime: s.deliveryTime,
      isOpen: s.isOpen,
      address: s.address,
      color: pinColor(s.category),
      lat: s.lat!,
      lng: s.lng!,
    }))
  );

  return `<!DOCTYPE html><html dir="rtl"><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=no"/>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"><\/script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet"/>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:100%;height:100%;overflow:hidden;font-family:system-ui,sans-serif}
    #map{width:100%;height:100%}
    #loader{position:fixed;inset:0;z-index:999;background:#f4f6fa;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
    .spin{width:44px;height:44px;border:4px solid #e2e8f0;border-top-color:#0EA5E9;border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    #loader p{font-size:15px;color:#64748b;font-weight:600}
    .mapboxgl-ctrl-group{display:none!important}
    .mapboxgl-popup-content{padding:0;border-radius:16px;overflow:hidden;min-width:230px;box-shadow:0 8px 30px rgba(0,0,0,.15)}
    .mapboxgl-popup-tip{border-top-color:white!important}
    .popup{background:white;border-radius:16px;padding:14px;direction:rtl}
    .popup-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
    .popup h3{font-size:16px;font-weight:700;color:#0C4A6E}
    .status-badge{font-size:11px;font-weight:600;padding:3px 8px;border-radius:8px}
    .open{background:#DCFCE7;color:#15803D}
    .closed{background:#FEE2E2;color:#DC2626}
    .popup-info{display:flex;gap:12px;margin-bottom:12px;background:#f8fafc;border-radius:10px;padding:8px 10px}
    .info-item{display:flex;align-items:center;gap:4px;font-size:12px;color:#475569;font-weight:500}
    .open-btn{background:linear-gradient(135deg,#0EA5E9,#0284C7);color:white;border:none;border-radius:10px;width:100%;padding:11px;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}
    .open-btn:active{opacity:.85}
    .locate-btn{position:absolute;bottom:24px;right:14px;width:48px;height:48px;background:white;border-radius:14px;border:none;box-shadow:0 2px 12px rgba(0,0,0,.2);font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:10}
    .locate-btn:active{opacity:.7}
    .empty-hint{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;pointer-events:none}
    .empty-hint p{font-size:15px;color:#64748b;font-weight:600;text-align:center;padding:0 32px}
  </style>
</head>
<body>
  <div id="loader"><div class="spin"></div><p>جاري تحميل خريطة المتاجر...</p></div>
  <div id="map"></div>
  <button class="locate-btn" onclick="geolocate()">📍</button>

  <script>
    var STORES = ${pins};
    var activePopup = null;

    function post(obj){ var s=JSON.stringify(obj);try{if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else window.parent.postMessage(s,'*');}catch(e){} }

    function hideLoader(){ var el=document.getElementById('loader');if(el)el.style.display='none';post({type:'MAP_READY'}); }
    var loaderTimer=setTimeout(hideLoader,8000);

    mapboxgl.accessToken='${token}';
    var map=new mapboxgl.Map({
      container:'map',
      style:'mapbox://styles/mapbox/streets-v12',
      center:[${RIYADH_LNG},${RIYADH_LAT}],
      zoom:11,
      attributionControl:false,
      fadeDuration:0
    });

    map.on('load',function(){
      clearTimeout(loaderTimer);
      hideLoader();
      addMarkers();
      if(STORES.length===0){
        var hint=document.createElement('div');
        hint.className='empty-hint';
        hint.innerHTML='<span style="font-size:48px">🗺️</span><p>لا توجد متاجر على الخريطة بعد. سيظهر المتجر هنا بمجرد تحديد موقعه.</p>';
        document.body.appendChild(hint);
      } else {
        fitStores();
      }
    });
    map.on('error',function(){clearTimeout(loaderTimer);hideLoader();});

    function fitStores(){
      if(!STORES.length) return;
      var bounds=new mapboxgl.LngLatBounds();
      STORES.forEach(function(s){ bounds.extend([s.lng, s.lat]); });
      map.fitBounds(bounds,{padding:60,maxZoom:14});
    }

    function addMarkers(){
      STORES.forEach(function(s){
        var el=document.createElement('div');
        el.style.cssText='width:42px;height:42px;background:'+s.color+';border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;display:flex;align-items:center;justify-content:center;';
        el.innerHTML='<span style="transform:rotate(45deg);font-size:18px">🏪</span>';

        var statusClass=s.isOpen?'open':'closed';
        var statusLabel=s.isOpen?'مفتوح':'مغلق';

        var popup=new mapboxgl.Popup({offset:48,closeButton:false,maxWidth:'260px'});
        popup.setHTML(
          '<div class="popup">'+
          '<div class="popup-header"><h3>'+s.name+'</h3><span class="status-badge '+statusClass+'">'+statusLabel+'</span></div>'+
          '<div class="popup-info">'+
          '<div class="info-item">⭐ '+s.rating.toFixed(1)+'</div>'+
          '<div class="info-item">🚚 '+s.deliveryFee+' ر.س</div>'+
          '<div class="info-item">⏱ '+s.deliveryTime+' د</div>'+
          '</div>'+
          '<button class="open-btn" onclick="openStore(\''+s.id+'\')">فتح المتجر &rarr;</button>'+
          '</div>'
        );

        new mapboxgl.Marker({element:el,anchor:'bottom'}).setLngLat([s.lng, s.lat]).setPopup(popup).addTo(map);

        el.addEventListener('click',function(){
          if(activePopup&&activePopup!==popup) activePopup.remove();
          activePopup=popup;
          post({type:'STORE_TAPPED',id:s.id});
        });
      });
    }

    function openStore(id){ post({type:'OPEN_STORE',id:id}); }

    function geolocate(){
      if(!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(function(p){
        map.flyTo({center:[p.coords.longitude,p.coords.latitude],zoom:13,speed:1.5});
      },function(){});
    }

    window.addEventListener('message',function(e){
      try{
        var msg=typeof e.data==='string'?JSON.parse(e.data):e.data;
        if(msg.type==='FILTER'){
          // filtering is handled by RN rebuilding the HTML
        }
      }catch(err){}
    });
  <\/script>
</body></html>`;
}

export default function StoresMapScreen() {
  const insets = useSafeAreaInsets();
  const { stores } = useApp();
  const mapRef = useRef<MapWebViewRef>(null);
  const [mapReady, setMapReady] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const storesWithCoords = stores.filter(s => s.lat != null && s.lng != null);
  const filteredStores = selectedCategory === 'all'
    ? storesWithCoords
    : storesWithCoords.filter(s => s.category === selectedCategory);

  const categories = ['all', ...Array.from(new Set(storesWithCoords.map(s => s.category)))];

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        setMapReady(true);
      } else if (data.type === 'OPEN_STORE') {
        router.push(`/store/${data.id}`);
      }
    } catch {}
  }, []);

  if (!MAPBOX_TOKEN) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: topPad + 10 }]}>
          <Text style={styles.headerTitle}>خريطة المتاجر</Text>
        </View>
        <View style={styles.errorWrap}>
          <Ionicons name="map-outline" size={56} color={Colors.text3} />
          <Text style={styles.errorTitle}>مفتاح Mapbox غير مضبوط</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0C4A6E', '#0369A1']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.headerTitle}>خريطة المتاجر</Text>
        <Text style={styles.headerSub}>{filteredStores.length} متجر على الخريطة</Text>
      </LinearGradient>

      {categories.length > 1 && (
        <View style={styles.filterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContent}
          >
            {categories.map(cat => (
              <Pressable
                key={cat}
                style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                  {CATEGORY_LABELS[cat] ?? cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.mapWrap}>
        <MapWebView
          key={`${selectedCategory}-${filteredStores.length}`}
          ref={mapRef}
          html={buildStoresMapHTML(MAPBOX_TOKEN, filteredStores)}
          style={styles.webview}
          onMessage={handleMessage}
          onError={() => setMapReady(true)}
        />
        {!mapReady && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.teal} />
            <Text style={styles.loadingText}>جاري تحميل خريطة المتاجر...</Text>
          </View>
        )}

        {mapReady && storesWithCoords.length === 0 && (
          <View style={styles.emptyFloat}>
            <Ionicons name="map-outline" size={22} color={Colors.text3} />
            <Text style={styles.emptyText}>لم يحدد أي متجر موقعه على الخريطة بعد</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0C4A6E' },
  header: { paddingHorizontal: 20, paddingBottom: 14 },
  headerTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  headerSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.65)', textAlign: 'right', marginTop: 2 },

  filterWrap: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.teal, borderColor: Colors.teal },
  chipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  chipTextActive: { color: '#fff' },

  mapWrap: { flex: 1, position: 'relative' },
  webview: { flex: 1, backgroundColor: '#e8ecf0' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: '#f4f6fa',
    alignItems: 'center', justifyContent: 'center', gap: 14, zIndex: 10,
  },
  loadingText: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },

  emptyFloat: {
    position: 'absolute', bottom: 24, left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 5,
    justifyContent: 'center',
  },
  emptyText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text3, flex: 1, textAlign: 'right' },

  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  errorTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
});
