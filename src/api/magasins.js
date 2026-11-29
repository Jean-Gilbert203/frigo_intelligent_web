import client from './client.js';

// Réservé à l'administrateur
export const lireMagasins = () => client.get('/api/magasins').then((r) => r.data);

// { nom, latitude, longitude }
export const creerMagasin = (donnees) => client.post('/api/magasins', donnees).then((r) => r.data);

// Les notifications qui citent ce magasin gardent leur texte
export const supprimerMagasin = (id) => client.delete(`/api/magasins/${id}`);

// Position de l'admin (réelle ou simulée) : le serveur cherche le magasin le plus proche
export const envoyerPosition = (latitude, longitude) =>
  client.post('/api/position', { latitude, longitude }).then((r) => r.data);

// { rayonRappelMetres, rayonRearmementMetres }
export const lireParametresGps = () => client.get('/api/position/parametres').then((r) => r.data);