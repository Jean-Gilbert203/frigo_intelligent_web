import { useState } from 'react';
import { LocateFixed } from 'lucide-react';

// Affichée tant que l'admin n'a pas choisi ; « Plus tard » la cache jusqu'à la prochaine ouverture
export default function InvitationSuivi({ suivi }) {
  const [masquee, setMasquee] = useState(false);
  if (!suivi.disponible || suivi.choix !== null || masquee) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl bg-sky-50 p-3 ring-1 ring-sky-200">
      <LocateFixed className="shrink-0 text-sky-600" size={24} />
      <p className="min-w-0 flex-1 text-sm font-semibold text-slate-800">
        Rappel de courses près des magasins
      </p>
      <button
        onClick={suivi.activer}
        className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-700"
      >
        Activer
      </button>
      <button onClick={() => setMasquee(true)} className="rounded-lg px-2 py-2 text-sm text-slate-500">
        Plus tard
      </button>
    </div>
  );
}