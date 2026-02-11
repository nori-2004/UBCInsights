import "./App.css";
import "./config/chartConfig";
import { Hero } from "./components/Hero";
import { UploadSection } from "./components/UploadSection";
import { DatasetSelection } from "./components/DatasetSelection";
import { InsightsSection } from "./components/InsightsSection";
import { useDatasets } from "./hooks/useDatasets";

function App() {
	const { datasets, selectedId, setSelectedId, loading, loadDatasets, handleRemove } = useDatasets();

	return (
		<div className="app-container">
			<Hero />

			<div className="main-content">
				<UploadSection onUploadSuccess={loadDatasets} />

				<DatasetSelection
					datasets={datasets}
					selectedId={selectedId}
					loading={loading}
					onSelect={setSelectedId}
					onRemove={handleRemove}
				/>

				<InsightsSection selectedId={selectedId} />
			</div>
		</div>
	);
}

export default App;
