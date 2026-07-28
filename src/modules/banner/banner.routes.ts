import { Router } from "express";
import * as BannerServices from "./banner.controller";

const router = Router();
router.get("/", BannerServices.getAllBannerList);
