import {
  AddProductInput,
  UpdateProductInput,
  ProductSearchQueryInput,
} from "./product.types";
import { Product } from "./product.model";
import { ApiError } from "../../common/utils/apiError.util";
import redis from "../../common/config/redis";

const PRODUCTS_CACHE_TTL_SECONDS = 60;
const PRODUCT_CACHE_TTL_SECONDS = 60;

const invalidateProductsCache = async () => {
  const keys = await redis.keys("products:*");
  if (keys.length) {
    await redis.del(...keys);
  }
};

export const getAllProducts = async (data: ProductSearchQueryInput) => {
  const {
    search,
    category,
    page = "1",
    limit = "10",
    minPrice,
    maxPrice,
  } = data;

  const pageNumber = Number(page) || 1;
  const limitNumber = Number(limit) || 10;
  const skip = (pageNumber - 1) * limitNumber;

  const min = minPrice ? Number(minPrice) : undefined;
  const max = maxPrice ? Number(maxPrice) : undefined;

  const cacheKey = `products:${JSON.stringify({ search, category, pageNumber, limitNumber, min, max })}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const where: Record<string, unknown> = {
    ...(search && {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ],
    }),

    ...(category && { categoryId: category }),

    ...((min || max) && {
      price: {
        ...(min && { $gte: min }),
        ...(max && { $lte: max }),
      },
    }),
  };

  const [products, total] = await Promise.all([
    Product.find(where)
      .skip(skip)
      .limit(limitNumber)
      .sort({ createdAt: -1 }),
    Product.countDocuments(where),
  ]);

  const result = {
    data: products,
    meta: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };

  await redis.set(
    cacheKey,
    JSON.stringify(result),
    "EX",
    PRODUCTS_CACHE_TTL_SECONDS,
  );

  return result;
};

export const getProductById = async (id: string) => {
  const cacheKey = `product:${id}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, "Product not found!");
  }

  await redis.set(
    cacheKey,
    JSON.stringify(product),
    "EX",
    PRODUCT_CACHE_TTL_SECONDS,
  );

  return product;
};

export const addProducts = async (products: AddProductInput[]) => {
  const docs = products.map((p) => ({
    name: p.name,
    description: p.description ?? null,
    price: p.price,
    discountPrice: p.discountPrice,
    sku: p.sku,
    brand: p.brand,
    stock: p.stock,
    images: p.images,
    tags: p.tags ?? [],
    weight: p.weight,
    dimensions: p.dimensions,
    categoryId: p.categoryId,
    subCategoryId: p.subCategoryId,
    sellerId: p.createdBy,
    isActive: p.isActive ?? true,
    isFeatured: p.isFeatured ?? false,
    variants: (p.variants ?? []).map((variant) => ({
      name: variant.name,
      options: (variant.options ?? []).map((opt) => ({
        value: opt.value,
        price: opt.price ?? null,
        stock: opt.stock ?? null,
      })),
    })),
  }));

  const result = await Product.insertMany(docs);

  await invalidateProductsCache();

  return result;
};

export const updateProduct = async (product: UpdateProductInput) => {
  const existingProduct = await Product.findById(product.id);

  if (!existingProduct) {
    throw new ApiError(404, "Product not found");
  }

  const updatedProduct = await Product.findByIdAndUpdate(
    product.id,
    {
      name: product.name,
      description: product.description ?? null,
      price: product.price,
      discountPrice: product.discountPrice,
      stock: product.stock,
      images: product.images,
      categoryId: product.categoryId,
      isActive: product.isActive,
      ...(product.variants && {
        variants: product.variants.map((variant) => ({
          name: variant.name,
          options: (variant.options ?? []).map((opt) => ({
            value: opt.value,
            price: opt.price ?? null,
            stock: opt.stock ?? null,
          })),
        })),
      }),
    },
    { new: true },
  );

  await redis.del(`product:${product.id}`);
  await invalidateProductsCache();

  return updatedProduct;
};

export const deleteProduct = async (ids: string[]) => {
  if (!ids || ids.length === 0) {
    throw new ApiError(400, "Invalid product Ids!");
  }

  const existingProduct = await Product.find({ _id: { $in: ids } });

  if (
    existingProduct.length <= 0 ||
    existingProduct.length !== ids.length
  ) {
    const missing = ids.filter(
      (id) => !existingProduct.some((p) => p._id.toString() === id),
    );
    throw new ApiError(404, `Products not found: ${missing.join(", ")}`);
  }

  const result = await Product.deleteMany({ _id: { $in: ids } });

  await redis.del(...ids.map((id) => `product:${id}`));
  await invalidateProductsCache();

  return result;
};
