import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { colors } from '../theme';
import { bounds, lines, MAP_STYLE, PITCH, type RouteMapProps } from './route';

export function RouteMap({ points, follow, padding = { top: 40, bottom: 40 } }: RouteMapProps) {
  const last = points[points.length - 1];
  const pad = { top: padding.top, bottom: padding.bottom, left: 40, right: 40 };
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
      <Map style={{ flex: 1 }} mapStyle={MAP_STYLE} logo={false} compass={false} attributionPosition={{ top: padding.top, right: 8 }}>
        {!last ? null : follow
          ? <Camera center={[last.lon, last.lat]} zoom={16} pitch={PITCH} padding={pad} duration={600} easing="ease" />
          : <Camera bounds={bounds(points)} padding={pad} duration={0} />}
        <GeoJSONSource id="rota" data={lines(points)}>
          <Layer id="rota-brilho" type="line" style={{ lineColor: colors.run, lineWidth: 18, lineBlur: 14, lineOpacity: 0.45, lineCap: 'round', lineJoin: 'round' }} />
          <Layer id="rota-linha" type="line" style={{ lineColor: colors.run, lineWidth: 5, lineCap: 'round', lineJoin: 'round' }} />
        </GeoJSONSource>
        {last ? (
          <GeoJSONSource id="agora" data={{ type: 'Point', coordinates: [last.lon, last.lat] }}>
            <Layer id="agora-ponto" type="circle" style={{ circleRadius: 8, circleColor: colors.run, circleStrokeColor: colors.bg, circleStrokeWidth: 3 }} />
          </GeoJSONSource>
        ) : null}
      </Map>
    </View>
  );
}
