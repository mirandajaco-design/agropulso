// Versión sin nube: el ingreso con Google y Firestore no están disponibles en esta publicación.
// Los datos del usuario se guardan en el navegador (localStorage) por App.tsx.
// El cliente original de Firebase está en firebase.cloud.ts.txt.
import type { User } from 'firebase/auth';
import type {
  ConsumerListItem,
  FreshnessNotificationPrefs,
  MarketSector,
} from '../types/market.ts';
type Unsubscribe = () => void;
const noop: Unsubscribe = () => {};

export interface StoredFavoriteRecipe {
  recipeKey: string;
  productId: string;
  productName: string;
  recipe: {
    title: string;
    benefit: string;
    prepTime: string;
    caloriesApprox: string;
    ingredients: string[];
    steps: string[];
  };
  savedAt: string;
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  sector: MarketSector;
  plannedDate: string;
  freshnessPrefs: FreshnessNotificationPrefs;
}


export async function signInWithGoogle(): Promise<User> {
  throw new Error('El ingreso con Google no está disponible en esta versión.');
}
export async function signOutGoogle(): Promise<void> {}
export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  setTimeout(() => callback(null), 0);
  return noop;
}
export async function ensureCloudUserProfile(_u: User, _d: { sector: MarketSector; plannedDate: string; freshnessPrefs: FreshnessNotificationPrefs }): Promise<void> {}
export async function updateCloudUserProfile(_uid: string, _p: Partial<Pick<CloudUserProfile, 'sector' | 'plannedDate' | 'freshnessPrefs'>>): Promise<void> {}
export function subscribeCloudUserProfile(_uid: string, _onData: (p: CloudUserProfile | null) => void, _onError?: (e: Error) => void): Unsubscribe { return noop; }
export async function upsertCloudMarketListItem(_uid: string, _item: ConsumerListItem): Promise<void> {}
export async function deleteCloudMarketListItem(_uid: string, _productId: string): Promise<void> {}
export function subscribeCloudMarketList(_uid: string, _onData: (items: ConsumerListItem[]) => void, _onError?: (e: Error) => void): Unsubscribe { return noop; }
export async function upsertCloudFavoriteRecipe(_uid: string, _fav: StoredFavoriteRecipe): Promise<void> {}
export async function deleteCloudFavoriteRecipe(_uid: string, _key: string): Promise<void> {}
export function subscribeCloudFavoriteRecipes(_uid: string, _onData: (r: StoredFavoriteRecipe[]) => void, _onError?: (e: Error) => void): Unsubscribe { return noop; }
