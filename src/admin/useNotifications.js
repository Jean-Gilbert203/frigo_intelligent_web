import { useCallback, useEffect, useRef, useState } from 'react';
import client, { messageErreur } from '../api/client.js';
import { cibleNotification } from './cibleNotification.js';

// Les alertes sérieuses restent plus longtemps à l'écran et font vibrer le téléphone
const CRITIQUES = new Set(['PORTE_OUVERTE', 'RUPTURE_STOCK', 'PEREMPTION']);
const DUREE_NORMALE = 5000; // millisecondes
const DUREE_CRITIQUE = 7000;

// Les notifications de l'admin : lecture, réception en direct, marquage « lu », bandeaux à l'écran
export default function useNotifications() {
  const [liste, setListe] = useState([]);
  const [erreur, setErreur] = useState('');
  const [bandeaux, setBandeaux] = useState([]); // affichés en haut de l'écran, du plus récent au plus ancien
  const connus = useRef(new Set()); // identifiants des notifications déjà vues
  const premiereLecture = useRef(true);

  // Ajoute des bandeaux en tête de pile
  const empiler = useCallback((elements) => {
    if (elements.length === 0) return;
    const maintenant = Date.now();
    const nouveaux = elements.map((n) => ({
      cle: n.cle ?? `n${n.id}`,
      id: n.id ?? null,
      cible: n.cible ?? cibleNotification(n),
      titre: n.titre,
      message: n.message,
      type: n.type,
      expireA: maintenant + (CRITIQUES.has(n.type) ? DUREE_CRITIQUE : DUREE_NORMALE),
    }));
    setBandeaux((courants) => [...nouveaux, ...courants].slice(0, 20));
    if (elements.some((n) => CRITIQUES.has(n.type))) {
      try {
        navigator.vibrate?.(150);
      } catch {
        // la vibration n'est pas toujours autorisée : sans conséquence
      }
    }
  }, []);

  const recharger = useCallback(() => {
    client
      .get('/api/notifications', { params: { limite: 50 } })
      .then(({ data }) => {
        setListe(data);
        setErreur('');

        const inconnues = data.filter((n) => !connus.current.has(n.id));
        data.forEach((n) => connus.current.add(n.id));

        if (premiereLecture.current) {
          // À l'ouverture de l'application : un seul bandeau de résumé, jamais l'ancien historique
          premiereLecture.current = false;
          const total = data.filter((n) => !n.lu).length;
          if (total > 0) {
            empiler([
              {
                cle: 'resume',
                type: 'RESUME',
                cible: '/admin/notifications',
                titre: `${total} notification${total > 1 ? 's' : ''} non lue${total > 1 ? 's' : ''}`,
                message: 'Touche pour les voir.',
              },
            ]);
          }
        } else {
          // Après une coupure : ce qui est arrivé pendant l'absence
          empiler(inconnues.filter((n) => !n.lu));
        }
      })
      .catch((e) => setErreur(messageErreur(e)));
  }, [empiler]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  // Reçue en direct : ajoutée en tête de la liste et affichée en bandeau, sans doublon
  const recevoir = useCallback(
    (notification) => {
      if (connus.current.has(notification.id)) return;
      connus.current.add(notification.id);
      setListe((courante) =>
        courante.some((n) => n.id === notification.id) ? courante : [notification, ...courante],
      );
      empiler([notification]);
    },
    [empiler],
  );

  // Les bandeaux disparaissent d'eux-mêmes une fois leur durée écoulée
  useEffect(() => {
    if (bandeaux.length === 0) return undefined;
    const horloge = setInterval(() => {
      const maintenant = Date.now();
      setBandeaux((courants) => {
        const restants = courants.filter((b) => b.expireA > maintenant);
        return restants.length === courants.length ? courants : restants;
      });
    }, 1000);
    return () => clearInterval(horloge);
  }, [bandeaux.length]);

  const fermerBandeau = useCallback(
    (cle) => setBandeaux((courants) => courants.filter((b) => b.cle !== cle)),
    [],
  );
  const viderBandeaux = useCallback(() => setBandeaux([]), []);

  const marquerLue = useCallback(
    (id) => {
      setListe((courante) => courante.map((n) => (n.id === id ? { ...n, lu: true } : n)));
      client.patch(`/api/notifications/${id}/lue`).catch(() => recharger());
    },
    [recharger],
  );

  const toutLire = useCallback(() => {
    setListe((courante) => courante.map((n) => ({ ...n, lu: true })));
    client.patch('/api/notifications/lire-tout').catch(() => recharger());
  }, [recharger]);

  const nonLues = liste.filter((n) => !n.lu).length;

  return {
    liste,
    nonLues,
    erreur,
    bandeaux,
    recevoir,
    recharger,
    marquerLue,
    toutLire,
    fermerBandeau,
    viderBandeaux,
  };
}