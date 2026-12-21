import { test, expect, jest } from "@jest/globals";
import { when } from "mobx";
import { ArrayLoader, LoaderResponse } from "./index";

type Item = { id: number; label: string };
class TestArrayLoader extends ArrayLoader<Item, string> {
    update(item: Item) { this.updateValue(item); }
    delete(item: Item) { this.deleteValue(item); }
}

test("loads values, reuses cached objects and notifies for new values", async () => {
    const existing = { id: 1, label: "old" };
    const changed = jest.fn();
    const load = jest.fn(async (_key: string): Promise<LoaderResponse<Item[]>> => ({
        ok: true,
        value: [{ id: 1, label: "updated" }, { id: 2, label: "new" }],
    }));
    const cache = new TestArrayLoader([existing], load, { onChange: changed });
    expect(cache.getValue("key")).toBeNull();
    await when(() => cache.getValue("key")?.length === 2);
    const result = cache.getValue("key")!;
    expect(result[0]).toBe(existing);
    expect(existing.label).toBe("updated");
    expect(changed).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(1);
    expect(cache.getValue("key")).toBe(result);
});

test("updates and deletes cached items from the current result", async () => {
    const cache = new TestArrayLoader([], async () => ({ ok: true as const, value: [
        { id: 1, label: "one" }, { id: 2, label: "two" },
    ] }));
    cache.getValue("key");
    await when(() => cache.getValue("key")?.length === 2);
    cache.update({ id: 1, label: "changed" });
    expect(cache.getValue("key")?.[0].label).toBe("changed");
    cache.delete({ id: 2, label: "two" });
    expect(cache.getValue("key")?.map(x => x.id)).toEqual([1]);
});

test("failed loads do not populate the result", async () => {
    const load = jest.fn(async () => ({ ok: false as const }));
    const cache = new TestArrayLoader([], load);
    cache.getValue("key");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(cache.getValue("key")).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
});
