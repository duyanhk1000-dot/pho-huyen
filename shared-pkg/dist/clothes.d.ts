export type ClothSlot = 'top' | 'bottom' | 'acc' | 'bag' | 'shoes';
export interface ClothDef {
    n: string;
    slot: ClothSlot;
    style: string;
    col: string;
    p: number;
    rare?: boolean;
    fame?: number;
}
export declare const CLOTHES: Record<string, ClothDef>;
export declare const SKINS: string[];
export declare const HAIRC: string[];
export declare const HAIR_NAMES: string[];
export interface LookDef {
    skin: number;
    hair: number;
    hairC?: number;
    top: string;
    bottom: string;
    acc?: string;
    /** Shop bag (CLOTHES id with slot 'bag') — null = unequipped. */
    bag?: string | null;
    /** Shop shoes (CLOTHES id with slot 'shoes') — null = back to default. */
    shoes?: string | null;
    design?: string | null;
}
export declare const DEFAULT_LOOK: LookDef;
/** Validate and normalize a look */
export declare function normalizeLook(look: Partial<LookDef>): LookDef;
export declare function randLook(rg?: () => number, police?: boolean): LookDef;
