export interface CreateBannerInput {
  imageUrl: string;
  category: string;
  placement: string;
  active?: boolean;
}

export interface UpdateBannerInput {
  id: string;
  imageUrl?: string;
  category?: string;
  placement?: string;
  active?: boolean;
}

export interface BannerListQueryInput {
  active?: "true" | "false";
  category?: string;
  placement?: string;
}
