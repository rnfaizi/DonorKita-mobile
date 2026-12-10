// Peta interaktif: Leaflet + ubin OpenStreetMap resmi (tile.openstreetmap.org) di dalam WebView, tanpa API key.
// Sesuai Tile Usage Policy OSM: URL kanonik, atribusi, Referer dari baseUrl, dan User-Agent yang menyebut aplikasi.
// (CARTO basemaps sejak 25 Sep 2026 mewajibkan API key, jadi tidak dipakai.)
// Pustaka Leaflet ikut dibundel (leafletAssets.js), jadi hanya gambar ubin peta yang perlu internet.
// Dipilih karena tidak butuh API key (Google Maps di Android wajib key, yang akan ikut tertanam di APK).
// Bila ubin/pustaka gagal dimuat (koneksi lemah), peta diganti pesan dan daftar di bawahnya tetap dipakai.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { useReducedMotion } from '../lib/useReducedMotion';
import { colors, radius } from '../lib/theme';
import { LEAFLET_CSS, LEAFLET_JS } from './leafletAssets';

const LOAD_TIMEOUT_MS = 12000;

const TEMPLATE = `<!DOCTYPE html><html><head>
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>__LEAFLET_CSS__</style>
<style>
html,body,#map{height:100%;margin:0;background:#EEF0F3;-webkit-tap-highlight-color:transparent}
.pin{width:28px;height:28px;border-radius:14px;border:3px solid #fff;box-sizing:border-box;color:#fff;
 font:700 12px -apple-system,Roboto,sans-serif;display:flex;align-items:center;justify-content:center;
 box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform 120ms ease-out}
.pin.sel{transform:scale(1.3);box-shadow:0 0 0 4px rgba(139,30,45,.25),0 2px 6px rgba(0,0,0,.35)}
.me{width:18px;height:18px;border-radius:9px;background:#1D4ED8;border:3px solid #fff;box-sizing:border-box;
 box-shadow:0 0 0 6px rgba(29,78,216,.18)}
.dest{width:22px;height:22px;border-radius:6px;background:#0F766E;border:2px solid #fff;box-sizing:border-box;
 color:#fff;font:700 11px -apple-system,Roboto,sans-serif;display:flex;align-items:center;justify-content:center;
 box-shadow:0 1px 3px rgba(0,0,0,.3)}
.leaflet-control-attribution{font-size:9px}
</style></head><body><div id="map"></div>
<script>__LEAFLET_JS__</script>
<script>
(function(){
  function send(m){ if(window.ReactNativeWebView){ window.ReactNativeWebView.postMessage(JSON.stringify(m)); } }
  if(typeof L === 'undefined'){ send({type:'error', reason:'library'}); return; }
  var map = L.map('map', {zoomControl:true, scrollWheelZoom:false, tap:true});
  var tileErrors = 0, tileOk = 0;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).on('tileload', function(){ tileOk++; })
    .on('tileerror', function(){ tileErrors++; if(tileErrors === 8 && tileOk === 0){ send({type:'error', reason:'tiles'}); } })
    .addTo(map);
  var layer = L.layerGroup().addTo(map), markers = {}, reduce = false, lastSig = null;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  window.dkRender = function(d){
    layer.clearLayers(); markers = {}; reduce = !!d.reduceMotion;
    var bounds = [];
    if(d.circle){ L.circle([d.circle.lat, d.circle.lon], {radius:d.circle.radius, color:'#8B1E2D', weight:1,
      opacity:0.5, fillOpacity:0.03, dashArray:'4 6', interactive:false}).addTo(layer); }
    if(d.route && d.route.length > 1){
      L.polyline(d.route, {color:'#ffffff', weight:9, opacity:0.95, interactive:false}).addTo(layer);
      L.polyline(d.route, {color:d.routeColor || '#1D4ED8', weight:5, interactive:false}).addTo(layer);
      d.route.forEach(function(p){ bounds.push(p); });
    }
    (d.points || []).forEach(function(p){
      var size = p.kind === 'me' ? 18 : (p.kind === 'dest' ? 22 : 28);
      var cls = p.kind === 'me' ? 'me' : (p.kind === 'dest' ? 'dest' : 'pin' + (p.id === d.selected ? ' sel' : ''));
      var style = p.kind === 'event' ? ' style="background:' + esc(p.color) + '"' : '';
      var html = '<div class="' + cls + '"' + style + '>' + (p.kind === 'me' ? '' : esc(p.label)) + '</div>';
      var icon = L.divIcon({className:'', html:html, iconSize:[size,size], iconAnchor:[size/2,size/2]});
      var m = L.marker([p.lat, p.lon], {icon:icon, keyboard:false,
        zIndexOffset: p.kind === 'event' ? (p.id === d.selected ? 2000 : 1000) : 0}).addTo(layer);
      if(p.title){ m.bindTooltip(esc(p.title), {direction:'top', offset:[0, -size/2]}); }
      if(p.kind === 'event' && p.id){ m.on('click', function(){ send({type:'select', id:p.id}); }); }
      markers[p.id] = m; bounds.push([p.lat, p.lon]);
    });
    var sig = (d.points || []).map(function(p){ return p.id; }).join('|') + '#' + (d.route ? d.route.length : 0);
    if(sig !== lastSig){
      if(bounds.length > 1){ map.fitBounds(bounds, {padding:[36,36], maxZoom:15, animate:false}); }
      else if(bounds.length === 1){ map.setView(bounds[0], 14, {animate:false}); }
      else if(d.center){ map.setView([d.center.lat, d.center.lon], 12, {animate:false}); }
      lastSig = sig;
    }
  };
  window.dkFocus = function(id){
    var m = markers[id]; if(!m){ return; }
    var z = Math.max(map.getZoom(), 14);
    if(reduce){ map.setView(m.getLatLng(), z, {animate:false}); } else { map.flyTo(m.getLatLng(), z, {duration:0.45}); }
  };
  send({type:'ready'});
})();
</script></body></html>`;

