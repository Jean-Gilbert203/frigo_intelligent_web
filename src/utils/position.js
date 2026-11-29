const RAYON_TERRE = 6371000; // mètres : la même valeur que le serveur

// Distance en mètres entre deux points (formule de Haversine)
export function distanceMetres(a, b) {
  const rad = (degres) => (degres * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAYON_TERRE * Math.asin(Math.sqrt(h));
}

// Le navigateur ne donne la position qu'à une page sécurisée (HTTPS ou localhost)
export function positionDisponible() {
  if (!('geolocation' in navigator)) {
    return { ok: false, raison: 'Position indisponible sur cet appareil.' };
  }
  if (!window.isSecureContext) {
    return { ok: false, raison: 'Position réelle indisponible sur cette page (HTTP).' };
  }
  return { ok: true, raison: '' };
}

function messageGeolocalisation(erreur) {
  if (erreur.code === 1) return "Autorisation de localisation refusée : autorise-la dans les réglages.";
  if (erreur.code === 2) return 'Position indisponible (pas de signal ?).';
  if (erreur.code === 3) return 'La position met trop de temps à arriver.';
  return 'Position illisible.';
}

// Suit la position en continu. Retourne la fonction qui arrête le suivi.
export function suivrePosition(surPosition, surErreur) {
  const identifiant = navigator.geolocation.watchPosition(
    (p) =>
      surPosition({
        latitude: p.coords.latitude,
        longitude: p.coords.longitude,
        precision: p.coords.accuracy,
      }),
    (erreur) => surErreur(messageGeolocalisation(erreur)),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
  );
  return () => navigator.geolocation.clearWatch(identifiant);
}