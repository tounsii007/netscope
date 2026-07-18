/**
 * Twitter card image — identical to the Open Graph image. Next.js treats
 * `twitter-image` as a distinct file convention, so we re-export the OG
 * generator (and its `size` / `contentType` / `alt` config) rather than
 * duplicate the layout.
 */
export { default, size, contentType, alt } from "./opengraph-image";
