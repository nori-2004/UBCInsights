import { DepartmentPerformanceChart } from "./charts/DepartmentPerformanceChart";
import { CoursePopularityTrendChart } from "./charts/CoursePopularityTrendChart";
import { InstructorImpactChart } from "./charts/InstructorImpactChart";

interface InsightsSectionProps {
	selectedId: string;
}

export function InsightsSection({ selectedId }: InsightsSectionProps) {
	return (
		<section className="insights-section">
			<h2 className="section-title">📈 Data Insights</h2>
			{!selectedId && (
				<div className="empty-state">
					<p>👆 Select a dataset above to view insights</p>
				</div>
			)}

			{selectedId && (
				<>
					<div className="insight-description">
						<p>
							Explore comprehensive insights about <strong>{selectedId}</strong> dataset through
							interactive visualizations
						</p>
					</div>
					<div className="charts-grid">
						<DepartmentPerformanceChart datasetId={selectedId} />
						<CoursePopularityTrendChart datasetId={selectedId} />
						<InstructorImpactChart datasetId={selectedId} />
					</div>
				</>
			)}
		</section>
	);
}
