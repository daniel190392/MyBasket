import type {
  MeasureUnit,
  Packaging,
  ProductCategory,
} from '../domain/product/product';
import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';

export const homeStrings = {
  productsTab: 'Despensa',
  favoritesTab: 'Favoritos',
  addProductTitle: 'Añadir producto',
  placeholderCaption: 'Pantalla en construcción',
  productsTitle: 'Mi Despensa',
  searchPlaceholder: 'Buscar producto',
  // The field has no visible label: the screen reader must not depend on the hint.
  searchAccessibilityLabel: 'Buscar producto',
  menuButtonLabel: 'Abrir menú',
  allCategories: 'Todos',
  expiringSoonSection: 'Por caducar',
  restSection: 'Resto de la despensa',
  addProductButton: 'Añadir',
  addFavoriteLabel: 'Marcar como favorito',
  removeFavoriteLabel: 'Quitar de favoritos',
  noResults: 'No hay productos que coincidan',
  noSearchResults: (term: string) =>
    `No hay productos que coincidan con «${term}»`,
  clearSearch: 'Borrar búsqueda',
  emptyPantryTitle: 'Tu despensa está vacía',
  emptyPantryCaption: 'Añade tu primer producto para controlar su caducidad',
  addFirstProductButton: 'Añadir producto',
  loadMoreError: 'No se pudieron cargar más productos',
  retry: 'Reintentar',
  loadingProducts: 'Cargando productos',
  viewExpired: 'Ver caducados',
  noCurrentTitle: 'No tienes productos vigentes',
  noCurrentCaption: 'Los productos caducados están en la pestaña Caducados.',
  noCurrentSearchTitle: (term: string) =>
    `No hay productos vigentes que coincidan con «${term}»`,
  noCurrentCategoryTitle: 'No hay productos vigentes en esta categoría',
  noCurrentSearchCaption: 'Los productos caducados no se buscan aquí.',
} as const;

export const addProductStrings = {
  categoryLabel: 'Categoría',
  nameLabel: 'Nombre del producto *',
  // Read by the screen reader instead of the label, which carries an asterisk.
  nameAccessibilityLabel: 'Nombre del producto, obligatorio',
  namePlaceholder: 'Ej. Arroz integral',
  nameError: 'Escribe el nombre del producto',
  countLabel: 'Cantidad *',
  countAccessibilityLabel: 'Cantidad, obligatorio',
  countPlaceholder: 'Ej. 2',
  countError: 'Indica cuántas unidades hay',
  packagingLabel: 'Envase',
  contentLabel: 'Contenido de cada envase',
  contentPlaceholder: 'Ej. 1',
  contentError: 'Indica el contenido y su unidad, o deja ambos vacíos',
  expirationLabel: 'Fecha de caducidad *',
  expirationPlaceholder: 'DD/MM/AAAA',
  expirationError: 'Escribe una fecha válida',
  // Read by the screen reader instead of the label, which carries an asterisk.
  expirationAccessibilityLabel:
    'Fecha de caducidad, obligatorio, día, mes y año',
  expirationPickerLabel: 'Abrir calendario',
  submit: 'Añadir a la despensa',
  added: 'Producto añadido',
  requiredFieldsNote: 'Campos obligatorios marcados con *',
  submitError: 'No se pudo añadir el producto. Inténtalo de nuevo.',
  expiredWarning:
    'Este producto ya está caducado y se guardará en Caducados. Puedes añadirlo igualmente.',
  todayWarning: 'Este producto caduca hoy. Puedes añadirlo igualmente.',
} as const;

// Until the screens tell them apart (tasks 081 and 082), a product that is
// gone and a clash with the current state read like any unknown failure.
type ExplainedCause = Exclude<
  ProductErrorCode,
  'unknown' | 'not-found' | 'conflict'
>;

const isExplainedCause = (code: ProductErrorCode): code is ExplainedCause =>
  code !== 'unknown' && code !== 'not-found' && code !== 'conflict';

// What the user can do about each cause is the same whatever failed.
const connectionErrorMessages: Record<ExplainedCause, string> = {
  offline: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  server: 'El servidor no responde. Inténtalo de nuevo en unos minutos.',
  unauthorized: 'Tu sesión ya no es válida. Cierra sesión y vuelve a entrar.',
};

export const sessionExpiredStrings = {
  title: 'Tu sesión caducó',
  message: 'Vuelve a iniciar sesión para continuar.',
  signIn: 'Iniciar sesión',
} as const;

