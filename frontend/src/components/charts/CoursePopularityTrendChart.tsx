import { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import type { ChartProps } from "../../types";
import { SERVER_URL, CHART_COLORS } from "../../config/constants";

export function CoursePopularityTrendChart({ datasetId }: ChartProps) {
	const [availableCourses, setAvailableCourses] = useState<string[]>([]);
	const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
	const [trendData, setTrendData] = useState<{ [course: string]: { year: string; count: number }[] }>({});
	const [loading, setLoading] = useState(false);
	const [loadingTrends, setLoadingTrends] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [dropdownOpen, setDropdownOpen] = useState(false);

	// Load available courses on mount
	useEffect(() => {
		const loadCourses = async () => {
			setLoading(true);
			try {
				const query = {
					WHERE: {},
					OPTIONS: {
						COLUMNS: [`${datasetId}_dept`, `${datasetId}_id`, "totalSections"],
						ORDER: { keys: ["totalSections"], dir: "DOWN" },
					},
					TRANSFORMATIONS: {
						GROUP: [`${datasetId}_dept`, `${datasetId}_id`],
						APPLY: [{ totalSections: { COUNT: `${datasetId}_uuid` } }],
					},
				};

				const res = await fetch(`${SERVER_URL}/api/v1/query`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(query),
				});

				const json = await res.json();
				if (res.ok) {
					const courses: string[] = json.result.map(
						(r: any) => `${r[`${datasetId}_dept`].toUpperCase()} ${r[`${datasetId}_id`]}`
					);
					setAvailableCourses(courses);
					const top3 = new Set<string>(courses.slice(0, 3));
					setSelectedCourses(top3);
				}
			} catch (err) {
				console.error("Failed to load courses", err);
			} finally {
				setLoading(false);
			}
		};

		if (datasetId) {
			loadCourses();
		}
	}, [datasetId]);

	// Load trend data when selected courses change
	useEffect(() => {
		const fetchTrendData = async () => {
			if (selectedCourses.size === 0) {
				setTrendData({});
				return;
			}

			setLoadingTrends(true);
			setError(null);
			try {
				const newTrendData: { [course: string]: { year: string; count: number }[] } = {};

				for (const course of Array.from(selectedCourses)) {
					const [dept, courseId] = course.split(" ");

					const query = {
						WHERE: {
							AND: [
								{ IS: { [`${datasetId}_dept`]: dept.toLowerCase() } },
								{ IS: { [`${datasetId}_id`]: courseId } },
							],
						},
						OPTIONS: {
							COLUMNS: [`${datasetId}_year`, "sectionCount"],
							ORDER: { keys: [`${datasetId}_year`], dir: "UP" },
						},
						TRANSFORMATIONS: {
							GROUP: [`${datasetId}_year`],
							APPLY: [{ sectionCount: { COUNT: `${datasetId}_uuid` } }],
						},
					};

					const res = await fetch(`${SERVER_URL}/api/v1/query`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(query),
					});

					const json = await res.json();
					if (res.ok) {
						newTrendData[course] = json.result
							.filter((r: any) => r[`${datasetId}_year`] !== 1900)
							.map((r: any) => ({
								year: String(r[`${datasetId}_year`]),
								count: r.sectionCount,
							}));
					}
				}

				setTrendData(newTrendData);
			} catch (err: any) {
				setError(err?.message ?? "Network error");
			} finally {
				setLoadingTrends(false);
			}
		};

		if (datasetId && selectedCourses.size > 0) {
			fetchTrendData();
		}
	}, [datasetId, selectedCourses]);

	const handleCourseToggle = (course: string) => {
		const newSelected = new Set(selectedCourses);
		if (newSelected.has(course)) {
			newSelected.delete(course);
		} else {
			if (newSelected.size >= 5) {
				alert("Maximum 5 courses can be compared at once");
				return;
			}
			newSelected.add(course);
		}
		setSelectedCourses(newSelected);
	};

	const allYears = Array.from(
		new Set(Object.values(trendData).flatMap((data) => data.map((d) => d.year)))
	).sort();

	const datasets = Array.from(selectedCourses).map((course, idx) => {
		const courseTrend = trendData[course] || [];
		const color = CHART_COLORS[idx % CHART_COLORS.length];

		return {
			label: course,
			data: allYears.map((year) => courseTrend.find((d) => d.year === year)?.count || 0),
			borderColor: color.border,
			backgroundColor: color.bg,
			fill: true,
			tension: 0.4,
			pointRadius: 4,
			pointHoverRadius: 6,
			borderWidth: 2,
		};
	});

	const data = {
		labels: allYears,
		datasets,
	};

	const options = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: {
				display: true,
				position: "top" as const,
				labels: {
					boxWidth: 12,
					padding: 10,
					font: { size: 11 },
				},
			},
			title: {
				display: true,
				text: "📊 Course Popularity Trends",
				font: { size: 18, weight: "bold" as const },
				padding: 15,
			},
			tooltip: {
				callbacks: {
					label: (context: any) => `${context.dataset.label}: ${context.parsed.y} sections`,
				},
			},
		},
		scales: {
			y: {
				beginAtZero: true,
				title: { display: true, text: "Number of Sections" },
				grid: { color: "rgba(0,0,0,0.05)" },
			},
			x: {
				title: { display: true, text: "Year" },
				grid: { display: false },
			},
		},
	};

	return (
		<div className="chart-card featured">
			<div className="chart-header">
				<div className="chart-badge trend-badge">Trends</div>
				<p className="chart-subtitle">Compare enrollment trends across courses (select up to 5)</p>
			</div>

			<div className="course-selector-dropdown">
				<button className="dropdown-toggle" onClick={() => setDropdownOpen(!dropdownOpen)}>
					<span>
						{selectedCourses.size === 0
							? "Select courses..."
							: `${selectedCourses.size} course${selectedCourses.size > 1 ? "s" : ""} selected`}
					</span>
					<span className="dropdown-arrow">{dropdownOpen ? "▲" : "▼"}</span>
				</button>

				{dropdownOpen && (
					<div className="dropdown-menu">
						{loading && (
							<div className="dropdown-loading">
								<div className="spinner-small"></div>
								<span>Loading courses...</span>
							</div>
						)}
						<div className="dropdown-list">
							{availableCourses.map((course) => (
								<label key={course} className="dropdown-item">
									<input
										type="checkbox"
										checked={selectedCourses.has(course)}
										onChange={() => handleCourseToggle(course)}
										className="course-checkbox"
									/>
									<span className="course-label">{course}</span>
								</label>
							))}
						</div>
					</div>
				)}
			</div>

			{loadingTrends && (
				<div className="chart-loading">
					<div className="spinner"></div>
					<p>Loading trend data...</p>
				</div>
			)}
			{error && <div className="chart-error">⚠️ {error}</div>}
			{!loadingTrends && !error && selectedCourses.size === 0 && (
				<div className="chart-empty">
					<p>☝️ Select courses from the dropdown to view trends</p>
				</div>
			)}
			{!loadingTrends && !error && selectedCourses.size > 0 && Object.keys(trendData).length > 0 && (
				<div className="chart-container">
					<Line data={data} options={options} />
				</div>
			)}
		</div>
	);
}
