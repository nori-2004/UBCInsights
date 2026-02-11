import { InsightError } from "../IInsightFacade";
import JSZip from "jszip";

export type SectionRow = {
	id: string;
	Course: string;
	Title: string;
	Professor: string;
	Subject: string;
	Year: number;
	Avg: number;
	Pass: number;
	Fail: number;
	Audit: number;
};

export default class DataProcessor {
	async extractValidSections(base64Zip: string): Promise<SectionRow[]> {
		let zip: JSZip;
		try {
			zip = await JSZip.loadAsync(base64Zip, { base64: true });
		} catch {
			throw new InsightError("Invalid dataset: unable to unzip content");
		}

		// AI generated block
		const hasCoursesDir = Object.keys(zip.files).some((name) => name.startsWith("courses/"));
		if (!hasCoursesDir) {
			throw new InsightError("Invalid dataset: missing 'courses/' folder in zip");
		}
		// AI generated block ends
		const files = zip.file(/^courses\/[^/]+$/i);
		if (files.length === 0) {
			throw new InsightError("Invalid dataset: courses folder is empty");
		}

		const out: SectionRow[] = [];

		// AI Generated Block
		for (const f of files) {
			let parsed: any;
			try {
				const txt = await f.async("text");
				parsed = JSON.parse(txt);
			} catch {
				continue; // skip malformed (empty result)
			}

			const rows: any[] = Array.isArray(parsed?.result) ? parsed.result : [];
			if (rows.length === 0) continue;

			for (const r of rows) {
				if (this.isValidSection(r)) {
					out.push(this.normalize(r));
				}
			}
		}

		// End of AI generated block

		return out;
	}

	// helpers

	private isValidSection(section: any): boolean {
		if (typeof section !== "object" || section === null) {
			return false;
		}

		const required = ["id", "Course", "Title", "Professor", "Subject", "Year", "Avg", "Pass", "Fail", "Audit"];

		for (const key of required) {
			if (!(key in section)) {
				return false;
			}
			if (section[key] === null || section[key] === undefined) {
				return false;
			}
		}

		return true;
	}

	// AI generated block
	private normalize(row: any): SectionRow {
		const isOverall = typeof row.Section === "string" && row.Section.toLowerCase() === "overall";
		const parsedYear = Number(row.Year);
		const year = isOverall ? 1900 : Number.isFinite(parsedYear) ? parsedYear : 1900;
		return {
			id: String(row.id),
			Course: String(row.Course),
			Title: String(row.Title),
			Professor: String(row.Professor),
			Subject: String(row.Subject),
			Year: Number.isFinite(year) ? year : 1900,
			Avg: Number(row.Avg),
			Pass: Number(row.Pass),
			Fail: Number(row.Fail),
			Audit: Number(row.Audit),
		};
	}
	// AI generated block ends
}
