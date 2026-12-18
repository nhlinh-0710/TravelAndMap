import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  badge?: string;
  priceText?: string;
  kind?: 'destination' | 'tour' | 'food' | 'search';
}

interface InteractiveMapProps {
  markers: MapMarkerItem[];
  focusCoords?: { lat: number; lng: number; zoom?: number } | null;
  onSelectMarker?: (id: string) => void;
  className?: string;
}

const KIND_COLORS: Record<string, string> = {
  destination: '#0d9488', // teal-600
  tour: '#4f46e5',        // indigo-600
  food: '#ea580c',        // orange-600
  search: '#e11d48',      // rose-600
};

function createPinIcon(kind: string = 'destination') {
  const color = KIND_COLORS[kind] || KIND_COLORS.destination;
  return L.divIcon({
    className: 'custom-leaflet-pin',
    html: `
      <div style="
        width: 30px;
        height: 30px;
        border-radius: 9999px 9999px 9999px 2px;
        background: ${color};
        border: 3px solid #ffffff;
        box-shadow: 0 6px 14px rgba(15, 23, 42, 0.28);
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="width: 8px; height: 8px; border-radius: 9999px; background: #ffffff;"></div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

export function InteractiveMap({
  markers,
  focusCoords,
  onSelectMarker,
  className = 'h-[520px] w-full rounded-2xl',
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [16.0544, 108.2022], // Đà Nẵng center
      zoom: 6,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    markers.forEach((m) => {
      const marker = L.marker([m.lat, m.lng], {
        icon: createPinIcon(m.kind),
      });

      const popupHtml = `
        <div style="min-width: 190px;">
          ${
            m.badge
              ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#f0fdfa;color:#0f766e;font-size:11px;font-weight:600;margin-bottom:4px;">${m.badge}</span>`
              : ''
          }
          <div style="font-weight:700;font-size:13.5px;color:#0f172a;line-height:1.3;">${m.title}</div>
          ${m.subtitle ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${m.subtitle}</div>` : ''}
          ${
            m.priceText
              ? `<div style="font-size:12.5px;font-weight:700;color:#0d9488;margin-top:6px;">${m.priceText}</div>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectMarker?.(m.id);
      });
      marker.addTo(group);
    });
  }, [markers, onSelectMarker]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.flyTo([focusCoords.lat, focusCoords.lng], focusCoords.zoom ?? 14, {
      duration: 0.9,
    });
  }, [focusCoords]);

  return <div ref={containerRef} className={className} />;
}
