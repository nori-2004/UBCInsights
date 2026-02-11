import express, { Application, Request, Response } from "express";
import cors from "cors";
import { Log } from "@ubccpsc310/project-support";
import InsightFacade from "../controller/InsightFacade";
import { InsightDatasetKind } from "../controller/IInsightFacade";

export default class Server {
	private readonly port: number;
	private readonly express: Application;
	private server: any;
	private readonly facade: InsightFacade;

	constructor(port: number) {
		this.port = port;
		this.express = express();
		this.facade = new InsightFacade();
		this.configureMiddleware();
		this.registerRoutes();
	}

	private configureMiddleware(): void {
		this.express.use(express.json());
		this.express.use(express.raw({ type: "application/*", limit: "10mb" }));
		this.express.use(cors());
	}

	private registerRoutes(): void {
		// for debugging
		this.express.get("/echo/:msg", (req: Request, res: Response): void => {
			const msg = req.params.msg;
			res.status(200).json({ result: `${msg}...${msg}` });
		});

		// Add dataset
		this.express.put("/api/v1/dataset/:id/:kind", async (req: Request, res: Response): Promise<void> => {
			const id = req.params.id;
			const kindParam = req.params.kind as keyof typeof InsightDatasetKind;

			try {
				const kind = InsightDatasetKind[kindParam];
				if (!kind) {
					res.status(400).json({ error: "Invalid kind" });
					return;
				}

				const content = (req.body as Buffer).toString("base64");
				const result = await this.facade.addDataset(id, content, kind);

				res.status(200).json({ result });
			} catch (err: any) {
				res.status(400).json({ error: err?.message ?? String(err) });
			}
		});

		// Remove dataset
		this.express.delete("/api/v1/dataset/:id", async (req: Request, res: Response): Promise<void> => {
			const id = req.params.id;
			try {
				const result = await this.facade.removeDataset(id);
				res.status(200).json({ result });
			} catch (err: any) {
				res.status(400).json({ error: err?.message ?? String(err) });
			}
		});

		// List datasets
		this.express.get("/api/v1/datasets", async (_req: Request, res: Response): Promise<void> => {
			try {
				const result = await this.facade.listDatasets();
				res.status(200).json({ result });
			} catch (err: any) {
				res.status(500).json({ error: err?.message ?? String(err) });
			}
		});

		// Run a query
		this.express.post("/api/v1/query", async (req: Request, res: Response): Promise<void> => {
			const query = req.body;
			try {
				const result = await this.facade.performQuery(query);
				res.status(200).json({ result });
			} catch (err: any) {
				res.status(400).json({ error: err?.message ?? String(err) });
			}
		});
	}

	public start(): Promise<void> {
		return new Promise((resolve, reject) => {
			this.server = this.express
				.listen(this.port, () => {
					Log.info(`Server listening on port: ${this.port}`);
					resolve();
				})
				.on("error", (err: any) => {
					Log.error(`Server start error: ${err}`);
					reject(err);
				});
		});
	}

	public stop(): Promise<void> {
		return new Promise((resolve, reject) => {
			if (!this.server) {
				resolve();
				return;
			}
			this.server.close((err: any) => {
				if (err) {
					reject(err);
				} else {
					resolve();
				}
			});
		});
	}
}
