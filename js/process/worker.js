import { decode } from './decode.js';
import { detectStars } from './stars.js';
import { scoreStars } from './score.js';

self.onmessage = async ({ data }) => {
  try {
    const { pixels, width, height } = await decode(data.blob);
    const { stars } = detectStars(pixels, width, height);
    self.postMessage({ result: scoreStars(stars) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
