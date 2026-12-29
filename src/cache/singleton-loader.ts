import { observable, action, computed, makeObservable } from "mobx";
import { LoaderOptions, LoaderResponse } from "./options";

export class SingletonLoader<TValue> {
    cache: TValue | null = null;
    private loaded = false;
    private loading = false;
    allowNotIdentified = false;

    constructor(
        private loader: () => Promise<LoaderResponse<TValue>>,
        private options?: LoaderOptions<TValue>,
    ) {
        makeObservable<typeof this, "loaded" | "setValue">(this, {
            cache: observable,
            loaded: observable,
            refresh: action,
            invalidate: action,
            isLoading: computed,
            setValue: action,
        });
    }

    /** Call this only in a @computed or in a render() with @observer */
    getValue(): TValue | null {
        if (this.loaded) {
            return this.cache;
        }
        if (this.loading) {
            return this.cache;
        }

        this.load();
        return null;
    }

    private load() {
        this.loading = true;
        this.loader().then((x) => {
            if (!x.ok) {
                this.setValue(null);
            } else {
                this.setValue(x.value);
            }
        });
    }

    refresh() {
        if (this.loaded) this.load();
    }

    invalidate() {
        this.loaded = false;
    }

    get isLoading() {
        return this.loading;
    }

    protected setValue(value: TValue | null) {
        if (this.loading) {
            this.cache = value;
            this.loading = false;
            this.loaded = true;
            if (this.options?.onChange && value) this.options.onChange(value);
        }
    }
}
