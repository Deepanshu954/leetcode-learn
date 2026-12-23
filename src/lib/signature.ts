import { sha1Hex } from './hash';

/** What Cloudinary's library signs: the sorted parameters, then the secret, hashed with SHA-1. */
export const textToSign = (params: Record<string, string | number>) =>
  Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

export const signUpload = (params: Record<string, string | number>, secret: string) => sha1Hex(textToSign(params) + secret);
