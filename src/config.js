/**
 * Configuración de la app.
 *
 * Para testear con amigos remotos:
 * 1. Corré: ngrok http 3000
 * 2. Copiá la URL (ej: https://abc123.ngrok-free.app)
 * 3. Pegala acá abajo en REMOTE_API_URL
 * 4. Poné USE_REMOTE = true
 * 5. Arrancá la app con: npx expo start --tunnel
 */

// Poné true para usar ngrok/servidor remoto
const USE_REMOTE = false;

// URL de ngrok o servidor en la nube (sin /api al final)
const REMOTE_API_URL = 'https://TU-URL-DE-NGROK.ngrok-free.app';

module.exports = { USE_REMOTE, REMOTE_API_URL };
