import { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, Check, Info } from 'lucide-react';
import ImageAliment from '../../components/ImageAliment.jsx';
import { distanceMetres, positionDisponible, suivrePosition } from '../../utils/position.js';

const RACCOURCIS = [2000, 700, 550, 300, 20];
const METRES_PAR_DEGRE = 111195; // la même valeur que la formule du serveur
const SEUIL_DEPLACEMENT = 30; // mètres : en mode réel, on renvoie la position après ce déplacement
const DELAI_ENVOI = 30000; // ou après 30 secondes

// L'état du rappel, en un mot
const ETATS = {
  envoye: { texte: 'Rappel envoyé', classes: 'bg-emerald-50 text-emerald-800', icone: BellRing },
  signale: { texte: 'Déjà signalé', classes: 'bg-sky-50 text-sky-800', icone: Check },
  vide: { texte: 'Rien à acheter', classes: 'bg-amber-50 text-amber-800', icone: Info },
  attente: {
    texte: 'Hors du rayon · pas encore réarmé',
    classes: 'bg-slate-100 text-slate-700',
    icone: Info,
  },
  loin: { texte: 'Hors du rayon', classes: 'bg-slate-100 text-slate-700', icone: Info },
};

function Resultat({ resultat, erreur, envoi, rayons }) {
  if (erreur) return <p className="text-sm text-red-600">{erreur}</p>;
  if (!resultat) return null;
  const { magasin, proche, rappel, articles, notificationCreee } = resultat;
  if (!magasin) return <p className="text-sm text-slate-500">Aucun magasin enregistré.</p>;

  let cle = 'loin';
  if (rappel && notificationCreee) cle = 'envoye';
  else if (rappel) cle = 'signale';
  else if (proche) cle = 'vide';
  else if (magasin.distanceMetres <= (rayons?.rearmement ?? 600)) cle = 'attente';
  const etat = ETATS[cle];
  const Icone = etat.icone;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-slate-600">
          Plus proche : <span className="font-semibold text-slate-800">{magasin.nom}</span>
        </p>
        <p className="shrink-0 text-2xl font-bold text-slate-800">
          {magasin.distanceMetres} m
          {envoi && <span className="ml-1 text-xs font-normal text-slate-400">...</span>}
        </p>
      </div>
      <p className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${etat.classes}`}>
        <Icone size={16} />
        {etat.texte}
      </p>
      {articles.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {articles.map((article) => (
            <li
              key={article.id}
              className="flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-1 pr-3 text-sm text-slate-700"
            >
              <ImageAliment chemin={article.image} className="h-6 w-6" />
              {article.nom}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SimulateurGps({
  magasins,
  rayons,
  etat,
  mode,
  onMode,
  magasinSimule,
  onChoixMagasin,
}) {
  const { resultat, erreur, envoi, afficher, evaluer, oublier } = etat;
  const [distance, setDistance] = useState(2000);
  const [precision, setPrecision] = useState(null);
  const [erreurReelle, setErreurReelle] = useState('');
  const minuteur = useRef(null);
  const disponibilite = useMemo(() => positionDisponible(), []);

  // ---- Simulation : la position est placée au nord du magasin, à la distance du curseur.
  // Le point bouge tout de suite sur la carte ; le serveur calcule 0,35 s après le dernier mouvement.
  const deplacer = (metres, magasin = magasinSimule) => {
    setDistance(metres);
    if (!magasin) return;
    const point = {
      latitude: magasin.latitude + metres / METRES_PAR_DEGRE,
      longitude: magasin.longitude,
    };
    afficher(point);
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => evaluer(point), 350);
  };

  useEffect(() => () => clearTimeout(minuteur.current), []);

  const changerMode = (nouveau) => {
    if (nouveau === mode) return;
    clearTimeout(minuteur.current);
    oublier();
    setErreurReelle('');
    setPrecision(null);
    onMode(nouveau);
  };

  const choisirMagasin = (identifiant) => {
    const magasin = magasins.find((m) => m.id === Number(identifiant));
    if (!magasin) return;
    onChoixMagasin(magasin.id);
    deplacer(distance, magasin);
  };

  // ---- Position réelle : suivie tant que ce mode est actif
  useEffect(() => {
    if (mode !== 'reelle' || !disponibilite.ok) return undefined;
    let derniere = null;
    let heure = 0;
    return suivrePosition(
      (point) => {
        setPrecision(point.precision);
        const maintenant = Date.now();
        const aBouge = !derniere || distanceMetres(derniere, point) >= SEUIL_DEPLACEMENT;
        if (aBouge || maintenant - heure >= DELAI_ENVOI) {
          derniere = point;
          heure = maintenant;
          evaluer(point);
        } else {
          afficher(point);
        }
      },
      (message) => setErreurReelle(message),
    );
  }, [mode, disponibilite, evaluer, afficher]);

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-800">Rappel de courses</h2>
        <div className="flex rounded-lg bg-slate-100 p-1 text-sm">
          {[
            ['simulee', 'Simulée'],
            ['reelle', 'Réelle'],
          ].map(([cle, libelle]) => (
            <button
              key={cle}
              onClick={() => changerMode(cle)}
              className={`rounded-md px-3 py-1 font-medium ${
                mode === cle ? 'bg-white text-slate-800 shadow' : 'text-slate-500'
              }`}
            >
              {libelle}
            </button>
          ))}
        </div>
      </div>

      {mode === 'simulee' &&
        (magasins.length === 0 ? (
          <p className="text-sm text-slate-500">Ajoute d'abord un magasin.</p>
        ) : (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-600">Magasin</span>
              <select
                value={magasinSimule?.id ?? ''}
                onChange={(evenement) => choisirMagasin(evenement.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                {magasins.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <p className="mb-1 flex items-baseline justify-between text-sm font-medium text-slate-600">
                <span>Distance</span>
                <span className="text-lg font-bold text-slate-800">{distance} m</span>
              </p>
              <input
                type="range"
                min="0"
                max="2000"
                step="10"
                value={distance}
                onChange={(evenement) => deplacer(Number(evenement.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>0 m</span>
                <span>{rayons?.rappel ?? 500} m</span>
                <span>2000 m</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {RACCOURCIS.map((metres) => (
                  <button
                    key={metres}
                    onClick={() => deplacer(metres)}
                    className={`rounded-full px-3 py-1 text-sm ${
                      distance === metres
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {metres} m
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}

      {mode === 'reelle' &&
        (disponibilite.ok ? (
          <p className="flex justify-between text-sm text-slate-600">
            <span>Position en direct</span>
            <span className="text-slate-400">
              {precision !== null ? `± ${Math.round(precision)} m` : 'signal...'}
            </span>
          </p>
        ) : (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {disponibilite.raison}
          </p>
        ))}
      {erreurReelle && <p className="text-sm text-red-600">{erreurReelle}</p>}

      <Resultat resultat={resultat} erreur={erreur} envoi={envoi} rayons={rayons} />
    </div>
  );
}