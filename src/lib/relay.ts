// Points relais Mondial Relay (MAQUETTE).
// ⚠️ Liste fictive générée à partir de la ville : à remplacer par l'API Mondial Relay
// (recherche des points relais autour du code postal) une fois le compte transporteur ouvert.
export type RelayPoint = { id: string; name: string; street: string; city: string; distance: string; hours: string };

const SHOPS = [
  { name: 'Tabac Presse de la Gare', street: '3 place de la Gare', distance: '350 m', hours: 'Lun.-sam. 7h-19h30' },
  { name: 'Carrefour City', street: '18 avenue de la République', distance: '600 m', hours: 'Tous les jours 8h-21h' },
  { name: 'Pressing du Centre', street: '7 rue Victor-Hugo', distance: '900 m', hours: 'Mar.-sam. 9h-19h' },
  { name: 'Librairie Le Marque-Page', street: '42 rue Nationale', distance: '1,2 km', hours: 'Lun.-sam. 10h-19h' },
  { name: 'Locker Mondial Relay – Parking Centre', street: '1 rue du Parking', distance: '1,5 km', hours: '24h/24, 7j/7' },
];

export function relayPointsNear(zip: string, city: string): RelayPoint[] {
  return SHOPS.map((s, i) => ({ id: `${zip}-${i}`, ...s, city: `${zip} ${city}`.trim() }));
}
