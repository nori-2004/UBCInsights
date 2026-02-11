import { useState, useEffect } from "react";
import type { InsightDataset } from "../types";
import { SERVER_URL } from "../config/constants";

export function useDatasets() {
	const [datasets, setDatasets] = useState<InsightDataset[]>([]);
	const [selectedId, setSelectedId] = useState<string>("");
	const [loading, setLoading] = useState(false);

	const loadDatasets = async () => {
		try {
			setLoading(true);
			const res = await fetch(`${SERVER_URL}/api/v1/datasets`);
			const json = await res.json();
			setDatasets(json.result ?? []);
			if (json.result?.length > 0 && !selectedId) {
				setSelectedId(json.result[0].id);
			}
		} catch (err) {
			console.error("Failed to load datasets", err);
		} finally {
			setLoading(false);
		}
	};

	const handleRemove = async (id: string) => {
		id = id.trim();
		if (!confirm(`Delete dataset "${id}"? This cannot be undone.`)) return;

		try {
			const res = await fetch(`${SERVER_URL}/api/v1/dataset/${id}`, {
				method: "DELETE",
			});
			const json = await res.json();
			if (!res.ok) {
				alert(`Error: ${json.error}`);
			} else {
				if (selectedId === id) {
					setSelectedId("");
				}
				await loadDatasets();
			}
		} catch (err: any) {
			alert(`Error: ${err?.message}`);
		}
	};

	useEffect(() => {
		loadDatasets();
	}, []);

	return {
		datasets,
		selectedId,
		setSelectedId,
		loading,
		loadDatasets,
		handleRemove,
	};
}
