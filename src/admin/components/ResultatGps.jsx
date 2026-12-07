import { BellRing, Check, Info } from 'lucide-react';
import ImageAliment from '../../components/ImageAliment.jsx';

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

export default function ResultatGps({ resultat, erreur, envoi, rayons }) {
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