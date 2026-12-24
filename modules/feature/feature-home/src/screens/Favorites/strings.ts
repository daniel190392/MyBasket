import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

export const favoritesTabStrings = {
  title: 'Favoritos',
  emptyTitle: 'Aún no tienes favoritos',
  emptyCaption:
    'Marca con la estrella ☆ los productos que quieres tener siempre a mano. Aquí verás si te quedan o están por caducar.',
  goToPantry: 'Ir a la Despensa',
  stock: (count: number) => `Stock: ${count}`,
  noStock: 'Sin stock',
  expired: 'Caducado',
  expiredNote: 'Todo su stock caducó. Los lotes están en Caducados.',
  spokenFavorite: 'favorito',
  lotsHint: (name: string) => `Ver lotes de ${name}`,
  addHint: (name: string) => `Añadir un lote de ${name}`,
  removed: 'Quitado de favoritos',
  undo: 'Deshacer',
  retry: 'Reintentar',
  offlineWithData: 'Sin conexión. Mostrando los últimos datos.',
  close: 'Cerrar',
  addLot: 'Añadir lote',
  loadingLots: 'Cargando lotes',
  lotsError: 'No se pudieron cargar los lotes.',
  loadError: (code: ProductErrorCode) => {
    const what = 'No se pudieron cargar tus favoritos.';
    if (code === 'offline') return `Sin conexión. ${what}`;
    if (code === 'server') return `El servidor no responde. ${what}`;
    if (code === 'unauthorized') {
      return 'Tu sesión ya no es válida. Cierra sesión y vuelve a entrar.';
    }
    return `${what} Inténtalo de nuevo.`;
  },
} as const;
