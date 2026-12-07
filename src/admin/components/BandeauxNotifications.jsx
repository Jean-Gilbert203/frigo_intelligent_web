import { X } from 'lucide-react';
import { STYLES } from '../stylesNotification.js';

const MAX_VISIBLES = 3;

// Les notifications qui descendent du haut de l'écran, quel que soit l'écran de l'espace admin
export default function BandeauxNotifications({ bandeaux, masque, onOuvrir, onTout, onFermer }) {
  if (masque || bandeaux.length === 0) return null;

  const visibles = bandeaux.slice(0, MAX_VISIBLES);
  const autres = bandeaux.length - visibles.length;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[2000] space-y-2 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]"
    >
      {visibles.map((bandeau) => {
        const style = STYLES[bandeau.type] ?? STYLES.INFORMATION;
        const Icone = style.icone;
        return (
          <div
            key={bandeau.cle}
            className="bandeau-entree pointer-events-auto flex items-start gap-2 rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-200"
          >
            <button
              onClick={() => onOuvrir(bandeau)}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.couleur}`}
              >
                <Icone size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">{bandeau.titre}</span>
                <span className="block text-sm text-slate-600">{bandeau.message}</span>
              </span>
            </button>
            <button
              onClick={() => onFermer(bandeau.cle)}
              aria-label="Fermer"
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}

      {autres > 0 && (
        <button
          onClick={onTout}
          className="pointer-events-auto mx-auto block rounded-full bg-slate-800 px-4 py-1.5 text-sm font-medium text-white shadow-lg"
        >
          + {autres} autre{autres > 1 ? 's' : ''} notification{autres > 1 ? 's' : ''}
        </button>
      )}
    </div>
  );
}