import type { InsightDataset } from "../types";

interface DatasetSelectionProps {
	datasets: InsightDataset[];
	selectedId: string;
	loading: boolean;
	onSelect: (id: string) => void;
	onRemove: (id: string) => void;
}

export function DatasetSelection({ datasets, selectedId, loading, onSelect, onRemove }: DatasetSelectionProps) {
	return (
		<section className="dataset-section">
			<h2 className="section-title">📊 Select Dataset</h2>
			{loading && (
				<div className="loading-container">
					<div className="spinner"></div>
					<p>Loading datasets...</p>
				</div>
			)}
			{!loading && datasets.length === 0 && (
				<div className="empty-state">
					<p>🗂️ No datasets loaded yet</p>
					<p className="text-muted">Upload a dataset above to get started</p>
				</div>
			)}
			<div className="dataset-grid">
				{datasets.map((d) => (
					<div
						key={d.id}
						className={`dataset-card ${selectedId === d.id ? "active" : ""}`}
						onClick={() => onSelect(d.id)}
					>
						<div className="dataset-header">
							<span className="dataset-icon">📁</span>
							<span className="dataset-name">{d.id}</span>
							<button
								className="remove-button"
								onClick={(e) => {
									e.stopPropagation();
									onRemove(d.id);
								}}
								title="Remove dataset"
							>
								🗑️
							</button>
						</div>
						<div className="dataset-details">
							<span className="badge">{d.kind}</span>
							<span className="badge secondary">{d.numRows.toLocaleString()} rows</span>
						</div>
					</div>
				))}
			</div>
		</section>
	);
}
