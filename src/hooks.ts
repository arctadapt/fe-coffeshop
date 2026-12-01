import { useEffect, useState } from 'react';
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, key: string) {
    const [state, setState] = useState<{
        data: T | null;
        error: string;
        loading: boolean;
    }>({ data: null, error: '', loading: true });
    const [retry, setRetry] = useState(0);
    useEffect(() => { const controller = new AbortController(); setState({ data: null, error: '', loading: true }); load(controller.signal).then(data => { if (!controller.signal.aborted)
        setState({ data, error: '', loading: false }); }).catch(error => { if (!controller.signal.aborted)
        setState({ data: null, error: error instanceof Error ? error.message : 'Data tidak dapat dimuat', loading: false }); }); return () => controller.abort(); }, [key, retry]);
    return { ...state, retry: () => setRetry(n => n + 1) };
}
