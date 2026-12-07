import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { distanceMetres, positionDisponible, suivrePosition } from '../utils/position.js';
import useEvaluationPosition from './useEvaluationPosition.js';

const CLE = 'frigo.suiviGps'; // « actif » ou « pause » ; absent tant que l'admin n'a pas choisi
const SEUIL_DEPLACEMENT = 30; // mètres
const DELAI_ENVOI = 30000; // millisecondes

function lireChoix() {
  try {
    return localStorage.getItem(CLE);
  } catch {
    return null;
  }
}

function ecrireChoix(valeur) {
  try {
    localStorage.setItem(CLE, valeur);
  } catch {
    // stockage indisponible : le choix ne sera pas retenu
  }
}

// Le suivi automatique de la position de l'admin. Tant que l'application est ouverte et le suivi
// actif, la position est envoyée au serveur, qui décide du rappel de courses.
export default function useSuiviGps() {
  const etat = useEvaluationPosition();
  const { afficher, evaluer, oublier } = etat;
  const [choix, setChoix] = useState(lireChoix);
  const [pauseTemporaire, setPauseTemporaire] = useState(false);
  const [precision, setPrecision] = useState(null);
  const [erreurGps, setErreurGps] = useState('');
  const disponibilite = useMemo(() => positionDisponible(), []);
  // Vrai juste après une activation voulue par l'admin : la première position renvoie le rappel
  const reinitialiser = useRef(false);

  const enMarche = choix === 'actif' && !pauseTemporaire && disponibilite.ok;

  useEffect(() => {
    if (!enMarche) return undefined;
    let derniere = null;
    let heure = 0;
    return suivrePosition(
      (point) => {
        setPrecision(point.precision);
        setErreurGps('');
        const maintenant = Date.now();
        const aBouge = !derniere || distanceMetres(derniere, point) >= SEUIL_DEPLACEMENT;
        if (aBouge || maintenant - heure >= DELAI_ENVOI) {
          derniere = point;
          heure = maintenant;
          evaluer(point, reinitialiser.current);
          reinitialiser.current = false;
        } else {
          afficher(point);
        }
      },
      (message) => setErreurGps(message),
    );
  }, [enMarche, afficher, evaluer]);

  // L'admin active le suivi (la demande d'autorisation du téléphone se déclenche alors)
  const activer = useCallback(() => {
    reinitialiser.current = true;
    ecrireChoix('actif');
    setChoix('actif');
    setErreurGps('');
  }, []);

  // L'admin met le suivi en pause
  const mettreEnPause = useCallback(() => {
    ecrireChoix('pause');
    setChoix('pause');
    setPrecision(null);
    setErreurGps('');
    oublier();
  }, [oublier]);

  // La page « Démonstration » met le suivi réel en pause pendant une simulation
  const pauseDemo = useCallback(
    (valeur) => {
      setPauseTemporaire(valeur);
      if (valeur) {
        setPrecision(null);
        oublier();
      }
    },
    [oublier],
  );

  return {
    position: etat.position,
    resultat: etat.resultat,
    erreur: etat.erreur,
    envoi: etat.envoi,
    reevaluer: etat.reevaluer,
    choix,
    actif: choix === 'actif',
    enMarche,
    pauseTemporaire,
    precision,
    erreurGps,
    disponible: disponibilite.ok,
    raison: disponibilite.raison,
    activer,
    mettreEnPause,
    pauseDemo,
  };
}