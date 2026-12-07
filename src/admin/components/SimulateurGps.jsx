import { useEffect, useRef, useState } from 'react';
import ResultatGps from './ResultatGps.jsx';

const RACCOURCIS = [2000, 700, 550, 300, 20];
const METRES_PAR_DEGRE = 111195; // la même valeur que la formule du serveur

export default function SimulateurGps({
  magasins,
  rayons,
  etat,
  magasinSimule,
  onChoixMagasin,
  onDebut,
}) {
  const { resultat, erreur, envoi, afficher, evaluer } = etat;
  const [distance, setDistance] = useState(2000);
  const minuteur = useRef(null);

  // La position est placée au nord du magasin, à la distance du curseur.
  // Le point bouge tout de suite sur la carte ; le serveur calcule 0,35 s après le dernier mouvement.
  const deplacer = (metres, magasin = magasinSimule) => {
    if (!magasin) return;
    onDebut();
    setDistance(metres);
    const point = {
      latitude: magasin.latitude + metres / METRES_PAR_DEGRE,
      longitude: magasin.longitude,
    };
    afficher(point);
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => evaluer(point), 350);
  };

  useEffect(() => () => clearTimeout(minuteur.current), []);

  const choisirMagasin = (identifiant) => {
    const magasin = magasins.find((m) => m.id === Number(identifiant));
    if (!magasin) return;
    onChoixMagasin(magasin.id);
    deplacer(distance, magasin);
  };

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-slate-800">Position simulée</h2>

      {magasins.length === 0 ? (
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
      )}

      <ResultatGps resultat={resultat} erreur={erreur} envoi={envoi} rayons={rayons} />
    </div>
  );
}