// Disisipkan dengan fungsi pengganti agar karakter "$" di dalam Leaflet tidak ditafsirkan.
const safe = (code) => code.replace(/<\/(script|style)/gi, '<\\/$1');
const HTML = TEMPLATE
  .replace('__LEAFLET_CSS__', () => safe(LEAFLET_CSS))
  .replace('__LEAFLET_JS__', () => safe(LEAFLET_JS));

export default function LeafletMap({ data, selectedId, onSelect, height = 280, accessibilityLabel = 'Peta' }) {
  const ref = useRef(null);
  const readyRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [noTiles, setNoTiles] = useState(false);
  const reduce = useReducedMotion();
  const payload = useMemo(
    () => JSON.stringify({ ...(data || {}), selected: selectedId || null, reduceMotion: reduce }),
    [data, selectedId, reduce],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      if (!readyRef.current) setFailed(true);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (ready && ref.current && data) ref.current.injectJavaScript(`window.dkRender(${payload}); true;`);
  }, [ready, payload, data]);

  useEffect(() => {
    if (ready && ref.current && selectedId) ref.current.injectJavaScript(`window.dkFocus(${JSON.stringify(selectedId)}); true;`);
  }, [ready, selectedId]);

  const onMessage = (event) => {
    let msg = null;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch (e) {
      return;
    }
    if (msg.type === 'ready') {
      readyRef.current = true;
      setReady(true);
    } else if (msg.type === 'select' && onSelect) onSelect(msg.id);
    else if (msg.type === 'error' && msg.reason === 'tiles') setNoTiles(true);
    else if (msg.type === 'error') setFailed(true);
  };

  if (Platform.OS === 'web' || failed) {
    return (
      <View style={[s.box, s.fallback, { height: Math.min(height, 140) }]} accessibilityRole="text">
        <Ionicons name="map-outline" size={28} color={colors.muted} />
        <Text style={s.fallbackTitle}>Peta tidak dapat dimuat</Text>
        <Text style={s.fallbackText}>Periksa koneksi internet. Daftar di bawah tetap bisa dipakai.</Text>
      </View>
    );
  }

  return (
    <View style={[s.box, { height }]} accessible accessibilityLabel={accessibilityLabel}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: 'https://donorkita.stei.site' }}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={(req) => {
          // Tautan atribusi dibuka di browser, peta tetap di tempat.
          if (/^https?:\/\/(www\.)?openstreetmap\.org/.test(req.url)) {
            Linking.openURL(req.url).catch(() => {});
            return false;
          }
          return true;
        }}
        onError={() => setFailed(true)}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        applicationNameForUserAgent="DonorKita/1.0 (+https://donorkita.stei.site)"
        cacheEnabled
        overScrollMode="never"
        style={s.web}
      />
      {ready && noTiles ? (
        <View style={s.notice} pointerEvents="none">
          <Ionicons name="cloud-offline" size={14} color={colors.warn} />
          <Text style={s.noticeText}>Gambar peta tidak termuat. Posisi penanda tetap akurat.</Text>
        </View>
      ) : null}
      {!ready ? (
        <View style={s.loading} pointerEvents="none">
          <ActivityIndicator color={colors.primary} />
          <Text style={s.fallbackText}>Memuat peta…</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#EEF0F3', borderWidth: 1, borderColor: colors.border },
  web: { flex: 1, backgroundColor: 'transparent' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#EEF0F3' },
  notice: { position: 'absolute', top: 8, left: 52, right: 8, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  noticeText: { flex: 1, fontSize: 12, color: colors.text },
  fallback: { alignItems: 'center', justifyContent: 'center', padding: 16, gap: 4 },
  fallbackTitle: { fontWeight: '700', color: colors.text },
  fallbackText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
