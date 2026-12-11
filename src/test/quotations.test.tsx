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
import { AppShell } from "@/components/acs/AppShell";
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
  if (typeof window.matchMedia === "undefined") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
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

function setupMockFetch() {
  const savedList: Record<string, any>[] = [];

  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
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
      return createJsonResponse({ success: true, data: { quotationNo: "ACS/QTN/WB/2026-1201-01" } });
    }
    if (url.includes("/api/admin/quotations?") && method === "GET") {
      return createJsonResponse({ success: true, data: savedList });
    }
    if (url.endsWith("/api/admin/quotations") && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}"));
      const created = { ...body, id: `qtn-${savedList.length + 1}`, createdAt: "2026-12-01T10:00:00Z" };
      savedList.push(created);
      return createJsonResponse({ success: true, data: created }, 201);
    }
    if (url.endsWith("/api/admin/quotations/export-docx") && method === "POST") {
      return new Response(
        new Blob(["PK-MOCK-DOCX"], {
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        }),
        { status: 200 }
      );
    }
    return createJsonResponse({ success: true, data: {} });
  });
}

function renderQuotationsRoute(initialUrl = "/quotations", withAppShell = false) {
  const queryClient = new QueryClient();
  const rootRoute = createRootRoute({
    component: () => (
      <AuthProvider>
        <AcsStoreProvider>
          {withAppShell ? (
            <AppShell>
              <Outlet />
            </AppShell>
          ) : (
            <Outlet />
          )}
        </AcsStoreProvider>
      </AuthProvider>
    ),
  });
  const qRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/quotations",
    validateSearch: QuotationsRoute.options.validateSearch,
    component: QuotationsRoute.options.component!,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([qRoute]),
    history: createMemoryHistory({ initialEntries: [initialUrl] }),
    context: { queryClient },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
  return router;
}