export const expiredStrings = {
  tab: 'Caducados',
  tabWithExpired: 'Caducados, hay productos caducados',
  title: 'Caducados',
  emptyTitle: 'No tienes productos caducados',
  emptyCaption: 'Cuando algo caduque, aparecerá aquí.',
  removeLabel: (name: string) => `Eliminar ${name}, caducado`,
  removeTitle: '¿Eliminar este producto?',
  removeMessage: (name: string) =>
    `«${name}» se eliminará de la despensa. No se puede deshacer.`,
  cancel: 'Cancelar',
  remove: 'Eliminar',
  removed: 'Producto eliminado',
  addedToExpired: 'Producto añadido a Caducados',
} as const;

const REMOVE_FAILURE = 'No se pudo eliminar el producto.';

export function removeErrorMessage(code: ProductErrorCode): string {
  switch (code) {
    case 'offline':
      return `Sin conexión. ${REMOVE_FAILURE}`;
    case 'server':
      return `El servidor no responde. ${REMOVE_FAILURE}`;
    case 'unauthorized':
      return connectionErrorMessages.unauthorized;
    default:
      return `${REMOVE_FAILURE} Inténtalo de nuevo.`;
  }
}

// "Eliminar productos": removes the expired products that are on screen. The
// menu says it plainly and the dialog gives the detail.
const plural = (count: number, one: string, many: string) =>
  count === 1 ? one : many;

export const removeLoadedStrings = {
  menuItem: 'Eliminar productos',
  confirmTitle: '¿Eliminar productos?',
  confirmMessage: (count: number, hasMorePages: boolean) => {
    const loaded = hasMorePages ? ' cargados en la lista' : ' de la lista';
    const what = plural(
      count,
      `Se eliminará el producto caducado${loaded}.`,
      `Se eliminarán los ${count} productos caducados${loaded}.`
    );
    const moreNotice = hasMorePages
      ? ' Hay más caducados sin cargar y no se eliminarán.'
      : '';
    return `${what}${moreNotice} No se puede deshacer.`;
  },
  confirmAction: (count: number) => `Eliminar ${count}`,
  retry: 'Reintentar',
  progress: (removed: number, total: number) =>
    `Eliminando ${removed} de ${total}…`,
  removed: (count: number, hasMorePages: boolean) => {
    const done = plural(
      count,
      'Producto eliminado',
      `${count} productos eliminados`
    );
    return hasMorePages ? `${done}. Quedan más caducados.` : done;
  },
} as const;

function removedSoFar(removed: number, total: number): string {
  return removed === 0
    ? 'No se eliminó ningún producto.'
    : `Se eliminaron ${removed} de ${total}.`;
}

// `retryAfterSeconds` only matters for a server failure: a number while the
// action is still off, `null` once it is available again. The number is the
// wait when it starts and does not tick, so the screen reader hears the banner
// twice (when it appears and when the wait ends), not every second.
export function removeLoadedErrorMessage(
  code: ProductErrorCode,
  removed: number,
  total: number,
  retryAfterSeconds: number | null = null
): string {
  const progress = removedSoFar(removed, total);
  switch (code) {
    case 'offline':
      return `Sin conexión. ${progress} Revisa tu internet y vuelve a intentarlo.`;
    case 'server':
      return retryAfterSeconds === null
        ? `El servidor no responde. ${progress} Ya puedes volver a intentarlo.`
        : `El servidor no responde. ${progress} Podrás reintentar en unos ${retryAfterSeconds} segundos.`;
    case 'unauthorized':
      return connectionErrorMessages.unauthorized;
    default:
      return `No se pudieron eliminar todos los productos. ${progress} Inténtalo de nuevo.`;
  }
}

// The list failed to load or refresh. With products on screen the banner only
// warns (the list still serves); without them it is the whole answer.
// `unauthorized` has no retry: trying again cannot fix it.
const LAST_DATA = 'Mostrando los últimos datos cargados.';
const UNKNOWN_LIST_MESSAGES = {
  withProducts: `No se pudo actualizar. ${LAST_DATA}`,
  withoutProducts: 'No se pudieron cargar tus productos.',
};
const listErrorMessages: Record<
  ProductErrorCode,
  { withProducts: string; withoutProducts: string }
