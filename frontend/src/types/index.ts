export interface InsightDataset {
	id: string;
	kind: string;
	numRows: number;
}

export interface QueryResultRow {
	[key: string]: string | number;
}

export interface ChartProps {
	datasetId: string;
}

export interface UseQueryChartArgs {
	datasetId: string;
	buildQuery: () => unknown;
	labelKey: string;
	valueKey: string;
	limit?: number;
}
