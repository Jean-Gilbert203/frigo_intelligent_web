import { useNavigate, useOutletContext } from 'react-router-dom';
import { Bell, ChevronRight } from 'lucide-react';
import { ilYa } from '../../utils/temps.js';
import { cibleNotification } from '../cibleNotification.js';
import { STYLES } from '../stylesNotification.js';

export default function Notifications() {
  const { notifications } = useOutletContext();
  const { liste, nonLues, erreur, marquerLue, toutLire } = notifications;
  const navigate = useNavigate();

  // Toucher une notification la marque comme lue et ouvre sa page cible
  const ouvrir = (notification) => {
    if (!notification.lu) marquerLue(notification.id);
    const cible = cibleNotification(notification);
    if (cible) navigate(cible);
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Notifications</h1>
        {nonLues > 0 && (
          <button onClick={toutLire} className="text-sm font-medium text-sky-600">
            Tout marquer comme lu
          </button>
        )}
      </div>

      {erreur && <p className="mb-2 text-sm text-red-600">{erreur}</p>}

      {liste.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-slate-400">
          <Bell size={32} />
          <p>Aucune notification</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {liste.map((n) => {
            const style = STYLES[n.type] ?? STYLES.INFORMATION;
            const Icone = style.icone;
            const aUneCible = cibleNotification(n) !== null;
            return (
              <li key={n.id}>
                <button
                  onClick={() => ouvrir(n)}
                  className={`flex w-full items-start gap-3 rounded-xl p-3 text-left shadow-sm ${
                    n.lu ? 'bg-white' : 'bg-sky-50 ring-1 ring-sky-200'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.couleur}`}
                  >
                    <Icone size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">{n.titre}</span>
                      <span className="shrink-0 text-xs text-slate-400">{ilYa(n.dateEnvoi)}</span>
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">{n.message}</span>
                  </span>
                  {!n.lu && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500" />}
                  {aUneCible && <ChevronRight className="mt-1 shrink-0 text-slate-300" size={18} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}