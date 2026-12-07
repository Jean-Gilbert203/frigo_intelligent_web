import { LocateFixed } from 'lucide-react';
import { etatSuivi } from '../etatSuivi.js';

export default function EtatSuivi({ suivi }) {
  const { texte, couleur } = etatSuivi(suivi);
  return (
    <p className={`flex items-center gap-2 text-sm ${couleur}`}>
      <LocateFixed size={16} />
      {texte}
      {suivi.disponible && !suivi.actif && !suivi.pauseTemporaire && (
        <button onClick={suivi.activer} className="ml-auto font-semibold text-sky-600">
          Activer
        </button>
      )}
    </p>
  );
}