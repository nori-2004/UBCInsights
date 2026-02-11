import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "./IInsightFacade";
import QueryValidator from "./query/QueryValidator";
import QueryExecutor from "./query/QueryExecutor";
import DataProcessor from "./DataProcessor/DataProcessor";
import { SectionRow } from "./DataProcessor/DataProcessor";
import { promises as fs } from "fs";
import * as path from "path";
import RoomsProcessor, { RoomRow } from "./DataProcessor/RoomsProcessor";

// path to a folder called "data" relative to working directory
const DATA_DIR = path.join(process.cwd(), "data");
// path to catalog with ids, kind and rows of datasets in data
const CATALOG_PATH = path.join(DATA_DIR, "catalog.json");
const TEAM_NUMBER = 60;

export default class InsightFacade implements IInsightFacade {
	private validator = new QueryValidator();

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		if (!this.isValidId(id)) {
			throw new InsightError("Invalid id: cannot be blank or contain underscores");
		}
		if (!this.isSupportedKind(kind)) {
			throw new InsightError("Invalid kind: only 'sections' or 'rooms' supported");
		}

		// make "data" folder if it doesn't exist, continue otherwise
		await fs.mkdir(DATA_DIR, { recursive: true });
		// get ids from catalog (json file with ids, kinds and num rows)
		const catalog = await this.readCatalog();

		// throw error if duplicate id exists
		if (catalog.some((d: { id: string }) => d.id === id)) {
			throw new InsightError(`Dataset with id '${id}' already exists`);
		}

		// extract valid section, check at least a valid section exists
		let rows: SectionRow[] | RoomRow[] = [];

		if (kind === InsightDatasetKind.Sections) {
			const dp = new DataProcessor();
			rows = await dp.extractValidSections(content);
			if (rows.length === 0) throw new InsightError("Dataset contains no valid sections");
		} else {
			const rp = new RoomsProcessor();
			await rp.isValidStructure(content);
			rows = await rp.extractAllRoomsFromZip(content, TEAM_NUMBER);
			if (rows.length === 0) throw new InsightError("Rooms dataset contains no valid rooms");
		}

		// write sections as json files
		const datasetPath = path.join(DATA_DIR, `${id}.json`);
		await fs.writeFile(datasetPath, JSON.stringify(rows), "utf-8");

		// add the dataset to the catalog
		const entry: InsightDataset = { id, kind, numRows: rows.length };
		const nextCatalog = [...catalog, entry];
		await fs.writeFile(CATALOG_PATH, JSON.stringify(nextCatalog));

