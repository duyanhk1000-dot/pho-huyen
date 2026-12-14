export type ItemCategory = 'food' | 'drink' | 'med' | 'tool' | 'vehicle' | 'seed' | 'crop' | 'fish' | 'bait' | 'furn' | 'mat' | 'gift';
export interface ItemEffect {
    hunger?: number;
    thirst?: number;
    energy?: number;
    health?: number;
    mood?: number;
    stamina?: number;
}
export interface ItemDef {
    n: string;
    e: string;
    c: ItemCategory;
    p: number;
    fx?: ItemEffect;
    pawn?: boolean;
    hot?: boolean;
    speed?: number;
    crop?: string;
    w?: number;
    d?: number;
    col?: string;
    tall?: number;
    flat?: boolean;
    glow?: boolean;
    rare?: boolean;
    note?: string;
}
export declare const ITEMS: Record<string, ItemDef>;
/** All item IDs */
export declare const ITEM_IDS: (keyof typeof ITEMS)[];
/** Get item def by ID (with fallback) */
export declare function getItem(id: string): ItemDef;
/** Get item price with demand multiplier (server-authoritative) */
export declare function getPrice(id: string, demand?: number): number;
