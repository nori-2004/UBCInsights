// src/App.ts
import { Log } from "@ubccpsc310/project-support";
import Server from "./rest/Server";

Log.info("App - starting");

(async (): Promise<void> => {
	const port = 4321;
	const server = new Server(port);
	try {
		await server.start();
		Log.info(`App - server started on port ${port}`);
	} catch (err) {
		Log.error(`App - server failed to start: ${err}`);
	}
})();
