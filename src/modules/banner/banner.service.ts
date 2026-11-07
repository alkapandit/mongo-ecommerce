import { Banner } from "./banner.model";
import { ApiError } from "../../common/utils/apiError.util";
import {
  cacheGet,
  cacheSet,
  cacheDel,
  cacheInvalidatePattern,
} from "../../common/utils/cache.util";
import {
  BannerListQueryInput,
  CreateBannerInput,
  UpdateBannerInput,
} from "./banner.types";

const BANNERS_CACHE_TTL_SECONDS = 60;
const BANNER_CACHE_TTL_SECONDS = 60;

const invalidateBannersCache = () => cacheInvalidatePattern("banners:*");

/**
 * Public list, e.g. homepage/category banners. Optional filters for the
 * placement slot ("HOME_TOP", "CATEGORY_SIDEBAR", ...), category, and
 * whether only currently-active banners should be returned.
 */
export const getAllBannerList = async (query: BannerListQueryInput = {}) => {
  const { active, category, placement } = query;

  const cacheKey = `banners:${JSON.stringify({ active, category, placement })}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const where: Record<string, unknown> = {
    ...(active !== undefined && { active: active === "true" }),
    ...(category && { category }),
    ...(placement && { placement }),
  };

  const result = await Banner.find(where).sort({ createdAt: -1 });

  await cacheSet(cacheKey, JSON.stringify(result), BANNERS_CACHE_TTL_SECONDS);

  return result;
};

export const getBannerById = async (id: string) => {
  const cacheKey = `banner:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const banner = await Banner.findById(id);
  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await cacheSet(cacheKey, JSON.stringify(banner), BANNER_CACHE_TTL_SECONDS);

  return banner;
};

export const addNewBanner = async (data: CreateBannerInput) => {
  const banner = await Banner.create(data);

  await invalidateBannersCache();

  return banner;
};

export const updateBanner = async (data: UpdateBannerInput) => {
  const { id, ...updates } = data;

  const banner = await Banner.findByIdAndUpdate(id, updates, { new: true });
  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await cacheDel(`banner:${id}`);
  await invalidateBannersCache();

  return banner;
};

export const deleteBanner = async (id: string) => {
  const banner = await Banner.findByIdAndDelete(id);
  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await cacheDel(`banner:${id}`);
  await invalidateBannersCache();

  return banner;
};
