import {
  persistLocale,
  persistLocaleCookie,
} from "@/components/language-select/actions";
import { cookies } from "next/headers";

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

describe("persistLocaleCookie", () => {
  it("deletes the locale cookie when automatic locale selection is used", () => {
    const cookieStore = {
      delete: jest.fn(),
      set: jest.fn(),
    };

    persistLocaleCookie(cookieStore, "auto");

    expect(cookieStore.delete).toHaveBeenCalledWith("locale");
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("sets the locale cookie for a supported locale", () => {
    const cookieStore = {
      delete: jest.fn(),
      set: jest.fn(),
    };

    persistLocaleCookie(cookieStore, "en");

    expect(cookieStore.set).toHaveBeenCalledWith("locale", "en");
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });
});

describe("persistLocale", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("gets the cookie store and persists the selected locale", async () => {
    const cookieStore = {
      delete: jest.fn(),
      set: jest.fn(),
    };
    jest
      .mocked(cookies)
      .mockResolvedValue(
        cookieStore as unknown as Awaited<ReturnType<typeof cookies>>,
      );

    await persistLocale("hu");

    expect(cookies).toHaveBeenCalledTimes(1);
    expect(cookieStore.set).toHaveBeenCalledWith("locale", "hu");
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });
});
