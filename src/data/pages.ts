import data from './services.json';

export type Breadcrumb = { name: string; url: string };
type Link = { label: string; url: string };

export interface Service {
    h1: string;
    meta_title: string;
    meta_description: string;
    og_image: string;
    breadcrumbs: Breadcrumb[];
    hero: { src: string; alt: string };
    sidebar?: { title: string; items: Link[] };
    heading: string;
    intro_paragraphs: string[];
    detail_heading?: string;
    detail_paragraphs?: string[];
    list_heading?: string;
    list_items?: string[];
    related_services: Link[];
}

export const services: Record<string, Service> = data;
