import sharp from 'sharp';
import { services } from './pages';

export const aboutPhoto = '/assets/img/entruempelung-1.jpg';
const sources = new Set([aboutPhoto, ...Object.values(services).map(service => service.hero.src)]);

// Only build smaller candidates. The original URL remains the largest size and fallback.
export const photos = await Promise.all([...sources].map(async src => {
    const input = 'public' + src;
    const { width, height } = await sharp(input).metadata();
    const name = src.split('/').pop()!.replace(/\.jpe?g$/, '');
    const variants = [400, 640, 960, 1280]
        .filter(size => size < width * 0.9)
        .map(size => ({ file: name + '-' + size, width: size, input }));

    const candidates = variants.map(v => `/assets/photos/${v.file}.jpg ${v.width}w`);
    candidates.push(`${src} ${width}w`);
    return { variants, attributes: { src, width, height, srcset: candidates.join(', ') } };
}));

export function photoAttributes(src: string) {
    const photo = photos.find(photo => photo.attributes.src === src);
    if (!photo) throw new Error('Missing responsive photo: ' + src);
    return photo.attributes;
}
