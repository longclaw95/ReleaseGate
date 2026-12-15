/*
 * Les tests e2e nécessitent une base de données SQLite fonctionnelle.
 * better-sqlite3 utilise un binaire natif précompilé qui nécessite
 * d'être compatible avec la version de Node.js installée.
 *
 * Pour activer ces tests :
 *   1. Installer les outils de build : sudo apt-get install build-essential
 *   2. Recompiler le binaire : npm rebuild better-sqlite3
 *   3. Lancer : npm run test:e2e
 *
 * En attendant, la couverture du flux complet est assurée par :
 *   - Les tests unitaires du domaine (change-request.domain.service.spec.ts)
 *   - Les tests du service avec repos mockés (change-requests.service.spec.ts)
 */

describe('e2e — placeholder', () => {
  it.todo('POST /change-requests → créer, décider, consulter historique');
  it.todo('DELETE /change-requests/:id → annulation et cas derreur');
});
