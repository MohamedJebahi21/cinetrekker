// Shared by the application gateway and the optional Supabase Edge gateway.
const allowedEndpoints = [
  /^\/trending\/(?:all|movie|tv|person)\/(?:day|week)$/,
  /^\/search\/(?:multi|movie|tv|person)$/,
  /^\/discover\/(?:movie|tv)$/,
  /^\/genre\/(?:movie|tv)\/list$/,
  /^\/movie\/(?:popular|top_rated|upcoming|now_playing)$/,
  /^\/tv\/(?:popular|top_rated|on_the_air|airing_today)$/,
  /^\/person\/popular$/,
  /^\/(?:movie|tv|person)\/\d+$/,
  /^\/(?:movie|tv)\/\d+\/(?:videos|similar|recommendations|watch\/providers|credits|release_dates|content_ratings|external_ids|images|keywords|reviews)$/,
  /^\/tv\/\d+\/season\/\d+$/,
  /^\/person\/\d+\/(?:combined_credits|movie_credits|tv_credits|images|external_ids)$/,
];

/** @param {string} endpoint */
export function isAllowedTmdbEndpoint(endpoint) {
  return allowedEndpoints.some((pattern) => pattern.test(endpoint));
}
