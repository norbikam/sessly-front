import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { LEAFLET_CSS, LEAFLET_JS } from './map/leafletSource';

export type OsmMarker = {
  id: string;
  latitude: number;
  longitude: number;
  title?: string;
  selected?: boolean;
};

type Props = {
  center: { latitude: number; longitude: number };
  zoom?: number;
  markers: OsmMarker[];
  userLocation?: { latitude: number; longitude: number } | null;
  onMarkerPress?: (id: string) => void;
  style?: object;
};

type MapFrame = {
  center: { latitude: number; longitude: number };
  zoom: number;
  markers: OsmMarker[];
  userLocation?: { latitude: number; longitude: number } | null;
};

function mapHtml() {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>${LEAFLET_CSS}</style>
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #eef2ff; }
    .sessly-pin {
      width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .sessly-pin i {
      width: 16px; height: 16px; border-radius: 999px; background: #8B5CF6; border: 2px solid #fff;
      box-shadow: 0 2px 6px rgba(0,0,0,.28); display: block;
    }
    .sessly-pin.selected i { background: #059669; transform: scale(1.15); }
    .leaflet-tooltip { font-weight: 700; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>${LEAFLET_JS}</script>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([52.2297, 21.0122], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    let userLayer = null;
    function textOnly(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function parentOrigin() {
      if (window.location && window.location.origin && window.location.origin !== 'null') {
        return window.location.origin;
      }
      return 'https://sessly.pl';
    }
    function post(id) {
      const msg = JSON.stringify({ type: 'marker', id: id });
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      }
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, parentOrigin());
      }
    }
    function render(data) {
      if (!data) return;
      map.setView([data.center.latitude, data.center.longitude], data.zoom || map.getZoom());
      layer.clearLayers();
      (data.markers || []).forEach(function (m) {
        const icon = L.divIcon({
          className: '',
          html: '<div class="sessly-pin' + (m.selected ? ' selected' : '') + '"><i></i></div>',
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });
        const marker = L.marker([m.latitude, m.longitude], { icon: icon }).addTo(layer);
        if (m.title) marker.bindTooltip(textOnly(m.title), { direction: 'top', offset: [0, -16] });
        marker.on('click', function () { post(m.id); });
      });
      if (userLayer) { map.removeLayer(userLayer); userLayer = null; }
      if (data.userLocation) {
        userLayer = L.circleMarker(
          [data.userLocation.latitude, data.userLocation.longitude],
          { radius: 8, color: '#2563EB', fillColor: '#3B82F6', fillOpacity: 0.9, weight: 2 }
        ).addTo(map);
      }
    }
    function onMessage(event) {
      var data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { return; }
      }
      if (data && data.type === 'sessly-map') render(data);
    }
    window.addEventListener('message', onMessage);
    document.addEventListener('message', onMessage);
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(JSON.stringify({ type: 'ready' }), parentOrigin());
    }
  </script>
</body>
</html>`;
}

export function OsmMapView({
  center,
  zoom = 12,
  markers,
  userLocation,
  onMarkerPress,
  style,
}: Props) {
  const webRef = useRef<{ postMessage: (message: string) => void } | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  useEffect(() => {
    // The Leaflet frame is client-only. Server HTML and the first client
    // render stay a plain view so hydration does not throw React #418.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrameReady(true);
  }, []);
  const html = useMemo(() => mapHtml(), []);
  const payload = useMemo<MapFrame>(() => ({
    center,
    zoom,
    markers,
    userLocation: userLocation || null,
  }), [center, zoom, markers, userLocation]);

  const publish = (frame: MapFrame) => {
    const message = JSON.stringify({ type: 'sessly-map', ...frame });
    if (Platform.OS === 'web') {
      const target = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '*';
      frameRef.current?.contentWindow?.postMessage(message, target);
      return;
    }
    webRef.current?.postMessage(message);
  };

  useEffect(() => {
    if (!ready) return;
    publish(payload);
  }, [ready, payload]);

  const handleRaw = useCallback((raw: string) => {
    try {
      const data = JSON.parse(raw);
      if (data?.type === 'ready') {
        setReady(true);
        return;
      }
      if (data?.type === 'marker' && data.id) onMarkerPress?.(String(data.id));
    } catch {
      // ignore
    }
  }, [onMarkerPress]);

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onWindowMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      const frameWindow = frameRef.current?.contentWindow;
      if (frameWindow && event.source !== frameWindow) return;
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      handleRaw(event.data);
    };
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [handleRaw]);

  if (Platform.OS === 'web' && !frameReady) {
    return <View style={[styles.wrap, style]} />;
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.wrap, style]}>
        <iframe
          title="Mapa"
          ref={(node) => { frameRef.current = node; }}
          srcDoc={html}
          onLoad={() => setReady(true)}
          style={{ border: 'none', width: '100%', height: '100%' }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]}>
      <WebView
        ref={webRef as never}
        originWhitelist={['https://*', 'about:blank']}
        source={{ html, baseUrl: 'https://sessly.pl' }}
        onMessage={(event: WebViewMessageEvent) => handleRaw(event.nativeEvent.data)}
        onLoadEnd={() => setReady(true)}
        style={styles.web}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#EEF2FF' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
