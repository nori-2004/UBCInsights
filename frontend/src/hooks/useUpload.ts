import { useState } from "react";
import { SERVER_URL } from "../config/constants";

export function useUpload(onSuccess: () => void) {
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const formData = new FormData(e.currentTarget);
		const id = (formData.get("id") as string).trim();
		const kind = formData.get("kind") as string;
		const file = formData.get("file") as File;

		if (!id || !kind || !file) {
			setError("Please fill all fields");
			return;
		}

		setUploading(true);
		setError(null);
		setSuccess(null);

		try {
			const arrayBuffer = await file.arrayBuffer();
			const res = await fetch(`${SERVER_URL}/api/v1/dataset/${id}/${kind}`, {
				method: "PUT",
				headers: { "Content-Type": "application/x-zip-compressed" },
				body: arrayBuffer,
			});

			const json = await res.json();
			if (!res.ok) {
				setError(json.error ?? "Upload failed");
			} else {
				setSuccess(`Dataset "${id}" uploaded successfully!`);
				onSuccess();
				const form = e.currentTarget;
				if (form) {
					form.reset();
				}
				setTimeout(() => setSuccess(null), 3000);
			}
		} catch (err: any) {
			setError(err?.message ?? "Network error");
		} finally {
			setUploading(false);
		}
	};

	return {
		uploading,
		error,
		success,
		handleUpload,
	};
}
