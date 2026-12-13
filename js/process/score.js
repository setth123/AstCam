export function scoreStars(stars) {
  if (!stars.length) return { count: 0, fwhm: null, roundness: null, score: 0 };
  const median = (values) => { values.sort((a, b) => a - b); const i = Math.floor(values.length / 2); return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2; };
  const fwhm = median(stars.map((star) => star.fwhm));
  const roundness = median(stars.map((star) => star.roundness));
  return { count: stars.length, fwhm, roundness, score: stars.length * roundness / fwhm };
}
