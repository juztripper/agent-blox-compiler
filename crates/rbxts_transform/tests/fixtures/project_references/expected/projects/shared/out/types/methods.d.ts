export declare const adder: {
    base: number;
    add(n: number): number;
    arrow: (n: number) => number;
    method(n: number): number;
    free: (this: void, n: number) => number;
    nested: {
        first<T extends defined>(value: T, ...rest: Array<T>): T;
    };
};
export declare function makeAdder(base: number): {
    base: number;
    /** Adds a number. */
    add(n: number): number;
};
export declare class Holder {
    adder: {
        base: number;
        add(n: number): number;
    };
    plain: (n: number) => number;
}
export declare const list: {
    add(n: number): number;
}[];
export declare const constant: {
    frozen(n: number): number;
};
export declare const readonlyList: readonly [{
    add(n: number): number;
}];
export declare const byName: Map<string, {
    add(n: number): number;
}>;
export declare const maybe: {
    add(n: number): number;
} | undefined;
export declare const makers: {
    make: () => {
        add(n: number): number;
    };
    several: () => LuaTuple<[number, {
        add(n: number): number;
    }]>;
};
export declare function later(): Promise<{
    add(n: number): number;
}>;
export declare namespace Tools {
    const inner: {
        add(n: number): {
            base: number;
            more(m: number): number;
        };
    };
}
declare const _default: {
    add(n: number): number;
};
export default _default;
