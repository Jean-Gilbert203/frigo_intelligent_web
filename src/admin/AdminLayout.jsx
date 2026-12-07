import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, LocateFixed, LogOut, Menu, Plus, ShoppingCart } from 'lucide-react';
import useTempsReel from '../hooks/useTempsReel.js';
import useEcranAllume, { ecranAllumeDisponible } from '../hooks/useEcranAllume.js';
import useUtilisateur from '../context/useUtilisateur.js';
import useNotifications from './useNotifications.js';
import useSuiviGps from './useSuiviGps.js';
import BandeauxNotifications from './components/BandeauxNotifications.jsx';

const CLE_ECRAN = 'frigo.ecranAllume';

const ONGLETS = [
  { vers: '/admin', libelle: 'Accueil', icone: LayoutDashboard, exact: true, aussi: ['/admin/aliments'] },
  { vers: '/admin/notifications', libelle: 'Alertes', icone: Bell },
  { vers: '/admin/courses', libelle: 'Courses', icone: ShoppingCart },
  { vers: '/admin/ajouter', libelle: 'Ajouter', icone: Plus },
  {
    vers: '/admin/plus',
    libelle: 'Plus',
    icone: Menu,
    aussi: ['/admin/historique', '/admin/dictionnaire', '/admin/magasins', '/admin/demonstration'],
  },
];

function lireEcranAllume() {
  try {
    return localStorage.getItem(CLE_ECRAN) === '1';
  } catch {
    return false;
  }
}

export default function AdminLayout() {
  const { admin, deconnecterAdmin } = useUtilisateur();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  
  const notifications = useNotifications();

  // Le suivi de position : démarre tout seul quand l'application est ouverte
  const suivi = useSuiviGps();

  // L'écran reste allumé si l'admin l'a demandé (le choix est retenu)
  const [ecranAllume, setEcranAllume] = useState(lireEcranAllume);
  useEcranAllume(ecranAllume);
  const basculerEcran = () => {
    const nouveau = !ecranAllume;
    try {
      localStorage.setItem(CLE_ECRAN, nouveau ? '1' : '0');
    } catch {
      // stockage indisponible : le choix ne sera pas retenu
    }
    setEcranAllume(nouveau);
  };

  // Un compteur par canal : quand il change, l'écran concerné relit ses données
  const [versions, setVersions] = useState({ stocks: 0, porte: 0, courses: 0 });
  const incrementer = (cle) => setVersions((v) => ({ ...v, [cle]: v[cle] + 1 }));

  const { connecte } = useTempsReel(
    {
      '/topic/stocks': () => incrementer('stocks'),
      '/topic/porte': () => incrementer('porte'),
      '/topic/courses': () => {
        incrementer('courses');
        // La liste a changé : le téléphone renvoie sa position, le serveur vérifie s'il y a du nouveau
        suivi.reevaluer();
      },
      [`/topic/notifications/${admin.id}`]: notifications.recevoir,
    },
    // À chaque (re)connexion : on relit tout, des événements ont pu être manqués
    () => {
      setVersions((v) => ({ stocks: v.stocks + 1, porte: v.porte + 1, courses: v.courses + 1 }));
      notifications.recharger();
    },
  );

  const positionActive = suivi.enMarche && suivi.precision !== null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <BandeauxNotifications
        bandeaux={notifications.bandeaux}
        masque={pathname === '/admin/notifications'}
        onOuvrir={(bandeau) => {
          // Toucher un bandeau marque la notification comme lue et ouvre sa page cible
          if (bandeau.id) notifications.marquerLue(bandeau.id);
          notifications.fermerBandeau(bandeau.cle);
          navigate(bandeau.cible ?? '/admin/notifications');
        }}
        onTout={() => {
          notifications.viderBandeaux();
          navigate('/admin/notifications');
        }}
        onFermer={notifications.fermerBandeau}
      />

      <header className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <p className="font-semibold">Frigo intelligent</p>
        <div className="flex items-center gap-3 text-sm">
          {suivi.disponible && (
            <LocateFixed
              size={16}
              aria-label="Suivi de position"
              className={positionActive ? 'text-emerald-400' : 'text-slate-500'}
            />
          )}
          <span className="flex items-center gap-1 text-xs">
            <span className={`h-2 w-2 rounded-full ${connecte ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {connecte ? 'Connecté' : 'Hors ligne'}
          </span>
          <span>{admin.nom}</span>
          <button
            onClick={deconnecterAdmin}
            aria-label="Quitter l'espace admin"
            className="rounded p-1 hover:bg-slate-700"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 pb-24">
        <Outlet
          context={{
            versions,
            connecte,
            notifications,
            suivi,
            ecran: {
              actif: ecranAllume,
              basculer: basculerEcran,
              disponible: ecranAllumeDisponible(),
            },
          }}
        />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-xl">
          {ONGLETS.map(({ vers, libelle, icone: Icone, exact, aussi }) => (
            <li key={vers} className="flex-1">
              <NavLink
                to={vers}
                end={exact}
                className={({ isActive }) => {
                  const actif = isActive || aussi?.some((p) => pathname.startsWith(p));
                  return `flex flex-col items-center gap-0.5 py-2 text-xs ${
                    actif ? 'font-semibold text-sky-600' : 'text-slate-500'
                  }`;
                }}
              >
                <span className="relative">
                  <Icone size={22} />
                  {vers === '/admin/notifications' && notifications.nonLues > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {notifications.nonLues > 9 ? '9+' : notifications.nonLues}
                    </span>
                  )}
                </span>
                {libelle}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}