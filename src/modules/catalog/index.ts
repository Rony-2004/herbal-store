export {
  MAX_PRODUCT_IMAGES,
  createProduct,
  deleteProduct,
  getProduct,
  getProductForAdmin,
  getProductsByIds,
  listCategories,
  listProducts,
  listProductsForAdmin,
  reserveStock,
  restoreStock,
  updateProduct,
} from "./service";
export type { Product, StockLine } from "./service";
export { getProductCached, listCategoriesCached, listProductsCached } from "./cached";