describe("Quotations Module (Monthly, Per Day Basis & Security Guard Sections + Sidebar Dropdown)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("acs_admin_auth_token", "test-jwt-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Finance -> Quotations sidebar dropdown with all 3 quotation sections and loads Monthly builder", async () => {
    const fetchMock = setupMockFetch();
    renderQuotationsRoute("/quotations?type=monthly", true);

    expect(await screen.findByRole("link", { name: "Monthly Quotation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Per Day Basis Quotation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Only For Security Guard Quotation" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /New Monthly Quotation/i }));
    expect(await screen.findByText("Live Word (.docx) Replica Preview")).toBeInTheDocument();
    expect(screen.getByTestId("quotation-editor-pane").className).toContain("xl:overscroll-y-contain");
    expect(screen.getByTestId("quotation-preview-pane").className).toContain("xl:overscroll-contain");

    // Enlarged ACS logo (+65%) & universal non-editable Head Office footer
    const logoImg = screen.getByAltText("Advance Corporate Security");
    expect(logoImg.className).toContain("h-[132px]");
    expect(screen.getAllByText(/advancecorporatesecurityj@gmail\.com/i).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("TO value"), {
      target: { value: "The Director - Sunrise Enclave" },
    });
    fireEvent.change(screen.getByLabelText("SITE value"), {
      target: { value: "Sunrise Enclave New Town" },
    });
    fireEvent.change(screen.getByLabelText("Monthly Rate 1"), {
      target: { value: "₹16,500 per person/month" },
    });
    // Edit Closing Line
    fireEvent.change(screen.getByLabelText("Closing Line"), {
      target: { value: "Awaiting your kind approval." },
    });

    expect(screen.getByText("The Director - Sunrise Enclave")).toBeInTheDocument();
    expect(screen.getByText("₹16,500 per person/month")).toBeInTheDocument();
    expect(screen.getByText("Awaiting your kind approval.")).toBeInTheDocument();

    // Toggle OFF MOBILE via tick mark and Add Custom top field
    fireEvent.click(screen.getByLabelText("Toggle MOBILE"));
    expect(screen.queryByText("7720046671")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Add Field/i }));
    fireEvent.change(screen.getByLabelText("Field label 10"), {
      target: { value: "GSTIN NO." },
    });
    fireEvent.change(screen.getByLabelText("GSTIN NO. value"), {
      target: { value: "19ABCDE1234F1Z5" },
    });
    expect(screen.getByText("19ABCDE1234F1Z5")).toBeInTheDocument();

    // Insert a commercial rate row immediately after row 1 (becomes Service 2)
    fireEvent.click(screen.getByLabelText("Insert row after service 1"));
    fireEvent.change(screen.getByLabelText("Service 2"), {
      target: { value: "Armed Guard Inserted" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Save Quotation/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/quotations"),
        expect.objectContaining({ method: "POST" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Download Word \(\.docx\)/i }));
    await waitFor(() => {
      const exportCall = fetchMock.mock.calls.find(([u]) =>
        String(u).includes("/api/admin/quotations/export-docx")
      );
      expect(exportCall).toBeTruthy();
      const exportedBody = JSON.parse(String(exportCall?.[1]?.body ?? "{}"));
      expect(exportedBody.closingText).toBe("Awaiting your kind approval.");
      expect(exportedBody.metaFields.find((f: { id: string }) => f.id === "mobile")?.enabled).toBe(false);
      expect(exportedBody.metaFields.some((f: { label: string; value: string }) => f.label === "GSTIN NO." && f.value === "19ABCDE1234F1Z5")).toBe(true);
      expect(exportedBody.rateItems[1]?.serviceName).toBe("Armed Guard Inserted");
    });
  });

  it("supports Per Day Basis Quotation with editable 1..N columns, insert-row-below, COMMERCIAL RATE only, and .docx export", async () => {
    const fetchMock = setupMockFetch();
    renderQuotationsRoute("/quotations?type=per-day");

    fireEvent.click(await screen.findByRole("button", { name: /New Per Day Basis Quotation/i }));
    expect(await screen.findByText(/Live A4 Quotation Preview \(Per Day Basis\)/i)).toBeInTheDocument();
    expect(screen.getByTestId("quotation-editor-pane").className).toContain("xl:overscroll-y-contain");
    expect(screen.getByTestId("quotation-preview-pane").className).toContain("xl:overscroll-contain");
    expect(screen.getByAltText("ACS Logo").className).toContain("h-[112px]");
    expect(screen.getByText("COMMERCIAL RATE")).toBeInTheDocument();
    expect(screen.queryByText(/COST BREAKDOWN/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("TO value"), {
      target: { value: "Metro Facility Services Ltd." },
    });
    fireEvent.change(screen.getByLabelText("SITE value"), {
      target: { value: "Salt Lake Sector V, Kolkata" },
    });
    fireEvent.click(screen.getByLabelText("Toggle BASE DUTY"));
    fireEvent.click(screen.getByRole("button", { name: /Add Column/i }));
    expect(screen.getByText(/Manpower Columns \(3\) — Editable/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Column 3 header"), {
      target: { value: "PATROL OFFICER" },
    });
    expect(screen.getByText("PATROL OFFICER")).toBeInTheDocument();

    // Insert row directly after row 2
    fireEvent.click(screen.getByLabelText("Insert row after row 2"));
    fireEvent.change(screen.getByLabelText("Row 3 particulars"), {
      target: { value: "UNIFORM & KIT ALLOWANCE" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Download Word \(\.docx\)/i }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u]) => String(u).includes("/api/admin/quotations/export-docx"));
      expect(call).toBeTruthy();
      const body = JSON.parse(String(call?.[1]?.body ?? "{}"));
      expect(body.quotationType).toBe("PER_DAY");
      expect(body.roleColumns.length).toBe(3);
      expect(body.roleColumns[2]).toBe("PATROL OFFICER");
      expect(body.breakdownRows[2]?.particulars).toBe("UNIFORM & KIT ALLOWANCE");
      expect(body.metaFields.find((f: { id: string }) => f.id === "baseDuty")?.enabled).toBe(false);
    });

    // Reduce down to 1 editable column cleanly
    fireEvent.click(screen.getByLabelText("Remove column 3"));
    fireEvent.click(screen.getByLabelText("Remove column 2"));
    expect(screen.getByText(/Manpower Columns \(1\) — Editable/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Remove column 1")).toBeDisabled();
  });

  it("supports Only For Security Guard Quotation with insert-row-below, COMMERCIAL RATE only, and .docx export", async () => {
    const fetchMock = setupMockFetch();
    renderQuotationsRoute("/quotations?type=security-guard");

    fireEvent.click(await screen.findByRole("button", { name: /New Security Guard Quotation/i }));
    expect(await screen.findByText(/Live A4 Quotation Preview \(Only For Security Guard\)/i)).toBeInTheDocument();
    expect(screen.getByTestId("quotation-editor-pane").className).toContain("xl:overscroll-y-contain");
    expect(screen.getByTestId("quotation-preview-pane").className).toContain("xl:overscroll-contain");
    expect(screen.getByAltText("ACS Logo").className).toContain("h-[112px]");
    expect(screen.getByText("COMMERCIAL RATE")).toBeInTheDocument();
    expect(screen.queryByText(/COST BREAKDOWN/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("TO value"), {
      target: { value: "Mr. Biswajit Mondal" },
    });
    // Enable SITE field (starts unchecked on Security Guard template)
    fireEvent.click(screen.getByLabelText("Toggle SITE"));
    fireEvent.change(screen.getByLabelText("SITE value"), {
      target: { value: "Behala Warehouse" },
    });
    expect(screen.getByText("Behala Warehouse")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Calculate/i }));
    fireEvent.click(screen.getByRole("button", { name: /Recalculate Breakdown & Round Off/i }));
    expect(screen.getByText("34,890.00")).toBeInTheDocument();

    // Insert row directly after row 2
    fireEvent.click(screen.getByLabelText("Insert row after row 2"));
    fireEvent.change(screen.getByLabelText("Row 3 particulars"), {
      target: { value: "WASHING ALLOWANCE" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Download Word \(\.docx\)/i }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u]) => String(u).includes("/api/admin/quotations/export-docx"));
      expect(call).toBeTruthy();
      const body = JSON.parse(String(call?.[1]?.body ?? "{}"));
      expect(body.quotationType).toBe("SECURITY_GUARD");
      expect(body.breakdownRows[2]?.particulars).toBe("WASHING ALLOWANCE");
      expect(body.breakdownRows.some((r: { particulars: string }) => r.particulars.includes("Bonus"))).toBe(true);
      expect(body.metaFields.find((f: { id: string }) => f.id === "siteName")?.enabled).toBe(true);
    });
  });
});
