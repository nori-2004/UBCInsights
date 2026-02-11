import { useState, useEffect, useMemo } from "react";
import type { QueryResultRow, UseQueryChartArgs } from "../types";
import { SERVER_URL } from "../config/constants";

export function useQueryChart({ datasetId, buildQuery, labelKey, valueKey, limit = 10 }: UseQueryChartArgs) {
	const [labels, setLabels] = useState<string[]>([]);
	const [values, setValues] = useState<number[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const queryString = useMemo(() => JSON.stringify(buildQuery()), [buildQuery]);

	useEffect(() => {
		const runQuery = async () => {
			setLoading(true);
			setError(null);
			try {
				const body = JSON.parse(queryString);
				const res = await fetch(`${SERVER_URL}/api/v1/query`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				});
				const json = await res.json();
				if (!res.ok) {
					setError(json.error ?? "Query failed");
					setLabels([]);
					setValues([]);
					return;
				}
				const rows: QueryResultRow[] = json.result ?? [];
				const limited = rows.slice(0, limit);
				setLabels(limited.map((r) => String(r[labelKey])));
				setValues(
					limited.map((r) => {
						const v = r[valueKey];
						return typeof v === "number" ? v : Number(v);
					})
				);
			} catch (err: any) {
				setError(err?.message ?? "Network error");
				setLabels([]);
				setValues([]);
			} finally {
				setLoading(false);
			}
		};

		if (datasetId) {
			void runQuery();
		}
	}, [datasetId, queryString, labelKey, valueKey, limit]);

	return { labels, values, loading, error };
}
