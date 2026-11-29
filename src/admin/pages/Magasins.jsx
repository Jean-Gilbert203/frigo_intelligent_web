import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Trash2 } from 'lucide-react';
import { messageErreur } from '../../api/client.js';
import {
  creerMagasin,
  lireMagasins,
  lireParametresGps,
  supprimerMagasin,
} from '../../api/magasins.js';
import useMessageTemporaire from '../../hooks/useMessageTemporaire.js';
import CarteMagasins from '../components/CarteMagasins.jsx';
import SimulateurGps from '../components/SimulateurGps.jsx';
import useEvaluationPosition from '../useEvaluationPosition.js';
import { distanceMetres } from '../../utils/position.js';

// « -21,4536 » ou « -21.4536 » : la virgule est acceptée
const versNombre = (texte) => Number(String(texte).trim().replace(',', '.'));
const triParNom = (liste) => [...liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

export default function Magasins() {
  const [magasins, setMagasins] = useState(null);
  const [rayons, setRayons] = useState(null);
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [message, afficherMessage, effacerMessage] = useMessageTemporaire();
  const [centre, setCentre] = useState(null);

  // Le rappel de courses : position simulée ou réelle
  const etat = useEvaluationPosition();
  const [mode, setMode] = useState('simulee');
  const [suiviId, setSuiviId] = useState(null);

  // Le formulaire : touche la carte ou tape les coordonnées
  const [nom, setNom] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  useEffect(() => {
    lireMagasins()
      .then(setMagasins)
      .catch((e) => setErreur(messageErreur(e)));
    lireParametresGps()
      .then((p) => setRayons({ rappel: p.rayonRappelMetres, rearmement: p.rayonRearmementMetres }))
      .catch(() => {});
  }, []);

  const lat = versNombre(latitude);
  const lon = versNombre(longitude);
  const latitudeSaisie = latitude.trim() !== '';
  const longitudeSaisie = longitude.trim() !== '';
  const latitudeValide = latitudeSaisie && Number.isFinite(lat) && Math.abs(lat) <= 90;
  const longitudeValide = longitudeSaisie && Number.isFinite(lon) && Math.abs(lon) <= 180;
  const pointEnAttente = latitudeValide && longitudeValide ? { latitude: lat, longitude: lon } : null;
  const peutEnregistrer = nom.trim() !== '' && pointEnAttente !== null && !occupe;
  // Distance entre la position (point bleu) et le point orange
  const distanceAuPoint =
    pointEnAttente && etat.position
      ? Math.round(distanceMetres(etat.position, pointEnAttente))
      : null;
  const dansLeRayon = distanceAuPoint !== null && rayons !== null && distanceAuPoint < rayons.rappel;

  // Le magasin visé : en simulation, celui qu'on a choisi ; en réel, le plus proche selon le serveur
  const magasinSimule = magasins?.find((m) => m.id === suiviId) ?? magasins?.[0] ?? null;
  const cible =
    mode === 'simulee'
      ? magasinSimule
      : (magasins?.find((m) => m.id === etat.resultat?.magasin?.id) ?? null);

  // Un appui sur la carte remplit les coordonnées
  const placer = (point) => {
    setLatitude(point.latitude.toFixed(6));
    setLongitude(point.longitude.toFixed(6));
  };

  // Le bouton « Ma position » de la carte : recentre sur le point bleu
  const centrerSurPosition = () => {
    if (etat.position) {
      setCentre({ latitude: etat.position.latitude, longitude: etat.position.longitude });
    }
  };

  const enregistrer = async () => {
    setOccupe(true);
    setErreur('');
    try {
      const cree = await creerMagasin({ nom: nom.trim(), latitude: lat, longitude: lon });
      setMagasins((liste) => triParNom([...liste, cree]));
      afficherMessage(`« ${cree.nom} » ajouté.`);
      setNom('');
      setLatitude('');
      setLongitude('');
      // La dernière position est recalculée tout de suite : le nouveau magasin est détecté
      etat.reevaluer();
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setOccupe(false);
    }
  };

  const supprimer = async (magasin) => {
    const question =
      `Supprimer « ${magasin.nom} » ? Les anciennes notifications qui le citent gardent leur texte.`;
    if (!window.confirm(question)) return;
    setOccupe(true);
    setErreur('');
    effacerMessage();
    try {
      await supprimerMagasin(magasin.id);
      setMagasins((liste) => liste.filter((m) => m.id !== magasin.id));
      afficherMessage(`« ${magasin.nom} » supprimé.`);
      etat.reevaluer();
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setOccupe(false);
    }
  };

  const voir = (magasin) => {
    setCentre({ latitude: magasin.latitude, longitude: magasin.longitude });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!magasins) {
    return <p className="text-slate-500">{erreur || 'Chargement...'}</p>;
  }

  return (
    <section className="space-y-4">
      <Link to="/admin/plus" className="flex items-center gap-1 text-sm text-sky-600">
        <ArrowLeft size={16} /> Retour
      </Link>
      <h1 className="text-xl font-bold text-slate-800">Magasins et GPS</h1>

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

      <CarteMagasins
        magasins={magasins}
        pointEnAttente={pointEnAttente}
        centre={centre}
        onClic={placer}
        positionAdmin={etat.position}
        cible={cible}
        rayons={rayons}
        onMaPosition={centrerSurPosition}
      />

      <SimulateurGps
        magasins={magasins}
        rayons={rayons}
        etat={etat}
        mode={mode}
        onMode={setMode}
        magasinSimule={magasinSimule}
        onChoixMagasin={setSuiviId}
      />

      <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-800">Ajouter un magasin</h2>
        <p className="text-xs text-slate-400">
          Touche la carte pour placer le magasin, ou saisis ses coordonnées à la main.
        </p>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-600">Nom</span>
          <input
            value={nom}
            onChange={(evenement) => setNom(evenement.target.value)}
            placeholder="Supermarché du centre"
            maxLength={100}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-600">Latitude</span>
            <input
              value={latitude}
              onChange={(evenement) => setLatitude(evenement.target.value)}
              inputMode="decimal"
              placeholder="-21.4536"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-600">Longitude</span>
            <input
              value={longitude}
              onChange={(evenement) => setLongitude(evenement.target.value)}
              inputMode="decimal"
              placeholder="47.0858"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
        {latitudeSaisie && !latitudeValide && (
          <p className="text-sm text-red-600">Latitude : un nombre entre -90 et 90.</p>
        )}
        {longitudeSaisie && !longitudeValide && (
          <p className="text-sm text-red-600">Longitude : un nombre entre -180 et 180.</p>
        )}
        <p className="text-xs text-slate-400">
          À Madagascar, la latitude est négative (par exemple -21.45).
        </p>

        {distanceAuPoint !== null && (
          <p className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
            <span>
              À <span className="font-bold text-slate-900">{distanceAuPoint} m</span> de ta position
            </span>
            {dansLeRayon && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                Dans le rayon
              </span>
            )}
          </p>
        )}

        <button
          onClick={enregistrer}
          disabled={!peutEnregistrer}
          className="w-full rounded-lg bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
        >
          {occupe ? 'Enregistrement...' : 'Enregistrer le magasin'}
        </button>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Magasins enregistrés ({magasins.length})
        </h2>
        {magasins.length === 0 ? (
          <p className="py-6 text-center text-slate-400">Aucun magasin enregistré</p>
        ) : (
          <ul className="space-y-2">
            {magasins.map((magasin) => (
              <li
                key={magasin.id}
                className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"
              >
                <button
                  onClick={() => voir(magasin)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                    <MapPin size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-800">{magasin.nom}</span>
                    <span className="block text-xs text-slate-500">
                      {Number(magasin.latitude).toFixed(5)}, {Number(magasin.longitude).toFixed(5)}
                    </span>
                  </span>
                </button>
                <button
                  onClick={() => supprimer(magasin)}
                  disabled={occupe}
                  aria-label={`Supprimer ${magasin.nom}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}