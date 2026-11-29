import ProtectedLayout from "@/app/(protected)/layout";
import { auth } from "@/lib/auth";
import { render, screen } from "@testing-library/react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

jest.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: jest.fn(),
    },
  },
}));

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
  headers: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

jest.mock("@/components/sidebar/sidebar", () => {
  const { useSidebar } = jest.requireActual<
    typeof import("@/components/ui/sidebar")
  >("@/components/ui/sidebar");

  return function MockSidebar({ initialLocale }: { initialLocale?: string }) {
    const { open } = useSidebar();

    return (
      <aside
        data-testid="sidebar"
        data-open={String(open)}
        data-locale={initialLocale ?? "none"}
      />
    );
  };
});

const getSessionMock = jest.mocked(auth.api.getSession);
const cookiesMock = jest.mocked(cookies);
const headersMock = jest.mocked(headers);
const redirectMock = jest.mocked(redirect);

function setCookieValues(values: Record<string, string>) {
  cookiesMock.mockResolvedValue({
    get: jest.fn((name: string) =>
      values[name] ? { name, value: values[name] } : undefined,
    ),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
}

describe("Protected layout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    headersMock.mockResolvedValue(
      new Headers({ cookie: "session=test-session" }),
    );
  });

  it("redirects unauthenticated users to login", async () => {
    getSessionMock.mockResolvedValue(null);
    setCookieValues({});
    redirectMock.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(
      ProtectedLayout({
        children: <div>Protected content</div>,
      } as React.ComponentProps<typeof ProtectedLayout>),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(getSessionMock).toHaveBeenCalledWith({
      headers: await headersMock(),
    });
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("renders authenticated content with a collapsed sidebar and Hungarian locale", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "user-1", name: "Test User" },
      session: { id: "session-1" },
    } as Awaited<ReturnType<typeof auth.api.getSession>>);
    setCookieValues({
      sidebar_state: "false",
      locale: "hu-HU",
    });

    const layout = await ProtectedLayout({
      children: <div>Protected content</div>,
    } as React.ComponentProps<typeof ProtectedLayout>);

    render(layout);

    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar")).toHaveAttribute("data-open", "false");
    expect(screen.getByTestId("sidebar")).toHaveAttribute("data-locale", "hu");
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("uses an expanded sidebar and no locale when cookies are absent or unsupported", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "user-1", name: "Test User" },
      session: { id: "session-1" },
    } as Awaited<ReturnType<typeof auth.api.getSession>>);
    setCookieValues({ locale: "de-DE" });

    const layout = await ProtectedLayout({
      children: <div>Protected content</div>,
    } as React.ComponentProps<typeof ProtectedLayout>);

    render(layout);

    expect(screen.getByTestId("sidebar")).toHaveAttribute("data-open", "true");
    expect(screen.getByTestId("sidebar")).toHaveAttribute(
      "data-locale",
      "none",
    );
  });
});
