import { Banner } from "./banner.model";
import { ApiError } from "../../common/utils/apiError.util";
import redis from "../../common/config/redis";
import {
  BannerListQueryInput,
  CreateBannerInput,
  UpdateBannerInput,
} from "./banner.types";

const BANNERS_CACHE_TTL_SECONDS = 60;
const BANNER_CACHE_TTL_SECONDS = 60;

const invalidateBannersCache = async () => {
  const keys = await redis.keys("banners:*");
  if (keys.length) {
    await redis.del(...keys);
  }
};

/**
 * Public list, e.g. homepage/category banners. Optional filters for the
 * placement slot ("HOME_TOP", "CATEGORY_SIDEBAR", ...), category, and
 * whether only currently-active banners should be returned.
 */
export const getAllBannerList = async (query: BannerListQueryInput = {}) => {
  const { active, category, placement } = query;

  const cacheKey = `banners:${JSON.stringify({ active, category, placement })}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const where: Record<string, unknown> = {
    ...(active !== undefined && { active: active === "true" }),
    ...(category && { category }),
    ...(placement && { placement }),
  };

  const result = await Banner.find(where).sort({ createdAt: -1 });

  await redis.set(
    cacheKey,
    JSON.stringify(result),
    "EX",
    BANNERS_CACHE_TTL_SECONDS,
  );

  return result;
};

export const getBannerById = async (id: string) => {
  const cacheKey = `banner:${id}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const banner = await Banner.findById(id);
  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await redis.set(
    cacheKey,
    JSON.stringify(banner),
    "EX",
    BANNER_CACHE_TTL_SECONDS,
  );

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

  await redis.del(`banner:${id}`);
  await invalidateBannersCache();

  return banner;
};

export const deleteBanner = async (id: string) => {
  const banner = await Banner.findByIdAndDelete(id);
  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await redis.del(`banner:${id}`);
  await invalidateBannersCache();

  return banner;
};
