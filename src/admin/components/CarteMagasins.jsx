import { useEffect, useState } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  ScaleControl,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Un repère dessiné en SVG : aucune image à charger
const repere = (couleur) =>
  L.divIcon({
    className: '',
    html: `<svg width="30" height="38" viewBox="0 0 30 38" xmlns="http://www.w3.org/2000/svg"><path d="M15 1C7.3 1 1 7.3 1 15c0 10.5 14 22 14 22s14-11.5 14-22C29 7.3 22.7 1 15 1z" fill="${couleur}" stroke="#ffffff" stroke-width="2"/><circle cx="15" cy="15" r="5.5" fill="#ffffff"/></svg>`,
    iconSize: [30, 38],
    iconAnchor: [15, 37],
    popupAnchor: [0, -34],
  });

const ICONE_MAGASIN = repere('#0284c7'); // bleu
const ICONE_CIBLE = repere('#059669'); // vert : le magasin visé par le rappel

// Le point en cours de placement : un rond orange (on peut le déplacer)
const iconeEnAttente = L.divIcon({
  className: '',
  html: '<div style="width:26px;height:26px;border-radius:50%;background:#f97316;border:3px solid #fff;box-shadow:0 0 5px rgba(0,0,0,.55)"></div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

// La position de l'administrateur : un point bleu
const iconePosition = L.divIcon({
  className: '',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25)"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// Fianarantsoa, quand aucun magasin n'est enregistré
const CENTRE_PAR_DEFAUT = [-21.4536, 47.0858];

// Un appui sur la carte donne les coordonnées du point touché
function Clics({ onClic }) {
  useMapEvents({
    click: (evenement) =>
      onClic({ latitude: evenement.latlng.lat, longitude: evenement.latlng.lng }),
  });
  return null;
}

// Recentre la carte quand « centre » change
function Recentrage({ centre }) {
  const carte = useMap();
  useEffect(() => {
    if (centre) carte.setView([centre.latitude, centre.longitude], 16);
  }, [centre, carte]);
  return null;
}

// Garde la position visible : si elle sort de l'écran, la vue s'ajuste pour la montrer avec le magasin
function SuiviPosition({ position, cible }) {
  const carte = useMap();
  useEffect(() => {
    if (!position) return;
    const point = L.latLng(position.latitude, position.longitude);
    if (carte.getBounds().contains(point)) return;
    const points = [point];
    if (cible) points.push(L.latLng(cible.latitude, cible.longitude));
    carte.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
  }, [position, cible, carte]);
  return null;
}

export default function CarteMagasins({
  magasins,
  pointEnAttente,
  centre,
  onClic,
  positionAdmin = null,
  cible = null,
  rayons = null,
  onMaPosition = null,
}) {
  const [fondIndisponible, setFondIndisponible] = useState(false);

  // Vue de départ : tous les magasins ; sinon Fianarantsoa
  const vueDepart =
    magasins.length > 0
      ? {
          bounds: L.latLngBounds(magasins.map((m) => [m.latitude, m.longitude])),
          boundsOptions: { padding: [30, 30], maxZoom: 15 },
        }
      : { center: CENTRE_PAR_DEFAUT, zoom: 13 };

  return (
    <div className="relative">
      <MapContainer {...vueDepart} className="relative z-0 h-72 w-full overflow-hidden rounded-xl">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
          referrerPolicy="origin"
          eventHandlers={{
            tileerror: () => setFondIndisponible(true),
            tileload: () => setFondIndisponible(false),
          }}
        />

        <ScaleControl position="bottomleft" imperial={false} />

        {/* Les cercles : rappel (plein) et réarmement (pointillés) autour du magasin visé */}
        {cible && rayons && (
          <>
            <Circle
              center={[cible.latitude, cible.longitude]}
              radius={rayons.rappel}
              pathOptions={{
                color: '#059669',
                fillColor: '#10b981',
                fillOpacity: 0.12,
                weight: 2,
                interactive: false,
              }}
            />
            <Circle
              center={[cible.latitude, cible.longitude]}
              radius={rayons.rearmement}
              pathOptions={{
                color: '#64748b',
                weight: 1,
                dashArray: '6 6',
                fill: false,
                interactive: false,
              }}
            />
          </>
        )}

        {/* La précision du GPS : un cercle clair autour de la position réelle */}
        {positionAdmin?.precision > 0 && (
          <Circle
            center={[positionAdmin.latitude, positionAdmin.longitude]}
            radius={positionAdmin.precision}
            pathOptions={{
              color: '#2563eb',
              weight: 1,
              fillColor: '#3b82f6',
              fillOpacity: 0.1,
              interactive: false,
            }}
          />
        )}

        {magasins.map((magasin) => (
          <Marker
            key={magasin.id}
            position={[magasin.latitude, magasin.longitude]}
            icon={cible && cible.id === magasin.id ? ICONE_CIBLE : ICONE_MAGASIN}
          >
            <Popup>{magasin.nom}</Popup>
          </Marker>
        ))}

        {/* Le point orange se déplace du doigt : les coordonnées suivent quand on le lâche */}
        {pointEnAttente && (
          <Marker
            position={[pointEnAttente.latitude, pointEnAttente.longitude]}
            icon={iconeEnAttente}
            draggable
            eventHandlers={{
              dragend: (evenement) => {
                const point = evenement.target.getLatLng();
                onClic({ latitude: point.lat, longitude: point.lng });
              },
            }}
          />
        )}

        {positionAdmin && (
          <Marker
            position={[positionAdmin.latitude, positionAdmin.longitude]}
            icon={iconePosition}
            interactive={false}
            keyboard={false}
          />
        )}

        <Clics onClic={onClic} />
        <Recentrage centre={centre} />
        <SuiviPosition position={positionAdmin} cible={cible} />
      </MapContainer>

      {positionAdmin && onMaPosition && (
        <button
          onClick={onMaPosition}
          className="absolute right-2 top-2 z-[1000] flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-md hover:bg-slate-50"
        >
          <LocateFixed size={16} className="text-blue-600" />
          Ma position
        </button>
      )}

      {fondIndisponible && (
        <p className="absolute inset-x-2 bottom-8 z-[1000] rounded-lg bg-white/95 p-2 text-center text-xs text-slate-700 shadow">
          Fond de carte indisponible (pas d'internet ?). Tu peux saisir les coordonnées à la main.
        </p>
      )}
    </div>
  );
}