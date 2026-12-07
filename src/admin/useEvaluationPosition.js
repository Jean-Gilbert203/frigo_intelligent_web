import { useCallback, useRef, useState } from 'react';
import { envoyerPosition } from '../api/magasins.js';
import { messageErreur } from '../api/client.js';

export default function useEvaluationPosition() {
  const [position, setPosition] = useState(null);
  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const numero = useRef(0);
  const derniere = useRef(null);

    const envoyer = useCallback(async (point, reinitialiser = false) => {
    numero.current += 1;
    const mien = numero.current;
    setEnvoi(true);
    try {
      const reponse = await envoyerPosition(point.latitude, point.longitude, reinitialiser);
      if (mien === numero.current) {
        setResultat(reponse);
        setErreur('');
      }
    } catch (e) {
      if (mien === numero.current) setErreur(messageErreur(e));
    } finally {
      if (mien === numero.current) setEnvoi(false);
    }
  }, []);

  // La carte montre la position, sans l'envoyer au serveur
  const afficher = useCallback((point) => {
    derniere.current = point;
    setPosition(point);
  }, []);

    // La carte montre la position ET le serveur la calcule
  const evaluer = useCallback(
    (point, reinitialiser = false) => {
      derniere.current = point;
      setPosition(point);
      return envoyer(point, reinitialiser);
    },
    [envoyer],
  );

  // Même position, après un changement (un magasin ajouté ou supprimé)
  const reevaluer = useCallback(() => {
    if (derniere.current) envoyer(derniere.current);
  }, [envoyer]);

  const oublier = useCallback(() => {
    derniere.current = null;
    numero.current += 1;
    setPosition(null);
    setResultat(null);
    setErreur('');
    setEnvoi(false);
  }, []);

  return { position, resultat, erreur, envoi, afficher, evaluer, reevaluer, oublier };
}