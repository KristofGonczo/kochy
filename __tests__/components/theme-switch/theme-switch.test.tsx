import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { renderWithProviders, TestProviders } from "@/jest.setup";
import { ThemeSwitch } from "@/components/theme-switch/theme-switch";

describe("ThemeSwitch", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("does not render the theme switch before the client mounts", () => {
    window.localStorage.setItem("theme", "dark");

    expect(
      renderToString(
        <TestProviders>
          <ThemeSwitch />
        </TestProviders>,
      ),
    ).toBe("");
  });

  it("renders the system theme by default", () => {
    renderWithProviders(<ThemeSwitch />);

    const trigger = screen.getByRole("button", { name: "Theme" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("System");
    expect(trigger.querySelector(".lucide-sun-moon")).toBeInTheDocument();
  });

  it("shows all translated theme options when opened", () => {
    renderWithProviders(<ThemeSwitch />);

    fireEvent.keyDown(screen.getByRole("button", { name: "Theme" }), {
      key: "ArrowDown",
    });

    const menu = screen.getByRole("menu");
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    expect(menu).toHaveTextContent("Light");
    expect(menu).toHaveTextContent("Dark");
    expect(menu).toHaveTextContent("System");
  });

  it("changes the selected theme and icon", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeSwitch />);

    const themes = [
      { label: "Light", icon: "sun" },
      { label: "Dark", icon: "moon" },
      { label: "System", icon: "sun-moon" },
    ];

    for (const { label, icon } of themes) {
      fireEvent.keyDown(screen.getByRole("button", { name: "Theme" }), {
        key: "ArrowDown",
      });
      await user.click(screen.getByRole("menuitem", { name: label }));

      const trigger = screen.getByRole("button", { name: "Theme" });
      expect(trigger).toHaveTextContent(label);
      expect(trigger.querySelector(`.lucide-${icon}`)).toBeInTheDocument();
    }
  });

  it("renders the selected theme in the default trigger", () => {
    renderWithProviders(<ThemeSwitch />);

    const trigger = screen.getByRole("button", { name: "Theme" });
    expect(trigger).toHaveTextContent("System");
    expect(trigger.querySelector(".lucide-sun-moon")).toBeInTheDocument();
  });

  it("supports a custom trigger", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ThemeSwitch
        renderTrigger={<button type="button" data-testid="custom-trigger" />}
      />,
    );

    const trigger = screen.getByTestId("custom-trigger");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    await user.click(screen.getByRole("menuitem", { name: "Dark" }));

    expect(trigger).toHaveTextContent("Dark");
    expect(trigger.querySelector(".lucide-moon")).toBeInTheDocument();
  });
});
