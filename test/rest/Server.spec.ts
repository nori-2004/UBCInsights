import { expect } from "chai";
import * as fs from "fs";
import * as path from "path";
import supertest from "supertest";
import Server from "../../src/rest/Server";

describe("Server integration tests", function () {
	this.timeout(10000);

	const PORT = 4321;
	let server: Server;
	let request: any;

	before(async () => {
		// start the server
		server = new Server(PORT);
		await server.start();
		request = supertest(`http://localhost:${PORT}`);
	});

	after(async () => {
		try {
			if (server) {
				await server.stop();
			}
		} catch (err) {
			// Ignore cleanup errors - server might already be stopped
			console.log("Server cleanup skipped (already stopped)");
		}
	});

	it("PUT /api/v1/dataset should add a sections dataset", async () => {
		const zipPath = path.join(__dirname, "..", "resources", "archives", "small_valid.zip");
		const zipBuffer = fs.readFileSync(zipPath);

		const res = await request
			.put("/api/v1/dataset/sections/Sections")
			.set("Content-Type", "application/x-zip-compressed")
			.send(zipBuffer);

		expect(res.status).to.equal(200);
		expect(res.body).to.have.property("result");
		expect(res.body.result).to.be.an("array");
		expect(res.body.result).to.include("sections");
	});

	it("GET /api/v1/datasets should list the added dataset", async () => {
		const res = await request.get("/api/v1/datasets");

		expect(res.status).to.equal(200);
		expect(res.body).to.have.property("result");
		expect(res.body.result).to.be.an("array");

		const ids = res.body.result.map((d: any) => d.id);
		expect(ids).to.include("sections");
	});

	it("POST /api/v1/query should return results for a valid query", async () => {
		const query = {
			WHERE: {},
			OPTIONS: {
				COLUMNS: ["sections_dept", "sections_id"],
			},
		};

		const res = await request.post("/api/v1/query").set("Content-Type", "application/json").send(query);

		expect(res.status).to.equal(200);
		expect(res.body).to.have.property("result");
		expect(res.body.result).to.be.an("array");
		expect(res.body.result.length).to.be.greaterThan(0);

		for (const row of res.body.result) {
			expect(row).to.have.property("sections_dept");
			expect(row).to.have.property("sections_id");
			expect(row.sections_dept).to.be.a("string");
			expect(row.sections_id).to.be.a("string");
		}
	});

	it("DELETE /api/v1/dataset should remove the dataset", async () => {
		const resDelete = await request.delete("/api/v1/dataset/sections");
		expect(resDelete.status).to.equal(200);
		expect(resDelete.body).to.have.property("result");

		const resList = await request.get("/api/v1/datasets");
		expect(resList.status).to.equal(200);
		const ids = resList.body.result.map((d: any) => d.id);
		expect(ids).to.not.include("sections");
	});
});