> = {
  offline: {
    withProducts: `Sin conexión. ${LAST_DATA}`,
    withoutProducts: 'Sin conexión. No se pudieron cargar tus productos.',
  },
  server: {
    withProducts: `El servidor no responde. ${LAST_DATA}`,
    withoutProducts:
      'El servidor no responde. Inténtalo de nuevo en unos minutos.',
  },
  unknown: UNKNOWN_LIST_MESSAGES,
  'not-found': UNKNOWN_LIST_MESSAGES,
  conflict: UNKNOWN_LIST_MESSAGES,
  unauthorized: {
    withProducts: connectionErrorMessages.unauthorized,
    withoutProducts: connectionErrorMessages.unauthorized,
  },
};

export function listErrorMessage(
  code: ProductErrorCode,
  hasProducts: boolean
): string {
  const messages = listErrorMessages[code];
  return hasProducts ? messages.withProducts : messages.withoutProducts;
}

export function addErrorMessage(code: ProductErrorCode): string {
  return isExplainedCause(code)
    ? connectionErrorMessages[code]
    : addProductStrings.submitError;
}

export const editProductsStrings = {
  moreOptionsLabel: 'Más opciones',
  editMenuItem: 'Editar despensa',
  title: 'Editar despensa',
  undoRemoval: 'Deshacer',
  willBeRemoved: 'Se eliminará al guardar',
  cancel: 'Cancelar',
  cancelAccessibilityLabel: 'Cancelar la edición',
  changedCount: (count: number) => `${count}, modificado`,
  pendingChanges: (changeCount: number) =>
    `${changeCount === 1 ? '1 cambio pendiente' : `${changeCount} cambios pendientes`} · Se aplican todos a la vez al guardar`,
  discardTitle: '¿Descartar los cambios?',
  discardMessage: 'Los cambios sin guardar se perderán.',
  keepEditing: 'Seguir editando',
  discard: 'Descartar',
  saveError: 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
  saved: 'Cambios guardados',
  save: (changeCount: number) => `Guardar cambios (${changeCount})`,
  decreaseLabel: (name: string) => `Disminuir la cantidad de ${name}`,
  increaseLabel: (name: string) => `Aumentar la cantidad de ${name}`,
  removeLabel: (name: string) => `Eliminar ${name}`,
};

export function saveErrorMessage(code: ProductErrorCode): string {
  return isExplainedCause(code)
    ? connectionErrorMessages[code]
    : editProductsStrings.saveError;
}

export const contentUnitLabels: Record<MeasureUnit, string> = {
  g: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'l',
};

export const packagingLabels: Record<
  Packaging,
  { chip: string; singular: string; plural: string }
> = {
  bottle: { chip: 'Botella', singular: 'botella', plural: 'botellas' },
  box: { chip: 'Caja', singular: 'caja', plural: 'cajas' },
  can: { chip: 'Lata', singular: 'lata', plural: 'latas' },
  bag: { chip: 'Bolsa', singular: 'bolsa', plural: 'bolsas' },
  pack: { chip: 'Paquete', singular: 'paquete', plural: 'paquetes' },
};

export const categoryLabels: Record<ProductCategory, string> = {
  food: 'Alimentos',
  drinks: 'Bebidas',
  dairy: 'Lácteos',
};

// An incomplete count ("12+ productos") is a lower bound: more pages remain.
export function productCountLabel(count: number, isIncomplete = false): string {
  if (isIncomplete) return `${count}+ productos`;
  return count === 1 ? '1 producto' : `${count} productos`;
}

// "+" is not read aloud reliably by screen readers.
export function productCountSpoken(
  count: number,
  isIncomplete = false
): string {
  if (isIncomplete) return `${count} o más productos`;
  return productCountLabel(count);
}

export function unitsWord(count: number): string {
  return count === 1 ? 'unidad' : 'unidades';
}

export function packagingWord(count: number, packaging: Packaging): string {
  const labels = packagingLabels[packaging];
  return count === 1 ? labels.singular : labels.plural;
}

export const expirationLabels = {
  expired: 'Caducado',
  expiredDaysAgo: (days: number) =>
    `Caducó hace ${days} ${days === 1 ? 'día' : 'días'}`,
  today: 'Caduca hoy',
  tomorrow: 'Caduca mañana',
  inDays: (days: number) => `Caduca en ${days} días`,
  inMonths: (months: number) =>
    `Caduca en ${months} ${months === 1 ? 'mes' : 'meses'}`,
};
