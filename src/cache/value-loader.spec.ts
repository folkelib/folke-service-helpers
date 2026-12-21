import { test, expect, jest } from "@jest/globals";
import { when } from "mobx";
import { ValueLoader } from "./value-loader";

test("ValueLoader caches a successful response for the same parameters", async () => {
    const loader = jest.fn(async (id: number) => ({ ok: true as const, value: `value-${id}` }));
    const cache = new ValueLoader(loader);
    expect(cache.getValue(7)).toBeNull();
    await when(() => cache.getValue(7) !== null);
    expect(cache.getValue(7)).toBe("value-7");
    expect(loader).toHaveBeenCalledTimes(1);
});

test("ValueLoader reloads after invalidation", async () => {
    let revision = 0;
    const cache = new ValueLoader<number, [string]>(async () => ({ ok: true as const, value: ++revision }));
    cache.getValue("id");
    await when(() => cache.getValue("id") !== null);
    cache.invalidate();
    expect(cache.getValue("id")).toBeNull();
    await when(() => cache.getValue("id") === 2);
    expect(cache.getValue("id")).toBe(2);
});

test("ValueLoader does not cache failed responses", async () => {
    let calls = 0;
    const cache = new ValueLoader<boolean, [string]>(async () => {
        calls++;
        return { ok: false as const, value: false };
    });
    cache.getValue("id");
    await new Promise((resolve) => setTimeout(resolve, 0));
    cache.getValue("id");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toBe(2);
});

test("ValueLoader refreshes the last successful parameters", async () => {
    let revision = 0;
    const cache = new ValueLoader<number, [string]>(async () => ({ ok: true as const, value: ++revision }));
    cache.getValue("id");
    await when(() => cache.getValue("id") === 1);
    cache.refresh();
    await when(() => cache.getValue("id") === 2);
    expect(revision).toBe(2);
});

test("ValueLoader ignores a stale response after parameters change", async () => {
    const requests = new Map<string, (value: string) => void>();
    const cache = new ValueLoader<string, [string]>((id) => new Promise(resolve => {
        requests.set(id, value => resolve({ ok: true, value }));
    }));
    cache.getValue("old");
    cache.getValue("new");
    requests.get("new")!("new value");
    await when(() => cache.getValue("new") === "new value");
    requests.get("old")!("old value");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(cache.getValue("new")).toBe("new value");
});
