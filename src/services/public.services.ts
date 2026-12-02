/* eslint-disable @typescript-eslint/no-explicit-any */
// Public storefront data, fetched straight from the backend by the browser.
//
// The other service files are Server Actions ("use server"). Next.js runs a
// page's Server Actions one at a time, so a homepage with a dozen sections
// loaded them in a queue, each also making an extra hop through the Next
// server. These functions run in parallel instead. They keep the same names
// and return shapes as the server versions, so a component only changes its
// import. If the browser can't reach the backend (e.g. a CORS or network
// problem), each one falls back to its Server Action, so nothing breaks.
import * as productActions from "./product.services";
import * as categoryActions from "./category.services";
import * as brandActions from "./brand.services";
import * as clientLogoActions from "./clientLogo.services";
import * as faqActions from "./faq.services";
import * as flashSaleActions from "./flashSale.services";
import * as homeCategorySectionActions from "./homeCategorySection.services";
import * as homePromoActions from "./homePromo.services";
import * as sampleWorkActions from "./sampleWork.services";
import * as testimonialActions from "./testimonial.services";
import * as reviewActions from "./review.services";
import * as heroSliderActions from "./heroSlider.services";
import * as siteSettingActions from "./siteSetting.services";
import { API_BASE_URL } from "@/lib/site";
import { ApiResponse } from "@/types/api.types";
import { ICategory } from "@/types/category.types";
import { IBrand } from "@/types/brand.types";
import { IClientLogo } from "@/types/clientLogo.types";
import { IFaqItem } from "@/types/faq.types";
import { IFlashSalePublic } from "@/types/flashSale.types";
import { IHomepageCategorySection } from "@/types/homeCategorySection.types";
import { IHomePromo } from "@/types/homePromo.types";
import { ISampleWork } from "@/types/sampleWork.types";
import { ITestimonial } from "@/types/testimonial.types";
import { ISiteSetting } from "@/types/siteSetting.types";

type Params = Record<string, string | number | boolean | undefined | null>;

class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: any,
  ) {
    super(message);
  }
}

const buildUrl = (path: string, params?: Params) => {
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.append(key, String(value));
    }
  });
  return url.toString();
};

/**
 * GET a public endpoint. `throwOnHttpError` mirrors axios (the server
 * versions built on httpClient throw on 4xx/5xx; the fetch-based ones
 * return the error body). A network/CORS failure runs `fallback` instead.
 */
async function publicGet<T>(
  path: string,
  params: Params | undefined,
  fallback: () => Promise<T>,
  throwOnHttpError = true,
): Promise<T> {
  // Only the browser gains from this; on the server keep the original path
  if (typeof window === "undefined") return fallback();

  let res: Response;
  try {
    res = await fetch(buildUrl(path, params), {
      headers: { Accept: "application/json" },
    });
  } catch {
    return fallback(); // backend unreachable from the browser
  }

  const body = await res.json().catch(() => null);
  if (!res.ok && throwOnHttpError) {
    throw new HttpError(body?.message || `Request failed (${res.status})`, res.status, body);
  }
  return body as T;
}

const dataOf = <T>(res: ApiResponse<T>) => res?.data;

// Products (same as product.services getAllProducts: returns the body as is)
export const getAllProducts = (queryParams?: Record<string, string>) =>
  publicGet<any>("/products", queryParams, () => productActions.getAllProducts(queryParams), false);

// Categories
export const getAllCategories = (queryParams?: Record<string, string>) =>
  publicGet<ApiResponse<ICategory[]>>("/categories", queryParams, () =>
    categoryActions.getAllCategories(queryParams),
  );

export const getCategoryById = (id: string) =>
  publicGet<ApiResponse<ICategory>>(`/categories/${id}`, undefined, () =>
    categoryActions.getCategoryById(id),
  );

// Homepage sections
export const getBrands = () =>
  publicGet<ApiResponse<IBrand[]>>("/brands", undefined, () =>
    brandActions.getBrands().then((data) => ({ data }) as unknown as ApiResponse<IBrand[]>),
  ).then(dataOf);

export const getClientLogos = () =>
  publicGet<ApiResponse<IClientLogo[]>>("/client-logos", undefined, () =>
    clientLogoActions.getClientLogos().then((data) => ({ data }) as unknown as ApiResponse<IClientLogo[]>),
  ).then(dataOf);

export const getPublicFaqs = () =>
  publicGet<ApiResponse<IFaqItem[]>>("/faqs/public", undefined, () => faqActions.getPublicFaqs());

export const getPublicFlashSale = () =>
  publicGet<ApiResponse<IFlashSalePublic>>("/flash-sale/public", undefined, () =>
    flashSaleActions.getPublicFlashSale(),
  );

export const getHomepageCategorySections = (limit?: number) =>
  publicGet<ApiResponse<IHomepageCategorySection[]>>(
    "/home-category-sections/homepage",
    limit ? { limit } : undefined,
    () => homeCategorySectionActions.getHomepageCategorySections(limit),
  );

export const getHomePromo = () =>
  publicGet<ApiResponse<IHomePromo>>("/home-promo", undefined, () =>
    homePromoActions.getHomePromo().then((data) => ({ data }) as unknown as ApiResponse<IHomePromo>),
  ).then(dataOf);

export const getSampleWorks = (): Promise<ISampleWork[]> =>
  publicGet<ApiResponse<ISampleWork[]>>("/sample-works", undefined, () =>
    sampleWorkActions.getSampleWorks().then((data) => ({ data }) as unknown as ApiResponse<ISampleWork[]>),
  )
    .then((res) => res?.data ?? [])
    .catch(() => []);

export const getTestimonials = () =>
  publicGet<ApiResponse<ITestimonial[]>>("/testimonials", undefined, () =>
    testimonialActions.getTestimonials().then((data) => ({ data }) as unknown as ApiResponse<ITestimonial[]>),
  ).then(dataOf);

export const getHeroSliders = () =>
  publicGet<ApiResponse<any>>("/hero-sliders", undefined, () =>
    heroSliderActions.getHeroSliders().then((data) => ({ data }) as unknown as ApiResponse<any>),
  ).then(dataOf);

// Product page
export const getProductReviews = (productId: string) =>
  publicGet<any>(
    `/reviews/product/${productId}`,
    undefined,
    () => reviewActions.getProductReviews(productId),
    false,
  ).catch(() => ({ success: false, message: "Something went wrong" }));

// Chatbot (store phone / WhatsApp / Messenger links)
export const getSiteSettings = () =>
  publicGet<ApiResponse<ISiteSetting>>("/site-settings", undefined, () =>
    siteSettingActions.getSiteSettings(),
  ).catch(() => ({ data: undefined }) as unknown as ApiResponse<ISiteSetting>);
