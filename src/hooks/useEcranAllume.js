import { useEffect } from 'react';

// Garde l'écran allumé tant que « actif » est vrai (page en HTTPS uniquement)
export default function useEcranAllume(actif) {
  useEffect(() => {
    if (!actif || !('wakeLock' in navigator)) return undefined;
    let verrou = null;
    let annule = false;

    const demander = async () => {
      try {
        const obtenu = await navigator.wakeLock.request('screen');
        if (annule) {
          obtenu.release();
        } else {
          verrou = obtenu;
        }
      } catch {
        // Refusé (batterie faible, page masquée...) : on réessaie au retour sur la page
      }
    };
    // Le verrou est relâché quand la page est masquée : on le redemande au retour
    const auRetour = () => {
      if (document.visibilityState === 'visible') demander();
    };

    demander();
    document.addEventListener('visibilitychange', auRetour);
    return () => {
      annule = true;
      document.removeEventListener('visibilitychange', auRetour);
      verrou?.release();
    };
  }, [actif]);
}

export const ecranAllumeDisponible = () => 'wakeLock' in navigator && window.isSecureContext;