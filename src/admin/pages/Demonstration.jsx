import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { messageErreur } from '../../api/client.js';
import { avancerTemps } from '../../api/simulation.js';
import { lireMagasins, lireParametresGps } from '../../api/magasins.js';
import useMessageTemporaire from '../../hooks/useMessageTemporaire.js';
import CarteMagasins from '../components/CarteMagasins.jsx';
import SimulateurGps from '../components/SimulateurGps.jsx';
import useEvaluationPosition from '../useEvaluationPosition.js';

const ignorer = () => {};

export default function Demonstration() {
  const { suivi } = useOutletContext();
  const { pauseDemo } = suivi;
  const etat = useEvaluationPosition();

  const [magasins, setMagasins] = useState(null);
  const [rayons, setRayons] = useState(null);
  const [suiviId, setSuiviId] = useState(null);
  const [enSimulation, setEnSimulation] = useState(false);

  const [jours, setJours] = useState('5');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const [message, afficherMessage, effacerMessage] = useMessageTemporaire();

  useEffect(() => {
    lireMagasins()
      .then(setMagasins)
      .catch((e) => setErreur(messageErreur(e)));
    lireParametresGps()
      .then((p) => setRayons({ rappel: p.rayonRappelMetres, rearmement: p.rayonRearmementMetres }))
      .catch(() => {});
  }, []);

  // En quittant la page, le suivi réel reprend
  useEffect(() => () => pauseDemo(false), [pauseDemo]);

  const magasinSimule = magasins?.find((m) => m.id === suiviId) ?? magasins?.[0] ?? null;

  // Le premier mouvement du curseur met le suivi réel en pause
  const debuterSimulation = () => {
    if (!enSimulation) {
      setEnSimulation(true);
      pauseDemo(true);
    }
  };

  const reprendre = () => {
    setEnSimulation(false);
    etat.oublier();
    pauseDemo(false);
  };

  const nombre = parseInt(jours, 10) || 0;
  const joursValides = nombre >= 1 && nombre <= 3650;

  const avancer = async () => {
    setOccupe(true);
    setErreur('');
    effacerMessage();
    try {
      const resultat = await avancerTemps(nombre);
      afficherMessage(
        `${resultat.joursAvances} jours · ${resultat.lotsModifies} lots · ${resultat.notificationsCreees} notifications`,
      );
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setOccupe(false);
    }
  };

  if (!magasins) {
    return <p className="text-slate-500">{erreur || 'Chargement...'}</p>;
  }

  return (
    <section className="space-y-4">
      <Link to="/admin/plus" className="flex items-center gap-1 text-sm text-sky-600">
        <ArrowLeft size={16} /> Retour
      </Link>
      <h1 className="text-xl font-bold text-slate-800">Démonstration</h1>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <CarteMagasins
        magasins={magasins}
        pointEnAttente={null}
        centre={null}
        onClic={ignorer}
        positionAdmin={etat.position}
        cible={magasinSimule}
        rayons={rayons}
      />

      {enSimulation && (
        <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <span>Suivi réel en pause</span>
          <button onClick={reprendre} className="font-semibold">
            Reprendre
          </button>
        </div>
      )}

      <SimulateurGps
        magasins={magasins}
        rayons={rayons}
        etat={etat}
        magasinSimule={magasinSimule}
        onChoixMagasin={setSuiviId}
        onDebut={debuterSimulation}
      />

      <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-800">Voyage dans le temps</h2>
        {message && (
          <button
            onClick={effacerMessage}
            aria-live="polite"
            className="w-full rounded-lg bg-emerald-50 p-2 text-left text-sm text-emerald-800"
          >
            {message}
          </button>
        )}
        <div className="flex items-center gap-2">
          <input
            value={jours}
            onChange={(evenement) => setJours(evenement.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            aria-label="Nombre de jours"
            className="h-10 w-20 rounded-lg border border-slate-300 text-center text-lg font-semibold"
          />
          <span className="text-slate-600">jours</span>
          {[1, 5, 10].map((n) => (
            <button
              key={n}
              onClick={() => setJours(String(n))}
              className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 hover:bg-slate-200"
            >
              +{n}
            </button>
          ))}
        </div>
        <button
          onClick={avancer}
          disabled={!joursValides || occupe}
          className="w-full rounded-lg bg-sky-600 py-3 font-semibold text-white hover:bg-sky-700 disabled:bg-slate-300"
        >
          {occupe ? 'En cours...' : `Avancer de ${nombre} ${nombre > 1 ? 'jours' : 'jour'}`}
        </button>
      </div>
    </section>
  );
}