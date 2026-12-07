import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { messageErreur } from '../../api/client.js';
import { jeterLot, lireStocks } from '../../api/stocks.js';
import ImageAliment from '../../components/ImageAliment.jsx';
import useMessageTemporaire from '../../hooks/useMessageTemporaire.js';
import { formaterDate, libelleJours } from '../../utils/format.js';

const COULEURS_DELAI = {
  OK: 'text-slate-500',
  BIENTOT_PERIME: 'font-medium text-amber-600',
  PERIME: 'font-semibold text-red-600',
};

function Badge({ texte, classes }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${classes}`}>{texte}</span>;
}

export default function FicheAliment() {
  const { id } = useParams();
  const idAliment = Number(id);
  const { versions } = useOutletContext();
  const navigate = useNavigate();

  const [stocks, setStocks] = useState(null);
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [version, setVersion] = useState(0);
  const [message, afficherMessage, effacerMessage] = useMessageTemporaire();

  // Relue à chaque signal « stocks » du serveur, et après chacune de nos actions
  useEffect(() => {
    let annule = false;
    lireStocks()
      .then((donnees) => {
        if (!annule) {
          setStocks(donnees);
          setErreur('');
        }
      })
      .catch((e) => {
        if (!annule) setErreur(messageErreur(e));
      });
    return () => {
      annule = true;
    };
  }, [versions.stocks, version]);

  const retour = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/admin');
  };

  const jeter = async (lot, nom) => {
    const question = `Jeter ce lot (${lot.quantite} × ${nom}, ${libelleJours(lot.joursRestants).toLowerCase()}) ?`;
    if (!window.confirm(question)) return;
    setOccupe(true);
    setErreur('');
    effacerMessage();
    try {
      await jeterLot(lot.id);
      setVersion((v) => v + 1);
      afficherMessage('Lot jeté.');
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setOccupe(false);
    }
  };

  if (!stocks) {
    return <p className="text-slate-500">{erreur || 'Chargement...'}</p>;
  }

  // Un aliment peut se trouver dans plusieurs compartiments
  const emplacements = stocks.flatMap((compartiment) =>
    compartiment.aliments
      .filter((aliment) => aliment.idDictionnaire === idAliment)
      .map((aliment) => ({ compartiment: compartiment.nom, aliment })),
  );
  const fiche = emplacements[0]?.aliment ?? null;

  const entete = (
    <button onClick={retour} className="flex items-center gap-1 text-sm text-sky-600">
      <ArrowLeft size={16} /> Retour
    </button>
  );

  // Plus aucun lot : la fiche n'a plus de contenu
  if (!fiche) {
    return (
      <section className="space-y-4">
        {entete}
        {message && <p className="rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">{message}</p>}
        <div className="rounded-xl bg-white p-4 text-center shadow-sm">
          <p className="font-semibold text-slate-800">Aucun lot en stock pour cet aliment</p>
          <Link
            to="/admin/ajouter"
            className="mt-3 inline-block rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white"
          >
            Ajouter du stock
          </Link>
        </div>
      </section>
    );
  }

  const aUnLotPerime = emplacements.some((e) =>
    e.aliment.lots.some((lot) => lot.quantite > 0 && lot.etat === 'PERIME'),
  );
  const aUnLotProche = emplacements.some((e) =>
    e.aliment.lots.some((lot) => lot.quantite > 0 && lot.etat === 'BIENTOT_PERIME'),
  );

  return (
    <section className="space-y-4">
      {entete}

      {message && (
        <button
          onClick={effacerMessage}
          aria-live="polite"
          className="w-full rounded-lg bg-emerald-50 p-2 text-left text-sm text-emerald-800"
        >
          {message}
        </button>
      )}
      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <ImageAliment chemin={fiche.image} className="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-slate-800">{fiche.nom}</h1>
            <p className="text-sm text-slate-500">{fiche.categorie}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {aUnLotPerime && <Badge texte="Périmé" classes="bg-red-100 text-red-700" />}
          {!aUnLotPerime && aUnLotProche && (
            <Badge texte="Bientôt périmé" classes="bg-amber-100 text-amber-700" />
          )}
          {fiche.statut === 'RUPTURE' && !aUnLotPerime && (
            <Badge texte="Rupture" classes="bg-red-100 text-red-700" />
          )}
          {fiche.statut === 'STOCK_BAS' && (
            <Badge texte="Stock bas" classes="bg-amber-100 text-amber-700" />
          )}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Stock disponible :{' '}
          <span className="font-bold text-slate-900">{fiche.stockDisponible}</span> · seuil{' '}
          {fiche.seuilMinimum}
        </p>
      </div>

      {emplacements.map(({ compartiment, aliment }) => (
        <div key={compartiment} className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            {compartiment}
          </h2>
          <ul className="divide-y divide-slate-100">
            {aliment.lots.map((lot) => {
              const jetable = lot.etat === 'PERIME' || lot.quantite === 0;
              return (
                <li key={lot.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-slate-700">
                    {lot.quantite} × {formaterDate(lot.datePeremption)}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className={COULEURS_DELAI[lot.etat] ?? COULEURS_DELAI.OK}>
                      {libelleJours(lot.joursRestants)}
                    </span>
                    {jetable && (
                      <button
                        onClick={() => jeter(lot, aliment.nom)}
                        disabled={occupe}
                        aria-label="Jeter ce lot"
                        title="Jeter ce lot"
                        className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}