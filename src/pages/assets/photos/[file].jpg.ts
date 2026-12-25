import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { photos } from '../../../data/photos';

export function getStaticPaths() {
    return photos.flatMap(photo => photo.variants.map(({ file, input, width }) => ({
        params: { file },
        props: { input, width },
    })));
}

export const GET: APIRoute = async ({ props }) => {
    const jpeg = await sharp(props.input)
        .resize({ width: props.width })
        .jpeg({ quality: 80, progressive: true })
        .toBuffer();

    return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg' } });
};
