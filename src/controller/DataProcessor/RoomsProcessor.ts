import { InsightError } from "../IInsightFacade";
import JSZip from "jszip";
import parse5 from "parse5";
import http from "http";

const BUILDING_TD_CLASSES = {
	title: "views-field-title",
	address: "views-field-field-building-address",
	code: "views-field-field-building-code",
};

const ROOM_TD_CLASSES = {
	number: "views-field-field-room-number",
	seats: "views-field-field-room-capacity",
	furniture: "views-field-field-room-furniture",
	type: "views-field-field-room-type",
	href: "views-field-nothing",
};

type Geo = { lat: number; lon: number };

export type RoomRow = {
	fullname: string;
	shortname: string;
	number: string;
	name: string;
	address: string;
	type: string;
	furniture: string;
	href: string;
	lat: number;
	lon: number;
	seats: number;
};

export default class RoomsProcessor {
	private geoCache = new Map<string, Geo>();

	async isValidStructure(base64Zip: string): Promise<boolean> {
		const JSZip = (await import("jszip")).default;
		let zip;
		try {
			zip = await JSZip.loadAsync(base64Zip, { base64: true });
		} catch {
			throw new InsightError("Invalid dataset: unable to unzip content");
		}

		// AI generated block
		const indexFile = zip.file(/^index\.htm$/i);
		if (indexFile.length === 0) {
			throw new InsightError("Invalid rooms dataset: missing index.htm");
		}

		const hasBuildingFolder = Object.keys(zip.files).some((name) =>
			name.startsWith("campus/discover/buildings-and-classrooms/")
		);
		// AI generated block
		if (!hasBuildingFolder) {
			throw new InsightError("Invalid rooms dataset: missing 'campus/discover/buildings-and-classrooms/' folder");
		}

		return true;
	}

	private async loadZip(base64Zip: string): Promise<JSZip> {
		try {
			return await JSZip.loadAsync(base64Zip, { base64: true });
		} catch {
			throw new InsightError("Invalid dataset: unable to unzip content");
		}
	}

	private async readIndexDoc(zip: JSZip): Promise<any> {
		const file = zip.file(/^index\.htm$/i)?.[0];
		if (!file) throw new InsightError("Missing index.htm at zip root");
		const html = await file.async("text");
		return parse5.parse(html);
	}

	private findAll(node: any, pred: (n: any) => boolean, acc: any[] = []): any[] {
		if (!node) return acc;
		try {
			if (pred(node)) acc.push(node);
			const kids = Array.isArray(node.childNodes) ? node.childNodes : [];
			for (const k of kids) this.findAll(k, pred, acc);
		} catch {
			// ignore malformed nodes
		}
		return acc;
	}

	private getAttr(node: any, name: string): string | undefined {
		if (!node || !Array.isArray(node.attrs)) return undefined;
		const a = node.attrs.find((x: any) => x.name === name);
		return a?.value;
	}

	private classList(node: any): Set<string> {
		if (!node || !node.attrs) {
			return new Set();
		}

		const classAttribute = node.attrs.find((attr: any) => attr.name === "class");

		if (!classAttribute || !classAttribute.value) {
			return new Set();
		}

		const classes = classAttribute.value.split(" ").filter((c: string) => c.trim() !== "");

		return new Set(classes);
	}

	private tableRows(table: any): any[] {
		if (!table) {
			return [];
		}
		const tbody = this.findAll(table, (n) => n.nodeName === "tbody")[0] ?? table;
		const rows = this.findAll(tbody, (n) => n.nodeName === "tr");
		return rows;
	}

	// AI generated block
	private text(node: any): string {
		if (!node) return "";
		if (node.nodeName === "#text") return (node.value ?? "").trim();
		const kids = node.childNodes ?? [];
		return kids
			.map((c: any) => this.text(c))
			.join(" ")
			.replace(/\s+/g, " ")
			.trim();
	}
	// AI generated block

	private findBuildingTable(indexDoc: any): any | null {
		const tables = this.findAll(indexDoc, (n) => n.nodeName === "table");
		for (const table of tables) {
			const tds = this.findAll(table, (n) => n.nodeName === "td");
			const hasTitle = tds.some((td) => this.classList(td).has(BUILDING_TD_CLASSES.title));
			const hasAddress = tds.some((td) => this.classList(td).has(BUILDING_TD_CLASSES.address));
			if (hasTitle && hasAddress) return table;
		}
		return null;
	}

