export interface CropDef {
    n: string;
    e: string;
    seed: string;
    lvl: number;
    grow: number;
    yield: [number, number];
    col: string;
}
export declare const CROPS: Record<string, CropDef>;
export interface FishDef {
    id: string;
    lvl: number;
    w: number;
}
export declare const FISHES: FishDef[];
export declare function pickFishLevel(lv: number, r: () => number): number;
/** Gold zone: 50% own level / 50% level+1; lv7 has no +1, so 100% own. */
export declare function pickGoldLevel(lv: number, r: () => number): number;
/** Pick one fish of the given level by its w weight (one rnd() draw). */
export declare function pickFishInLevel(lv: number, r: () => number): FishDef;
export interface DishDisplay {
    id: string;
    n: string;
    e: string;
}
export declare const DISHES: DishDisplay[];
export interface BizMenuItem {
    id: string;
    n: string;
    e: string;
    ref: number;
    cost: number;
    w: number;
    own?: boolean;
}
export declare const BIZ_MENU: BizMenuItem[];
export declare const NOTES: number[];
export declare const NOTE_COL: Record<number, string>;
export interface JobDef {
    n: string;
    e: string;
    skill: string;
    where: string;
    desc: string;
    unlock: Record<number, string>;
}
export declare const JOBS: Record<string, JobDef>;
export declare const SKILLS: Record<string, string>;
export declare const MAXLV = 10;
export declare const xpNeed: (lv: number) => number;
export declare const JOB_IDS: (keyof typeof JOBS)[];
export declare const SKILL_IDS: string[];
