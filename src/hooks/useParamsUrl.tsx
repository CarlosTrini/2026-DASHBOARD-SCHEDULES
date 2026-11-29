import { useSearchParams } from "next/navigation";

export const useParamsUrl = () => {
    const searchParams = useSearchParams();

    const updateAddParam = (nameParam = '', value = '') => {
        if (!nameParam || !value) return;

        const params = new URLSearchParams(searchParams.toString());
        params.set(nameParam, value);
        updateUrl(params);
    };

    const deleteParam = (nameParam = '') => {
        if (!nameParam) return;

        const params = new URLSearchParams(searchParams.toString());
        params.delete(nameParam);
        updateUrl(params);
    };

    const getParam = (nameParam = '') => {
        return searchParams.get(nameParam);
    };

    const updateUrl = (params: URLSearchParams) => {
        const query = params.toString();

        window.history.replaceState(
            null,
            '',
            query
                ? `${window.location.pathname}?${query}`
                : window.location.pathname
        );
    };

    return {
        getParam,
        updateAddParam,
        deleteParam
    };
};