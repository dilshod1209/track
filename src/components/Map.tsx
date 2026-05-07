import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';

// Leaflet icon fix using CDN URLs
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapProps {
  points: { id: string; lat: number; lng: number; title: string; status: string }[];
  center?: [number, number];
}

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  
  useEffect(() => {
    map.setView(center, map.getZoom());
    // Crucial for Leaflet in dynamic layouts
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [center, map]);

  return null;
}

export default function Map({ points, center = [41.2995, 69.2401] }: MapProps) {
  return (
    <div className="w-full h-full relative z-[1]">
      <MapContainer 
        center={center} 
        zoom={12} 
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        <MapController center={center} />
        {points.map((point) => (
          <Marker key={point.id} position={[point.lat, point.lng]}>
            <Popup>
              <div className="font-sans p-1">
                <h3 className="font-bold text-slate-900">{point.title}</h3>
                <div className="flex items-center gap-1 mt-1">
                   <div className={`w-2 h-2 rounded-full ${
                     point.status === 'delivered' ? 'bg-green-500' :
                     point.status === 'in_transit' ? 'bg-yellow-500' :
                     'bg-blue-500'
                   }`} />
                   <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                     {point.status.replace('_', ' ')}
                   </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