		// return ids of loaded data
		return nextCatalog.map((d) => d.id);
	}

	public async removeDataset(id: string): Promise<string> {
		if (!this.isValidId(id)) {
			throw new InsightError("Invalid id: cannot be blank or contain underscores");
		}

		let catalog;
		try {
			catalog = await this.readCatalog();
		} catch {
			throw new InsightError("No Datasets exist!");
		}

		if (!catalog.some((e: any) => e.id === id)) {
			throw new NotFoundError("Dataset Not Found!");
		}

		const datasetPath = path.join(DATA_DIR, `${id}.json`);
		try {
			await fs.unlink(datasetPath);
			// AI generated block
		} catch {
			throw new InsightError(`Failed to delete dataset file`);
		}
		// end of AI generated block

		const next = catalog.filter((e) => e.id !== id);
		await this.writeCatalog(next);
		return id;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// Basic shape checks
		if (query === null || typeof query !== "object") {
			throw new InsightError("Query must be an object");
		}
		const q = query as any;
		if (!("WHERE" in q) || !("OPTIONS" in q)) {
			throw new InsightError("Query must have WHERE and OPTIONS");
		}
		if (!q.OPTIONS || !Array.isArray(q.OPTIONS.COLUMNS) || q.OPTIONS.COLUMNS.length === 0) {
			throw new InsightError("OPTIONS.COLUMNS must be a non-empty array");
		}

		// EBNF/structure validation
		this.validator.validateQuery(q);

		// Collect dataset ids used anywhere in the query
		const ids = new Set<string>();
		const pullId = (k: string) => {
			const i = k.indexOf("_");
			if (i > 0) ids.add(k.slice(0, i));
		};

		// ai help used with this code block
		// walkWhere: traverse the WHERE tree to collect dataset ids and do light shape checks.
		// why: before executing we must confirm the query references exactly ONE dataset id.
		const walkWhere = (node: any) => {
			if (node === null || typeof node !== "object") return;
			const keys = Object.keys(node);
			if (keys.length === 0) return;

			const op = keys[0];
			if (["GT", "LT", "EQ", "IS"].includes(op)) {
				const inner = node[op];
				if (inner && typeof inner === "object") {
					for (const k of Object.keys(inner)) pullId(k);
				}
				return;
			}

			if (op === "NOT") {
				const sub = node[op];
				if (Array.isArray(sub) || sub === null || typeof sub !== "object") {
					throw new InsightError("NOT expects an object");
				}
				walkWhere(sub);
				return;
			}

			if (op === "AND" || op === "OR") {
				const arr = node[op];
				if (!Array.isArray(arr) || arr.length === 0) {
					throw new InsightError(`${op} expects a non-empty array`);
				}
				for (const sub of arr) walkWhere(sub);
				return;
			}

			throw new InsightError(`Unsupported WHERE key: ${op}`);
		};

		walkWhere(q.WHERE);
		for (const c of q.OPTIONS.COLUMNS) pullId(c);
		// end of ai help

		// ORDER can be string or object
		if (q.OPTIONS.ORDER) {
			const order = q.OPTIONS.ORDER;
			if (typeof order === "string") {
				pullId(order);
			} else if (typeof order === "object" && order !== null) {
				const { dir, keys } = order;
				if ((dir !== "UP" && dir !== "DOWN") || !Array.isArray(keys)) {
					throw new InsightError("Invalid ORDER object format");
				}
				for (const k of keys) pullId(k);
			} else {
				throw new InsightError("Invalid ORDER format");
			}
		}
		if (q.TRANSFORMATIONS) {
			const t = q.TRANSFORMATIONS;

			if (Array.isArray(t.GROUP)) {
				for (const g of t.GROUP) pullId(g);
			}

			if (Array.isArray(t.APPLY)) {
				for (const rule of t.APPLY) {
					const applyKey = Object.keys(rule)[0];
					const body = rule[applyKey];
					const op = Object.keys(body)[0];
					const field = body[op];
					pullId(field);
				}
			}
		}

		// Must reference exactly one dataset
		if (ids.size !== 1) {
			throw new InsightError("Query must reference exactly one dataset id");
		}
		const datasetId = [...ids][0];

		// ORDER validation (string or object form)
		const cols: string[] = q.OPTIONS.COLUMNS;
		if (q.OPTIONS.ORDER) {
			const order = q.OPTIONS.ORDER;
			if (typeof order === "string") {
				if (!cols.includes(order)) {
					throw new InsightError("ORDER not in COLUMNS");
				}
			} else if (typeof order === "object" && order !== null) {
				const { dir, keys } = order;
				if ((dir !== "UP" && dir !== "DOWN") || !Array.isArray(keys)) {
					throw new InsightError("Invalid ORDER object format");
				}
				for (const k of keys) {
					if (!cols.includes(k)) {
						throw new InsightError("ORDER key not in COLUMNS");
					}
				}
			} else {
				throw new InsightError("Invalid ORDER format");
			}
		}

		// Load catalog and dataset from disk
		await fs.mkdir(DATA_DIR, { recursive: true });

		let available: InsightDataset[] = [];
		try {
			const txt = await fs.readFile(CATALOG_PATH, "utf8");
			available = JSON.parse(txt) as InsightDataset[];
		} catch {
			available = [];
		}

		const inCatalog = available.find((d) => d.id === datasetId);
		if (!inCatalog) {
			throw new InsightError(`Dataset '${datasetId}' not added`);
		}

		const datasetPath = path.join(DATA_DIR, `${datasetId}.json`);
		let rows: SectionRow[] = [];
		try {
			rows = JSON.parse(await fs.readFile(datasetPath, "utf8")) as SectionRow[];
		} catch {
			throw new InsightError(`Dataset file for '${datasetId}' missing or unreadable`);
		}

		// Run the query
		const executor = new QueryExecutor();
		const result = executor.execute(q, rows);

		// Enforce size cap
		if (result.length > 5000) {
			throw new ResultTooLargeError();
		}

		return result;
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		return this.readCatalog();
	}

	// helpers
	private async readCatalog(): Promise<InsightDataset[]> {
		// AI generated block
		try {
			const txt = await fs.readFile(CATALOG_PATH, "utf8");
			const parsed = JSON.parse(txt);
			return Array.isArray(parsed) ? (parsed as InsightDataset[]) : [];
		} catch {
			return [];
		}
		// AI generated block ends
	}

	private async writeCatalog(catalog: InsightDataset[]) {
		const tmp = CATALOG_PATH + ".tmp";
		await fs.writeFile(tmp, JSON.stringify(catalog), "utf8");
		await fs.rename(tmp, CATALOG_PATH);
	}

	private isValidId(id: string): boolean {
		return id.trim().length !== 0 && !id.includes("_");
	}

	private isSupportedKind(kind: InsightDatasetKind): boolean {
		return kind === InsightDatasetKind.Sections || kind === InsightDatasetKind.Rooms;
	}
}
