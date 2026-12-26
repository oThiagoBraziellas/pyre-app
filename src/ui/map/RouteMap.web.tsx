import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { GeoJSONSource, Map as GlMap } from 'maplibre-gl';
import { Muted } from '../components';
import { colors } from '../theme';
import { bounds, lines, MAP_STYLE, PITCH, type RouteMapProps } from './route';

export function RouteMap({ points, follow, padding = { top: 40, bottom: 40 } }: RouteMapProps) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const map = useRef<GlMap | null>(null);
  const [state, setState] = useState<'abrindo' | 'pronto' | 'falhou'>('abrindo');

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        await import('maplibre-gl/dist/maplibre-gl.css');
        const gl = (await import('maplibre-gl')).default;
        if (gone || !box.current) return;
        const m = new gl.Map({ container: box.current as unknown as HTMLElement, style: MAP_STYLE, center: [-46.63, -23.55], zoom: 13, pitch: PITCH, attributionControl: false });
        m.addControl(new gl.AttributionControl({ compact: true }), 'top-right');
        map.current = m;
        m.on('load', () => {
          // Créditos começam recolhidos no botão "i".
          m.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
          m.addSource('rota', { type: 'geojson', data: lines([]) });
          m.addLayer({ id: 'rota-brilho', type: 'line', source: 'rota', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colors.run, 'line-width': 18, 'line-blur': 14, 'line-opacity': 0.45 } });
          m.addLayer({ id: 'rota', type: 'line', source: 'rota', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colors.run, 'line-width': 5 } });
          m.addSource('agora', { type: 'geojson', data: lines([]) });
          m.addLayer({ id: 'agora', type: 'circle', source: 'agora', paint: { 'circle-radius': 8, 'circle-color': colors.run, 'circle-stroke-color': colors.bg, 'circle-stroke-width': 3 } });
          if (!gone) setState('pronto');
        });
      } catch { if (!gone) setState('falhou'); }
    })();
    return () => { gone = true; map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    const last = points[points.length - 1];
    if (state !== 'pronto' || !m || !last) return;
    (m.getSource('rota') as GeoJSONSource).setData(lines(points));
    (m.getSource('agora') as GeoJSONSource).setData({ type: 'Point', coordinates: [last.lon, last.lat] });
    const pad = { top: padding.top, bottom: padding.bottom, left: 40, right: 40 };
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (follow) m.easeTo({ center: [last.lon, last.lat], zoom: 16, pitch: PITCH, padding: pad, animate });
    else m.fitBounds(bounds(points), { padding: pad, animate: false, maxZoom: 17 });
  }, [state, points, follow, padding.top, padding.bottom]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} accessibilityLabel="Mapa do trajeto">
      {/* O CSS do MapLibre força position: relative, por isso tamanho explícito. */}
      <View ref={box} style={{ width: '100%', height: '100%' }} />
      {state === 'falhou' ? <Muted center style={{ marginTop: padding.top + 40 }}>Mapa indisponível. O trajeto continua sendo gravado.</Muted> : null}
    </View>
  );
}
