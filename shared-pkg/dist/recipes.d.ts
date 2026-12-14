export interface CraftRecipe {
    id: string;
    out: string;
    mat: Record<string, number>;
    lv: number;
}
export interface CookRecipe {
    id: string;
    out: string;
    mat: Record<string, number>;
    lv: number;
    job?: {
        [skill: string]: number;
    };
}
export declare const CRAFT_RECIPES: CraftRecipe[];
export declare const COOK_RECIPES: CookRecipe[];
export declare const TOPICS: string[];
export declare const DAYNAMES: string[];
export declare const ITEM_CAT: Record<string, string>;
export declare function getDayName(day: number): string;
export declare function getItemCategoryLabel(cat: string): string;
