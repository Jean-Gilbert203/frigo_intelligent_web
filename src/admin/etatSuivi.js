// Le texte d'état du suivi de position, partagé par la page Magasins et le menu Plus
export function etatSuivi(suivi) {
  if (!suivi.disponible) return { texte: suivi.raison, couleur: 'text-amber-700' };
  if (suivi.pauseTemporaire) return { texte: 'En pause (simulation)', couleur: 'text-slate-500' };
  if (!suivi.actif) return { texte: 'Suivi en pause', couleur: 'text-slate-500' };
  if (suivi.erreurGps) return { texte: suivi.erreurGps, couleur: 'text-red-600' };
  if (suivi.precision !== null) {
    return {
      texte: `Position active · ± ${Math.round(suivi.precision)} m`,
      couleur: 'text-emerald-700',
    };
  }
  return { texte: 'Position en attente...', couleur: 'text-slate-500' };
}