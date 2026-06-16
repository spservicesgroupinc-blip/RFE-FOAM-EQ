import { Product, BlogPost } from './types';

export const products: Product[] = [
  {
    id: 1,
    name: "Pro-Force Air Purge Gun",
    category: "Spray Guns",
    price: 1299.00,
    image: "https://picsum.photos/400/400?random=10",
    description: "Lightweight, easy-to-handle air purge gun designed for high-volume residential applications.",
    badge: "Best Seller"
  },
  {
    id: 2,
    name: "R-10 Air Proportioner",
    category: "Machines",
    price: 8900.00,
    image: "https://picsum.photos/400/400?random=11",
    description: "Entry level Starter Machine. A reliable, compact air-driven proportioner perfect for new contractors.",
    badge: "Starter Special"
  },
  {
    id: 3,
    name: "Heated Hose Assembly (50ft)",
    category: "Hoses",
    price: 699.00,
    image: "https://picsum.photos/400/400?random=12",
    description: "Low-pressure heated hose with copper heating element for uniform material viscosity.",
  },
  {
    id: 4,
    name: "Turn-Key Mobile Spray Rig",
    category: "Rigs",
    price: 18900.00,
    image: "https://picsum.photos/400/400?random=13",
    description: "BYOT - Bring your own box truck or trailer starter setup.",
    badge: "BYOT Special"
  },
  {
    id: 5,
    name: "R2 Transfer Pump",
    category: "Pumps",
    price: 749.00,
    image: "https://picsum.photos/400/400?random=14",
    description: "Reliable 2:1 ratio transfer pump constructed from stainless steel for long life.",
  },
  {
    id: 6,
    name: "Gun Service Kit (O-Rings)",
    category: "Parts",
    price: 89.99,
    image: "https://picsum.photos/400/400?random=15",
    description: "Complete seal and O-ring replacement kit to keep your gun firing without downtime.",
  }
];

export const blogPosts: BlogPost[] = [];