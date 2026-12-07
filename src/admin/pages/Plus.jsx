import { Link, useOutletContext } from 'react-router-dom';
import { BookOpen, ChevronRight, DoorClosed, FlaskConical, History, LogOut, MapPin } from 'lucide-react';
// import { URL_SERVEUR } from '../../api/client.js';
import useUtilisateur from '../../context/useUtilisateur.js';
import { etatSuivi } from '../etatSuivi.js';

const LIENS = [
  {
    vers: '/admin/dictionnaire',
    libelle: 'Dictionnaire des aliments',
    detail: 'Ajouter un aliment, régler son seuil',
    icone: BookOpen,
  },
  { vers: '/admin/magasins', libelle: 'Magasins', detail: 'Carte, ajout, position', icone: MapPin },
  { vers: '/admin/historique', libelle: 'Historique', detail: 'Qui a pris quoi', icone: History },
  {
    vers: '/admin/demonstration',
    libelle: 'Démonstration',
    detail: 'Position simulée, voyage dans le temps',
    icone: FlaskConical,
  },
  {
    vers: '/famille',
    libelle: 'Écran du frigo',
    detail: 'Ouvrir la porte, prendre un aliment',
    icone: DoorClosed,
  },
];

function Interrupteur({ actif, onChange, desactive = false, libelle, detail }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-800">{libelle}</span>
        {detail && <span className="block text-sm text-slate-500">{detail}</span>}
      </span>
      <button
        role="switch"
        aria-checked={actif}
        aria-label={libelle}
        onClick={onChange}
        disabled={desactive}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
          actif ? 'bg-emerald-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
            actif ? 'left-[1.375rem]' : 'left-0.5'
          }`}
        />
      </button>
    </li>
  );
}

export default function Plus() {
  const { admin, deconnecterAdmin } = useUtilisateur();
  const { suivi, ecran } = useOutletContext();

  return (
    <section className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Plus</h1>

      <ul className="space-y-2">
        <Interrupteur
          libelle="Rappel de courses"
          detail={etatSuivi(suivi).texte}
          actif={suivi.actif}
          onChange={suivi.actif ? suivi.mettreEnPause : suivi.activer}
          desactive={!suivi.disponible}
        />
        <Interrupteur
          libelle="Garder l'écran allumé"
          detail={ecran.disponible ? null : 'Indisponible sur cette page'}
          actif={ecran.actif}
          onChange={ecran.basculer}
          desactive={!ecran.disponible}
        />
      </ul>

      <ul className="space-y-2">
        {LIENS.map(({ vers, libelle, detail, icone: Icone }) => (
          <li key={vers}>
            <Link
              to={vers}
              className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm hover:shadow-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <Icone size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-800">{libelle}</span>
                <span className="block text-sm text-slate-500">{detail}</span>
              </span>
              <ChevronRight className="text-slate-300" size={20} />
            </Link>
          </li>
        ))}
      </ul>

      <button
        onClick={deconnecterAdmin}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white p-3 font-medium text-slate-700 hover:bg-slate-100"
      >
        <LogOut size={18} /> Se déconnecter 
      </button>

      {/* <p className="text-center text-xs text-slate-400">Serveur : {URL_SERVEUR}</p> */}
    </section>
  );
}