// Tablas y funciones de votos y follows de cada sección
export interface SocialSource {
  column: string;
  ratingsTable: string;
  ratingsRpc: string;
  followersRpc: string;
}

export const ROADMAP_SOCIAL: SocialSource = {
  column: 'roadmap_id',
  ratingsTable: 'roadmap_ratings',
  ratingsRpc: 'get_roadmap_ratings',
  followersRpc: 'get_roadmap_followers',
};

export const SETUP_SOCIAL: SocialSource = {
  column: 'setup_id',
  ratingsTable: 'dps_setup_ratings',
  ratingsRpc: 'get_setup_ratings',
  followersRpc: 'get_setup_followers',
};
