import { test, expect, jest } from "@jest/globals";
import { when } from "mobx";
import { SingletonLoader } from "./singleton-loader";

test("loads once and caches the successful value", async () => {
    const loader = jest.fn(async () => ({ ok: true as const, value: "ready" }));
    const changed = jest.fn();
    const cache = new SingletonLoader(loader, { onChange: changed });
    expect(cache.getValue()).toBeNull();
    await when(() => cache.cache === "ready");
    expect(cache.getValue()).toBe("ready");
    expect(loader).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith("ready");
});

test("invalidate and refresh load the value again", async () => {
    let value = 0;
    const cache = new SingletonLoader(async () => ({ ok: true as const, value: ++value }));
    cache.getValue();
    await when(() => cache.cache === 1);
    cache.invalidate();
    cache.getValue();
    await when(() => cache.cache === 2);
    cache.refresh();
    await when(() => cache.cache === 3);
    expect(cache.getValue()).toBe(3);
});

test("failure settles loading and remains cached as null", async () => {
    const loader = jest.fn(async () => ({ ok: false as const }));
    const cache = new SingletonLoader(loader);
    cache.getValue();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(cache.isLoading).toBe(false);
    expect(cache.getValue()).toBeNull();
    expect(loader).toHaveBeenCalledTimes(1);
});
