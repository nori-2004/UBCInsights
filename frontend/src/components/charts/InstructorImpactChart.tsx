import { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import type { ChartProps } from "../../types";
import { SERVER_URL } from "../../config/constants";

export function InstructorImpactChart({ datasetId }: ChartProps) {
	const [selectedDept, setSelectedDept] = useState<string>("");
	const [departments, setDepartments] = useState<string[]>([]);
	const [chartData, setChartData] = useState<{
		labels: string[];
		passData: number[];
		failData: number[];
	}>({
		labels: [],
		passData: [],
		failData: [],
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Load departments on mount
	useEffect(() => {
		const loadDepartments = async () => {
			try {
				const query = {
					WHERE: {},
					OPTIONS: {
						COLUMNS: [`${datasetId}_dept`],
					},
					TRANSFORMATIONS: {
						GROUP: [`${datasetId}_dept`],
						APPLY: [],
					},
				};

				const res = await fetch(`${SERVER_URL}/api/v1/query`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(query),
				});

				const json = await res.json();
				if (res.ok) {
					const depts = json.result.map((r: any) => r[`${datasetId}_dept`]).sort();
					setDepartments(depts);
					if (depts.length > 0) {
						setSelectedDept(depts[0]);
					}
				}
			} catch (err) {
				console.error("Failed to load departments", err);
			}
		};

		if (datasetId) {
			loadDepartments();
		}
	}, [datasetId]);

	// Load instructor data when department changes
	useEffect(() => {
		const fetchData = async () => {
			if (!selectedDept) return;

			setLoading(true);
			setError(null);
			try {
				const query = {
					WHERE: {
						AND: [
							{ IS: { [`${datasetId}_dept`]: selectedDept } },
							{ NOT: { IS: { [`${datasetId}_instructor`]: "" } } },
						],
					},
					OPTIONS: {
						COLUMNS: [`${datasetId}_instructor`, "totalPass", "totalFail"],
						ORDER: { keys: ["totalPass"], dir: "DOWN" },
					},
					TRANSFORMATIONS: {
						GROUP: [`${datasetId}_instructor`],
						APPLY: [
							{ totalPass: { SUM: `${datasetId}_pass` } },
							{ totalFail: { SUM: `${datasetId}_fail` } },
						],
					},
				};

				const res = await fetch(`${SERVER_URL}/api/v1/query`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(query),
				});

				const json = await res.json();
				if (!res.ok) {
					setError(json.error ?? "Query failed");
					return;
				}

				const topInstructors = json.result.slice(0, 10);
				const labels: string[] = [];
				const passData: number[] = [];
				const failData: number[] = [];

				for (const row of topInstructors) {
					const instructor = row[`${datasetId}_instructor`];
					const pass = row.totalPass;
					const fail = row.totalFail;

					// Truncate long names
					labels.push(instructor.length > 20 ? instructor.substring(0, 20) + "..." : instructor);
					passData.push(pass);
					failData.push(fail);
				}

				setChartData({ labels, passData, failData });
			} catch (err: any) {
				setError(err?.message ?? "Network error");
			} finally {
				setLoading(false);
			}
		};

		if (datasetId && selectedDept) {
			fetchData();
		}
	}, [datasetId, selectedDept]);

	const data = {
		labels: chartData.labels,
		datasets: [
			{
				label: "Passed",
				data: chartData.passData,
				backgroundColor: "rgba(34, 197, 94, 0.8)",
				borderColor: "rgba(34, 197, 94, 1)",
				borderWidth: 1,
			},
			{
				label: "Failed",
				data: chartData.failData,
				backgroundColor: "rgba(239, 68, 68, 0.8)",
				borderColor: "rgba(239, 68, 68, 1)",
				borderWidth: 1,
			},
		],
	};

	const options = {
		indexAxis: "y" as const,
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: {
				display: true,
				position: "top" as const,
			},
			title: {
				display: true,
				text: `👨‍🏫 Top ${selectedDept.toUpperCase()} Instructors - Pass/Fail Distribution`,
				font: { size: 18, weight: "bold" as const },
				padding: 20,
			},
			tooltip: {
				callbacks: {
					label: (context: any) => {
						const label = context.dataset.label || "";
						const value = context.parsed.x;
						const total = chartData.passData[context.dataIndex] + chartData.failData[context.dataIndex];
						const percentage = ((value / total) * 100).toFixed(1);
						return `${label}: ${value} students (${percentage}%)`;
					},
				},
			},
		},
		scales: {
			x: {
				stacked: true,
				beginAtZero: true,
				title: { display: true, text: "Number of Students" },
				grid: { color: "rgba(0,0,0,0.05)" },
			},
			y: {
				stacked: true,
				grid: { display: false },
				ticks: {
					autoSkip: false,  
				},
			},
		},
	};

	return (
		<div className="chart-card featured">
			<div className="chart-header">
				<div className="chart-badge impact-badge">Impact</div>
				<p className="chart-subtitle">Instructor effectiveness by student outcomes</p>
			</div>

			{departments.length > 0 && (
				<div className="filter-container">
					<label htmlFor="dept-select" className="filter-label">
						Select Department:
					</label>
					<select
						id="dept-select"
						value={selectedDept}
						onChange={(e) => setSelectedDept(e.target.value)}
						className="filter-select"
					>
						{departments.map((dept) => (
							<option key={dept} value={dept}>
								{dept.toUpperCase()}
							</option>
						))}
					</select>
				</div>
			)}

			{loading && (
				<div className="chart-loading">
					<div className="spinner"></div>
					<p>Analyzing instructor data...</p>
				</div>
			)}
			{error && <div className="chart-error">⚠️ {error}</div>}
			{!loading && !error && chartData.labels.length > 0 && (
				<div className="chart-container">
					<Bar data={data} options={options} />
				</div>
			)}
			{!loading && !error && chartData.labels.length === 0 && (
				<div className="chart-empty">No instructor data for {selectedDept}</div>
			)}
		</div>
	);
}
