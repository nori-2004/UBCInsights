import { useCallback } from "react";
import { Bar } from "react-chartjs-2";
import type { ChartProps } from "../../types";
import { useQueryChart } from "../../hooks/useQueryChart";

export function DepartmentPerformanceChart({ datasetId }: ChartProps) {
	const deptKey = `${datasetId}_dept`;
	const avgKey = "avgGrade";

	const buildQuery = useCallback(
		() => ({
			WHERE: {},
			OPTIONS: {
				COLUMNS: [deptKey, avgKey],
				ORDER: { keys: [avgKey], dir: "DOWN" },
			},
			TRANSFORMATIONS: {
				GROUP: [deptKey],
				APPLY: [{ [avgKey]: { AVG: `${datasetId}_avg` } }],
			},
		}),
		[datasetId, deptKey, avgKey]
	);

	const { labels, values, loading, error } = useQueryChart({
		datasetId,
		buildQuery,
		labelKey: deptKey,
		valueKey: avgKey,
		limit: 12,
	});

	const data = {
		labels,
		datasets: [
			{
				label: "Average Grade",
				data: values,
				backgroundColor: values.map(
					(_v, i) => `rgba(${99 + i * 10}, ${102 + i * 5}, ${241 - i * 10}, 0.8)`
				),
				borderColor: values.map((_v, i) => `rgba(${99 + i * 10}, ${102 + i * 5}, ${241 - i * 10}, 1)`),
				borderWidth: 2,
				borderRadius: 8,
			},
		],
	};

	const options = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: { display: false },
			title: {
				display: true,
				text: "🎓 Department Performance Analysis",
				font: { size: 18, weight: "bold" as const },
				padding: 20,
			},
			tooltip: {
				callbacks: {
					label: (context: any) => `Avg Grade: ${context.parsed.y.toFixed(2)}%`,
				},
			},
		},
		scales: {
			y: {
				beginAtZero: true,
				max: 100,
				title: { display: true, text: "Average Grade (%)" },
				grid: { color: "rgba(0,0,0,0.05)" },
			},
			x: {
				title: { display: true, text: "Department" },
				grid: { display: false },
			},
		},
	};

	return (
		<div className="chart-card featured">
			<div className="chart-header">
				<div className="chart-badge">Top Performers</div>
				<p className="chart-subtitle">Departments ranked by average student performance</p>
			</div>
			{loading && (
				<div className="chart-loading">
					<div className="spinner"></div>
					<p>Analyzing department data...</p>
				</div>
			)}
			{error && <div className="chart-error">⚠️ {error}</div>}
			{!loading && !error && labels.length > 0 && (
				<div className="chart-container">
					<Bar data={data} options={options} />
				</div>
			)}
			{!loading && !error && labels.length === 0 && <div className="chart-empty">No data available</div>}
		</div>
	);
}
