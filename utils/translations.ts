
import { common } from './locales/common';
import { tryOn } from './locales/tryOn';
import { pose } from './locales/pose';
import { background } from './locales/background';
import { stylist } from './locales/stylist';
import { product } from './locales/product';
import { video } from './locales/video';
import { tools } from './locales/tools';
import { marketing } from './locales/marketing';
import { material } from './locales/material';
import { imageEdit } from './locales/imageEdit';

export const translations = {
  en: {
    ...common.en,
    ...tryOn.en,
    ...pose.en,
    ...background.en,
    ...stylist.en,
    ...product.en,
    ...video.en,
    ...tools.en,
    ...marketing.en,
    ...material.en,
    ...imageEdit.en,
  },
  zh: {
    ...common.zh,
    ...tryOn.zh,
    ...pose.zh,
    ...background.zh,
    ...stylist.zh,
    ...product.zh,
    ...video.zh,
    ...tools.zh,
    ...marketing.zh,
    ...material.zh,
    ...imageEdit.zh,
  }
};
