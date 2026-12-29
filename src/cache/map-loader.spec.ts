import { test, expect } from "@jest/globals";
import { isObservable, when } from "mobx";
import { LoaderResponse, MapLoader } from ".";

test("MapLoader exposes cached entries and supports manual cache updates", async () => {
    const changed: string[] = [];
    const cache = new MapLoader(async (id: number) => ({ ok: true as const, value: `v${id}` }), { onChange: value => changed.push(value) });
    cache.updateCache([1], "manual");
    cache.updateCache([2], "loaded");
    expect(cache.getCached()).toEqual([[[1], "manual"], [[2], "loaded"]]);
    expect(cache.getCached(([id]) => id === 2)).toEqual([[[2], "loaded"]]);
    expect(cache.getCachedValues()).toEqual(["manual", "loaded"]);
    expect(cache.getValue(1)).toBe("manual");
    expect(changed).toEqual([]);
});

test("MapLoader caches failures as null and retries them", async () => {
    let calls = 0;
    const cache = new MapLoader<number, [string]>(async () => {
        calls++;
        return { ok: false };
    });
    cache.getValue("id");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(cache.getValue("id")).toBeNull();
    expect(cache.getCached()).toEqual([]);
    cache.getValue("id");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(calls).toBe(2);
});

test("MapLoader supports readonly observable cache mode", async () => {
    const cache = new MapLoader(async (id: number) => ({ ok: true as const, value: id }), { readonly: true });
    cache.getValue(3);
    await when(() => cache.getValue(3) === 3);
    expect(cache.getCachedValues()).toEqual([3]);
});

test("MapLoader keeps readonly cache values shallow", () => {
    const value = { label: "cached" };
    const deepCache = new MapLoader<{ label: string }, [number]>(
        async () => ({ ok: true as const, value }),
    );
    const readonlyCache = new MapLoader<{ label: string }, [number]>(
        async () => ({ ok: true as const, value }),
        { readonly: true },
    );

    deepCache.updateCache([1], value);
    readonlyCache.updateCache([1], value);

    expect(isObservable(deepCache.cache.get(JSON.stringify([1])))).toBe(true);
    expect(isObservable(readonlyCache.cache.get(JSON.stringify([1])))).toBe(false);
});

test("getValue", async () => {
    // Arrange
    const loader = (id: number) => Promise.resolve({ ok: true, value: id + 1 });
    const serviceCache = new MapLoader(loader);

    // Act
    const result = serviceCache.getValue(15);
    expect(result).toBe(null);
    await when(() => serviceCache.getValue(15) !== null);
    expect(serviceCache.getValue(15)).toBe(16);
});

test("the identifier didn't change", async () => {
    // Arrange
    let serial = 0;

    const service = (x: number): Promise<LoaderResponse<string>> =>
        Promise.resolve({
            value: `_${x + serial++}`,
            ok: true,
        });
    const cache = new MapLoader(service);

    // Act
    const value = cache.getValue(5);

    // Assert
    expect(value).toBeNull();
    await when(() => cache.getValue(5) !== null);
    expect(cache.getValue(5)).toBe("_5");
});

test("the identifier did change", async () => {
    // Arrange
    let serial = 0;

    const service = (x: number): Promise<LoaderResponse<string>> =>
        Promise.resolve({
            value: `_${x + serial++}`,
            ok: true,
        });
    const cache = new MapLoader(service);

    // Act
    const value = cache.getValue(5);

    // Assert
    expect(value).toBeNull();
    await when(() => cache.getValue(5) !== null);
    expect(cache.getValue(5)).toBe("_5");
});

test("the user got connected", async () => {
    // Arrange
    let serial = 0;

    const service = (x: number): Promise<LoaderResponse<string>> =>
        Promise.resolve({
            value: `_${x + serial++}`,
            ok: true,
        });
    const cache = new MapLoader(service);

    // Act
    const value = cache.getValue(5);

    // Assert
    expect(value).toBeNull();
    await when(() => cache.getValue(5) !== null);
    expect(cache.getValue(5)).toBe("_5");
});