	public extractBuildings(indexDoc: any): Array<{
		fullname: string;
		shortname: string;
		address: string;
		href: string;
	}> {
		const table = this.findBuildingTable(indexDoc);
		if (!table) return [];

		const rows = this.tableRows(table);
		const buildings: any[] = [];

		for (const row of rows) {
			const cells = this.findAll(row, (n) => n.nodeName === "td");

			// use constants here instead of raw strings
			const titleCell = cells.find((td) => this.classList(td).has(BUILDING_TD_CLASSES.title));
			const addressCell = cells.find((td) => this.classList(td).has(BUILDING_TD_CLASSES.address));
			const codeCell = cells.find((td) => this.classList(td).has(BUILDING_TD_CLASSES.code));

			if (!titleCell || !addressCell || !codeCell) continue;

			const linkNode = this.findAll(titleCell, (n) => n.nodeName === "a")[0];
			// AI generated block
			const rawHref = linkNode ? (this.getAttr(linkNode, "href") ?? "") : "";
			const href = rawHref ? rawHref.replace(/^(?:\.?\/)+/, "") : "";
			// AI generated block

			const fullname = linkNode ? this.text(linkNode) : this.text(titleCell);
			const address = this.text(addressCell);
			const shortname = this.text(codeCell);

			if (fullname && shortname && address && href) {
				buildings.push({ fullname, shortname, address, href });
			}
		}

		return buildings;
	}

	// Helpers for finding rooms inside the buildings
	private findRoomTable(doc: any): any | null {
		const tables = this.findAll(doc, (n) => n.nodeName === "table");
		for (const t of tables) {
			const tds = this.findAll(t, (n) => n.nodeName === "td");
			const hasRoomNumber = tds.some((td) => this.classList(td).has(ROOM_TD_CLASSES.number));
			if (hasRoomNumber) return t;
		}
		return null;
	}

	private tdByClass(row: any, cls: string): any | undefined {
		const tds = this.findAll(row, (n) => n.nodeName === "td");
		return tds.find((td) => this.classList(td).has(cls));
	}

	// AI generated block
	private firstAnchorHref(node: any): string {
		if (!node) return "";
		const a = this.findAll(node, (n) => n.nodeName === "a")[0];
		const href = a ? (this.getAttr(a, "href") ?? "") : "";
		return href.replace(/^(?:\.?\/)+/, "");
	}
	// AI generated block

	private toNumber(txt: string): number {
		const n = Number((txt ?? "").trim());
		return Number.isFinite(n) ? n : 0;
	}

	private async fetchGeo(teamNumber: number, address: string): Promise<Geo | null> {
		// check cache first
		if (this.geoCache.has(address)) {
			return this.geoCache.get(address)!;
		}

		const encoded = encodeURIComponent(address);
		const url = `http://cs310.students.cs.ubc.ca:11316/api/v1/project_team${teamNumber}/${encoded}`;

		const geoData: Geo | null = await new Promise((resolve) => {
			http
				.get(url, (res) => {
					let data = "";

					res.on("data", (chunk) => (data += chunk));
					res.on("end", () => {
						try {
							const parsed = JSON.parse(data);
							if (parsed.lat && parsed.lon) {
								const result = { lat: parsed.lat, lon: parsed.lon };
								this.geoCache.set(address, result);
								resolve(result);
							} else {
								resolve(null);
							}
						} catch {
							resolve(null);
						}
					});
				})
				.on("error", () => resolve(null));
		});

		return geoData;
	}

	public async extractRoomsForBuilding(
		building: { fullname: string; shortname: string; address: string; href: string },
		zip: JSZip,
		teamNumber: number
	): Promise<RoomRow[]> {
		const geo = await this.fetchGeo(teamNumber, building.address);
		if (!geo) {
			return [];
		}

		const file = zip.file(building.href);
		if (!file) return [];

		const html = await file.async("text");
		const doc = parse5.parse(html);

		const roomTable = this.findRoomTable(doc);
		if (!roomTable) return [];

		const rows = this.tableRows(roomTable);
		const rooms: any[] = [];

		for (const tr of rows) {
			const tdNumber = this.tdByClass(tr, ROOM_TD_CLASSES.number);
			const tdSeats = this.tdByClass(tr, ROOM_TD_CLASSES.seats);
			const tdType = this.tdByClass(tr, ROOM_TD_CLASSES.type);
			const tdFurn = this.tdByClass(tr, ROOM_TD_CLASSES.furniture);
			const tdHref = this.tdByClass(tr, ROOM_TD_CLASSES.href);

			// skip if critical cells are missing
			if (!tdNumber || !tdSeats || !tdType || !tdFurn || !tdHref) continue;

			const number = this.text(tdNumber);
			const name = `${building.shortname}_${number}`;
			const seats = this.toNumber(this.text(tdSeats));
			const type = this.text(tdType);
			const furniture = this.text(tdFurn);
			const href = this.firstAnchorHref(tdHref);

			rooms.push({
				fullname: building.fullname,
				shortname: building.shortname,
				number,
				name,
				address: building.address,
				type,
				furniture,
				href,
				lat: geo.lat,
				lon: geo.lon,
				seats,
			});
		}

		return rooms;
	}

	public async extractAllRoomsFromZip(base64Zip: string, teamNumber: number) {
		const zip = await this.loadZip(base64Zip);
		const indexDoc = await this.readIndexDoc(zip);

		const buildings = this.extractBuildings(indexDoc);

		const allRooms: any[] = [];

		// AI generated
		for (const b of buildings) {
			const rooms = await this.extractRoomsForBuilding(b, zip, teamNumber);
			allRooms.push(...rooms);
		}
		// AI generated

		return allRooms;
	}
}
