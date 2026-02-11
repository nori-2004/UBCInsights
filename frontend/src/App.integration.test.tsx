import "@testing-library/jest-dom/vitest";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render } from "@testing-library/react";
import { screen, waitFor } from "@testing-library/dom";
import App from "./App";

const mockDatasets = [
	{ id: "sections", kind: "sections", numRows: 2 },
];

describe("App frontend integration", () => {
	beforeEach(() => {
		(globalThis.fetch as any) = vi.fn(async (url: RequestInfo, _options?: RequestInit) => {
			if (typeof url === "string" && url.endsWith("/api/v1/datasets")) {
				return {
					ok: true,
					status: 200,
					json: async () => ({ result: mockDatasets }),
				} as Response;
			}

			return {
				ok: false,
				status: 404,
				json: async () => ({ error: "not mocked" }),
			} as Response;
		});
	});

	afterEach(() => {
		(globalThis.fetch as any) = undefined;
	});

	it("automatically shows dataset IDs returned from the backend", async () => {
		render(<App />);

		await waitFor(() => {
			const matches = screen.getAllByText("sections");
			expect(matches.length).toBeGreaterThan(0);
		});
	});
});
