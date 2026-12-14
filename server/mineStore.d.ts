import { MineStock } from '@hanoi-virtual/shared';
export declare class MineStore {
    readonly stock: MineStock;
    private readonly file;
    private timer;
    private lastWrite;
    constructor(dataDir?: string);
    private load;
    /** A haul took ore — persist soon (debounced to one write / 2 s). */
    onChange(): void;
    /** Write now (room dispose / shutdown). */
    flush(): void;
    private write;
}
/** The server-wide singleton — loaded once at boot, shared by every
 *  room/Sim in the process. */
export declare const mineStore: MineStore;
