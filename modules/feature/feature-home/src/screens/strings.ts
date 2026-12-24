import { connectionErrorCopy } from 'ui-components';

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
  addFavoriteLabel: (name: string) => `Marcar como favorito, ${name}`,
  removeFavoriteLabel: (name: string) => `Quitar de favoritos, ${name}`,
  favoriteAdded: 'Marcado como favorito',
  favoriteRemoved: 'Quitado de favoritos',
  noResults: 'No hay productos que coincidan',
  noSearchResults: (term: string) =>
    `No hay productos que coincidan con «${term}»`,
  clearSearch: 'Borrar búsqueda',
  emptyPantryTitle: 'Tu despensa está vacía',
  emptyPantryCaption: 'Añade tu primer producto para controlar su caducidad',
  addFirstProductButton: 'Añadir producto',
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
  categoryLabel: 'Categoría *',
  categoryAccessibilityLabel: (category: string) =>
    `Categoría, obligatorio, ${category}`,
  categoryTitle: 'Categoría',
  detailsTitle: 'Detalles del producto',
  detailAdd: 'Añadir',
  detailEmpty: 'sin añadir',
  sheetCancel: 'Cancelar',
  sheetDone: 'Listo',
  sheetRemove: 'Quitar',
  contentRowLabel: 'Contenido',
  contentSizeLabel: 'Cantidad',
  contentUnitLabel: 'Unidad',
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
  // The second sentence of the error dialog: `POST /products` is not
  // idempotent, so a timeout may have saved the product after all.
  submitErrorDetail:
    'No se pudo guardar el producto. Lo que escribiste sigue aquí. Puede que sí se haya guardado: mira tu despensa antes de reintentar para no duplicarlo.',
  expiredWarning:
    'Este producto ya está caducado y se guardará en Caducados. Puedes añadirlo igualmente.',
  todayWarning: 'Este producto caduca hoy. Puedes añadirlo igualmente.',
} as const;

// The error dialog of a failed submit. The connection one is not here: it comes
// from `connectionErrorCopy` through `PConnectionError`.
export const submitErrorStrings = {
  serverTitle: 'Algo ha fallado',
  serverMessage: 'No es culpa tuya. Inténtalo de nuevo en unos minutos.',
  retry: 'Reintentar',
  cancel: 'Cancelar',
  // The product was removed on another device: the list is refreshed.
  notFound: 'Este producto ya no está. Hemos actualizado la lista.',
} as const;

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
  removeErrorDetail: 'No se pudo eliminar el producto. Sigue en la lista.',
  addedToExpired: 'Producto añadido a Caducados',
} as const;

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
  failureDetail: (removed: number, total: number) =>
    removed === 0
      ? 'No se eliminó ningún producto caducado. Siguen todos en la lista.'
      : `Se eliminaron ${removed} de ${total} productos caducados. Los demás siguen en la lista.`,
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

// The list failed to load or refresh. The connection copy (icon, "Sin conexión",
// "Revisa tu conexión a internet.") comes from `connectionErrorCopy`, so there
// is one text for it in the whole app.
const LAST_DATA = 'Mostrando los últimos datos cargados.';
export const listErrorStrings = {
  retry: 'Reintentar',
  // Nothing to show: a server failure is not the user's internet.
  failedTitle: submitErrorStrings.serverTitle,
  failedMessage: submitErrorStrings.serverMessage,
  // Over the products the list still serves.
  withProducts: (code: ProductErrorCode) =>
    code === 'offline'
      ? `${connectionErrorCopy.title}. ${connectionErrorCopy.message}`
      : code === 'server'
        ? `El servidor no responde. ${LAST_DATA}`
        : `No se pudo actualizar. ${LAST_DATA}`,
  // `unauthorized` has no retry: trying again cannot fix it.
  unauthorized: 'Tu sesión ya no es válida. Cierra sesión y vuelve a entrar.',
  // The footer of a list whose next page did not load.
  loadMore: (code: ProductErrorCode | null) =>
    code === 'offline'
      ? `${connectionErrorCopy.title}. No se pudieron cargar más productos.`
      : 'No se pudieron cargar más productos.',
} as const;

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
  saveErrorDetail:
    'No se pudieron guardar los cambios. Siguen aquí sin guardar.',
  saved: 'Cambios guardados',
  save: (changeCount: number) => `Guardar cambios (${changeCount})`,
  decreaseLabel: (name: string) => `Disminuir la cantidad de ${name}`,
  increaseLabel: (name: string) => `Aumentar la cantidad de ${name}`,
  removeLabel: (name: string) => `Eliminar ${name}`,
};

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
  other: 'Otros',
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

export const favoriteStrings = {
  field: 'Marcar como favorito',
  fieldHint: 'Se verá en Favoritos',
  fieldWithoutBarcode: 'Escanea el código para poder marcarlo como favorito',
  fieldAlreadyKept: 'Ya está en Favoritos',
  limit:
    'Has llegado al límite de 50 favoritos. Quita alguno para marcar otro.',
  failed: (action: 'add' | 'remove', code: string) => {
    const what = `No se pudo ${action === 'add' ? 'marcar' : 'quitar'} el favorito.`;
    if (code === 'offline') return `Sin conexión. ${what}`;
    if (code === 'server') return `El servidor no responde. ${what}`;
    return `${what} Inténtalo de nuevo.`;
  },
};
