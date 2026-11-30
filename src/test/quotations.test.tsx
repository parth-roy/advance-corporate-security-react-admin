import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIAL_ACS_DATA } from "@/lib/acs-seed";
import { AcsStoreProvider } from "@/lib/acs-store";
import { AuthProvider } from "@/lib/auth";
import { Route as QuotationsRoute } from "@/routes/quotations";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof URL.createObjectURL === "undefined") {
    URL.createObjectURL = vi.fn(() => "blob:mock-docx");
    URL.revokeObjectURL = vi.fn();
  }
});

function createJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Quotations Module (Monthly Quotation & Exact Word Replica)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("acs_admin_auth_token", "test-jwt-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads Monthly Quotation builder, updates live replica preview, saves, and exports .docx", async () => {
    const savedList: Record<string, any>[] = [];

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = init?.method ?? "GET";

      if (url.endsWith("/api/admin/auth/me")) {
        return createJsonResponse({
          success: true,
          data: {
            user: {
              id: "u1",
              name: "Admin",
              email: "admin@advancecorporatesecurity.com",
              role: "super_admin",
              isActive: true,
            },
          },
        });
      }
      if (url.endsWith("/api/admin/overview")) {
        return createJsonResponse({ success: true, data: INITIAL_ACS_DATA });
      }
      if (url.includes("/api/admin/quotations/next-number")) {
        return createJsonResponse({ success: true, data: { quotationNo: "ACS/QTN/WB/2026-1130-01" } });
      }
      if (url.includes("/api/admin/quotations?") && method === "GET") {
        return createJsonResponse({ success: true, data: savedList });
      }
      if (url.endsWith("/api/admin/quotations") && method === "POST") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        const created = { ...body, id: "qtn-1", createdAt: "2026-11-30T10:00:00Z" };
        savedList.push(created);
        return createJsonResponse({ success: true, data: created }, 201);
      }
      if (url.endsWith("/api/admin/quotations/export-docx") && method === "POST") {
        return new Response(new Blob(["PK-MOCK-DOCX"], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), {
          status: 200,
        });
      }
      return createJsonResponse({ success: true, data: {} });
    });

    const queryClient = new QueryClient();
    const rootRoute = createRootRoute({
      component: () => (
        <AuthProvider>
          <AcsStoreProvider>
            <Outlet />
          </AcsStoreProvider>
        </AuthProvider>
      ),
    });
    const qRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/quotations",
      component: QuotationsRoute.options.component!,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([qRoute]),
      history: createMemoryHistory({ initialEntries: ["/quotations"] }),
      context: { queryClient },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(await screen.findByRole("tab", { name: /Monthly Quotation/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Party \/ Per-Duty Quotation/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /New Monthly Quotation/i }));
    expect(await screen.findByText("Live Word (.docx) Replica Preview")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("To (Recipient / Designation) *"), {
      target: { value: "The Director - Sunrise Enclave" },
    });
    fireEvent.change(screen.getByLabelText("Site Name *"), {
      target: { value: "Sunrise Enclave New Town" },
    });
    fireEvent.change(screen.getByLabelText("Monthly Rate 1"), {
      target: { value: "₹16,500 per person/month" },
    });

    expect(screen.getByText("The Director - Sunrise Enclave")).toBeInTheDocument();
    expect(screen.getByText("₹16,500 per person/month")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Save Quotation/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/quotations"),
        expect.objectContaining({ method: "POST" }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Download Word \(\.docx\)/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/quotations/export-docx"),
        expect.objectContaining({ method: "POST" }),
      );
    });
  });
});
