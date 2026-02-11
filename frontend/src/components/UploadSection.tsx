import { useUpload } from "../hooks/useUpload";

interface UploadSectionProps {
	onUploadSuccess: () => void;
}

export function UploadSection({ onUploadSuccess }: UploadSectionProps) {
	const { uploading, error, success, handleUpload } = useUpload(onUploadSuccess);

	return (
		<section className="dataset-section upload-section">
			<h2 className="section-title">📤 Upload Dataset</h2>
			<form onSubmit={handleUpload} className="upload-form">
				<div className="form-group">
					<label htmlFor="dataset-id" className="form-label">
						Dataset Name
					</label>
					<input
						id="dataset-id"
						type="text"
						name="id"
						placeholder="e.g., sections, fall2024, mydata"
						required
						className="form-input"
					/>
					<p className="form-hint">Choose a unique name to identify this dataset</p>
				</div>

				<div className="form-group">
					<label htmlFor="dataset-file" className="form-label">
						Select ZIP File
					</label>
					<input
						id="dataset-file"
						type="file"
						name="file"
						accept=".zip"
						required
						className="form-file"
					/>
					<p className="form-hint">Upload a sections dataset as a .zip file</p>
				</div>

				<input type="hidden" name="kind" value="Sections" />

				<button type="submit" disabled={uploading} className="upload-button">
					{uploading ? "⏳ Uploading..." : "📤 Upload Dataset"}
				</button>
				{error && <div className="error-message">❌ {error}</div>}
				{success && <div className="success-message">✅ {success}</div>}
			</form>
		</section>
	);
}
